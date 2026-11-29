import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  createReportAmendRepo,
  createReportAmendService,
  createReportAmendHandler,
  createIdempotentHandler,
  type HttpClient,
  type ReportAmendDraft,
  type ReportAmendResult,
} from './reportAmend.js';

const sampleDraft: ReportAmendDraft = {
  draftId: 'D-001',
  status: 'DRAFT',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-02T00:00:00Z',
  lines: [
    {
      lineId: 'L-1',
      workOrderNo: 'WO-100',
      operationNo: 'OP-10',
      operatorId: 'U-9',
      reportedQty: 100,
      amendedQty: 95,
      unit: 'PCS',
      reason: '数量录入错误',
      amendedAt: '2024-01-02T00:00:00Z',
    },
  ],
} as unknown as ReportAmendDraft;

function makeHttp(impl: HttpClient['get']): HttpClient {
  return { get: impl };
}

function makeHandler(getImpl: HttpClient['get']) {
  const http = makeHttp(getImpl);
  const repo = createReportAmendRepo(http);
  const service = createReportAmendService(repo);
  return createReportAmendHandler(service);
}

describe('reportAmend handler', () => {
  it('正常路径：返回草稿数据', async () => {
    const get = vi.fn(async () => sampleDraft);
    const handler = makeHandler(get as unknown as Parameters<typeof makeHandler>[0]);
    const result = await handler.handle({ draftId: 'D-001' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.draftId).toBe('D-001');
      expect(result.data.lines).toHaveLength(1);
    }
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/tnet/page/reportAmend/draft', { draftId: 'D-001' });
  });

  it('参数非法：draftId 为空返回 INVALID_ARGUMENT 且不发起请求', async () => {
    const get = vi.fn(async () => sampleDraft);
    const handler = makeHandler(get as unknown as Parameters<typeof makeHandler>[0]);
    const result = await handler.handle({ draftId: '   ' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_ARGUMENT');
    }
    expect(get).not.toHaveBeenCalled();
  });

  it('参数非法：draftId 非字符串', () => {
    const validated = validateQuery({ draftId: 123 });
    expect(validated.ok).toBe(false);
    if (!validated.ok) {
      expect(validated.error.code).toBe('INVALID_ARGUMENT');
    }
  });

  it('重复提交（幂等）：并发相同 draftId 只发起一次请求', async () => {
    let resolveFn: ((v: ReportAmendDraft) => void) | undefined;
    const get = vi.fn(
      () =>
        new Promise<ReportAmendDraft>((resolve) => {
          resolveFn = resolve;
        }),
    );
    const base = makeHandler(get as unknown as Parameters<typeof makeHandler>[0]);
    const handler = createIdempotentHandler(base);

    const p1 = handler.handle({ draftId: 'D-001' });
    const p2 = handler.handle({ draftId: 'D-001' });
    expect(get).toHaveBeenCalledTimes(1);

    resolveFn?.(sampleDraft);
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(get).toHaveBeenCalledTimes(1);

    // 完成后再次提交会重新请求（幂等仅合并并发）
    const get2 = vi.fn(async () => sampleDraft);
    const handler2 = createIdempotentHandler(makeHandler(get2 as unknown as Parameters<typeof makeHandler>[0]));
    const r3: ReportAmendResult = await handler2.handle({ draftId: 'D-001' });
    expect(r3.ok).toBe(true);
    expect(get2).toHaveBeenCalledTimes(1);
  });

  it('服务端 404 映射为 NOT_FOUND', async () => {
    const get = vi.fn(async () => {
      throw new Error('HTTP 404 Not Found');
    });
    const handler = makeHandler(get as unknown as Parameters<typeof makeHandler>[0]);
    const result = await handler.handle({ draftId: 'D-404' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('NOT_FOUND');
    }
  });
});
