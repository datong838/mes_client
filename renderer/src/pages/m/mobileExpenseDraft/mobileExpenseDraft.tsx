import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface ExpenseDraftLine {
  id: string;
  category: string;
  amount: number;
  note: string;
}

export interface ExpenseDraft {
  id: string;
  title: string;
  applicant: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  lines: ExpenseDraftLine[];
  updatedAt: string;
}

export interface ExpenseDraftApi {
  getDraft(id: string): Promise<ExpenseDraft>;
  saveDraft(draft: ExpenseDraft): Promise<ExpenseDraft>;
  submitDraft(id: string): Promise<ExpenseDraft>;
}

export type ApiErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NETWORK_ERROR';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

const DEFAULT_BASE_URL = '/api/expense/drafts';

export function createHttpExpenseDraftApi(
  baseUrl: string = DEFAULT_BASE_URL,
  fetchImpl: typeof fetch = fetch,
): ExpenseDraftApi {
  const request = async <T,>(path: string, init?: RequestInit): Promise<T> => {
    let res: Response;
    try {
      res = await fetchImpl(`${baseUrl}${path}`, {
        headers: { 'Content-Type': 'application/json' },
        ...init,
      });
    } catch (err) {
      throw new ApiError('NETWORK_ERROR', `network failure: ${String(err)}`);
    }
    if (!res.ok) {
      const code: ApiErrorCode =
        res.status === 404
          ? 'NOT_FOUND'
          : res.status === 409
            ? 'CONFLICT'
            : res.status === 400
              ? 'INVALID_ARGUMENT'
              : 'NETWORK_ERROR';
      throw new ApiError(code, `request failed with status ${res.status}`);
    }
    return (await res.json()) as T;
  };

  return {
    getDraft: (id) => request<ExpenseDraft>(`/${encodeURIComponent(id)}`),
    saveDraft: (draft) =>
      request<ExpenseDraft>(`/${encodeURIComponent(draft.id)}`, {
        method: 'PUT',
        body: JSON.stringify(draft),
      }),
    submitDraft: (id) =>
      request<ExpenseDraft>(`/${encodeURIComponent(id)}/submit`, {
        method: 'POST',
        body: JSON.stringify({ id }),
      }),
  };
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

export function validateDraft(draft: ExpenseDraft): ValidationResult {
  const errors: string[] = [];
  if (!draft.id || draft.id.trim().length === 0) {
    errors.push('草稿编号不能为空');
  }
  if (!draft.title || draft.title.trim().length === 0) {
    errors.push('报销标题不能为空');
  }
  if (!draft.applicant || draft.applicant.trim().length === 0) {
    errors.push('申请人不能为空');
  }
  if (draft.lines.length === 0) {
    errors.push('至少需要一条报销明细');
  }
  draft.lines.forEach((line, idx) => {
    if (!line.category || line.category.trim().length === 0) {
      errors.push(`第 ${idx + 1} 行费用类别不能为空`);
    }
    if (!Number.isFinite(line.amount) || line.amount <= 0) {
      errors.push(`第 ${idx + 1} 行金额必须大于 0`);
    }
  });
  return { ok: errors.length === 0, errors };
}

export function totalAmount(draft: ExpenseDraft): number {
  return draft.lines.reduce((sum, line) => sum + (Number.isFinite(line.amount) ? line.amount : 0), 0);
}

export interface MobileExpenseDraftProps {
  draftId: string;
  api?: ExpenseDraftApi;
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; draft: ExpenseDraft };

export function MobileExpenseDraft({ draftId, api }: MobileExpenseDraftProps): JSX.Element {
  const client = useMemo(() => api ?? createHttpExpenseDraftApi(), [api]);
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState<boolean>(false);
  const [notice, setNotice] = useState<string>('');

  const load = useCallback(async () => {
    if (!draftId || draftId.trim().length === 0) {
      setState({ kind: 'error', message: '缺少草稿编号' });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const draft = await client.getDraft(draftId);
      setState({ kind: 'ready', draft });
    } catch (err) {
      const message = err instanceof ApiError ? `${err.code}: ${err.message}` : String(err);
      setState({ kind: 'error', message });
    }
  }, [client, draftId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = useCallback(async () => {
    if (state.kind !== 'ready') {
      return;
    }
    const result = validateDraft(state.draft);
    setErrors(result.errors);
    if (!result.ok) {
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const saved = await client.saveDraft(state.draft);
      setState({ kind: 'ready', draft: saved });
      setNotice('草稿已保存');
    } catch (err) {
      const message = err instanceof ApiError ? `${err.code}: ${err.message}` : String(err);
      setErrors([message]);
    } finally {
      setBusy(false);
    }
  }, [client, state]);

  const handleSubmit = useCallback(async () => {
    if (state.kind !== 'ready') {
      return;
    }
    const result = validateDraft(state.draft);
    setErrors(result.errors);
    if (!result.ok) {
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const submitted = await client.submitDraft(state.draft.id);
      setState({ kind: 'ready', draft: submitted });
      setNotice('已提交审批');
    } catch (err) {
      const message = err instanceof ApiError ? `${err.code}: ${err.message}` : String(err);
      setErrors([message]);
    } finally {
      setBusy(false);
    }
  }, [client, state]);

  if (state.kind === 'loading') {
    return (
      <div className="m-expense-draft" data-testid="mobile-expense-draft">
        <p>加载中…</p>
      </div>
    );
  }

  if (state.kind === 'error') {
    return (
      <div className="m-expense-draft" data-testid="mobile-expense-draft">
        <p role="alert">加载失败：{state.message}</p>
        <button type="button" onClick={() => void load()}>
          重试
        </button>
      </div>
    );
  }

  const { draft } = state;
  const total = totalAmount(draft);

  return (
    <div className="m-expense-draft" data-testid="mobile-expense-draft">
      <header className="m-expense-draft__header">
        <h1>{draft.title}</h1>
        <span className="m-expense-draft__status">{statusLabel(draft.status)}</span>
      </header>
      <section className="m-expense-draft__meta">
        <div>申请人：{draft.applicant}</div>
        <div>更新时间：{draft.updatedAt}</div>
      </section>
      <ul className="m-expense-draft__lines">
        {draft.lines.map((line) => (
          <li key={line.id} className="m-expense-draft__line">
            <span className="m-expense-draft__category">{line.category}</span>
            <span className="m-expense-draft__amount">{line.amount.toFixed(2)}</span>
            <span className="m-expense-draft__note">{line.note}</span>
          </li>
        ))}
      </ul>
      <footer className="m-expense-draft__footer">
        <div className="m-expense-draft__total">合计：{total.toFixed(2)}</div>
        <div className="m-expense-draft__actions">
          <button type="button" disabled={busy} onClick={() => void handleSave()}>
            保存草稿
          </button>
          <button type="button" disabled={busy} onClick={() => void handleSubmit()}>
            提交审批
          </button>
        </div>
      </footer>
      {errors.length > 0 && (
        <ul className="m-expense-draft__errors" role="alert">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      {notice && <p className="m-expense-draft__notice">{notice}</p>}
    </div>
  );
}

export default MobileExpenseDraft;
