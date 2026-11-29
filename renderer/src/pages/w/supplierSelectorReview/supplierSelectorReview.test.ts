import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  createHttpClient,
  createRequestId,
  createSupplierService,
  validateListQuery,
  validateReviewPayload,
  type HttpClient,
  type SupplierListResult,
  type ReviewSubmitResult,
} from './supplierSelectorReview.js';

function makeClient(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 10 })),
    post: vi.fn(async () => ({
      reviewId: 'r-1',
      requestId: 'req-1',
      supplierIds: ['s-1'],
      status: 'submitted',
      submittedAt: new Date().toISOString(),
    })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('supplierSelectorReview service', () => {
  it('正常路径：拉取供应商列表并提交评审', async () => {
    const listResult: SupplierListResult = {
      items: [
        { id: 's-1', code: 'SUP001', name: '供应商一', category: '电子', status: 'active', rating: 4.5 },
      ],
      total: 1,
      page: 1,
      pageSize: 10,
    };
    const submitResult: ReviewSubmitResult = {
      reviewId: 'r-1',
      requestId: 'req-1',
      supplierIds: ['s-1'],
      status: 'submitted',
      submittedAt: '2024-01-01T00:00:00.000Z',
    } as unknown as ReviewSubmitResult;
    const client = makeClient({
      get: vi.fn(async () => listResult),
      post: vi.fn(async () => submitResult),
    });
    const service = createSupplierService(client);

    const list = await service.listSuppliers({ keyword: '供应', page: 1, pageSize: 10 });
    expect(list.items).toHaveLength(1);
    expect(list.items[0]?.code).toBe('SUP001');

    const submitted = await service.submitReview({ requestId: 'req-1', supplierIds: ['s-1'] });
    expect(submitted.reviewId).toBe('r-1');
    expect(submitted.status).toBe('submitted');
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：分页与提交载荷校验抛错', async () => {
    expect(() => validateListQuery({ page: 0, pageSize: 10 })).toThrowError(ApiError);
    expect(() => validateListQuery({ page: 1, pageSize: 0 })).toThrowError(ApiError);
    expect(() => validateListQuery({ page: 1, pageSize: 10, keyword: 'x'.repeat(101) })).toThrowError(ApiError);

    expect(() => validateReviewPayload({ requestId: '', supplierIds: ['s-1'] })).toThrowError(ApiError);
    expect(() => validateReviewPayload({ requestId: 'r', supplierIds: [] })).toThrowError(ApiError);
    expect(() => validateReviewPayload({ requestId: 'r', supplierIds: ['s-1', 's-1'] })).toThrowError(ApiError);

    const service = createSupplierService(makeClient());
    await expect(service.listSuppliers({ page: -1, pageSize: 10 })).rejects.toBeInstanceOf(ApiError);
    await expect(service.submitReview({ requestId: 'r', supplierIds: [] })).rejects.toBeInstanceOf(ApiError);
  });

  it('重复提交（幂等）：同一 requestId 返回 duplicated 且不重复创建', async () => {
    const seen = new Map<string, ReviewSubmitResult>();
    const post = vi.fn(async (path: string, body: unknown) => {
      void path;
      const payload = body as { requestId: string; supplierIds: string[] };
      const existing = seen.get(payload.requestId);
      if (existing) {
        return { ...existing, status: 'duplicated' as const };
      }
      const created: ReviewSubmitResult = {
        reviewId: `r-${seen.size + 1}`,
        requestId: payload.requestId,
        supplierIds: payload.supplierIds,
        status: 'submitted',
        submittedAt: '2024-01-01T00:00:00.000Z',
      } as unknown as ReviewSubmitResult;
      seen.set(payload.requestId, created);
      return created;
    });
    const service = createSupplierService(makeClient({ post } as unknown as Parameters<typeof makeClient>[0]));

    const requestId = createRequestId('test');
    const first = await service.submitReview({ requestId, supplierIds: ['s-1'] });
    const second = await service.submitReview({ requestId, supplierIds: ['s-1'] });

    expect(first.status).toBe('submitted');
    expect(second.status).toBe('duplicated');
    expect(second.reviewId).toBe(first.reviewId);
    expect(seen.size).toBe(1);
    expect(post).toHaveBeenCalledTimes(2);
  });
});

describe('createHttpClient', () => {
  it('正常路径：GET 拼接查询串并解析 JSON', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ items: [], total: 0, page: 1, pageSize: 10 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const client = createHttpClient({ baseUrl: 'http://localhost:3000/', fetchImpl });
    const result = await client.get<SupplierListResult>('/api/tnet/suppliers', { page: 1, pageSize: 10, keyword: 'a' });
    expect(result.total).toBe(0);
    const calledUrl = (fetchImpl as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0]?.[0];
    expect(calledUrl).toBe('http://localhost:3000/api/tnet/suppliers?page=1&pageSize=10&keyword=a');
  });

  it('参数非法：非 2xx 响应抛 ApiError 并携带错误码', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ code: 'BAD_REQUEST', message: '非法请求' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const client = createHttpClient({ baseUrl: 'http://localhost:3000', fetchImpl });
    await expect(client.get('/api/tnet/suppliers', { page: 1, pageSize: 10 })).rejects.toMatchObject({
      code: 'BAD_REQUEST',
    });
  });

  it('重复提交（幂等）：POST 同一 requestId 两次均成功返回', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ reviewId: 'r-1', requestId: 'req-x', supplierIds: ['s-1'], status: 'submitted', submittedAt: '2024-01-01T00:00:00.000Z' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const client = createHttpClient({ baseUrl: 'http://localhost:3000', fetchImpl });
    const body = { requestId: 'req-x', supplierIds: ['s-1'] };
    const a = await client.post<ReviewSubmitResult>('/api/tnet/supplier-reviews', body);
    const b = await client.post<ReviewSubmitResult>('/api/tnet/supplier-reviews', body);
    expect(a.reviewId).toBe('r-1');
    expect(b.reviewId).toBe('r-1');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
