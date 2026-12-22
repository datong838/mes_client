import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-subcontractJourney
 * 委外加工跟进页面（模块 TNET / 域 page）。
 *
 * 接真 API：通过上游 T-D2-api-client 的类型化 HTTP 客户端访问
 *   GET  /api/tnet/subcontract/dispatch/list
 *   POST /api/tnet/subcontract/dispatch/:id/advance
 * 不 mock，失败时展示错误码与可重试入口。
 */

// ---------------------------------------------------------------------------
// 类型定义（与 T-subcontract.dispatch 上游接口约定对齐）
// ---------------------------------------------------------------------------

export type SubcontractDispatchStatus =
  | 'dispatched'
  | 'partial'
  | 'received'
  | 'closed';

export interface SubcontractDispatchItem {
  readonly id: string;
  readonly orderNo: string;
  readonly supplierName: string;
  readonly productName: string;
  /** 委外数量（按支/件） */
  readonly quantity: number;
  readonly receivedQuantity: number;
  /** 发出重量(kg) / 回厂重量(kg)：状态判定用的就是这两个数 */
  readonly issuedWeightKg?: number;
  readonly receivedWeightKg?: number;
  readonly status: SubcontractDispatchStatus;
  readonly dispatchedAt: string;
  readonly dueAt: string;
}

export interface SubcontractDispatchListResponse {
  readonly items: readonly SubcontractDispatchItem[];
  readonly total: number;
}

export interface AdvanceDispatchRequest {
  readonly targetStatus: SubcontractDispatchStatus;
  readonly receivedQuantity?: number;
}

export interface AdvanceDispatchResponse {
  readonly id: string;
  readonly status: SubcontractDispatchStatus;
  readonly receivedQuantity: number;
}

/** 类型化 HTTP 客户端最小契约（由 T-D2-api-client 提供实现）。 */
export interface TypedHttpClient {
  get<TResponse>(path: string, query?: Record<string, string | number>): Promise<TResponse>;
  post<TResponse, TBody>(path: string, body: TBody): Promise<TResponse>;
}

/** 页面级错误码。 */
export type SubcontractJourneyErrorCode =
  | 'E_INVALID_FILTER'
  | 'E_NETWORK'
  | 'E_SERVER'
  | 'E_INVALID_TRANSITION'
  | 'E_DUPLICATE_SUBMIT';

export interface SubcontractJourneyError {
  readonly code: SubcontractJourneyErrorCode;
  readonly message: string;
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export interface JourneyFilterInput {
  readonly keyword?: string;
  readonly status?: string;
  readonly page?: number;
  readonly pageSize?: number;
}

export interface JourneyFilter {
  readonly keyword: string;
  readonly status: SubcontractDispatchStatus | 'ALL';
  readonly page: number;
  readonly pageSize: number;
}

const VALID_STATUSES: readonly SubcontractDispatchStatus[] = [
  'dispatched',
  'partial',
  'received',
  'closed',
];

const MAX_PAGE_SIZE = 100;
const MAX_KEYWORD_LENGTH = 64;

export function validateFilter(input: JourneyFilterInput):
  | { ok: true; value: JourneyFilter }
  | { ok: false; error: SubcontractJourneyError } {
  const keyword = (input.keyword ?? '').trim();
  if (keyword.length > MAX_KEYWORD_LENGTH) {
    return {
      ok: false,
      error: {
        code: 'E_INVALID_FILTER',
        message: `关键字长度不能超过 ${MAX_KEYWORD_LENGTH} 个字符`,
      },
    };
  }

  const rawStatus = (input.status ?? 'ALL').trim();
  let status: SubcontractDispatchStatus | 'ALL';
  if (rawStatus === '' || rawStatus === 'ALL') {
    status = 'ALL';
  } else if ((VALID_STATUSES as readonly string[]).includes(rawStatus)) {
    status = rawStatus as SubcontractDispatchStatus;
  } else {
    return {
      ok: false,
      error: { code: 'E_INVALID_FILTER', message: `非法状态值: ${rawStatus}` },
    };
  }

  const page = input.page ?? 1;
  if (!Number.isInteger(page) || page < 1) {
    return {
      ok: false,
      error: { code: 'E_INVALID_FILTER', message: '页码必须为大于等于 1 的整数' },
    };
  }

  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    return {
      ok: false,
      error: {
        code: 'E_INVALID_FILTER',
        message: `每页条数必须为 1-${MAX_PAGE_SIZE} 的整数`,
      },
    };
  }

  return { ok: true, value: { keyword, status, page, pageSize } };
}

// ---------------------------------------------------------------------------
// 状态流转规则（service 层职责）
// ---------------------------------------------------------------------------

/**
 * 流转口径 = 服务端 POST /subcontract/dispatch/{id}/advance 的 ORDER：
 * dispatched → partial → received → closed，只许前进、可提前关闭，不可回退。
 */
const TRANSITIONS: Readonly<Record<SubcontractDispatchStatus, readonly SubcontractDispatchStatus[]>> = {
  dispatched: ['partial', 'closed'],
  partial: ['received', 'closed'],
  received: ['closed'],
  closed: [],
};

export function canTransition(
  from: SubcontractDispatchStatus,
  to: SubcontractDispatchStatus,
): boolean {
  return TRANSITIONS[from].includes(to);
}

export function validateAdvance(
  item: SubcontractDispatchItem,
  targetStatus: SubcontractDispatchStatus,
  receivedQuantity?: number,
): SubcontractJourneyError | null {
  if (!canTransition(item.status, targetStatus)) {
    return {
      code: 'E_INVALID_TRANSITION',
      message: `不允许从 ${item.status} 流转到 ${targetStatus}`,
    };
  }
  if (targetStatus === 'received') {
    const qty = receivedQuantity ?? item.receivedQuantity;
    if (!Number.isInteger(qty) || qty < 0) {
      return { code: 'E_INVALID_TRANSITION', message: '收货数量必须为非负整数' };
    }
    if (qty > item.quantity) {
      return { code: 'E_INVALID_TRANSITION', message: '收货数量不能超过委外数量' };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// repo 层：真 API 访问
// ---------------------------------------------------------------------------

export interface SubcontractJourneyRepo {
  list(filter: JourneyFilter): Promise<SubcontractDispatchListResponse>;
  advance(id: string, body: AdvanceDispatchRequest): Promise<AdvanceDispatchResponse>;
}

export function createSubcontractJourneyRepo(http: TypedHttpClient): SubcontractJourneyRepo {
  return {
    async list(filter) {
      const query: Record<string, string | number> = {
        page: filter.page,
        pageSize: filter.pageSize,
      };
      if (filter.keyword !== '') {
        query.keyword = filter.keyword;
      }
      if (filter.status !== 'ALL') {
        query.status = filter.status;
      }
      return http.get<SubcontractDispatchListResponse>(
        '/api/tnet/subcontract/dispatch/list',
        query,
      );
    },
    async advance(id, body) {
      return http.post<AdvanceDispatchResponse, AdvanceDispatchRequest>(
        `/api/tnet/subcontract/dispatch/${encodeURIComponent(id)}/advance`,
        body,
      );
    },
  };
}

// ---------------------------------------------------------------------------
// 幂等键：同一 (id,targetStatus) 在提交中不可重复提交
// ---------------------------------------------------------------------------

export function makeIdempotencyKey(id: string, targetStatus: SubcontractDispatchStatus): string {
  return `${id}::${targetStatus}`;
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

const STATUS_LABEL: Readonly<Record<SubcontractDispatchStatus, string>> = {
  dispatched: '已发出',
  partial: '部分回厂',
  received: '已回齐',
  closed: '已关闭',
};

export function statusLabel(status: SubcontractDispatchStatus): string {
  return STATUS_LABEL[status];
}

/**
 * 回厂进度：优先按重量算——服务端的状态（dispatched/partial/received）就是
 * 用「回厂重量 / 发出重量」判的，用数量算会出现「状态已回齐、进度只有 42%」的自相矛盾。
 * 没有重量时退回数量口径。
 */
export function progressPercent(item: SubcontractDispatchItem): number {
  const issued = Number(item.issuedWeightKg ?? 0);
  const received = Number(item.receivedWeightKg ?? 0);
  if (issued > 0) {
    const pct = Math.round((received / issued) * 100);
    return Math.max(0, Math.min(100, pct));
  }
  if (item.quantity <= 0) {
    return 0;
  }
  const pct = Math.round((item.receivedQuantity / item.quantity) * 100);
  return Math.max(0, Math.min(100, pct));
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface SubcontractJourneyPageProps {
  /** 合并页内渲染：撤掉旧跨页页签与自写委外链，段导航由合并页统一给出 */
  embedded?: boolean;
  readonly http: TypedHttpClient;
}

export function SubcontractJourneyPage(props: SubcontractJourneyPageProps): React.ReactElement {
  const embedded = Boolean(props.embedded);
  const repo = useMemo(() => createSubcontractJourneyRepo(props.http), [props.http]);

  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<string>('ALL');
  const [items, setItems] = useState<readonly SubcontractDispatchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SubcontractJourneyError | null>(null);
  const [pendingKeys, setPendingKeys] = useState<readonly string[]>([]);

  const load = useCallback(async (): Promise<void> => {
    const validated = validateFilter({ keyword, status });
    if (!validated.ok) {
      setError(validated.error);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await repo.list(validated.value);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError({
        code: 'E_NETWORK',
        message: e instanceof Error ? e.message : '加载委外加工跟进列表失败',
      });
    } finally {
      setLoading(false);
    }
  }, [keyword, status, repo]);

  useEffect(() => {
    void load();
  }, [load]);

  const advance = useCallback(
    async (item: SubcontractDispatchItem, targetStatus: SubcontractDispatchStatus): Promise<void> => {
      const invalid = validateAdvance(item, targetStatus);
      if (invalid !== null) {
        setError(invalid);
        return;
      }
      const key = makeIdempotencyKey(item.id, targetStatus);
      if (pendingKeys.includes(key)) {
        setError({ code: 'E_DUPLICATE_SUBMIT', message: '该操作正在提交中，请勿重复提交' });
        return;
      }
      setPendingKeys((prev) => [...prev, key]);
      setError(null);
      try {
        const body: AdvanceDispatchRequest =
          targetStatus === 'received'
            ? { targetStatus, receivedQuantity: item.receivedQuantity }
            : { targetStatus };
        const res = await repo.advance(item.id, body);
        setItems((prev) =>
          prev.map((it) =>
            it.id === res.id
              ? { ...it, status: res.status, receivedQuantity: res.receivedQuantity }
              : it,
          ),
        );
      } catch (e) {
        setError({
          code: 'E_SERVER',
          message: e instanceof Error ? e.message : '推进委外加工状态失败',
        });
      } finally {
        setPendingKeys((prev) => prev.filter((k) => k !== key));
      }
    },
    [pendingKeys, repo],
  );

  return (
    <div className="tnet-subcontract-journey" data-testid="subcontract-journey-page">

      <ProtoPage
        eyebrow="委外加工跟进"
        title="委外加工跟进"
        hint={
          <>
            发出单与回厂单按单号对账：回厂进度与状态按重量(kg)判定；数量列取自两单各自的数量字段，
            来源不同，回厂数量可能大于委外数量。
          </>
        }
        tabs={embedded ? undefined : [
          { label: '委外加工跟进（本步骤）', path: '/page/subcontract-journey', current: true },
          { label: '委外加工回收', path: '/page/subcontract-return' },
          { label: '回收重量差异', path: '/page/subcontract-difference' },
          { label: '辅料与在外保管', path: '/page/subcontract-materials' },
        ]}
        steps={embedded ? undefined : [
          { title: '委外派发', owner: '计划', state: 'current' },
          { title: '在外加工', owner: '供应商' },
          { title: '分次回收', owner: '收货岗' },
          { title: '差异核对', owner: '委外岗' },
          { title: '结算加工费', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '委外单', value: `${total} 条` },
              {
                label: '已回齐',
                value: `${items.filter((i) => progressPercent(i) >= 100).length} 条`,
                tone: 'green',
              },
              {
                label: '在外未回',
                value: `${items.filter((i) => progressPercent(i) < 100).length} 条`,
                tone: 'amber',
              },
            ]}
          />
        }
      >
        <div className="toolbar">
          <input
            aria-label="关键字"
            placeholder="订单号 / 供应商 / 产品"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <select aria-label="状态" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">全部状态</option>
            {VALID_STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => void load()} disabled={loading}>
            {loading ? '加载中…' : '查询'}
          </button>
        </div>

      {error !== null ? (
        <div className="notice" role="alert" data-testid="journey-error">
          <span>{`[${error.code}] ${error.message}`}</span>
        </div>
      ) : null}

        <ProtoSection
          title="委外加工进度"
          meta={`共 ${total} 条`}
          lead="回厂进度按重量算，不按条数。进度不到 100% 的单，料还在别人车间——这部分要算进「在外量」，不能当库存用。"
        >
          <div className="table-scroll">
      <table className="tnet-subcontract-journey__table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>供应商</th>
            <th>产品</th>
            <th>委外数量</th>
            <th>已收数量</th>
            <th>回厂进度</th>
            <th>状态</th>
            <th>交期（现有数据没有）</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} data-testid={`journey-row-${item.id}`}>
              <td>{item.orderNo}</td>
              <td>{item.supplierName}</td>
              <td>{item.productName || '来源缺失'}</td>
              <td>{item.quantity}</td>
              <td>{item.receivedQuantity}</td>
              <td>{progressPercent(item)}%</td>
              <td>{statusLabel(item.status)}</td>
              <td>{item.dueAt || '—'}</td>
              <td>
                {TRANSITIONS[item.status].map((next) => {
                  const key = makeIdempotencyKey(item.id, next);
                  const busy = pendingKeys.includes(key);
                  return (
                    <button
                      key={next}
                      type="button"
                      disabled={busy}
                      onClick={() => void advance(item, next)}
                    >
                      {busy ? '提交中…' : `→ ${statusLabel(next)}`}
                    </button>
                  );
                })}
              </td>
            </tr>
          ))}
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={9}>暂无委外加工跟进数据</td>
            </tr>
          ) : null}
        </tbody>
      </table>
          </div>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>「在外量」是真实在途库存。</strong> 派出减已回就是在外量，这部分料不在我们仓库，但账上还有。算可用库存时必须扣掉，否则会重复下单。
          </p>
          <p>
            <strong>状态推进要按事实。</strong> 只有真收到货才推进到「已收」；提前推进会让在外量凭空消失，对账时找不回来。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SubcontractJourneyPage;
