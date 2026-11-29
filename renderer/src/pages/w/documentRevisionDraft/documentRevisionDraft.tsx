import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface DocumentRevisionDraftInput {
  documentId: string;
  title: string;
  revisionNote: string;
  content: string;
}

export interface DocumentRevisionDraft {
  id: string;
  documentId: string;
  title: string;
  revisionNote: string;
  content: string;
  status: 'draft' | 'published';
  createdAt: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClientLike {
  post<TResponse>(path: string, body: unknown): Promise<TResponse>;
  get<TResponse>(path: string): Promise<TResponse>;
}

export type DraftErrorCode =
  | 'INVALID_DOCUMENT_ID'
  | 'INVALID_TITLE'
  | 'INVALID_REVISION_NOTE'
  | 'INVALID_CONTENT'
  | 'DUPLICATE_SUBMISSION'
  | 'NETWORK_ERROR';

export interface DraftValidationResult {
  ok: boolean;
  errors: DraftErrorCode[];
}

const DOCUMENT_ID_PATTERN = /^[A-Za-z0-9_-]{3,64}$/;
const TITLE_MAX = 120;
const REVISION_NOTE_MAX = 500;
const CONTENT_MAX = 20000;

export function validateDraftInput(input: DocumentRevisionDraftInput): DraftValidationResult {
  const errors: DraftErrorCode[] = [];
  if (typeof input.documentId !== 'string' || !DOCUMENT_ID_PATTERN.test(input.documentId)) {
    errors.push('INVALID_DOCUMENT_ID');
  }
  if (typeof input.title !== 'string' || input.title.trim().length === 0 || input.title.length > TITLE_MAX) {
    errors.push('INVALID_TITLE');
  }
  if (
    typeof input.revisionNote !== 'string' ||
    input.revisionNote.trim().length === 0 ||
    input.revisionNote.length > REVISION_NOTE_MAX
  ) {
    errors.push('INVALID_REVISION_NOTE');
  }
  if (typeof input.content !== 'string' || input.content.trim().length === 0 || input.content.length > CONTENT_MAX) {
    errors.push('INVALID_CONTENT');
  }
  return { ok: errors.length === 0, errors };
}

export function buildSubmissionKey(input: DocumentRevisionDraftInput): string {
  return [input.documentId, input.title.trim(), input.revisionNote.trim(), input.content.trim()].join('\u0001');
}

export interface DraftServiceResult {
  ok: boolean;
  draft?: DocumentRevisionDraft;
  error?: ApiErrorShape;
}

export class DocumentRevisionDraftService {
  private readonly http: HttpClientLike;
  private readonly inflight: Set<string> = new Set();
  private readonly completed: Set<string> = new Set();

  constructor(http: HttpClientLike) {
    this.http = http;
  }

  async createDraft(input: DocumentRevisionDraftInput): Promise<DraftServiceResult> {
    const validation = validateDraftInput(input);
    if (!validation.ok) {
      return {
        ok: false,
        error: { code: validation.errors[0], message: `invalid input: ${validation.errors.join(',')}` },
      };
    }
    const key = buildSubmissionKey(input);
    if (this.inflight.has(key) || this.completed.has(key)) {
      return { ok: false, error: { code: 'DUPLICATE_SUBMISSION', message: 'draft already submitted' } };
    }
    this.inflight.add(key);
    try {
      const draft = await this.http.post<DocumentRevisionDraft>(
        '/api/document/publication/createDraft',
        {
          documentId: input.documentId,
          title: input.title.trim(),
          revisionNote: input.revisionNote.trim(),
          content: input.content,
        },
      );
      if (!draft || typeof draft.id !== 'string' || draft.id.length === 0) {
        return { ok: false, error: { code: 'NETWORK_ERROR', message: 'malformed response' } };
      }
      this.completed.add(key);
      return { ok: true, draft };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'unknown error';
      return { ok: false, error: { code: 'NETWORK_ERROR', message } };
    } finally {
      this.inflight.delete(key);
    }
  }
}

export interface DocumentRevisionDraftPageProps {
  http: HttpClientLike;
  initialDocumentId?: string;
}

export function DocumentRevisionDraftPage(props: DocumentRevisionDraftPageProps): JSX.Element {
  const service = useMemo(() => new DocumentRevisionDraftService(props.http), [props.http]);
  const [documentId, setDocumentId] = useState<string>(props.initialDocumentId ?? '');
  const [title, setTitle] = useState<string>('');
  const [revisionNote, setRevisionNote] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);
  const [created, setCreated] = useState<DocumentRevisionDraft | null>(null);

  useEffect(() => {
    setError(null);
  }, [documentId, title, revisionNote, content]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting) {
        setError({ code: 'DUPLICATE_SUBMISSION', message: 'submission in progress' });
        return;
      }
      setSubmitting(true);
      setError(null);
      const result = await service.createDraft({ documentId, title, revisionNote, content });
      setSubmitting(false);
      if (result.ok && result.draft) {
        setCreated(result.draft);
      } else if (result.error) {
        setError(result.error);
      }
    },
    [service, submitting, documentId, title, revisionNote, content],
  );

  return (
    <section className="page-document-revision-draft" data-testid="page-document-revision-draft">
      <header className="page-header">
        <h1>文件修订草稿</h1>
        <p className="page-subtitle">为指定文件创建修订草稿，提交后进入发布流程。</p>
      </header>
      <form className="draft-form" onSubmit={onSubmit} noValidate>
        <label className="field">
          <span>文件编号</span>
          <input
            data-testid="input-document-id"
            value={documentId}
            onChange={(e) => setDocumentId(e.target.value)}
            placeholder="例如 DOC-2024-001"
          />
        </label>
        <label className="field">
          <span>标题</span>
          <input
            data-testid="input-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={TITLE_MAX}
          />
        </label>
        <label className="field">
          <span>修订说明</span>
          <textarea
            data-testid="input-revision-note"
            value={revisionNote}
            onChange={(e) => setRevisionNote(e.target.value)}
            maxLength={REVISION_NOTE_MAX}
            rows={3}
          />
        </label>
        <label className="field">
          <span>正文内容</span>
          <textarea
            data-testid="input-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={CONTENT_MAX}
            rows={8}
          />
        </label>
        <div className="actions">
          <button type="submit" data-testid="btn-submit" disabled={submitting}>
            {submitting ? '提交中…' : '创建修订草稿'}
          </button>
        </div>
      </form>
      {error ? (
        <div className="error-banner" data-testid="error-banner" role="alert">
          <strong>{error.code}</strong>: {error.message}
        </div>
      ) : null}
      {created ? (
        <div className="success-banner" data-testid="success-banner">
          草稿已创建：{created.id}（{created.status}）
        </div>
      ) : null}
    </section>
  );
}

export default DocumentRevisionDraftPage;
