import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type WorkOrderStatus = 'draft' | 'released' | 'in_progress' | 'completed' | 'cancelled';

export interface WorkOrderSummaryRow {
  workOrderNo: string;
  productCode: string;
  productName: string;
  plannedQty: number;
  completedQty: number;
  status: WorkOrderStatus;
  plannedStartAt: string;
  plannedEndAt: string;
}

export interface WorkOrderSummaryQuery {
  keyword?: string;
  status?: WorkOrderStatus | 'all';
  page: number;
  pageSize: number;
}

export interface WorkOrderSummaryPage {
  rows: WorkOrderSummaryRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface HttpClientLike {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
}

export const WORK_ORDER_SUMMARY_API = '/api/tnet/page/workOrderSummary';

export const STATUS_LABELS: Record<WorkOrderStatus, string> = {
  draft: '草稿',
  released: '已下达',
  in_progress: '生产中',
  completed: '已完工',
  cancelled: '已取消',
};

export const STATUS_OPTIONS: Array<{ value: WorkOrderStatus | 'all'; label: string }> = [
  { value: 'all', label: '全部状态' },
  { value: 'draft', label: STATUS_LABELS.draft },
  { value: 'released', label: STATUS_LABELS.released },
  { value: 'in_progress', label: STATUS_LABELS.in_progress },
  { value: 'completed', label: STATUS_LABELS.completed },
  { value: 'cancelled', label: STATUS_LABELS.cancelled },
];

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  value?: WorkOrderSummaryQuery;
}

export function validateQuery(input: Partial<WorkOrderSummaryQuery>): ValidationResult {
  const errors: string[] = [];
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  const status = input.status ?? 'all';
  const keyword = (input.keyword ?? '').trim();

  if (!Number.isInteger(page) || page < 1) {
    errors.push('E_INVALID_PAGE: page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    errors.push('E_INVALID_PAGE_SIZE: pageSize 必须为 1..200 的整数');
  }
  if (!STATUS_OPTIONS.some((o) => o.value === status)) {
    errors.push('E_INVALID_STATUS: 非法的作业令状态');
  }
  if (keyword.length > 64) {
    errors.push('E_INVALID_KEYWORD: 关键字长度不得超过 64');
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    errors: [],
    value: { keyword, status, page, pageSize },
  };
}

export function completionRate(row: WorkOrderSummaryRow): number {
  if (row.plannedQty <= 0) return 0;
  const rate = (row.completedQty / row.plannedQty) * 100;
  return Math.max(0, Math.min(100, Math.round(rate)));
}

export interface WorkOrderSummaryProps {
  client: HttpClientLike;
}

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; data: WorkOrderSummaryPage };

export function WorkOrderSummaryPage(props: WorkOrderSummaryProps): JSX.Element {
  const { client } = props;
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<WorkOrderStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const validated = validateQuery({ keyword, status, page, pageSize });
    if (!validated.ok || !validated.value) {
      setFormError(validated.errors.join('; '));
      return;
    }
    setFormError(null);
    setState({ kind: 'loading' });
    try {
      const data = await client.get<WorkOrderSummaryPage>(WORK_ORDER_SUMMARY_API, {
        keyword: validated.value.keyword,
        status: validated.value.status,
        page: validated.value.page,
        pageSize: validated.value.pageSize,
      });
      setState({ kind: 'ready', data });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'E_LOAD_FAILED: 作业令汇总加载失败';
      setState({ kind: 'error', message });
    }
  }, [client, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = state.kind === 'ready' ? state.data.rows : [];
  const total = state.kind === 'ready' ? state.data.total : 0;
  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div className="page-work-order-summary" data-testid="page-work-order-summary">
      <header className="page-header">
        <h1>作业令汇总</h1>
      </header>

      <section className="filter-bar" aria-label="筛选条件">
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            maxLength={64}
            placeholder="作业令号 / 产品编码 / 产品名称"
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
              setStatus(e.target.value as WorkOrderStatus | 'all');
              setPage(1);
            }}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => void load()}>
          查询
        </button>
      </section>

      {formError ? (
        <div className="form-error" role="alert">
          {formError}
        </div>
      ) : null}

      {state.kind === 'loading' ? <div className="loading">加载中…</div> : null}
      {state.kind === 'error' ? (
        <div className="load-error" role="alert">
          {state.message}
        </div>
      ) : null}

      <table className="summary-table">
        <thead>
          <tr>
            <th>作业令号</th>
            <th>产品编码</th>
            <th>产品名称</th>
            <th>计划数量</th>
            <th>完工数量</th>
            <th>完工率</th>
            <th>状态</th>
            <th>计划开始</th>
            <th>计划结束</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && state.kind === 'ready' ? (
            <tr>
              <td colSpan={9} className="empty">
                暂无数据
              </td>
            </tr>
          ) : null}
          {rows.map((row) => (
            <tr key={row.workOrderNo} data-testid={`row-${row.workOrderNo}`}>
              <td>{row.workOrderNo}</td>
              <td>{row.productCode}</td>
              <td>{row.productName}</td>
              <td>{row.plannedQty}</td>
              <td>{row.completedQty}</td>
              <td>{completionRate(row)}%</td>
              <td>{STATUS_LABELS[row.status]}</td>
              <td>{row.plannedStartAt}</td>
              <td>{row.plannedEndAt}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer className="pager">
        <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default WorkOrderSummaryPage;
