import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface KnowledgeArticleDraft {
  id: string;
  title: string;
  summary: string;
  body: string;
  tags: string[];
  status: 'draft' | 'submitted' | 'accepted';
  updatedAt: string;
}

export interface DraftFormValues {
  title: string;
  summary: string;
  body: string;
  tags: string;
}

export type ApiErrorCode =
  | 'INVALID_TITLE'
  | 'INVALID_BODY'
  | 'DUPLICATE_DRAFT'
  | 'NETWORK_ERROR';

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  code?: ApiErrorCode;
  message?: string;
}

export interface KnowledgeArticleDraftApi {
  listDrafts(): Promise<ApiResult<KnowledgeArticleDraft[]>>;
  createDraft(input: DraftFormValues): Promise<ApiResult<KnowledgeArticleDraft>>;
  acceptDraft(id: string): Promise<ApiResult<KnowledgeArticleDraft>>;
}

export const DRAFT_ENDPOINTS = {
  list: '/api/wiki/knowledge-article-drafts',
  create: '/api/wiki/knowledge-article-drafts',
  accept: (id: string) => `/api/wiki/knowledge-article-drafts/${encodeURIComponent(id)}/accept`,
} as const;

export function createHttpKnowledgeArticleDraftApi(
  fetchImpl: typeof fetch = fetch,
): KnowledgeArticleDraftApi {
  const request = async <T,>(url: string, init?: RequestInit): Promise<ApiResult<T>> => {
    try {
      const res = await fetchImpl(url, {
        headers: { 'Content-Type': 'application/json' },
        ...init,
      });
      const payload = (await res.json().catch(() => ({}))) as {
        data?: T;
        code?: ApiErrorCode;
        message?: string;
      };
      if (!res.ok) {
        return {
          ok: false,
          code: payload.code ?? 'NETWORK_ERROR',
          message: payload.message ?? `HTTP ${res.status}`,
        };
      }
      return { ok: true, data: payload.data };
    } catch (err) {
      return {
        ok: false,
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'network error',
      };
    }
  };

  return {
    listDrafts: () => request<KnowledgeArticleDraft[]>(DRAFT_ENDPOINTS.list),
    createDraft: (input) =>
      request<KnowledgeArticleDraft>(DRAFT_ENDPOINTS.create, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    acceptDraft: (id) =>
      request<KnowledgeArticleDraft>(DRAFT_ENDPOINTS.accept(id), { method: 'POST' }),
  };
}

export interface ValidationResult {
  valid: boolean;
  code?: ApiErrorCode;
  message?: string;
  normalized?: DraftFormValues;
}

export function validateDraftForm(values: DraftFormValues): ValidationResult {
  const title = values.title.trim();
  const body = values.body.trim();
  const summary = values.summary.trim();
  const tags = values.tags
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  if (title.length < 2 || title.length > 120) {
    return { valid: false, code: 'INVALID_TITLE', message: '标题长度需在 2-120 字符之间' };
  }
  if (body.length < 10) {
    return { valid: false, code: 'INVALID_BODY', message: '正文至少 10 个字符' };
  }
  return { valid: true, normalized: { title, summary, body, tags: tags.join(',') } };
}

export function draftKey(values: DraftFormValues): string {
  return `${values.title.trim()}::${values.body.trim()}`;
}

export interface KnowledgeArticleDraftPageProps {
  api?: KnowledgeArticleDraftApi;
}

export function KnowledgeArticleDraftPage(
  props: KnowledgeArticleDraftPageProps,
): React.ReactElement {
  const api = useMemo(
    () => props.api ?? createHttpKnowledgeArticleDraftApi(),
    [props.api],
  );
  const [drafts, setDrafts] = useState<KnowledgeArticleDraft[]>([]);
  const [form, setForm] = useState<DraftFormValues>({
    title: '',
    summary: '',
    body: '',
    tags: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedKeys, setSubmittedKeys] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    const res = await api.listDrafts();
    if (res.ok && res.data) {
      setDrafts(res.data);
    } else if (!res.ok) {
      setError(res.message ?? '加载草稿失败');
    }
  }, [api]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onSubmit = useCallback(
    async (event?: { preventDefault?: () => void }) => {
      event?.preventDefault?.();
      setError(null);
      setNotice(null);
      const validation = validateDraftForm(form);
      if (!validation.valid || !validation.normalized) {
        setError(validation.message ?? '参数非法');
        return;
      }
      const key = draftKey(validation.normalized);
      if (submittedKeys.includes(key)) {
        setError('DUPLICATE_DRAFT: 该草稿已提交，请勿重复提交');
        return;
      }
      setSubmitting(true);
      try {
        const res = await api.createDraft(validation.normalized);
        if (!res.ok) {
          setError(`${res.code ?? 'NETWORK_ERROR'}: ${res.message ?? '提交失败'}`);
          return;
        }
        setSubmittedKeys((prev) => [...prev, key]);
        setNotice('草稿已保存');
        setForm({ title: '', summary: '', body: '', tags: '' });
        await refresh();
      } finally {
        setSubmitting(false);
      }
    },
    [api, form, refresh, submittedKeys],
  );

  const onAccept = useCallback(
    async (id: string) => {
      setError(null);
      setNotice(null);
      const res = await api.acceptDraft(id);
      if (!res.ok) {
        setError(`${res.code ?? 'NETWORK_ERROR'}: ${res.message ?? '采纳失败'}`);
        return;
      }
      setNotice('草稿已采纳');
      await refresh();
    },
    [api, refresh],
  );

  return (
    <section className="knowledge-article-draft-page" data-testid="knowledge-article-draft-page">
      <header className="page-header">
        <h1>编写岗位知识草稿</h1>
        <p className="page-desc">沉淀岗位经验，提交后由知识库管理员审核采纳。</p>
      </header>

      <form className="draft-form" onSubmit={(e) => void onSubmit(e)}>
        <label>
          标题
          <input
            name="title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="例如：注塑机换模标准流程"
          />
        </label>
        <label>
          摘要
          <input
            name="summary"
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            placeholder="一句话概述"
          />
        </label>
        <label>
          正文
          <textarea
            name="body"
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
            rows={8}
            placeholder="详细描述操作步骤、注意事项"
          />
        </label>
        <label>
          标签（逗号分隔）
          <input
            name="tags"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
            placeholder="设备,安全,标准作业"
          />
        </label>
        <button type="submit" disabled={submitting}>
          {submitting ? '提交中…' : '保存草稿'}
        </button>
      </form>

      {error ? (
        <p className="form-error" role="alert" data-testid="draft-error">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="form-notice" data-testid="draft-notice">
          {notice}
        </p>
      ) : null}

      <section className="draft-list">
        <h2>我的草稿</h2>
        {drafts.length === 0 ? (
          <p className="empty">暂无草稿</p>
        ) : (
          <ul>
            {drafts.map((d) => (
              <li key={d.id} data-testid={`draft-item-${d.id}`}>
                <strong>{d.title}</strong>
                <span className="status">{statusLabel(d.status)}</span>
                <p>{d.summary}</p>
                {d.status === 'draft' ? (
                  <button type="button" onClick={() => void onAccept(d.id)}>
                    采纳
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}

export default KnowledgeArticleDraftPage;
