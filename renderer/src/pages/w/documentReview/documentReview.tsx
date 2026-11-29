import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.documentReview (模块 TNET, 域 page)
 * 文件版本与审阅页面。
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 上游依赖：
 *  - T-W1-shell: client/renderer/src/shell/w/shell.tsx
 *  - T-F1-workbench-home: client/renderer/src/framework/workbench-home/index.ts
 *  - T-document.publication.createDraft: 草稿创建接口
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export interface DocumentVersion {
  id: string;
  documentId: string;
  versionNo: number;
  title: string;
  status: 'draft' | 'in_review' | 'approved' | 'rejected';
  author: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewRecord {
  id: string;
  versionId: string;
  reviewer: string;
  decision: 'approve' | 'reject' | 'comment';
  comment: string;
  createdAt: string;
}

export interface CreateDraftInput {
  documentId: string;
  title: string;
  author: string;
}

export interface SubmitReviewInput {
  versionId: string;
  decision: 'approve' | 'reject' | 'comment';
  comment: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 实现）。 */
export interface ApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export type DocumentReviewErrorCode =
  | 'INVALID_DOCUMENT_ID'
  | 'INVALID_TITLE'
  | 'INVALID_AUTHOR'
  | 'INVALID_VERSION_ID'
  | 'INVALID_DECISION'
  | 'INVALID_COMMENT'
  | 'DUPLICATE_SUBMISSION'
  | 'API_ERROR';

export class DocumentReviewError extends Error {
  public readonly code: DocumentReviewErrorCode;

  constructor(code: DocumentReviewErrorCode, message: string) {
    super(message);
    this.name = 'DocumentReviewError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* 输入校验（handler 层职责）                                          */
/* ------------------------------------------------------------------ */

const DECISIONS: ReadonlyArray<SubmitReviewInput['decision']> = [
  'approve',
  'reject',
  'comment',
];

function assertNonEmpty(value: unknown, code: DocumentReviewErrorCode, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new DocumentReviewError(code, `${field} 不能为空`);
  }
  return value.trim();
}

export function validateCreateDraftInput(input: CreateDraftInput): CreateDraftInput {
  if (input === null || typeof input !== 'object') {
    throw new DocumentReviewError('INVALID_DOCUMENT_ID', '入参必须为对象');
  }
  return {
    documentId: assertNonEmpty(input.documentId, 'INVALID_DOCUMENT_ID', 'documentId'),
    title: assertNonEmpty(input.title, 'INVALID_TITLE', 'title'),
    author: assertNonEmpty(input.author, 'INVALID_AUTHOR', 'author'),
  };
}

export function validateSubmitReviewInput(input: SubmitReviewInput): SubmitReviewInput {
  if (input === null || typeof input !== 'object') {
    throw new DocumentReviewError('INVALID_VERSION_ID', '入参必须为对象');
  }
  const versionId = assertNonEmpty(input.versionId, 'INVALID_VERSION_ID', 'versionId');
  if (!DECISIONS.includes(input.decision)) {
    throw new DocumentReviewError('INVALID_DECISION', `decision 非法: ${String(input.decision)}`);
  }
  if (typeof input.comment !== 'string') {
    throw new DocumentReviewError('INVALID_COMMENT', 'comment 必须为字符串');
  }
  if (input.decision !== 'comment' && input.comment.trim().length === 0) {
    throw new DocumentReviewError('INVALID_COMMENT', '审批/驳回必须填写意见');
  }
  return { versionId, decision: input.decision, comment: input.comment.trim() };
}

/* ------------------------------------------------------------------ */
/* Service 层                                                          */
/* ------------------------------------------------------------------ */

export interface DocumentReviewService {
  listVersions(documentId: string): Promise<DocumentVersion[]>;
  listReviews(versionId: string): Promise<ReviewRecord[]>;
  createDraft(input: CreateDraftInput): Promise<DocumentVersion>;
  submitReview(input: SubmitReviewInput): Promise<ReviewRecord>;
}

/** 幂等键：同一 versionId + decision + comment 视为重复提交。 */
export function submissionKey(input: SubmitReviewInput): string {
  return `${input.versionId}::${input.decision}::${input.comment}`;
}

export function createDocumentReviewService(client: ApiClient): DocumentReviewService {
  const submitted = new Set<string>();

  return {
    async listVersions(documentId: string): Promise<DocumentVersion[]> {
      const id = assertNonEmpty(documentId, 'INVALID_DOCUMENT_ID', 'documentId');
      try {
        const res = await client.get<{ items: DocumentVersion[] }>(
          `/document/publication/versions?documentId=${encodeURIComponent(id)}`,
        );
        return Array.isArray(res.items) ? res.items : [];
      } catch (err) {
        throw new DocumentReviewError('API_ERROR', `加载版本失败: ${(err as Error).message}`);
      }
    },

    async listReviews(versionId: string): Promise<ReviewRecord[]> {
      const id = assertNonEmpty(versionId, 'INVALID_VERSION_ID', 'versionId');
      try {
        const res = await client.get<{ items: ReviewRecord[] }>(
          `/document/publication/reviews?versionId=${encodeURIComponent(id)}`,
        );
        return Array.isArray(res.items) ? res.items : [];
      } catch (err) {
        throw new DocumentReviewError('API_ERROR', `加载审阅记录失败: ${(err as Error).message}`);
      }
    },

    async createDraft(input: CreateDraftInput): Promise<DocumentVersion> {
      const valid = validateCreateDraftInput(input);
      try {
        return await client.post<DocumentVersion>(
          '/document/publication/createDraft',
          valid,
        );
      } catch (err) {
        throw new DocumentReviewError('API_ERROR', `创建草稿失败: ${(err as Error).message}`);
      }
    },

    async submitReview(input: SubmitReviewInput): Promise<ReviewRecord> {
      const valid = validateSubmitReviewInput(input);
      const key = submissionKey(valid);
      if (submitted.has(key)) {
        throw new DocumentReviewError('DUPLICATE_SUBMISSION', '该审阅意见已提交，请勿重复提交');
      }
      try {
        const record = await client.post<ReviewRecord>(
          '/document/publication/submitReview',
          valid,
        );
        submitted.add(key);
        return record;
      } catch (err) {
        if (err instanceof DocumentReviewError) {
          throw err;
        }
        throw new DocumentReviewError('API_ERROR', `提交审阅失败: ${(err as Error).message}`);
      }
    },
  };
}

/* ------------------------------------------------------------------ */
/* 默认 API 客户端（基于 fetch，接真 API）                             */
/* ------------------------------------------------------------------ */

export function createFetchApiClient(baseUrl = ''): ApiClient {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return (await res.json()) as T;
  }

  return {
    get: <T,>(path: string) => request<T>('GET', path),
    post: <T,>(path: string, body: unknown) => request<T>('POST', path, body),
  };
}

/* ------------------------------------------------------------------ */
/* 页面组件                                                            */
/* ------------------------------------------------------------------ */

export interface DocumentReviewPageProps {
  client?: ApiClient;
  documentId?: string;
}

export function DocumentReviewPage(props: DocumentReviewPageProps): React.ReactElement {
  const client = useMemo(() => props.client ?? createFetchApiClient(), [props.client]);
  const service = useMemo(() => createDocumentReviewService(client), [client]);
  const documentId = props.documentId ?? '';

  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [decision, setDecision] = useState<SubmitReviewInput['decision']>('comment');
  const [comment, setComment] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const reloadVersions = useCallback(async () => {
    if (!documentId) {
      return;
    }
    setLoading(true);
    setError('');
    try {
      const list = await service.listVersions(documentId);
      setVersions(list);
      if (list.length > 0 && !selectedVersionId) {
        setSelectedVersionId(list[0].id);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [documentId, service, selectedVersionId]);

  const reloadReviews = useCallback(async () => {
    if (!selectedVersionId) {
      setReviews([]);
      return;
    }
    try {
      const list = await service.listReviews(selectedVersionId);
      setReviews(list);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [selectedVersionId, service]);

  useEffect(() => {
    void reloadVersions();
  }, [reloadVersions]);

  useEffect(() => {
    void reloadReviews();
  }, [reloadReviews]);

  const onSubmit = useCallback(async () => {
    setError('');
    try {
      await service.submitReview({ versionId: selectedVersionId, decision, comment });
      setComment('');
      await reloadReviews();
    } catch (err) {
      setError((err as Error).message);
    }
  }, [service, selectedVersionId, decision, comment, reloadReviews]);

  return (
    <div className="page-document-review" data-testid="page-document-review">
      <header className="page-document-review__header">
        <h1>文件版本与审阅</h1>
        <span className="page-document-review__doc">文档：{documentId || '未指定'}</span>
      </header>

      {error ? (
        <div className="page-document-review__error" role="alert">
          {error}
        </div>
      ) : null}

      <section className="page-document-review__versions">
        <h2>版本列表</h2>
        {loading ? <p>加载中…</p> : null}
        {versions.length === 0 && !loading ? <p>暂无版本</p> : null}
        <ul>
          {versions.map((v) => (
            <li key={v.id}>
              <button
                type="button"
                className={v.id === selectedVersionId ? 'is-active' : ''}
                onClick={() => setSelectedVersionId(v.id)}
              >
                v{v.versionNo} · {v.title} · {v.status}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="page-document-review__reviews">
        <h2>审阅记录</h2>
        {reviews.length === 0 ? <p>暂无审阅记录</p> : null}
        <ul>
          {reviews.map((r) => (
            <li key={r.id}>
              [{r.decision}] {r.reviewer}: {r.comment}
            </li>
          ))}
        </ul>
      </section>

      <section className="page-document-review__form">
        <h2>提交审阅</h2>
        <label>
          结论
          <select
            value={decision}
            onChange={(e) => setDecision(e.target.value as SubmitReviewInput['decision'])}
          >
            <option value="approve">通过</option>
            <option value="reject">驳回</option>
            <option value="comment">评论</option>
          </select>
        </label>
        <label>
          意见
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} />
        </label>
        <button type="button" onClick={() => void onSubmit()} disabled={!selectedVersionId}>
          提交
        </button>
      </section>
    </div>
  );
}

export default DocumentReviewPage;
