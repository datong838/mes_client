import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * 作业令汇总（按老库报工明细聚合）
 *
 * 数据口径（2026-12-03 对齐真服务，之前这页读的是服务端不存在的字段）：
 *   服务端 GET /api/tnet/page/workOrderSummary 由 legacy.full.produceFinishDetails
 *   按 sourceDjbh（作业令）分组，只给三样可证的数：
 *     workOrderNo 作业令号 / outputKg 完工产量(kg) / recordCount 报工行数
 *   老库这批报工明细里没有「产品编码、产品名称、计划数量、计划起止、状态」，
 *   所以页面不再显示这些列——宁可少列，不拿空值或推导值充数。
 */

export interface WorkOrderSummaryRow {
  id: string;
  workOrderNo: string;
  outputKg: number;
  recordCount: number;
}

export interface WorkOrderSummaryQuery {
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface WorkOrderSummaryPage {
  items: WorkOrderSummaryRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface HttpClientLike {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
}

export const WORK_ORDER_SUMMARY_API = '/api/tnet/page/workOrderSummary';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  value?: WorkOrderSummaryQuery;
}

export function validateQuery(input: Partial<WorkOrderSummaryQuery>): ValidationResult {
  const errors: string[] = [];
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  const keyword = (input.keyword ?? '').trim();

  if (!Number.isInteger(page) || page < 1) {
    errors.push('E_INVALID_PAGE: page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    errors.push('E_INVALID_PAGE_SIZE: pageSize 必须为 1..200 的整数');
  }
  if (keyword.length > 64) {
    errors.push('E_INVALID_KEYWORD: 关键字长度不得超过 64');
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, errors: [], value: { keyword, page, pageSize } };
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
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const validated = validateQuery({ keyword, page, pageSize });
    if (!validated.ok || !validated.value) {
      setFormError(validated.errors.join('; '));
      return;
    }
    setFormError(null);
    setState({ kind: 'loading' });
    try {
      const data = await client.get<WorkOrderSummaryPage>(WORK_ORDER_SUMMARY_API, {
        keyword: validated.value.keyword,
        page: validated.value.page,
        pageSize: validated.value.pageSize,
      });
      setState({ kind: 'ready', data });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'E_LOAD_FAILED: 作业令汇总加载失败';
      setState({ kind: 'error', message });
    }
  }, [client, keyword, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = state.kind === 'ready' ? state.data.items ?? [] : [];
  const total = state.kind === 'ready' ? state.data.total ?? 0 : 0;
  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div className="page-work-order-summary" data-testid="page-work-order-summary">
      <header className="page-header">
        <h1>作业令汇总</h1>
        <p className="page-desc">按报工明细聚合的作业令完工产量。</p>
      </header>

      <section className="filter-bar" aria-label="筛选条件">
        <label>
          作业令号
          <input
            type="text"
            value={keyword}
            maxLength={64}
            placeholder="输入作业令号，如 2026071018"
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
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
            <th className="number">完工产量(kg)</th>
            <th className="number">报工条数</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && state.kind === 'ready' ? (
            <tr>
              <td colSpan={3} className="empty">
                暂无数据
              </td>
            </tr>
          ) : null}
          {rows.map((row) => (
            <tr key={row.id || row.workOrderNo} data-testid={`row-${row.workOrderNo}`}>
              <td>{row.workOrderNo}</td>
              <td className="number">
                {Number(row.outputKg ?? 0).toLocaleString('zh-CN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </td>
              <td className="number">{row.recordCount ?? 0}</td>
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
