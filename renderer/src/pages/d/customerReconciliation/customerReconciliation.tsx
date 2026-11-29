import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-customerReconciliation
 * 客户对账单核对页面（模块 TNET / 域 page）。
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面职责：
 *  - 拉取客户对账单明细（分页）
 *  - 支持按客户 / 状态 / 日期区间筛选
 *  - 勾选明细行执行「核对确认」，带幂等键防重复提交
 *  - 展示汇总（应收 / 已核 / 差异）
 */

// ---------------------------------------------------------------------------
// 类型定义（与后端 TNET 域 page.customerReconciliation 接口对齐）
// ---------------------------------------------------------------------------

export type ReconciliationStatus = 'pending' | 'matched' | 'mismatched';

export interface ReconciliationRow {
  id: string;
  customerId: string;
  customerName: string;
  billNo: string;
  billDate: string;
  amount: number;
  receivedAmount: number;
  diffAmount: number;
  status: ReconciliationStatus;
}

export interface ReconciliationQuery {
  customerId?: string;
  status?: ReconciliationStatus;
  dateFrom?: string;
  dateTo?: string;
  page: number;
  pageSize: number;
}

export interface ReconciliationSummary {
  totalAmount: number;
  matchedAmount: number;
  diffAmount: number;
  totalCount: number;
}

export interface ReconciliationPage {
  rows: ReconciliationRow[];
  total: number;
  summary: ReconciliationSummary;
}

export interface ConfirmPayload {
  ids: string[];
  idempotencyKey: string;
}

export interface ConfirmResult {
  confirmed: number;
  skipped: number;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 注入实现）。 */
export interface ApiClient {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ERR_INVALID_QUERY = 'E_INVALID_QUERY';
export const ERR_EMPTY_SELECTION = 'E_EMPTY_SELECTION';
export const ERR_DUPLICATE_SUBMIT = 'E_DUPLICATE_SUBMIT';
export const ERR_API_FAILED = 'E_API_FAILED';

export class ReconciliationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ReconciliationError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

export function validateQuery(input: Partial<ReconciliationQuery>): ReconciliationQuery {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new ReconciliationError(ERR_INVALID_QUERY, 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ReconciliationError(ERR_INVALID_QUERY, 'pageSize 必须为 1..200 的整数');
  }
  if (input.status && !['pending', 'matched', 'mismatched'].includes(input.status)) {
    throw new ReconciliationError(ERR_INVALID_QUERY, 'status 非法');
  }
  if (input.dateFrom && input.dateTo && input.dateFrom > input.dateTo) {
    throw new ReconciliationError(ERR_INVALID_QUERY, 'dateFrom 不能晚于 dateTo');
  }
  const q: ReconciliationQuery = { page, pageSize };
  if (input.customerId) q.customerId = input.customerId;
  if (input.status) q.status = input.status;
  if (input.dateFrom) q.dateFrom = input.dateFrom;
  if (input.dateTo) q.dateTo = input.dateTo;
  return q;
}

export function validateConfirm(input: ConfirmPayload): ConfirmPayload {
  if (!Array.isArray(input.ids) || input.ids.length === 0) {
    throw new ReconciliationError(ERR_EMPTY_SELECTION, '请至少选择一条对账明细');
  }
  if (input.ids.some((id) => typeof id !== 'string' || id.trim() === '')) {
    throw new ReconciliationError(ERR_EMPTY_SELECTION, '明细 id 非法');
  }
  if (typeof input.idempotencyKey !== 'string' || input.idempotencyKey.trim() === '') {
    throw new ReconciliationError(ERR_DUPLICATE_SUBMIT, '缺少幂等键');
  }
  return { ids: [...new Set(input.ids)], idempotencyKey: input.idempotencyKey };
}

// ---------------------------------------------------------------------------
// Service / Repo（接真 API）
// ---------------------------------------------------------------------------

export class ReconciliationService {
  constructor(private readonly api: ApiClient) {}

  async fetchPage(input: Partial<ReconciliationQuery>): Promise<ReconciliationPage> {
    const query = validateQuery(input);
    try {
      const res = await this.api.get<ReconciliationPage>('/tnet/page/customerReconciliation', {
        ...query,
      });
      if (!res || !Array.isArray(res.rows)) {
        throw new ReconciliationError(ERR_API_FAILED, '接口返回结构非法');
      }
      return res;
    } catch (err) {
      if (err instanceof ReconciliationError) throw err;
      throw new ReconciliationError(ERR_API_FAILED, (err as Error).message || '请求失败');
    }
  }

  async confirm(input: ConfirmPayload): Promise<ConfirmResult> {
    const payload = validateConfirm(input);
    try {
      return await this.api.post<ConfirmResult>(
        '/tnet/page/customerReconciliation/confirm',
        payload,
      );
    } catch (err) {
      if (err instanceof ReconciliationError) throw err;
      throw new ReconciliationError(ERR_API_FAILED, (err as Error).message || '提交失败');
    }
  }
}

// ---------------------------------------------------------------------------
// 幂等键生成
// ---------------------------------------------------------------------------

export function makeIdempotencyKey(ids: string[], now: number = Date.now()): string {
  const sorted = [...ids].sort().join(',');
  let hash = 0;
  for (let i = 0; i < sorted.length; i += 1) {
    hash = (hash * 31 + sorted.charCodeAt(i)) | 0;
  }
  return `recon-${now}-${(hash >>> 0).toString(36)}`;
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface CustomerReconciliationProps {
  api: ApiClient;
}

const STATUS_LABEL: Record<ReconciliationStatus, string> = {
  pending: '待核对',
  matched: '已核对',
  mismatched: '有差异',
};

function fmtMoney(n: number): string {
  return n.toFixed(2);
}

export function CustomerReconciliation(props: CustomerReconciliationProps): JSX.Element {
  const service = useMemo(() => new ReconciliationService(props.api), [props.api]);

  const [customerId, setCustomerId] = useState('');
  const [status, setStatus] = useState<ReconciliationStatus | ''>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [data, setData] = useState<ReconciliationPage | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query: Partial<ReconciliationQuery> = { page, pageSize };
      if (customerId.trim()) query.customerId = customerId.trim();
      if (status) query.status = status;
      if (dateFrom) query.dateFrom = dateFrom;
      if (dateTo) query.dateTo = dateTo;
      const res = await service.fetchPage(query);
      setData(res);
      setSelected(new Set());
    } catch (err) {
      setError((err as ReconciliationError).message || '加载失败');
    } finally {
      setLoading(false);
    }
  }, [service, page, customerId, status, dateFrom, dateTo]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleRow = (id: string): void => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = (): void => {
    if (!data) return;
    setSelected((prev) => {
      if (prev.size === data.rows.length) return new Set();
      return new Set(data.rows.map((r) => r.id));
    });
  };

  const onConfirm = async (): Promise<void> => {
    if (submitting) return;
    setError(null);
    setNotice(null);
    const ids = [...selected];
    try {
      const payload = validateConfirm({ ids, idempotencyKey: makeIdempotencyKey(ids) });
      setSubmitting(true);
      const res = await service.confirm(payload);
      setNotice(`核对完成：成功 ${res.confirmed} 条，跳过 ${res.skipped} 条`);
      await load();
    } catch (err) {
      setError((err as ReconciliationError).message || '提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const summary = data?.summary;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;

  return (
    <div className="page-customer-reconciliation" data-testid="page-customer-reconciliation">
      <header className="page-header">
        <h1>客户对账单核对</h1>
      </header>

      <section className="filters" data-testid="filters">
        <label>
          客户ID
          <input
            data-testid="filter-customer"
            value={customerId}
            onChange={(e) => {
              setCustomerId(e.target.value);
              setPage(1);
            }}
            placeholder="输入客户ID"
          />
        </label>
        <label>
          状态
          <select
            data-testid="filter-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ReconciliationStatus | '');
              setPage(1);
            }}
          >
            <option value="">全部</option>
            <option value="pending">待核对</option>
            <option value="matched">已核对</option>
            <option value="mismatched">有差异</option>
          </select>
        </label>
        <label>
          起始日期
          <input
            type="date"
            data-testid="filter-date-from"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          结束日期
          <input
            type="date"
            data-testid="filter-date-to"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <button type="button" data-testid="btn-refresh" onClick={() => void load()} disabled={loading}>
          刷新
        </button>
      </section>

      {summary && (
        <section className="summary" data-testid="summary">
          <span>应收合计：{fmtMoney(summary.totalAmount)}</span>
          <span>已核合计：{fmtMoney(summary.matchedAmount)}</span>
          <span>差异合计：{fmtMoney(summary.diffAmount)}</span>
          <span>共 {summary.totalCount} 条</span>
        </section>
      )}

      {error && (
        <div className="error" role="alert" data-testid="error">
          {error}
        </div>
      )}
      {notice && (
        <div className="notice" data-testid="notice">
          {notice}
        </div>
      )}

      <table className="recon-table" data-testid="recon-table">
        <thead>
          <tr>
            <th>
              <input
                type="checkbox"
                data-testid="check-all"
                checked={!!data && data.rows.length > 0 && selected.size === data.rows.length}
                onChange={toggleAll}
              />
            </th>
            <th>客户</th>
            <th>账单号</th>
            <th>账单日期</th>
            <th>应收金额</th>
            <th>已收金额</th>
            <th>差异</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan={8} data-testid="loading">
                加载中…
              </td>
            </tr>
          )}
          {!loading && data && data.rows.length === 0 && (
            <tr>
              <td colSpan={8} data-testid="empty">
                暂无数据
              </td>
            </tr>
          )}
          {!loading &&
            data &&
            data.rows.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>
                  <input
                    type="checkbox"
                    data-testid={`check-${row.id}`}
                    checked={selected.has(row.id)}
                    onChange={() => toggleRow(row.id)}
                  />
                </td>
                <td>{row.customerName}</td>
                <td>{row.billNo}</td>
                <td>{row.billDate}</td>
                <td>{fmtMoney(row.amount)}</td>
                <td>{fmtMoney(row.receivedAmount)}</td>
                <td>{fmtMoney(row.diffAmount)}</td>
                <td>{STATUS_LABEL[row.status]}</td>
              </tr>
            ))}
        </tbody>
      </table>

      <footer className="pager" data-testid="pager">
        <button
          type="button"
          data-testid="btn-prev"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="page-info">
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          data-testid="btn-next"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
        <button
          type="button"
          data-testid="btn-confirm"
          disabled={selected.size === 0 || submitting}
          onClick={() => void onConfirm()}
        >
          {submitting ? '提交中…' : `核对确认(${selected.size})`}
        </button>
      </footer>
    </div>
  );
}

export default CustomerReconciliation;
