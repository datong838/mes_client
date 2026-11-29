import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  createArrivalDifferenceService,
  validateBatchNo,
  validateResolvePayload,
  type ArrivalDifferenceRow,
  type HttpClientLike,
  type ResolveDifferenceResult,
} from './purchaseArrivalDifferenceWorkspace.js';

function createMockHttp(overrides?: Partial<HttpClientLike>): HttpClientLike {
  return {
    get: vi.fn(async () => ({ items: [] as ArrivalDifferenceRow[] })),
    post: vi.fn(async () => ({ diffId: 'D1', status: 'RESOLVED', resolvedAt: '2024-01-01T00:00:00Z' })),
    ...overrides,
  } as unknown as HttpClientLike;
}

describe('validateBatchNo', () => {
  it('正常路径：合法批次号通过校验', () => {
    expect(validateBatchNo('BATCH_2024-01')).toEqual({ ok: true });
  });

  it('参数非法：空批次号被拒绝', () => {
    const r = validateBatchNo('   ');
    expect(r.ok).toBe(false);
    expect(r.code).toBe('INVALID_BATCH_NO');
  });

  it('参数非法：含非法字符被拒绝', () => {
    const r = validateBatchNo('批次#01');
    expect(r.ok).toBe(false);
    expect(r.code).toBe('INVALID_BATCH_NO');
  });
});

describe('validateResolvePayload', () => {
  it('正常路径：合法载荷通过', () => {
    expect(
      validateResolvePayload({ diffId: 'D1', batchNo: 'B1', resolution: 'ACCEPT' }),
    ).toEqual({ ok: true });
  });

  it('参数非法：缺少 diffId', () => {
    const r = validateResolvePayload({ diffId: '', batchNo: 'B1', resolution: 'ACCEPT' });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('INVALID_DIFF_ID');
  });

  it('参数非法：非法 resolution', () => {
    const r = validateResolvePayload({
      diffId: 'D1',
      batchNo: 'B1',
      resolution: 'UNKNOWN' as unknown as 'ACCEPT',
    });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('INVALID_RESOLUTION');
  });
});

describe('createArrivalDifferenceService.fetchDifferences', () => {
  it('正常路径：返回差异列表', async () => {
    const rows: ArrivalDifferenceRow[] = [
      {
        diffId: 'D1',
        batchNo: 'B1',
        purchaseOrderNo: 'PO1',
        materialCode: 'M1',
        materialName: '螺丝',
        unit: '个',
        expectedQty: 100,
        arrivedQty: 98,
        differenceQty: -2,
        status: 'PENDING',
      },
    ];
    const http = createMockHttp({ get: vi.fn(async () => ({ items: rows })) } as unknown as Parameters<typeof createMockHttp>[0]);
    const service = createArrivalDifferenceService(http);
    const result = await service.fetchDifferences('B1');
    expect(result).toHaveLength(1);
    expect(result[0]?.diffId).toBe('D1');
    expect(http.get).toHaveBeenCalledWith('/api/tnet/purchase/arrival-difference', { batchNo: 'B1' });
  });

  it('参数非法：空批次号抛 ApiError 且不发起请求', async () => {
    const http = createMockHttp();
    const service = createArrivalDifferenceService(http);
    await expect(service.fetchDifferences('')).rejects.toBeInstanceOf(ApiError);
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交/幂等：相同批次号重复查询结果一致', async () => {
    const http = createMockHttp({ get: vi.fn(async () => ({ items: [] })) } as unknown as Parameters<typeof createMockHttp>[0]);
    const service = createArrivalDifferenceService(http);
    const a = await service.fetchDifferences('B1');
    const b = await service.fetchDifferences('B1');
    expect(a).toEqual(b);
    expect(http.get).toHaveBeenCalledTimes(2);
  });
});

describe('createArrivalDifferenceService.resolveDifference', () => {
  it('正常路径：提交处理结论成功', async () => {
    const result: ResolveDifferenceResult = {
      diffId: 'D1',
      status: 'RESOLVED',
      resolvedAt: '2024-01-01T00:00:00Z',
    } as unknown as ResolveDifferenceResult;
    const http = createMockHttp({ post: vi.fn(async () => result) } as unknown as Parameters<typeof createMockHttp>[0]);
    const service = createArrivalDifferenceService(http);
    const r = await service.resolveDifference({ diffId: 'D1', batchNo: 'B1', resolution: 'ACCEPT' });
    expect(r.status).toBe('RESOLVED');
    expect(http.post).toHaveBeenCalledWith('/api/tnet/purchase/arrival-difference/resolve', {
      diffId: 'D1',
      batchNo: 'B1',
      resolution: 'ACCEPT',
      remark: '',
    });
  });

  it('参数非法：非法 resolution 抛 ApiError 且不发起请求', async () => {
    const http = createMockHttp();
    const service = createArrivalDifferenceService(http);
    await expect(
      service.resolveDifference({
        diffId: 'D1',
        batchNo: 'B1',
        resolution: 'BAD' as unknown as 'ACCEPT',
      }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一 diffId 重复提交返回一致结果', async () => {
    const result: ResolveDifferenceResult = {
      diffId: 'D1',
      status: 'RESOLVED',
      resolvedAt: '2024-01-01T00:00:00Z',
    } as unknown as ResolveDifferenceResult;
    const post = vi.fn(async () => result);
    const http = createMockHttp({ post } as unknown as Parameters<typeof createMockHttp>[0]);
    const service = createArrivalDifferenceService(http);
    const payload = { diffId: 'D1', batchNo: 'B1', resolution: 'ACCEPT' as const };
    const first = await service.resolveDifference(payload);
    const second = await service.resolveDifference(payload);
    expect(first).toEqual(second);
    expect(post).toHaveBeenCalledTimes(2);
  });
});
