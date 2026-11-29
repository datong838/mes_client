import { describe, expect, it, vi } from 'vitest';
import {
  DocumentReviewError,
  createDocumentReviewService,
  submissionKey,
  validateCreateDraftInput,
  validateSubmitReviewInput,
  type ApiClient,
  type DocumentVersion,
  type ReviewRecord,
} from './documentReview.js';

function makeClient(overrides: Partial<Record<keyof ApiClient, unknown>> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({ items: [] })),
    post: vi.fn(async () => ({})),
    ...overrides,
  } as ApiClient;
}

const sampleVersion: DocumentVersion = {
  id: 'ver-1',
  documentId: 'doc-1',
  versionNo: 1,
  title: '设计说明',
  status: 'in_review',
  author: 'alice',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

const sampleReview: ReviewRecord = {
  id: 'rev-1',
  versionId: 'ver-1',
  reviewer: 'bob',
  decision: 'approve',
  comment: '同意',
  createdAt: '2024-01-02T00:00:00Z',
} as unknown as ReviewRecord;

describe('documentReview service', () => {
  it('正常路径：加载版本、创建草稿、提交审阅', async () => {
    const client = makeClient({
      get: vi.fn(async () => ({ items: [sampleVersion] })),
      post: vi.fn(async (path: string) =>
        path.endsWith('createDraft') ? sampleVersion : sampleReview,
      ),
    });
    const service = createDocumentReviewService(client);

    const versions = await service.listVersions('doc-1');
    expect(versions).toHaveLength(1);
    expect(versions[0].id).toBe('ver-1');

    const draft = await service.createDraft({
      documentId: 'doc-1',
      title: '设计说明',
      author: 'alice',
    });
    expect(draft.id).toBe('ver-1');

    const review = await service.submitReview({
      versionId: 'ver-1',
      decision: 'approve',
      comment: '同意',
    });
    expect(review.id).toBe('rev-1');
    expect(client.post).toHaveBeenCalledTimes(2);
  });

  it('参数非法：空 documentId / 非法 decision / 审批缺意见', async () => {
    const service = createDocumentReviewService(makeClient());

    await expect(service.listVersions('   ')).rejects.toMatchObject({
      code: 'INVALID_DOCUMENT_ID',
    });

    expect(() =>
      validateSubmitReviewInput({
        versionId: 'ver-1',
        decision: 'unknown' as unknown as 'approve',
        comment: 'x',
      }),
    ).toThrowError(DocumentReviewError);

    expect(() =>
      validateSubmitReviewInput({ versionId: 'ver-1', decision: 'approve', comment: '  ' }),
    ).toThrowError(/审批\/驳回必须填写意见/);

    expect(() =>
      validateCreateDraftInput({ documentId: 'doc-1', title: '', author: 'alice' }),
    ).toThrowError(/title 不能为空/);
  });

  it('重复提交（幂等）：相同审阅意见第二次提交被拒绝', async () => {
    const client = makeClient({
      post: vi.fn(async () => sampleReview),
    });
    const service = createDocumentReviewService(client);
    const input = { versionId: 'ver-1', decision: 'approve' as const, comment: '同意' };

    const first = await service.submitReview(input);
    expect(first.id).toBe('rev-1');

    await expect(service.submitReview(input)).rejects.toMatchObject({
      code: 'DUPLICATE_SUBMISSION',
    });
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(submissionKey(input)).toBe('ver-1::approve::同意');
  });
});
