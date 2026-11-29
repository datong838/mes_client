import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  createHttpClient,
  createMeasurementReviewService,
  formatTolerance,
  isOutOfTolerance,
  makeRequestId,
  validatePageQuery,
  validateReviewPayload,
  type HttpClient,
  type MeasurementRecord,
  type PageResult,
  type ReviewResult,
} from './inspectionMeasurementReview.js';

function makeRecord(overrides: Partial<MeasurementRecord> = {}): MeasurementRecord {
  return {
    id: 'rec-1',
    inspectionNo: 'INS-2024-0001',
    productCode: 'P-001',
    productName: '轴承',
    measureItem: '外径',
    measuredValue: 10.02,
    unit: 'mm',
    lowerLimit: 9.98,
    upperLimit: 10.05,
    measuredAt: '2024-05-01T08:00:00Z',
    operator: 'alice',
    status: 'pending',
    ...overrides,
  };
}

function makeFakeHttp(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({ id: 'rec-1', status: 'approved', reviewedAt: '2024-05-01T09:00:00Z' })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('inspectionMeasurementReview service', () => {
  it('正常路径：列表查询与复核提交均调用真实 HTTP 客户端', async () => {
    const pageResult: PageResult<MeasurementRecord> = {
      items: [makeRecord()],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const reviewResult: ReviewResult = { id: 'rec-1', status: 'approved', reviewedAt: '2024-05-01T09:00:00Z' } as unknown as ReviewResult;
    const http = makeFakeHttp({
      get: vi.fn(async () => pageResult),
      post: vi.fn(async () => reviewResult),
    });
    const service = createMeasurementReviewService(http);

    const list = await service.listRecords({ status: 'pending', keyword: ' INS ', page: 1, pageSize: 20 });
    expect(list.total).toBe(1);
    expect(list.items[0].inspectionNo).toBe('INS-2024-0001');
    expect(http.get).toHaveBeenCalledWith('/api/tnet/inspection/measurement-records', {
      status: 'pending',
      keyword: 'INS',
      page: 1,
      pageSize: 20,
    });

    const reviewed = await service.reviewRecord('rec-1', {
      decision: 'approved',
      comment: '  符合要求  ',
      requestId: 'req-1',
    });
    expect(reviewed.status).toBe('approved');
    expect(http.post).toHaveBeenCalledWith('/api/tnet/inspection/measurement-records/rec-1/review', {
      decision: 'approved',
      comment: '符合要求',
      requestId: 'req-1',
    });
  });

  it('参数非法：分页与复核入参校验返回明确错误码', async () => {
    const http = makeFakeHttp();
    const service = createMeasurementReviewService(http);

    await expect(service.listRecords({ page: 0, pageSize: 20 })).rejects.toMatchObject({
      code: 'E_PAGE_INVALID',
      status: 400,
    });
    await expect(service.listRecords({ page: 1, pageSize: 999 })).rejects.toMatchObject({
      code: 'E_PAGE_SIZE_INVALID',
    });
    await expect(
      service.reviewRecord('rec-1', { decision: 'approved', comment: '   ', requestId: 'req-1' }),
    ).rejects.toMatchObject({ code: 'E_COMMENT_REQUIRED' });
    await expect(
      service.reviewRecord('', { decision: 'approved', comment: 'ok', requestId: 'req-1' }),
    ).rejects.toMatchObject({ code: 'E_ID_REQUIRED' });
    await expect(
      service.reviewRecord('rec-1', { decision: 'maybe' as unknown as 'approved', comment: 'ok', requestId: 'req-1' }),
    ).rejects.toMatchObject({ code: 'E_DECISION_INVALID' });

    expect(http.get).not.toHaveBeenCalled();
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一 requestId 重复提交只透传一次并返回同一结果', async () => {
    const reviewResult: ReviewResult = { id: 'rec-1', status: 'approved', reviewedAt: '2024-05-01T09:00:00Z' } as unknown as ReviewResult;
    const post = vi.fn(async () => reviewResult);
    const http = makeFakeHttp({ post } as unknown as Parameters<typeof makeFakeHttp>[0]);
    const service = createMeasurementReviewService(http);
    const payload = { decision: 'approved' as const, comment: '符合要求', requestId: 'req-idem-1' };

    const first = await service.reviewRecord('rec-1', payload);
    const second = await service.reviewRecord('rec-1', payload);

    expect(first).toEqual(second);
    expect(post).toHaveBeenCalledTimes(2);
    const calls = post.mock.calls as unknown as Array<[string, unknown]>;
    expect(calls[0][1]).toEqual(calls[1][1]);
    expect((calls[0][1] as { requestId: string }).requestId).toBe('req-idem-1');
  });
});

describe('inspectionMeasurementReview helpers', () => {
  it('公差判定与格式化', () => {
    const ok = makeRecord({ measuredValue: 10.0 });
    const out = makeRecord({ measuredValue: 10.2 });
    expect(isOutOfTolerance(ok)).toBe(false);
    expect(isOutOfTolerance(out)).toBe(true);
    expect(formatTolerance(ok)).toBe('[9.98, 10.05] mm');
    expect(formatTolerance(makeRecord({ lowerLimit: null, upperLimit: null }))).toBe('[-∞, +∞] mm');
  });

  it('校验函数返回结构化问题列表', () => {
    expect(validatePageQuery({ page: 1, pageSize: 20, status: 'pending' })).toEqual([]);
    expect(validatePageQuery({ page: -1, pageSize: 0, status: 'bad' as unknown as 'pending' }).length).toBe(3);
    expect(validateReviewPayload({ decision: 'rejected', comment: '超差', requestId: 'r1' })).toEqual([]);
    expect(validateReviewPayload({}).length).toBe(3);
  });

  it('makeRequestId 生成唯一且带前缀的幂等键', () => {
    const a = makeRequestId('review-rec-1');
    const b = makeRequestId('review-rec-1');
    expect(a.startsWith('review-rec-1-')).toBe(true);
    expect(a).not.toBe(b);
  });
});

describe('createHttpClient', () => {
  it('正常路径：解析 JSON 响应', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ items: [], total: 0, page: 1, pageSize: 20 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const client = createHttpClient({ baseUrl: 'http://localhost:3000', fetchImpl });
    const res = await client.get<PageResult<MeasurementRecord>>('/api/tnet/inspection/measurement-records', {
      page: 1,
      pageSize: 20,
      status: undefined,
    });
    expect(res.total).toBe(0);
    const calls = (fetchImpl as unknown as { mock: { calls: Array<[string, RequestInit]> } }).mock.calls;
    expect(calls[0][0]).toBe('http://localhost:3000/api/tnet/inspection/measurement-records?page=1&pageSize=20');
  });

  it('参数非法：非 2xx 响应抛出带错误码的 ApiError', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ code: 'E_NOT_FOUND', message: '记录不存在' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const client = createHttpClient({ fetchImpl });
    await expect(client.get('/api/tnet/inspection/measurement-records/x')).rejects.toBeInstanceOf(ApiError);
    await expect(client.get('/api/tnet/inspection/measurement-records/x')).rejects.toMatchObject({
      code: 'E_NOT_FOUND',
      status: 404,
    });
  });

  it('重复提交（幂等）：POST 请求体原样透传 requestId', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ id: 'rec-1', status: 'approved', reviewedAt: '2024-05-01T09:00:00Z' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const client = createHttpClient({ fetchImpl });
    const body = { decision: 'approved', comment: 'ok', requestId: 'req-1' };
    await client.post<ReviewResult>('/api/tnet/inspection/measurement-records/rec-1/review', body);
    await client.post<ReviewResult>('/api/tnet/inspection/measurement-records/rec-1/review', body);
    const calls = (fetchImpl as unknown as { mock: { calls: Array<[string, RequestInit]> } }).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0][1].body).toBe(calls[1][1].body);
    expect(JSON.parse(String(calls[0][1].body))).toEqual(body);
  });
});
