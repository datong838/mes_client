import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export interface SalesFeeSettlementRow {
  id: string;
  settlementNo: string;
  customerName: string;
  feeType: string;
  amount: number;
  currency: string;
  status: 'draft' | 'pending' | 'settled' | 'rejected';
  acceptanceProvenanceId: string | null;
  createdAt: string;
}

export interface SalesFeeSettlementQuery {
  keyword?: string;
  status?: SalesFeeSettlementRow['status'] | 'all';
  page: number;
  pageSize: number;
}

export interface SalesFeeSettlementPage {
  items: SalesFeeSettlementRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TypedHttpClient {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
}

/** 基于 fetch 的默认 http 适配（页面被路由挂载时不会传实现） */
const fetchHttpClient: TypedHttpClient = {
  async get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params ?? {})) {
      if (v !== undefined && v !== null) qs.set(k, String(v));
    }
    const full = qs.toString() === '' ? url : `${url}?${qs.toString()}`;
    const res = await fetch(full, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  },
  async post<T>(url: string, body?: unknown): Promise<T> {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body ?? {}),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  },
};

export interface SalesFeeSettlementApi {
  list(query: SalesFeeSettlementQuery): Promise<SalesFeeSettlementPage>;
  settle(id: string, idempotencyKey: string): Promise<SalesFeeSettlementRow>;
}

export const SALES_FEE_SETTLEMENT_ENDPOINTS = {
  list: '/api/tnet/page/salesFeeSettlement/list',
  settle: '/api/tnet/page/salesFeeSettlement/settle',
} as const;

export function createSalesFeeSettlementApi(http: TypedHttpClient): SalesFeeSettlementApi {
  return {
    async list(query: SalesFeeSettlementQuery): Promise<SalesFeeSettlementPage> {
      const res = await http.get<SalesFeeSettlementPage>(SALES_FEE_SETTLEMENT_ENDPOINTS.list, {
        keyword: query.keyword ?? '',
        status: query.status ?? 'all',
        page: query.page,
        pageSize: query.pageSize,
      });
      return normalizePage(res, query);
    },
    async settle(id: string, idempotencyKey: string): Promise<SalesFeeSettlementRow> {
      const res = await http.post<SalesFeeSettlementRow>(SALES_FEE_SETTLEMENT_ENDPOINTS.settle, {
        id,
        idempotencyKey,
      });
      return res;
    },
  };
}

function normalizePage(
  res: SalesFeeSettlementPage | null | undefined,
  query: SalesFeeSettlementQuery,
): SalesFeeSettlementPage {
  if (!res || !Array.isArray(res.items)) {
    return { items: [], total: 0, page: query.page, pageSize: query.pageSize };
  }
  return {
    items: res.items,
    total: typeof res.total === 'number' ? res.total : res.items.length,
    page: typeof res.page === 'number' ? res.page : query.page,
    pageSize: typeof res.pageSize === 'number' ? res.pageSize : query.pageSize,
  };
}

export interface ValidationResult {
  ok: boolean;
  code?: 'INVALID_PAGE' | 'INVALID_PAGE_SIZE' | 'INVALID_KEYWORD' | 'INVALID_STATUS';
  message?: string;
}

const VALID_STATUSES: ReadonlyArray<SalesFeeSettlementRow['status'] | 'all'> = [
  'all',
  'draft',
  'pending',
  'settled',
  'rejected',
];

export function validateQuery(query: SalesFeeSettlementQuery): ValidationResult {
  if (!Number.isInteger(query.page) || query.page < 1) {
    return { ok: false, code: 'INVALID_PAGE', message: 'page 必须为 >=1 的整数' };
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    return { ok: false, code: 'INVALID_PAGE_SIZE', message: 'pageSize 必须为 1..200 的整数' };
  }
  if (query.keyword !== undefined && query.keyword.length > 100) {
    return { ok: false, code: 'INVALID_KEYWORD', message: 'keyword 长度不得超过 100' };
  }
  if (query.status !== undefined && !VALID_STATUSES.includes(query.status)) {
    return { ok: false, code: 'INVALID_STATUS', message: 'status 非法' };
  }
  return { ok: true };
}

export function validateSettle(id: string, idempotencyKey: string): ValidationResult {
  if (!id || typeof id !== 'string' || id.trim().length === 0) {
    return { ok: false, code: 'INVALID_KEYWORD', message: 'id 不能为空' };
  }
  if (!idempotencyKey || typeof idempotencyKey !== 'string' || idempotencyKey.trim().length === 0) {
    return { ok: false, code: 'INVALID_KEYWORD', message: 'idempotencyKey 不能为空' };
  }
  return { ok: true };
}

export function formatAmount(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency || 'CNY'} ${safe.toFixed(2)}`;
}

export interface SalesFeeSettlementPageProps {
  /** 路由挂载时塞进来的是通用 client（没有 list 方法），缺省走内置 fetch 实现 */
  api?: SalesFeeSettlementApi;
  initialPageSize?: number;
}

/** 路由注入的 api 缺少 list 方法时的回退实现（模块级常量：引用稳定，避免 load 依赖变化引发死循环） */
const FALLBACK_API: SalesFeeSettlementApi = createSalesFeeSettlementApi(fetchHttpClient);

export function SalesFeeSettlementPage(props: SalesFeeSettlementPageProps): JSX.Element {
  const { initialPageSize = 20 } = props;
  const api: SalesFeeSettlementApi =
    typeof (props.api as { list?: unknown } | undefined)?.list === 'function'
      ? (props.api as SalesFeeSettlementApi)
      : FALLBACK_API;
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<SalesFeeSettlementRow['status'] | 'all'>('all');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(initialPageSize);
  const [data, setData] = useState<SalesFeeSettlementPage>({
    items: [],
    total: 0,
    page: 1,
    pageSize: initialPageSize,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settlingId, setSettlingId] = useState<string | null>(null);

  const query = useMemo<SalesFeeSettlementQuery>(
    () => ({ keyword, status, page, pageSize }),
    [keyword, status, page, pageSize],
  );

  const load = useCallback(async () => {
    const check = validateQuery(query);
    if (!check.ok) {
      setError(check.message ?? '参数非法');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.list(query);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [api, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSettle = useCallback(
    async (row: SalesFeeSettlementRow) => {
      const idempotencyKey = `settle:${row.id}:${row.settlementNo}`;
      const check = validateSettle(row.id, idempotencyKey);
      if (!check.ok) {
        setError(check.message ?? '参数非法');
        return;
      }
      setSettlingId(row.id);
      setError(null);
      try {
        const updated = await api.settle(row.id, idempotencyKey);
        setData((prev) => ({
          ...prev,
          items: prev.items.map((it) => (it.id === updated.id ? updated : it)),
        }));
      } catch (e) {
        setError(e instanceof Error ? e.message : '结算失败');
      } finally {
        setSettlingId(null);
      }
    },
    [api],
  );

  const totalPages = Math.max(1, Math.ceil(data.total / Math.max(1, data.pageSize)));

  return (
    <div className="sales-fee-settlement-page" data-testid="sales-fee-settlement-page">

      <ProtoPage
        eyebrow="FIN-12 / 业务费用结算"
        title="业务费用结算"
        hint={
          <>
            销售侧的费用（运费、装卸、返利）按结算单结算。<strong>结算不等于收款</strong>——这一页把费用挂到客户账上，
            钱什么时候回来要看收付款。
          </>
        }
        tabs={[
          { label: '业务费用结算（本步骤）', path: '/page/sales-fee-settlement', current: true },
          { label: '分批结算来源', path: '/page/settlement-source' },
          { label: '客户结算与授信', path: '/finance/customer-credit' },
          { label: '资金收付任务', path: '/finance/task-route' },
        ]}
        steps={[
          { title: '发货通知', owner: '销售' },
          { title: '装车出库', owner: '仓库' },
          { title: '运费交接', owner: '物流' },
          { title: '对账开票', owner: '财务', state: 'current' },
          { title: '收付款', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '结算单', value: `${data.total} 张` },
              {
                label: '待结算',
                value: `${data.items.filter((i) => i.status === 'pending').length} 张`,
                tone: 'amber',
              },
              {
                label: '已结算',
                value: `${data.items.filter((i) => i.status === 'settled').length} 张`,
                tone: 'green',
              },
            ]}
          />
        }
      >
        <div className="toolbar" data-testid="filters">
        <input
          aria-label="关键字"
          placeholder="结算单号 / 客户名称"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as SalesFeeSettlementRow['status'] | 'all');
            setPage(1);
          }}
        >
          <option value="all">全部</option>
          <option value="draft">草稿</option>
          <option value="pending">待结算</option>
          <option value="settled">已结算</option>
          <option value="rejected">已驳回</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
        </div>

      {error ? (
        <div className="notice" role="alert" data-testid="error">
          <span>{error}</span>
        </div>
      ) : null}

        <ProtoSection
          title="费用结算单"
          meta={`共 ${data.total} 张`}
          lead="已结算的不能再结算——重复点会被拦。要调整已结算的单，得走冲销，不能直接改金额。"
        >
          <div className="table-scroll">
      <table className="settlement-table" data-testid="settlement-table">
        <thead>
          <tr>
            <th>结算单号</th>
            <th>客户</th>
            <th>费用类型</th>
            <th>金额</th>
            <th>状态</th>
            <th>创建时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {data.items.length === 0 ? (
            <tr>
              <td colSpan={7} className="empty">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          ) : (
            data.items.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>{row.settlementNo}</td>
                <td>{row.customerName}</td>
                <td>{row.feeType}</td>
                <td>{formatAmount(row.amount, row.currency)}</td>
                <td>{statusLabel(row.status)}</td>
                <td>{row.createdAt}</td>
                <td>
                  <button
                    type="button"
                    disabled={row.status === 'settled' || settlingId === row.id}
                    onClick={() => void handleSettle(row)}
                  >
                    {settlingId === row.id ? '结算中…' : '结算'}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
          </div>

      <footer className="pager" data-testid="pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
          上一页
        </button>
        <span>
          第 {data.page} / {totalPages} 页，共 {data.total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>结算是挂账，不是收款。</strong> 结算后客户欠我们这笔钱，钱还没到。把它当收入已实现，会让现金流判断失真。
          </p>
          <p>
            <strong>已结算不能直接改。</strong> 要修正必须冲销后重开。直接改金额会让历史对账永远对不平，而且查不出谁改的。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SalesFeeSettlementPage;
