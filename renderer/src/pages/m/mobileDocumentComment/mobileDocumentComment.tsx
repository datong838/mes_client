import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * M.page.mobileDocumentComment
 * 移动端「填写审阅意见草稿」页面。
 *
 * 依赖约定：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API（通过注入的 apiClient 使用，不 mock）
 *  - T-M1-shell: client/renderer/src/shell/m/shell.tsx 提供移动端外壳
 *  - T-F1-workbench-home: client/renderer/src/framework/workbench-home/index.ts
 *  - T-document.publication.createDraft: 服务端草稿创建接口
 */

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface ApiClient {
  post<T>(path: string, body: unknown): Promise<ApiResponse<T>>;
  get<T>(path: string, query?: Record<string, string>): Promise<ApiResponse<T>>;
}

export interface DocumentCommentDraft {
  draftId: string;
  documentId: string;
  comment: string;
  status: 'draft' | 'submitted';
  updatedAt: string;
}

export interface CreateDraftPayload {
  documentId: string;
  comment: string;
  clientRequestId: string;
}

export interface MobileDocumentCommentProps {
  apiClient: ApiClient;
  documentId: string;
  /** 幂等键生成器，默认使用 crypto.randomUUID */
  requestIdFactory?: () => string;
  onSaved?: (draft: DocumentCommentDraft) => void;
}

export const CREATE_DRAFT_PATH = '/document/publication/createDraft';

export type FieldErrors = Partial<Record<'documentId' | 'comment', string>>;

export interface ValidationResult {
  ok: boolean;
  errors: FieldErrors;
}

export const COMMENT_MIN_LENGTH = 1;
export const COMMENT_MAX_LENGTH = 2000;

/** 输入校验：documentId 必填，comment 长度受限 */
export function validateDraftInput(documentId: string, comment: string): ValidationResult {
  const errors: FieldErrors = {};
  if (!documentId || documentId.trim().length === 0) {
    errors.documentId = 'E_DOCUMENT_ID_REQUIRED';
  }
  const trimmed = comment.trim();
  if (trimmed.length < COMMENT_MIN_LENGTH) {
    errors.comment = 'E_COMMENT_REQUIRED';
  } else if (trimmed.length > COMMENT_MAX_LENGTH) {
    errors.comment = 'E_COMMENT_TOO_LONG';
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

function defaultRequestIdFactory(): string {
  const globalCrypto = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (globalCrypto && typeof globalCrypto.randomUUID === 'function') {
    return globalCrypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export const MobileDocumentComment: React.FC<MobileDocumentCommentProps> = ({
  apiClient,
  documentId,
  requestIdFactory = defaultRequestIdFactory,
  onSaved,
}) => {
  const [comment, setComment] = useState<string>('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [savedDraft, setSavedDraft] = useState<DocumentCommentDraft | null>(null);
  const [requestId, setRequestId] = useState<string>(() => requestIdFactory());

  useEffect(() => {
    setRequestId(requestIdFactory());
  }, [documentId, requestIdFactory]);

  const remaining = useMemo(() => COMMENT_MAX_LENGTH - comment.length, [comment]);

  const handleChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setComment(event.target.value);
    setErrors((prev) => ({ ...prev, comment: undefined }));
    setServerError(null);
  }, []);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting) {
        return;
      }
      const validation = validateDraftInput(documentId, comment);
      if (!validation.ok) {
        setErrors(validation.errors);
        return;
      }
      setSubmitting(true);
      setServerError(null);
      const payload: CreateDraftPayload = {
        documentId,
        comment: comment.trim(),
        clientRequestId: requestId,
      };
      try {
        const response = await apiClient.post<DocumentCommentDraft>(CREATE_DRAFT_PATH, payload);
        if (response.code !== 0) {
          setServerError(response.message || 'E_CREATE_DRAFT_FAILED');
          return;
        }
        setSavedDraft(response.data);
        if (onSaved) {
          onSaved(response.data);
        }
        // 成功后轮换幂等键，避免下一次提交被服务端当作重复请求
        setRequestId(requestIdFactory());
      } catch (err) {
        const message = err instanceof Error ? err.message : 'E_NETWORK';
        setServerError(message);
      } finally {
        setSubmitting(false);
      }
    },
    [apiClient, comment, documentId, onSaved, requestId, requestIdFactory, submitting],
  );

  return (
    <section className="m-page m-mobile-document-comment" data-page="m.mobileDocumentComment">
      <header className="m-page__header">
        <h1 className="m-page__title">填写审阅意见草稿</h1>
        <p className="m-page__subtitle">文档：{documentId || '未选择文档'}</p>
      </header>
      <form className="m-form" onSubmit={handleSubmit} noValidate>
        <label className="m-form__label" htmlFor="m-doc-comment">
          审阅意见
        </label>
        <textarea
          id="m-doc-comment"
          className="m-form__textarea"
          value={comment}
          onChange={handleChange}
          placeholder="请输入审阅意见"
          rows={6}
          maxLength={COMMENT_MAX_LENGTH}
          aria-invalid={errors.comment ? 'true' : 'false'}
        />
        <div className="m-form__meta">
          <span className="m-form__counter">剩余 {remaining} 字</span>
          {errors.comment ? (
            <span className="m-form__error" role="alert">
              {errors.comment}
            </span>
          ) : null}
        </div>
        {errors.documentId ? (
          <div className="m-form__error" role="alert">
            {errors.documentId}
          </div>
        ) : null}
        {serverError ? (
          <div className="m-form__error" role="alert">
            {serverError}
          </div>
        ) : null}
        {savedDraft ? (
          <div className="m-form__success" role="status">
            草稿已保存（{savedDraft.draftId}）
          </div>
        ) : null}
        <button className="m-button m-button--primary" type="submit" disabled={submitting}>
          {submitting ? '保存中…' : '保存草稿'}
        </button>
      </form>
    </section>
  );
};

export default MobileDocumentComment;
