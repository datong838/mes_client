import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface ExpenseApplication {
  id: string;
  applicant: string;
  department: string;
  category: string;
  amount: number;
  currency: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  remark?: string;
}

export interface ExpensePreviewApi {
  listExpenseApplications(params: {
    page: number;
    pageSize: number;
    keyword?: string;
  }): Promise<{ items: ExpenseApplication[]; total: number }>;
}

export interface ExpensePreviewProps {
  api: ExpensePreviewApi;
  pageSize?: number;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; items: ExpenseApplication[]; total: number };

export const ERROR_CODES = {
  INVALID_PAGE: 'E_INVALID_PAGE',
  INVALID_PAGE_SIZE: 'E_INVALID_PAGE_SIZE',
  INVALID_KEYWORD: 'E_INVALID_KEYWORD',
  FETCH_FAILED: 'E_FETCH_FAILED',
} as const;

export interface ValidationResult {
  ok: boolean;
  code?: string;
  message?: string;
}

export function validateQuery(input: {
  page: number;
  pageSize: number;
  keyword?: string;
}): ValidationResult {
  if (!Number.isInteger(input.page) || input.page < 1) {
    return { ok: false, code: ERROR_CODES.INVALID_PAGE, message: '页码必须为大于等于 1 的整数' };
  }
  if (!Number.isInteger(input.pageSize) || input.pageSize < 1 || input.pageSize > 200) {
    return {
      ok: false,
      code: ERROR_CODES.INVALID_PAGE_SIZE,
      message: '每页条数必须为 1-200 的整数',
    };
  }
  if (input.keyword !== undefined && input.keyword.length > 100) {
    return { ok: false, code: ERROR_CODES.INVALID_KEYWORD, message: '关键字长度不能超过 100' };
  }
  return { ok: true };
}

export function formatAmount(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency} ${safe.toFixed(2)}`;
}

export function statusLabel(status: ExpenseApplication['status']): string {
  switch (status) {
    case 'pending':
      return '待审批';
    case 'approved':
      return '已通过';
    case 'rejected':
      return '已驳回';
    default:
      return '未知';
  }
}

export function ExpensePreview(props: ExpensePreviewProps): JSX.Element {
  const { api, pageSize = 20 } = props;
  const [page, setPage] = useState<number>(1);
  const [keyword, setKeyword] = useState<string>('');
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [requestSeq, setRequestSeq] = useState<number>(0);

  const load = useCallback(
    async (targetPage: number, targetKeyword: string): Promise<void> => {
      const validation = validateQuery({
        page: targetPage,
        pageSize,
        keyword: targetKeyword,
      });
      if (!validation.ok) {
        setState({
          kind: 'error',
          code: validation.code ?? ERROR_CODES.FETCH_FAILED,
          message: validation.message ?? '参数非法',
        });
        return;
      }
      setState({ kind: 'loading' });
      try {
        const result = await api.listExpenseApplications({
          page: targetPage,
          pageSize,
          keyword: targetKeyword.trim() === '' ? undefined : targetKeyword.trim(),
        });
        setState({ kind: 'ready', items: result.items, total: result.total });
      } catch (err) {
        const message = err instanceof Error ? err.message : '加载费用申请失败';
        setState({ kind: 'error', code: ERROR_CODES.FETCH_FAILED, message });
      }
    },
    [api, pageSize],
  );

  useEffect(() => {
    void load(page, keyword);
  }, [load, page, keyword, requestSeq]);

  const totalPages = useMemo(() => {
    if (state.kind !== 'ready') {
      return 1;
    }
    return Math.max(1, Math.ceil(state.total / pageSize));
  }, [state, pageSize]);

  const handleSearch = useCallback(
    (event: React.FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      setPage(1);
      setRequestSeq((seq) => seq + 1);
    },
    [],
  );

  const handlePrev = useCallback((): void => {
    setPage((current) => (current > 1 ? current - 1 : current));
  }, []);

  const handleNext = useCallback((): void => {
    setPage((current) => (current < totalPages ? current + 1 : current));
  }, [totalPages]);

  return (
    <div className="expense-preview" data-testid="expense-preview">
      <header className="expense-preview__header">
        <h1>费用申请对照</h1>
        <form className="expense-preview__search" onSubmit={handleSearch}>
          <input
            type="text"
            aria-label="关键字"
            placeholder="申请人 / 部门 / 类别"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
          <button type="submit">查询</button>
        </form>
      </header>

      {state.kind === 'loading' && (
        <div className="expense-preview__loading" data-testid="expense-preview-loading">
          加载中…
        </div>
      )}

      {state.kind === 'error' && (
        <div className="expense-preview__error" data-testid="expense-preview-error">
          <span>{state.code}</span>
          <span>{state.message}</span>
        </div>
      )}

      {state.kind === 'ready' && (
        <>
          <table className="expense-preview__table">
            <thead>
              <tr>
                <th>申请人</th>
                <th>部门</th>
                <th>类别</th>
                <th>金额</th>
                <th>提交时间</th>
                <th>状态</th>
                <th>备注</th>
              </tr>
            </thead>
            <tbody>
              {state.items.length === 0 && (
                <tr>
                  <td colSpan={7} data-testid="expense-preview-empty">
                    暂无费用申请
                  </td>
                </tr>
              )}
              {state.items.map((item) => (
                <tr key={item.id} data-testid={`expense-row-${item.id}`}>
                  <td>{item.applicant}</td>
                  <td>{item.department}</td>
                  <td>{item.category}</td>
                  <td>{formatAmount(item.amount, item.currency)}</td>
                  <td>{item.submittedAt}</td>
                  <td>{statusLabel(item.status)}</td>
                  <td>{item.remark ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <footer className="expense-preview__pager">
            <button type="button" onClick={handlePrev} disabled={page <= 1}>
              上一页
            </button>
            <span data-testid="expense-preview-page">
              第 {page} / {totalPages} 页，共 {state.total} 条
            </span>
            <button type="button" onClick={handleNext} disabled={page >= totalPages}>
              下一页
            </button>
          </footer>
        </>
      )}
    </div>
  );
}

export default ExpensePreview;
