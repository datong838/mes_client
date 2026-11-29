import { describe, expect, it, vi } from 'vitest';
import {
  DocumentRevisionDraftService,
  buildSubmissionKey,
  validateDraftInput,
  type DocumentRevisionDraft,
  type DocumentRevisionDraftInput,
  type HttpClientLike,
} from './documentRevisionDraft.js';

function makeInput(overrides: Partial<DocumentRevisionDraftInput> = {}): DocumentRevisionDraftInput {
  return {
    documentId: 'DOC-2024-001',
    title: '质量手册修订',
    revisionNote: '更新第 3 章条款',
    content: '修订后的正文内容。',
    ...overrides,
  };
}

function makeDraft(input: DocumentRevisionDraftInput): DocumentRevisionDraft {
  return {
    id: 'draft-1',
    documentId: input.documentId,
    title: input.title,
    revisionNote: input.revisionNote,
    content: input.content,
    status: 'draft',
    createdAt: '2024-01-01T00:00:00.000Z',
  };
}

function makeHttp(impl?: (path: string, body: unknown) => Promise<unknown>): HttpClientLike {
  return {
    post: vi.fn(async (path: string, body: unknown) => {
      if (impl) {
        return impl(path, body) as never;
      }
      return makeDraft(body as DocumentRevisionDraftInput) as never;
    }),
    get: vi.fn(async () => ({}) as never),
  };
}

describe('validateDraftInput', () => {
  it('accepts a valid input', () => {
    const result = validateDraftInput(makeInput());
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('rejects invalid parameters', () => {
    const result = validateDraftInput(makeInput({ documentId: 'x', title: '   ', revisionNote: '', content: '' }));
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('INVALID_DOCUMENT_ID');
    expect(result.errors).toContain('INVALID_TITLE');
    expect(result.errors).toContain('INVALID_REVISION_NOTE');
    expect(result.errors).toContain('INVALID_CONTENT');
  });

  it('rejects oversized fields', () => {
    const result = validateDraftInput(makeInput({ title: 'a'.repeat(121) }));
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('INVALID_TITLE');
  });
});

describe('DocumentRevisionDraftService', () => {
  it('creates a draft through the real API client', async () => {
    const http = makeHttp();
    const service = new DocumentRevisionDraftService(http);
    const result = await service.createDraft(makeInput());
    expect(result.ok).toBe(true);
    expect(result.draft?.id).toBe('draft-1');
    expect(http.post).toHaveBeenCalledWith(
      '/api/document/publication/createDraft',
      expect.objectContaining({ documentId: 'DOC-2024-001', title: '质量手册修订' }),
    );
  });

  it('returns validation error without calling the API', async () => {
    const http = makeHttp();
    const service = new DocumentRevisionDraftService(http);
    const result = await service.createDraft(makeInput({ documentId: '' }));
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('INVALID_DOCUMENT_ID');
    expect(http.post).not.toHaveBeenCalled();
  });

  it('rejects duplicate submissions idempotently', async () => {
    const http = makeHttp();
    const service = new DocumentRevisionDraftService(http);
    const input = makeInput();
    const first = await service.createDraft(input);
    const second = await service.createDraft(input);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    expect(second.error?.code).toBe('DUPLICATE_SUBMISSION');
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('maps transport failures to NETWORK_ERROR', async () => {
    const http = makeHttp(async () => {
      throw new Error('boom');
    });
    const service = new DocumentRevisionDraftService(http);
    const result = await service.createDraft(makeInput());
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('NETWORK_ERROR');
  });
});

describe('buildSubmissionKey', () => {
  it('is stable for equivalent inputs', () => {
    const a = buildSubmissionKey(makeInput());
    const b = buildSubmissionKey(makeInput({ title: ' 质量手册修订 ' }));
    expect(a).toBe(b);
  });

  it('differs when content changes', () => {
    const a = buildSubmissionKey(makeInput());
    const b = buildSubmissionKey(makeInput({ content: '另一份正文' }));
    expect(a).not.toBe(b);
  });
});
