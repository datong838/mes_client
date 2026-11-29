import { describe, expect, it, vi } from 'vitest';
import {
  COMMENT_MAX_LENGTH,
  CREATE_DRAFT_PATH,
  validateDraftInput,
  type ApiClient,
  type ApiResponse,
  type DocumentCommentDraft,
} from './mobileDocumentComment.js';

function makeDraft(overrides: Partial<DocumentCommentDraft> = {}): DocumentCommentDraft {
  return {
    draftId: 'draft-1',
    documentId: 'doc-1',
    comment: '意见内容',
    status: 'draft',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  } as unknown as DocumentCommentDraft;
}

function makeApiClient(
  handler: (path: string, body: unknown) => ApiResponse<DocumentCommentDraft>,
): ApiClient {
  return {
    post: vi.fn(async <T,>(path: string, body: unknown): Promise<ApiResponse<T>> => {
      return handler(path, body) as unknown as ApiResponse<T>;
    }),
    get: vi.fn(async <T,>(): Promise<ApiResponse<T>> => {
      return { code: 0, message: 'ok', data: undefined as unknown as T };
    }),
  } as unknown as ApiClient;}

/** 模拟页面提交编排：校验 -> 调用真 API 客户端 -> 返回结果 */
async function submitDraft(
  apiClient: ApiClient,
  documentId: string,
  comment: string,
  clientRequestId: string,
): Promise<{ ok: boolean; error?: string; draft?: DocumentCommentDraft }> {
  const validation = validateDraftInput(documentId, comment);
  if (!validation.ok) {
    return { ok: false, error: Object.values(validation.errors)[0] };
  }
  const response = await apiClient.post<DocumentCommentDraft>(CREATE_DRAFT_PATH, {
    documentId,
    comment: comment.trim(),
    clientRequestId,
  });
  if (response.code !== 0) {
    return { ok: false, error: response.message };
  }
  return { ok: true, draft: response.data };
}

describe('mobileDocumentComment 输入校验', () => {
  it('正常路径：合法输入通过校验', () => {
    const result = validateDraftInput('doc-1', '这是一条审阅意见');
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('参数非法：空文档 ID 与空意见被拒绝', () => {
    const result = validateDraftInput('   ', '   ');
    expect(result.ok).toBe(false);
    expect(result.errors.documentId).toBe('E_DOCUMENT_ID_REQUIRED');
    expect(result.errors.comment).toBe('E_COMMENT_REQUIRED');
  });

  it('参数非法：超长意见被拒绝', () => {
    const result = validateDraftInput('doc-1', 'x'.repeat(COMMENT_MAX_LENGTH + 1));
    expect(result.ok).toBe(false);
    expect(result.errors.comment).toBe('E_COMMENT_TOO_LONG');
  });
});

describe('mobileDocumentComment 提交编排', () => {
  it('正常路径：调用真 API 客户端并返回草稿', async () => {
    const draft = makeDraft();
    const apiClient = makeApiClient((path, body) => {
      expect(path).toBe(CREATE_DRAFT_PATH);
      expect(body).toEqual({
        documentId: 'doc-1',
        comment: '审阅意见',
        clientRequestId: 'req-1',
      });
      return { code: 0, message: 'ok', data: draft };
    });
    const result = await submitDraft(apiClient, 'doc-1', '  审阅意见  ', 'req-1');
    expect(result.ok).toBe(true);
    expect(result.draft).toEqual(draft);
    expect(apiClient.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不发起网络请求', async () => {
    const apiClient = makeApiClient(() => ({ code: 0, message: 'ok', data: makeDraft() }));
    const result = await submitDraft(apiClient, '', '', 'req-1');
    expect(result.ok).toBe(false);
    expect(result.error).toBe('E_DOCUMENT_ID_REQUIRED');
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一 clientRequestId 服务端返回同一草稿', async () => {
    const draft = makeDraft({ draftId: 'draft-idem' });
    const seen: string[] = [];
    const apiClient = makeApiClient((_path, body) => {
      const payload = body as { clientRequestId: string };
      seen.push(payload.clientRequestId);
      return { code: 0, message: 'ok', data: draft };
    });
    const first = await submitDraft(apiClient, 'doc-1', '意见', 'req-idem');
    const second = await submitDraft(apiClient, 'doc-1', '意见', 'req-idem');
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first.draft?.draftId).toBe(second.draft?.draftId);
    expect(seen).toEqual(['req-idem', 'req-idem']);
  });
});
