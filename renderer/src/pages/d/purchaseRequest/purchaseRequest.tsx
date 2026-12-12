import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface PurchaseRequestLine {
  id: string;
  materialCode: string;
  materialName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  remark?: string;
}

export interface PurchaseRequest {
  id: string;
  requestNo: string;
  title: string;
  applicant: string;
  department: string;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  lines: PurchaseRequestLine[];
}

export interface PurchaseRequestListResult {
  items: PurchaseRequest[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PurchaseRequestApi {
  list(params: { page: number; pageSize: number; keyword?: string }): Promise<PurchaseRequestListResult>;
  create(payload: { title: string; department: string; applicant: string; lines: PurchaseRequestLine[] }): Promise<PurchaseRequest>;
}

export interface PurchaseRequestPageProps {
  api: PurchaseRequestApi;
  pageSize?: number;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; data: PurchaseRequestListResult };

export const ERROR_CODES = {
  INVALID_PAGE: 'E_INVALID_PAGE',
  INVALID_PAGE_SIZE: 'E_INVALID_PAGE_SIZE',
  INVALID_KEYWORD: 'E_INVALID_KEYWORD',
  INVALID_TITLE: 'E_INVALID_TITLE',
  INVALID_DEPARTMENT: 'E_INVALID_DEPARTMENT',
  INVALID_APPLICANT: 'E_INVALID_APPLICANT',
  INVALID_LINES: 'E_INVALID_LINES',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  API_FAILURE: 'E_API_FAILURE',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class PurchaseRequestValidationError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'PurchaseRequestValidationError';
    this.code = code;
  }
}

export interface ListQueryInput {
  page: number;
  pageSize: number;
  keyword?: string;
}

export function validateListQuery(input: ListQueryInput): ListQueryInput {
  if (!Number.isInteger(input.page) || input.page < 1) {
    throw new PurchaseRequestValidationError(ERROR_CODES.INVALID_PAGE, 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(input.pageSize) || input.pageSize < 1 || input.pageSize > 200) {
    throw new PurchaseRequestValidationError(ERROR_CODES.INVALID_PAGE_SIZE, 'pageSize 必须为 1..200 的整数');
  }
  if (input.keyword !== undefined && typeof input.keyword !== 'string') {
    throw new PurchaseRequestValidationError(ERROR_CODES.INVALID_KEYWORD, 'keyword 必须为字符串');
  }
  const keyword = input.keyword?.trim();
  return keyword ? { page: input.page, pageSize: input.pageSize, keyword } : { page: input.page, pageSize: input.pageSize };
}

export interface CreateDraftInput {
  title: string;
  department: string;
  applicant: string;
  lines: PurchaseRequestLine[];
}

export function validateCreateDraft(input: CreateDraftInput): CreateDraftInput {
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  if (title.length < 2 || title.length > 120) {
    throw new PurchaseRequestValidationError(ERROR_CODES.INVALID_TITLE, 'title 长度必须为 2..120');
  }
  const department = typeof input.department === 'string' ? input.department.trim() : '';
  if (department.length < 1 || department.length > 60) {
    throw new PurchaseRequestValidationError(ERROR_CODES.INVALID_DEPARTMENT, 'department 长度必须为 1..60');
  }
  const applicant = typeof input.applicant === 'string' ? input.applicant.trim() : '';
  if (applicant.length < 1 || applicant.length > 60) {
    throw new PurchaseRequestValidationError(ERROR_CODES.INVALID_APPLICANT, 'applicant 长度必须为 1..60');
  }
  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    throw new PurchaseRequestValidationError(ERROR_CODES.INVALID_LINES, 'lines 至少需要一行');
  }
  const lines = input.lines.map((line, index) => {
    if (!line || typeof line.materialCode !== 'string' || line.materialCode.trim() === '') {
      throw new PurchaseRequestValidationError(ERROR_CODES.INVALID_LINES, `lines[${index}].materialCode 不能为空`);
    }
    if (typeof line.quantity !== 'number' || !Number.isFinite(line.quantity) || line.quantity <= 0) {
      throw new PurchaseRequestValidationError(ERROR_CODES.INVALID_LINES, `lines[${index}].quantity 必须为正数`);
    }
    if (typeof line.unitPrice !== 'number' || !Number.isFinite(line.unitPrice) || line.unitPrice < 0) {
      throw new PurchaseRequestValidationError(ERROR_CODES.INVALID_LINES, `lines[${index}].unitPrice 必须为非负数`);
    }
    return {
      id: line.id,
      materialCode: line.materialCode.trim(),
      materialName: typeof line.materialName === 'string' ? line.materialName.trim() : '',
      quantity: line.quantity,
      unit: typeof line.unit === 'string' && line.unit.trim() !== '' ? line.unit.trim() : 'PCS',
      unitPrice: line.unitPrice,
      remark: typeof line.remark === 'string' ? line.remark.trim() : undefined,
    };
  });
  return { title, department, applicant, lines };
}

export function createSubmitGuard(): { tryAcquire(key: string): boolean; release(key: string): void } {
  const inflight = new Set<string>();
  return {
    tryAcquire(key: string): boolean {
      if (inflight.has(key)) return false;
      inflight.add(key);
      return true;
    },
    release(key: string): void {
      inflight.delete(key);
    },
  };
}

export function buildDraftKey(input: CreateDraftInput): string {
  const lineKey = input.lines
    .map((l) => `${l.materialCode}:${l.quantity}:${l.unitPrice}`)
    .join('|');
  return `${input.title}::${input.department}::${input.applicant}::${lineKey}`;
}

export function formatAmount(value: number): string {
  return value.toFixed(2);
}

export function totalAmount(lines: PurchaseRequestLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
}

const STATUS_LABEL: Record<PurchaseRequest['status'], string> = {
  DRAFT: '草稿',
  SUBMITTED: '已提交',
  APPROVED: '已批准',
  REJECTED: '已驳回',
};

export function PurchaseRequestPage(props: PurchaseRequestPageProps): JSX.Element {
  const { api } = props;
  const pageSize = props.pageSize ?? 20;
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [page, setPage] = useState<number>(1);
  const [keyword, setKeyword] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const guard = useMemo(() => createSubmitGuard(), []);

  const load = useCallback(
    async (targetPage: number, targetKeyword: string): Promise<void> => {
      setState({ kind: 'loading' });
      try {
        const query = validateListQuery({ page: targetPage, pageSize, keyword: targetKeyword });
        const data = await api.list(query);
        setState({ kind: 'ready', data });
      } catch (err) {
        if (err instanceof PurchaseRequestValidationError) {
          setState({ kind: 'error', code: err.code, message: err.message });
        } else {
          const message = err instanceof Error ? err.message : '未知错误';
          setState({ kind: 'error', code: ERROR_CODES.API_FAILURE, message });
        }
      }
    },
    [api, pageSize],
  );

  useEffect(() => {
    void load(page, keyword);
  }, [load, page, keyword]);

  const handleCreate = useCallback(async (): Promise<void> => {
    setFormError('');
    const draft: CreateDraftInput = {
      title: '采购申请-默认',
      department: '采购部',
      applicant: '当前用户',
      lines: [
        {
          id: `line-${Date.now()}`,
          materialCode: 'MAT-0001',
          materialName: '物料名称待核',
          quantity: 1,
          unit: 'PCS',
          unitPrice: 100,
        },
      ],
    };
    let validated: CreateDraftInput;
    try {
      validated = validateCreateDraft(draft);
    } catch (err) {
      if (err instanceof PurchaseRequestValidationError) {
        setFormError(`${err.code}: ${err.message}`);
      } else {
        setFormError(`${ERROR_CODES.API_FAILURE}: 校验失败`);
      }
      return;
    }
    const key = buildDraftKey(validated);
    if (!guard.tryAcquire(key)) {
      setFormError(`${ERROR_CODES.DUPLICATE_SUBMIT}: 相同采购申请正在提交中`);
      return;
    }
    setSubmitting(true);
    try {
      await api.create(validated);
      await load(page, keyword);
    } catch (err) {
      const message = err instanceof Error ? err.message : '未知错误';
      setFormError(`${ERROR_CODES.API_FAILURE}: ${message}`);
    } finally {
      guard.release(key);
      setSubmitting(false);
    }
  }, [api, guard, keyword, load, page]);

  const items = state.kind === 'ready' ? state.data.items : [];
  const total = state.kind === 'ready' ? state.data.total : 0;

  return (
    <div className="purchase-request-page" data-testid="purchase-request-page">
      <header className="purchase-request-page__header">
        <h1>采购申请</h1>
        <div className="purchase-request-page__toolbar">
          <input
            aria-label="关键字搜索"
            placeholder="搜索申请单号/标题"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
          <button type="button" onClick={() => void load(page, keyword)} disabled={state.kind === 'loading'}>
            刷新
          </button>
          <button type="button" onClick={() => void handleCreate()} disabled={submitting}>
            {submitting ? '提交中…' : '新建采购申请'}
          </button>
        </div>
      </header>

      {formError ? (
        <div className="purchase-request-page__error" role="alert" data-testid="form-error">
          {formError}
        </div>
      ) : null}

      {state.kind === 'loading' ? <div data-testid="loading">加载中…</div> : null}
      {state.kind === 'error' ? (
        <div className="purchase-request-page__error" role="alert" data-testid="load-error">
          {state.code}: {state.message}
        </div>
      ) : null}

      {state.kind === 'ready' ? (
        <table className="purchase-request-page__table">
          <thead>
            <tr>
              <th>申请单号</th>
              <th>标题</th>
              <th>申请人</th>
              <th>部门</th>
              <th>状态</th>
              <th>创建时间</th>
              <th>金额合计</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} data-testid="empty">
                  暂无采购申请
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} data-testid={`row-${item.id}`}>
                  <td>{item.requestNo}</td>
                  <td>{item.title}</td>
                  <td>{item.applicant}</td>
                  <td>{item.department}</td>
                  <td>{STATUS_LABEL[item.status]}</td>
                  <td>{item.createdAt}</td>
                  <td>{formatAmount(totalAmount(item.lines))}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      ) : null}

      <footer className="purchase-request-page__pager">
        <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
          上一页
        </button>
        <span data-testid="pager-info">
          第 {page} 页 / 共 {total} 条
        </span>
        <button
          type="button"
          onClick={() => setPage((p) => p + 1)}
          disabled={state.kind === 'ready' && page * pageSize >= total}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default PurchaseRequestPage;
