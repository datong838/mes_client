import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.documentTaskRoute —— 文档任务路由
 *
 * 2026-12-02 以老库为准改造（接线台账 §6.3）：
 *   服务端 `POST page/documentTaskRoute/draft` 要求 {fileId, taskType(review|revise|publish),
 *   assignee, dueDate?, note?} —— fileId 必须指向真实 docFileDetails，assignee 必填。
 *   原页面按设计稿的「标题/路由名/岗位/知识引用」组织，老库**没有**这四个字段的来源，已删除；
 *   任务标题改为服务端从 docFileDetails 带出的 fileCaption（caption）。
 *   列表 GET 返回 {id, ...doc}，doc 由草稿接口写入。
 */

export interface DocumentTaskRouteItem {
  id: string;
  fileId: string;
  /** 文档标题（服务端从 docFileDetails.fileCaption 带出） */
  caption: string;
  taskType: 'review' | 'revise' | 'publish';
  assignee: string;
  dueDate: string | null;
  note: string;
  status: 'open' | 'done' | 'cancelled';
  updatedAt: string | null;
}

export type DocumentTaskType = 'review' | 'revise' | 'publish';

export interface DocumentTaskDraftInput {
  fileId: string;
  taskType: DocumentTaskType;
  assignee: string;
  dueDate?: string;
  note?: string;
}

export interface DocumentTaskRouteApi {
  list(): Promise<DocumentTaskRouteItem[]>;
  createDraft(input: DocumentTaskDraftInput): Promise<DocumentTaskRouteItem>;
}

export interface DocumentTaskRouteProps {
  api?: DocumentTaskRouteApi;
  client?: unknown;
  http?: unknown;
  baseUrl?: string;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; items: DocumentTaskRouteItem[] }
  | { kind: 'error'; code: string; message: string };

export interface DraftFormValues {
  fileId: string;
  taskType: string;
  assignee: string;
  dueDate: string;
  note: string;
}

export const EMPTY_FORM: DraftFormValues = {
  fileId: '',
  taskType: 'review',
  assignee: '',
  dueDate: '',
  note: '',
};

export const TASK_TYPES: ReadonlyArray<DocumentTaskType> = ['review', 'revise', 'publish'];
export const TASK_TYPE_LABELS: Record<DocumentTaskType, string> = {
  review: '审阅',
  revise: '修订',
  publish: '发布',
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type ValidationResult =
  | { ok: true; value: DocumentTaskDraftInput }
  | { ok: false; code: string; message: string };

export function validateDraftForm(values: DraftFormValues): ValidationResult {
  const fileId = values.fileId.trim();
  const assignee = values.assignee.trim();
  const dueDate = values.dueDate.trim();
  const note = values.note.trim();
  if (fileId.length === 0) {
    return { ok: false, code: 'E_FILE_ID_REQUIRED', message: '文档 fileId 不能为空' };
  }
  if (!TASK_TYPES.includes(values.taskType as DocumentTaskType)) {
    return { ok: false, code: 'E_TASK_TYPE_INVALID', message: '任务类型只能是 review/revise/publish' };
  }
  if (assignee.length === 0) {
    return { ok: false, code: 'E_ASSIGNEE_REQUIRED', message: '指派人不能为空' };
  }
  if (dueDate !== '' && !DATE_PATTERN.test(dueDate)) {
    return { ok: false, code: 'E_DUE_DATE_INVALID', message: '截止日期格式必须为 YYYY-MM-DD' };
  }
  const value: DocumentTaskDraftInput = {
    fileId,
    taskType: values.taskType as DocumentTaskType,
    assignee,
  };
  if (dueDate !== '') value.dueDate = dueDate;
  if (note !== '') value.note = note;
  return { ok: true, value };
}

export function draftKey(values: DraftFormValues): string {
  return [values.fileId.trim(), values.taskType.trim(), values.assignee.trim(), values.dueDate.trim()].join('|');
}

export function DocumentTaskRoute(props: DocumentTaskRouteProps): React.ReactElement {
  const api = React.useMemo<DocumentTaskRouteApi>(() => {
    if (props.api && typeof props.api.list === 'function') {
      return props.api;
    }
    return createHttpDocumentTaskRouteApi({ baseUrl: props.baseUrl ?? '' });
  }, [props.api, props.baseUrl]);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [form, setForm] = useState<DraftFormValues>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedKeys, setSubmittedKeys] = useState<string[]>([]);

  const load = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    try {
      const items = await api.list();
      setState({ kind: 'ready', items });
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败';
      setState({ kind: 'error', code: 'E_LIST_FAILED', message });
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const onChange = useCallback((field: keyof DraftFormValues, value: string): void => {
    setForm((prev) => ({ ...prev, [field]: value }));
  }, []);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      if (submitting) {
        return;
      }
      const validation = validateDraftForm(form);
      if (!validation.ok) {
        setSubmitError(`${validation.code}: ${validation.message}`);
        return;
      }
      const key = draftKey(form);
      if (submittedKeys.includes(key)) {
        setSubmitError('E_DUPLICATE_SUBMIT: 相同文档/类型/指派人已提交，请勿重复提交');
        return;
      }
      setSubmitting(true);
      setSubmitError(null);
      try {
        const created = await api.createDraft(validation.value);
        setSubmittedKeys((prev) => [...prev, key]);
        setForm(EMPTY_FORM);
        setState((prev) =>
          prev.kind === 'ready' ? { kind: 'ready', items: [created, ...prev.items] } : prev,
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : '创建草稿失败';
        setSubmitError(`E_CREATE_FAILED: ${message}`);
      } finally {
        setSubmitting(false);
      }
    },
    [api, form, submittedKeys, submitting],
  );

  const items = useMemo<DocumentTaskRouteItem[]>(() => (state.kind === 'ready' ? state.items : []), [state]);

  return (
    <section data-testid="document-task-route-page" style={{ padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 20, margin: 0 }}>文档任务路由</h1>
        <p style={{ color: '#666', margin: '4px 0 0' }}>
          基于真实文档（docFileDetails）派发审阅/修订/发布任务；文档标题由服务端带出。
        </p>
      </header>

      <form onSubmit={(e) => void onSubmit(e)} style={{ display: 'grid', gap: 8, marginBottom: 24 }}>
        <label>
          文档 fileId
          <input
            data-testid="field-fileId"
            value={form.fileId}
            onChange={(e) => onChange('fileId', e.target.value)}
            placeholder="docFileDetails 的 key"
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <label>
          任务类型
          <select
            data-testid="field-taskType"
            value={form.taskType}
            onChange={(e) => onChange('taskType', e.target.value)}
            style={{ display: 'block', width: '100%' }}
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>{TASK_TYPE_LABELS[t]}（{t}）</option>
            ))}
          </select>
        </label>
        <label>
          指派人
          <input
            data-testid="field-assignee"
            value={form.assignee}
            onChange={(e) => onChange('assignee', e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <label>
          截止日期（可空）
          <input
            data-testid="field-dueDate"
            value={form.dueDate}
            onChange={(e) => onChange('dueDate', e.target.value)}
            placeholder="YYYY-MM-DD"
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <label>
          备注（可空）
          <input
            data-testid="field-note"
            value={form.note}
            onChange={(e) => onChange('note', e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <button type="submit" data-testid="submit-draft" disabled={submitting}>
          {submitting ? '提交中…' : '创建任务'}
        </button>
        {submitError !== null ? (
          <p data-testid="submit-error" style={{ color: '#c00', margin: 0 }}>
            {submitError}
          </p>
        ) : null}
      </form>

      {state.kind === 'loading' ? <p data-testid="state-loading">加载中…</p> : null}
      {state.kind === 'error' ? (
        <p data-testid="state-error" style={{ color: '#c00' }}>
          {state.code}: {state.message}
        </p>
      ) : null}
      {state.kind === 'ready' ? (
        <ul data-testid="task-route-list" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {items.length === 0 ? <li data-testid="empty">暂无文档任务（任务由本页创建）</li> : null}
          {items.map((item) => (
            <li
              key={item.id}
              data-testid={`task-route-item-${item.id}`}
              style={{ border: '1px solid #ddd', borderRadius: 6, padding: 12, marginBottom: 8 }}
            >
              <strong>{item.caption || item.fileId}</strong>
              <div style={{ color: '#555', fontSize: 13 }}>
                类型 {TASK_TYPE_LABELS[item.taskType] ?? item.taskType} · 指派 {item.assignee}
                {item.dueDate ? ` · 截止 ${item.dueDate}` : ''}
              </div>
              <div style={{ fontSize: 12, color: '#888' }}>
                状态 {item.status} · 文档 {item.fileId}
                {item.note ? ` · 备注 ${item.note}` : ''}
                {item.updatedAt ? ` · 更新 ${item.updatedAt}` : ''}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default DocumentTaskRoute;

// ── 真服务接线（GET page/documentTaskRoute + POST page/documentTaskRoute/draft）──
export interface HttpDocumentTaskRouteApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpDocumentTaskRouteApi(
  options: HttpDocumentTaskRouteApiOptions,
): DocumentTaskRouteApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function call(path: string, init?: RequestInit): Promise<unknown> {
    let res: Response;
    try { res = await fetchImpl(`${baseUrl}${path}`, init); }
    catch (err) { throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`); }
    let body: unknown;
    try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
    const o = (body ?? {}) as Record<string, unknown>;
    if (typeof o.code === 'number') {
      if (o.code !== 0) throw new Error(String(o.message ?? `业务错误码 ${o.code}`));
      return o.data;
    }
    if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));
    return body;
  }

  const toItem = (r: Record<string, unknown>): DocumentTaskRouteItem => ({
    id: String(r.id ?? r.taskId ?? ''),
    fileId: String(r.fileId ?? ''),
    caption: String(r.caption ?? ''),
    taskType: (String(r.taskType ?? 'review') as DocumentTaskRouteItem['taskType']),
    assignee: String(r.assignee ?? ''),
    dueDate: r.dueDate == null ? null : String(r.dueDate),
    note: String(r.note ?? ''),
    status: (String(r.status ?? 'open') as DocumentTaskRouteItem['status']),
    updatedAt: r.updatedAt == null ? null : String(r.updatedAt),
  });

  return {
    async list(): Promise<DocumentTaskRouteItem[]> {
      const data = await call('/api/tnet/page/documentTaskRoute') as Record<string, unknown>;
      const raw = Array.isArray(data.items) ? data.items as Array<Record<string, unknown>> : [];
      return raw.map(toItem);
    },
    async createDraft(input: DocumentTaskDraftInput): Promise<DocumentTaskRouteItem> {
      const validation = validateDraftForm({
        fileId: input.fileId, taskType: input.taskType, assignee: input.assignee,
        dueDate: input.dueDate ?? '', note: input.note ?? '',
      });
      if (!validation.ok) throw new Error(validation.message);
      const data = await call('/api/tnet/page/documentTaskRoute/draft', {
        method: 'POST', headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(validation.value),
      }) as Record<string, unknown>;
      return toItem(data);
    },
  };
}
