import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';
import { Pager } from '../../../components/Pager.js';

export interface PurchaseJourneyItem {
  id: string;
  quoteId: string;
  supplierCode?: string;
  supplierName: string;
  materialName: string;
  materialSpec?: string;
  arrivalDateUnavailable?: boolean;
  quantity: number;
  unit: string;
  status: PurchaseJourneyStatus;
  expectedArrivalDate: string;
  actualArrivalDate: string | null;
  updatedAt: string;
}

export type PurchaseJourneyStatus =
  | 'draft'
  | 'quoted'
  | 'adopted'
  | 'ordered'
  // 服务端 receiveStatus 实测三态：ordered / partial / delivered（按 slsh 与 cgsl 比对）。
  // 页面原枚举是按设计稿写的发货态；真实数据没有"已发货"这一态，按真实值扩展，
  // 不把 partial 硬映射成"已到货"（那是撒谎）。
  | 'partial'
  | 'delivered'
  | 'shipped'
  | 'arrived'
  | 'closed';

export interface PurchaseJourneyListResponse {
  items: PurchaseJourneyItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PurchaseJourneyQuery {
  page: number;
  pageSize: number;
  status?: PurchaseJourneyStatus;
  keyword?: string;
}

export interface PurchaseJourneyApi {
  list(query: PurchaseJourneyQuery): Promise<PurchaseJourneyListResponse>;
}

export interface PurchaseJourneyPageProps {
  /** 合并页内渲染：撤掉旧跨页页签与自写采购链，段导航由合并页统一给出 */
  embedded?: boolean;
  api: PurchaseJourneyApi;
  initialPageSize?: number;
}

export const PURCHASE_JOURNEY_STATUS_LABELS: Record<PurchaseJourneyStatus, string> = {
  draft: '草稿',
  quoted: '已报价',
  adopted: '已采纳',
  ordered: '已下单',
  partial: '部分到货',
  delivered: '已到货',
  shipped: '已发货',
  arrived: '已到货',
  closed: '已关闭',
};

export const PURCHASE_JOURNEY_STATUS_ORDER: PurchaseJourneyStatus[] = [
  'draft',
  'quoted',
  'adopted',
  'ordered',
  'partial',
  'delivered',
  'shipped',
  'arrived',
  'closed',
];

export class PurchaseJourneyValidationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'PurchaseJourneyValidationError';
    this.code = code;
  }
}

export function validatePurchaseJourneyQuery(input: unknown): PurchaseJourneyQuery {
  if (typeof input !== 'object' || input === null) {
    throw new PurchaseJourneyValidationError('INVALID_QUERY', '查询参数必须是对象');
  }
  const raw = input as Record<string, unknown>;
  const page = raw.page;
  const pageSize = raw.pageSize;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
    throw new PurchaseJourneyValidationError('INVALID_PAGE', 'page 必须是大于等于 1 的整数');
  }
  if (typeof pageSize !== 'number' || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new PurchaseJourneyValidationError('INVALID_PAGE_SIZE', 'pageSize 必须是 1 到 200 之间的整数');
  }
  const query: PurchaseJourneyQuery = { page, pageSize };
  if (raw.status !== undefined && raw.status !== null && raw.status !== '') {
    if (typeof raw.status !== 'string' || !PURCHASE_JOURNEY_STATUS_ORDER.includes(raw.status as PurchaseJourneyStatus)) {
      throw new PurchaseJourneyValidationError('INVALID_STATUS', 'status 不是合法的采购跟进状态');
    }
    query.status = raw.status as PurchaseJourneyStatus;
  }
  if (raw.keyword !== undefined && raw.keyword !== null) {
    if (typeof raw.keyword !== 'string') {
      throw new PurchaseJourneyValidationError('INVALID_KEYWORD', 'keyword 必须是字符串');
    }
    const trimmed = raw.keyword.trim();
    if (trimmed.length > 100) {
      throw new PurchaseJourneyValidationError('INVALID_KEYWORD', 'keyword 长度不能超过 100');
    }
    if (trimmed.length > 0) {
      query.keyword = trimmed;
    }
  }
  return query;
}

export function formatArrival(item: PurchaseJourneyItem): string {
  if (item.actualArrivalDate) {
    return `已到货 ${item.actualArrivalDate}`;
  }
  // 已收货但老库没有到货日期：入库单 clrkdml 没采购单号，回指不到具体采购单。
  // 不能拿采购单制单日期冒充（那是"什么时候下的单"）。
  if (item.arrivalDateUnavailable) {
    return '已收货（到货日期不可考）';
  }
  return `预计 ${item.expectedArrivalDate}`;
}

export function isOverdue(item: PurchaseJourneyItem, now: Date = new Date()): boolean {
  // 已收货就不算逾期：到货日期可能不可考（arrivalDateUnavailable），但收货动作已完成。
  if (item.actualArrivalDate || item.arrivalDateUnavailable) {
    return false;
  }
  const expected = new Date(item.expectedArrivalDate);
  if (Number.isNaN(expected.getTime())) {
    return false;
  }
  return expected.getTime() < now.getTime();
}

export function PurchaseJourneyPage(props: PurchaseJourneyPageProps): React.ReactElement {
  const embedded = Boolean(props.embedded);
  const { api, initialPageSize = 20 } = props;
  const [items, setItems] = useState<PurchaseJourneyItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(initialPageSize);
  const [status, setStatus] = useState<PurchaseJourneyStatus | ''>('');
  const [keyword, setKeyword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = validatePurchaseJourneyQuery({
        page,
        pageSize,
        status: status === '' ? undefined : status,
        keyword: keyword === '' ? undefined : keyword,
      });
      const res = await api.list(query);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      if (err instanceof PurchaseJourneyValidationError) {
        setError(`${err.code}: ${err.message}`);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('加载采购跟进数据失败');
      }
    } finally {
      setLoading(false);
    }
  }, [api, page, pageSize, status, keyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (pageSize <= 0) {
      return 1;
    }
    return Math.max(1, Math.ceil(total / pageSize));
  }, [total, pageSize]);

  const handleStatusChange = useCallback((event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value;
    setStatus(value === '' ? '' : (value as PurchaseJourneyStatus));
    setPage(1);
  }, []);

  const handleKeywordChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setKeyword(event.target.value);
  }, []);

  const handleSearch = useCallback(() => {
    setPage(1);
    void load();
  }, [load]);

  const handlePrev = useCallback(() => {
    setPage((p) => Math.max(1, p - 1));
  }, []);

  const handleNext = useCallback(() => {
    setPage((p) => Math.min(totalPages, p + 1));
  }, [totalPages]);

  return (
    <div className="purchase-journey-page" data-testid="purchase-journey-page">
      <ProtoPage
        eyebrow="采购到货旅程"
        title="采购到货跟进"
        hint={<>跟踪从报价采纳到到货关闭的全流程。采购的事很少一个人办完，看清「这一笔卡在谁手上、下一步交给谁」比看清金额更重要。</>}
        tabs={embedded ? undefined : [
          { label: '采购单评审', path: '/purchase/order-review' },
          { label: '同物料多供应商比价', path: '/purchase/supplier-comparison' },
          { label: '采购交期跟进', path: '/purchase/delivery-followup' },
          { label: '采购到货跟进（本步骤）', path: '/purchase/journeys', current: true },
        ]}
        stepLabel={embedded ? undefined : { title: '采购链', note: '比价 → 评审批准 → 下单 → 交期跟进 → 到货' }}
        steps={embedded ? undefined : [
          { title: '来价与比价', owner: '采购', state: 'done' },
          { title: '评审批准', owner: '采购 / 财务', state: 'done' },
          { title: '采购下单', owner: '采购', state: 'done' },
          { title: '交期跟进', owner: '采购 / 供应商', state: 'done' },
          { title: '到货收货', owner: '仓库', state: 'current' },
        ]}
      >
        <ProtoSection title="按状态筛选" bleed={false} meta="全旅程">
      <section className="purchase-journey-filters" data-testid="purchase-journey-filters">
        <label>
          状态
          <select value={status} onChange={handleStatusChange} data-testid="status-filter">
            <option value="">全部</option>
            {PURCHASE_JOURNEY_STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {PURCHASE_JOURNEY_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            onChange={handleKeywordChange}
            placeholder="供应商 / 物料"
            data-testid="keyword-input"
          />
        </label>
        <button type="button" onClick={handleSearch} data-testid="search-button">
          查询
        </button>
      </section>
        </ProtoSection>

      {error ? (
        <div className="purchase-journey-error" role="alert" data-testid="purchase-journey-error">
          {error}
        </div>
      ) : null}

      <ProtoSection
        title="到货旅程"
        meta="报价采纳 → 到货关闭"
        lead={<>「本次待办」是给你定位的：别把整页当台账看，先处理待办那几件。采购页的任务和「我的工作」里的待办是同一份数据。</>}
        aside={
          <>
            <small>下一步</small>
            <strong>到货后进收货暂收</strong>
            <p>货到了不等于可以用了——还要点数、看外观、等检验。暂收是「我收到了」，不是「我认了」。</p>
            <a className="button" href="#/stock/receipts">看材料入库台账</a>
          </>
        }
      >
      <section className="purchase-journey-table-wrap">
        <table className="purchase-journey-table" data-testid="purchase-journey-table">
          <thead>
            <tr>
              <th>报价单</th>
              <th>供应商</th>
              <th>物料</th>
              <th>数量</th>
              <th>状态</th>
              <th>到货</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} data-testid="loading-row">
                  加载中…
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={7} data-testid="empty-row">
                  暂无采购跟进记录
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} data-testid={`journey-row-${item.id}`}>
                  <td>{item.quoteId}</td>
                  <td>
                    {item.supplierName || item.supplierCode || '—'}
                  </td>
                  <td>
                    {item.materialName}
                    {item.materialSpec && item.materialSpec !== item.materialName && (
                      <span className="subtle">（{item.materialSpec}）</span>
                    )}
                  </td>
                  <td>
                    {item.quantity} {item.unit}
                  </td>
                  <td>
                    <span className={`status-badge status-${item.status}`}>
                      {PURCHASE_JOURNEY_STATUS_LABELS[item.status]}
                    </span>
                  </td>
                  <td className={isOverdue(item) ? 'overdue' : ''}>{formatArrival(item)}</td>
                  <td>{item.updatedAt}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
        </ProtoSection>

      <footer className="purchase-journey-pager" data-testid="purchase-journey-pager">
        <Pager
          page={page}
          pages={totalPages}
          onChange={setPage}
          total={total}
          size={pageSize}
          label="采购到货跟进分页"
        />
      </footer>
      </ProtoPage>
    </div>
  );
}

export default PurchaseJourneyPage;

// ── 真服务接线（M4-映射台账：GET /api/tnet/procurement/journeys）──────────────
// 字段实测 1:1 对齐（supplierName/unit/quantity/status/expectedArrivalDate/actualArrivalDate
// 服务端全有），无需字段映射；形状做「有 code 按信封、无 code 视为 data」加法兼容。
export interface HttpPurchaseJourneyApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpPurchaseJourneyApi(
  options: HttpPurchaseJourneyApiOptions,
): PurchaseJourneyApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  return {
    async list(rawQuery: PurchaseJourneyQuery): Promise<PurchaseJourneyListResponse> {
      const query = validatePurchaseJourneyQuery(rawQuery);
      const qs = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize) });
      if (query.status) qs.set('status', query.status);
      if (query.keyword) qs.set('keyword', query.keyword);

      let res: Response;
      try {
        res = await fetchImpl(`${baseUrl}/api/tnet/procurement/journeys?${qs.toString()}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch (err) {
        throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`);
      }

      let body: unknown;
      try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
      const o = (body ?? {}) as Record<string, unknown>;
      const payload = typeof o.code === 'number'
        ? (o.code === 0 ? o.data : (() => { throw new Error(String(o.message ?? `业务错误码 ${o.code}`)); })())
        : body;
      if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));

      const p = (payload ?? {}) as Record<string, unknown>;
      if (!Array.isArray(p.items)) throw new Error('响应数据非法');
      return {
        items: p.items as PurchaseJourneyItem[],
        total: typeof p.total === 'number' ? p.total : p.items.length,
        page: typeof p.page === 'number' ? p.page : query.page,
        pageSize: typeof p.pageSize === 'number' ? p.pageSize : query.pageSize,
      };
    },
  };
}
