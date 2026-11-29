import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface DocumentTaskRouteItem {
  id: string;
  title: string;
  routeName: string;
  role: string;
  knowledgeRef: string;
  controlledOutput: boolean;
  status: 'draft' | 'published' | 'archived';
  updatedAt: string;
}

export interface DocumentTaskRouteApi {
  list(): Promise<DocumentTaskRouteItem[]>;
  createDraft(input: { title: string; routeName: string; role: string; knowledgeRef: string }): Promise<DocumentTaskRouteItem>;
}

export interface DocumentTaskRouteProps {
  api: DocumentTaskRouteApi;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; items: DocumentTaskRouteItem[] }
  | { kind: 'error'; code: string; message: string };

export interface DraftFormValues {
  title: string;
  routeName: string;
  role: string;
  knowledgeRef: string;
}

export const EMPTY_FORM: DraftFormValues = {
  title: '',
  routeName: '',
  role: '',
  knowledgeRef: '',
};

export type ValidationResult =
  | { ok: true; value: DraftFormValues }
  | { ok: false; code: string; message: string };

export function validateDraftForm(values: DraftFormValues): ValidationResult {
  const title = values.title.trim();
  const routeName = values.routeName.trim();
  const role = values.role.trim();
  const knowledgeRef = values.knowledgeRef.trim();
  if (title.length === 0) {
    return { ok: false, code: 'E_TITLE_REQUIRED', message: '标题不能为空' };
  }
  if (title.length > 120) {
    return { ok: false, code: 'E_TITLE_TOO_LONG', message: '标题长度不能超过 120' };
  }
  if (routeName.length === 0) {
    return { ok: false, code: 'E_ROUTE_REQUIRED', message: '路由名不能为空' };
  }
  if (role.length === 0) {
    return { ok: false, code: 'E_ROLE_REQUIRED', message: '岗位不能为空' };
  }
  if (knowledgeRef.length === 0) {
    return { ok: false, code: 'E_KNOWLEDGE_REQUIRED', message: '岗位知识引用不能为空' };
  }
  return { ok: true, value: { title, routeName, role, knowledgeRef } };
}

export function draftKey(values: DraftFormValues): string {
  return [values.title.trim(), values.routeName.trim(), values.role.trim(), values.knowledgeRef.trim()].join('|');
}

export function DocumentTaskRoute(props: DocumentTaskRouteProps): React.ReactElement {
  const { api } = props;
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
      const key = draftKey(validation.value);
      if (submittedKeys.includes(key)) {
        setSubmitError('E_DUPLICATE_SUBMIT: 相同内容已提交，请勿重复提交');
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
        <h1 style={{ fontSize: 20, margin: 0 }}>文件审阅 · 岗位知识 · 受控输出</h1>
        <p style={{ color: '#666', margin: '4px 0 0' }}>按任务路由组织文档草稿，受控输出需绑定岗位知识引用。</p>
      </header>

      <form onSubmit={(e) => void onSubmit(e)} style={{ display: 'grid', gap: 8, marginBottom: 24 }}>
        <label>
          标题
          <input
            data-testid="field-title"
            value={form.title}
            onChange={(e) => onChange('title', e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <label>
          路由名
          <input
            data-testid="field-routeName"
            value={form.routeName}
            onChange={(e) => onChange('routeName', e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <label>
          岗位
          <input
            data-testid="field-role"
            value={form.role}
            onChange={(e) => onChange('role', e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <label>
          岗位知识引用
          <input
            data-testid="field-knowledgeRef"
            value={form.knowledgeRef}
            onChange={(e) => onChange('knowledgeRef', e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <button type="submit" data-testid="submit-draft" disabled={submitting}>
          {submitting ? '提交中…' : '创建草稿'}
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
          {items.length === 0 ? <li data-testid="empty">暂无任务路由</li> : null}
          {items.map((item) => (
            <li
              key={item.id}
              data-testid={`task-route-item-${item.id}`}
              style={{ border: '1px solid #ddd', borderRadius: 6, padding: 12, marginBottom: 8 }}
            >
              <strong>{item.title}</strong>
              <div style={{ color: '#555', fontSize: 13 }}>
                路由 {item.routeName} · 岗位 {item.role} · 知识 {item.knowledgeRef}
              </div>
              <div style={{ fontSize: 12, color: '#888' }}>
                状态 {item.status} · 受控输出 {item.controlledOutput ? '是' : '否'} · 更新 {item.updatedAt}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default DocumentTaskRoute;
