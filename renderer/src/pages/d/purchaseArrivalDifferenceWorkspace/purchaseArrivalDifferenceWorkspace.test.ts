import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  createArrivalDifferenceService,
  validateQuery,
  validateResolvePayload,
  type ArrivalDifferenceRow,
  type DifferencePage,
  type HttpClientLike,
} from './purchaseArrivalDifferenceWorkspace.js';

/** 服务端 purchase/arrival-difference 的真实返回样本（字段名逐一对照过） */
const sampleRow: ArrivalDifferenceRow = {
  diffId: 'CG2026110101-1',
  batchNo: '6063-T5',
  purchaseOrderNo: 'CG2026110101',
  materialCode: 'XD-01-0367',
  materialName: 'φ180*150',
  unit: 'KG',
  expectedQty: 1000,
  arrivedQty: 1120,
  differenceQty: 120,
  differenceRate: 12,
  supplierCode: '03',
  status: 'OVER',
  resolution: null,
};

const samplePage: DifferencePage = {
  items: [sampleRow],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('validateQuery', () => {
  it('正常路径：默认 ALL + 第 1 页 20 条', () => {
    expect(validateQuery({}).ok).toBe(true);
  });

  it('参数非法：状态不在 ALL/OVER/SHORT/RESOLVED 内被拒', () => {
    const r = validateQuery({ status: 'PENDING' as never });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('INVALID_STATUS');
  });

  it('参数非法：page/pageSize 越界被拒', () => {
    expect(validateQuery({ page: 0 }).code).toBe('INVALID_PAGE');
    expect(validateQuery({ pageSize: 500 }).code).toBe('INVALID_PAGE_SIZE');
  });
});

describe('validateResolvePayload', () => {
  it('正常路径：accept/return/replenish/writeoff 均通过', () => {
    for (const resolution of ['accept', 'return', 'replenish', 'writeoff'] as const) {
      expect(validateResolvePayload({ diffId: 'X-1', resolution }).ok).toBe(true);
    }
  });

  it('参数非法：缺少 diffId', () => {
    expect(validateResolvePayload({ diffId: '  ', resolution: 'accept' }).code).toBe(
      'INVALID_DIFF_ID',
    );
  });

  it('参数非法：大写 ACCEPT/REJECT/PARTIAL 不再被接受（服务端只认小写四值）', () => {
    expect(validateResolvePayload({ diffId: 'X-1', resolution: 'ACCEPT' as never }).code).toBe(
      'INVALID_RESOLUTION',
    );
    expect(validateResolvePayload({ diffId: 'X-1', resolution: 'REJECT' as never }).code).toBe(
      'INVALID_RESOLUTION',
    );
  });

  it('参数非法：备注超 500 字被拒', () => {
    expect(
      validateResolvePayload({ diffId: 'X-1', resolution: 'accept', remark: 'x'.repeat(501) }).code,
    ).toBe('INVALID_REMARK');
  });
});

describe('createArrivalDifferenceService.fetchDifferences', () => {
  it('正常路径：把状态/关键字/分页透传给真接口', async () => {
    const get = vi.fn().mockResolvedValue(samplePage);
    const http: HttpClientLike = { get, post: vi.fn() };
    const service = createArrivalDifferenceService(http);
    const result = await service.fetchDifferences({
      status: 'OVER',
      keyword: 'CG2026',
      page: 2,
      pageSize: 50,
    });
    expect(result.total).toBe(1);
    expect(result.items[0]?.status).toBe('OVER');
    expect(get).toHaveBeenCalledWith('/api/tnet/purchase/arrival-difference', {
      status: 'OVER',
      keyword: 'CG2026',
      page: '2',
      pageSize: '50',
    });
  });

  it('默认不传状态时按 ALL 查询（不再要求先输批次号）', async () => {
    const get = vi.fn().mockResolvedValue(samplePage);
    const service = createArrivalDifferenceService({ get, post: vi.fn() });
    await service.fetchDifferences({});
    expect(get).toHaveBeenCalledWith('/api/tnet/purchase/arrival-difference', {
      status: 'ALL',
      keyword: '',
      page: '1',
      pageSize: '20',
    });
  });

  it('参数非法：状态非法时抛 ApiError 且不发请求', async () => {
    const get = vi.fn();
    const service = createArrivalDifferenceService({ get, post: vi.fn() });
    await expect(service.fetchDifferences({ status: 'X' as never })).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(get).not.toHaveBeenCalled();
  });
});

describe('createArrivalDifferenceService.resolveDifference', () => {
  it('正常路径：提交小写 resolution 并返回处理结果', async () => {
    const post = vi.fn().mockResolvedValue({
      diffId: sampleRow.diffId,
      resolution: 'accept',
      status: 'resolved',
      resolvedAt: '2026-12-03T12:00:00.000Z',
    });
    const service = createArrivalDifferenceService({ get: vi.fn(), post });
    const r = await service.resolveDifference({ diffId: sampleRow.diffId, resolution: 'accept' });
    expect(r.status).toBe('resolved');
    expect(post).toHaveBeenCalledWith('/api/tnet/purchase/arrival-difference/resolve', {
      diffId: sampleRow.diffId,
      resolution: 'accept',
      remark: '',
    });
  });

  it('参数非法：非法结论抛 ApiError 且不写库', async () => {
    const post = vi.fn();
    const service = createArrivalDifferenceService({ get: vi.fn(), post });
    await expect(
      service.resolveDifference({ diffId: 'X-1', resolution: 'REJECT' as never }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(post).not.toHaveBeenCalled();
  });

  it('幂等：同一 diffId 同结论重复提交，服务端返回 replayed 时如实透出', async () => {
    const post = vi.fn().mockResolvedValue({
      diffId: sampleRow.diffId,
      resolution: 'writeoff',
      status: 'resolved',
      replayed: true,
    });
    const service = createArrivalDifferenceService({ get: vi.fn(), post });
    const r = await service.resolveDifference({
      diffId: sampleRow.diffId,
      resolution: 'writeoff',
    });
    expect(r.replayed).toBe(true);
    expect(post).toHaveBeenCalledTimes(1);
  });
});
