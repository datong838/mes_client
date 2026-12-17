import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-settlementSource
 * 分批结算来源查看页面（模块 TNET / 域 page）。
 * 通过类型化 HTTP 客户端接真 API：GET /api/tnet/page/settlement-source
 */

export interface SettlementSourceRow {
  id: string;
  batchNo: string;
  sourceType: string;
  sourceRef: string;
  /** 2026-12-04：后端提供发货数量；老接口没有时为 null（不填 0） */
  quantity?: number | null;
  amount: number;
  currency: string;
  settledAt: string;
  status: string;
}

export interface SettlementSourcePage {
  items: SettlementSourceRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SettlementSourceQuery {
  page: number;
  pageSize: number;
  keyword?: string;
  status?: string;
}

export interface HttpClientLike {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; data: SettlementSourcePage };

export const SETTLEMENT_SOURCE_ENDPOINT = '/api/tnet/page/settlement-source';

export const ERROR_CODES = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export class SettlementSourceError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'SettlementSourceError';
    this.code = code;
  }
}

/** 入参校验：页码/页大小/关键字/状态 */
export function validateQuery(input: SettlementSourceQuery): SettlementSourceQuery {
  if (!Number.isInteger(input.page) || input.page < 1) {
    throw new SettlementSourceError(ERROR_CODES.INVALID_QUERY, 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(input.pageSize) || input.pageSize < 1 || input.pageSize > 200) {
    throw new SettlementSourceError(ERROR_CODES.INVALID_QUERY, 'pageSize 必须为 1..200 的整数');
  }
  const keyword = input.keyword?.trim();
  if (keyword !== undefined && keyword.length > 128) {
    throw new SettlementSourceError(ERROR_CODES.INVALID_QUERY, 'keyword 长度不得超过 128');
  }
  const status = input.status?.trim();
  if (status !== undefined && status.length > 32) {
    throw new SettlementSourceError(ERROR_CODES.INVALID_QUERY, 'status 长度不得超过 32');
  }
  return {
    page: input.page,
    pageSize: input.pageSize,
    ...(keyword ? { keyword } : {}),
    ...(status ? { status } : {}),
  };
}

/** 归一化服务端返回，防止字段缺失导致渲染崩溃 */
export function normalizePage(raw: unknown): SettlementSourcePage {
  if (typeof raw !== 'object' || raw === null) {
    throw new SettlementSourceError(ERROR_CODES.SERVER, '响应体不是对象');
  }
  const obj = raw as Record<string, unknown>;
  const itemsRaw = Array.isArray(obj.items) ? obj.items : [];
  const items: SettlementSourceRow[] = itemsRaw.map((it, idx) => {
    const r = (typeof it === 'object' && it !== null ? it : {}) as Record<string, unknown>;
    // 2026-12-04：真实接口返回 { id, settlementNo, shipmentNo, quantity, amount }——
    // 没有 batchNo/sourceType/sourceRef/settledAt/status，原来照类型直读 → 五列全空白。
    // 归一：结算单号→批次号；发货单号→来源引用；来源类型固定「发货单」（来源就是发货单）；
    // 结算时间与状态老库没有，留空由页面显示「来源缺失」。
    const shipmentNo = String(r.shipmentNo ?? r.sourceRef ?? '');
    return {
      id: String(r.id ?? `row-${idx}`),
      batchNo: String(r.batchNo ?? r.settlementNo ?? ''),
      sourceType: String(r.sourceType ?? (shipmentNo ? '发货单' : '')),
      sourceRef: shipmentNo,
      quantity: typeof r.quantity === 'number' && Number.isFinite(r.quantity) ? r.quantity : null,
      amount: typeof r.amount === 'number' && Number.isFinite(r.amount) ? r.amount : 0,
      currency: String(r.currency ?? 'CNY'),
      settledAt: String(r.settledAt ?? ''),
      status: String(r.status ?? ''),
    };
  });
  return {
    items,
    total: typeof obj.total === 'number' && Number.isFinite(obj.total) ? obj.total : items.length,
    page: typeof obj.page === 'number' && Number.isFinite(obj.page) ? obj.page : 1,
    pageSize: typeof obj.pageSize === 'number' && Number.isFinite(obj.pageSize) ? obj.pageSize : items.length,
  };
}

/** service：校验 + 请求 + 归一化 */
export async function fetchSettlementSource(
  client: HttpClientLike,
  query: SettlementSourceQuery,
): Promise<SettlementSourcePage> {
  const safe = validateQuery(query);
  let raw: unknown;
  try {
    raw = await client.get<unknown>(SETTLEMENT_SOURCE_ENDPOINT, {
      page: safe.page,
      pageSize: safe.pageSize,
      ...(safe.keyword ? { keyword: safe.keyword } : {}),
      ...(safe.status ? { status: safe.status } : {}),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new SettlementSourceError(ERROR_CODES.NETWORK, `请求失败: ${message}`);
  }
  return normalizePage(raw);
}

export interface SettlementSourcePageProps {
  client: HttpClientLike;
  initialPage?: number;
  initialPageSize?: number;
}

export function SettlementSourcePageView(props: SettlementSourcePageProps): React.ReactElement {
  const { client, initialPage = 1, initialPageSize = 20 } = props;
  const [page, setPage] = useState<number>(initialPage);
  const [pageSize] = useState<number>(initialPageSize);
  const [keyword, setKeyword] = useState<string>('');
  const [status, setStatus] = useState<string>('');
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const data = await fetchSettlementSource(client, {
        page,
        pageSize,
        ...(keyword ? { keyword } : {}),
        ...(status ? { status } : {}),
      });
      setState({ kind: 'ready', data });
    } catch (err) {
      if (err instanceof SettlementSourceError) {
        setState({ kind: 'error', code: err.code, message: err.message });
      } else {
        const message = err instanceof Error ? err.message : String(err);
        setState({ kind: 'error', code: ERROR_CODES.SERVER, message });
      }
    }
  }, [client, page, pageSize, keyword, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (state.kind !== 'ready') return 1;
    return Math.max(1, Math.ceil(state.data.total / Math.max(1, state.data.pageSize)));
  }, [state]);

  return (
    <div className="tnet-page tnet-settlement-source" data-testid="settlement-source-page">
      <ProtoPage
        eyebrow="FIN-13 / 分批结算来源查看"
        title="分批结算来源查看"
        hint={
          <>
            每笔结算都能追到来源：批次号 + 来源类型 + 来源引用。<strong>来源断了，这笔钱就没法对账</strong>——
            对不上时只能靠猜，猜错就是错账。
          </>
        }
        tabs={[
          { label: '分批结算来源（本步骤）', path: '/page/settlement-source', current: true },
          { label: '业务费用结算', path: '/page/sales-fee-settlement' },
          { label: '发票与结算单核对', path: '/page/invoice-match' },
          { label: '应付款导入', path: '/page/payable-import' },
        ]}
        steps={[
          { title: '发货通知', owner: '销售' },
          { title: '装车出库', owner: '仓库' },
          { title: '运费交接', owner: '物流' },
          { title: '对账开票', owner: '财务' },
          { title: '收付款', owner: '财务', state: 'current' },
        ]}
        status={
          state.kind === 'ready' ? (
            <ProtoStatus
              items={[
                { label: '结算批次', value: `${state.data.total} 条` },
                {
                  label: '待结算',
                  value: `${state.data.items.filter((i) => i.status === 'PENDING').length} 条`,
                  tone: 'amber',
                },
                {
                  label: '已结算',
                  value: `${state.data.items.filter((i) => i.status === 'SETTLED').length} 条`,
                  tone: 'green',
                },
              ]}
            />
          ) : null
        }
      >
        <div className="toolbar" aria-label="筛选条件">
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="批次号 / 来源引用"
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          状态
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">全部</option>
            <option value="PENDING">待结算</option>
            <option value="SETTLED">已结算</option>
            <option value="FAILED">失败</option>
          </select>
        </label>
        <button type="button" onClick={() => void load()}>
          刷新
        </button>
        </div>

      {state.kind === 'loading' && <div>加载中…</div>}

      {state.kind === 'error' && (
        <div className="notice" role="alert" data-testid="settlement-source-error">
          <span>[{state.code}] {state.message}</span>
        </div>
      )}

      {state.kind === 'ready' && (
        <>
        <ProtoSection
          title="结算来源明细"
          meta={`共 ${state.data.total} 条`}
          lead="「来源引用」指向具体单据（发货单 / 采购单 / 委外单）。这一列为空说明结算是手工挂的，对账时找不到依据。"
        >
          <div className="table-scroll">
          <table className="tnet-table" data-testid="settlement-source-table">
            <thead>
              <tr>
                <th>批次号</th>
                <th>来源类型</th>
                <th>来源引用</th>
                <th>金额</th>
                <th>币种</th>
                <th>结算时间（现有数据没有）</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {state.data.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="tnet-table__empty">
                    暂无数据
                  </td>
                </tr>
              ) : (
                state.data.items.map((row) => (
                  <tr key={row.id} data-testid={`settlement-source-row-${row.id}`}>
                    <td>{row.batchNo || '来源缺失'}</td>
                    <td>{row.sourceType || '来源缺失'}</td>
                    <td>{row.sourceRef || '来源缺失'}</td>
                    <td>{row.amount.toFixed(2)}</td>
                    <td>{row.currency}</td>
                    <td>{row.settledAt || '来源缺失'}</td>
                    <td>{row.status || '来源缺失'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>

          <footer className="tnet-page__pager">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              上一页
            </button>
            <span data-testid="settlement-source-pager">
              第 {state.data.page} / {totalPages} 页，共 {state.data.total} 条
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              下一页
            </button>
          </footer>
        </ProtoSection>
        </>
      )}

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>来源引用必须可追。</strong> 每笔结算都要指回一张单据。指向不明时先别结算，查清再挂——挂了就进了财务账，改要冲销。
          </p>
          <p>
            <strong>分批结算是常态。</strong> 一张发票对应多个批次、一个批次分多次结算都正常。凑成一笔记反而会丢掉「哪批欠着」的信息。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SettlementSourcePageView;
