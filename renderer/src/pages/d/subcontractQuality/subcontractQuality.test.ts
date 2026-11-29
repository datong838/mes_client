import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  createQualityService,
  validateClosePayload,
  validateListQuery,
  validateReworkPayload,
  type HttpClientLike,
  type RecoveryListResult,
  type RecoveryRecord,
} from './subcontractQuality.js';

function makeRecord(overrides: Partial<RecoveryRecord> = {}): RecoveryRecord {
  return {
    id: 'R-001',
    dispatchNo: 'DSP-2024-0001',
    supplierName: '华东精工',
    materialCode: 'M-1001',
    materialName: '法兰盘',
    receivedQty: 100,
    qualifiedQty: 90,
    rejectedQty: 10,
    status: 'PENDING',
    receivedAt: '2024-05-01T08:00:00Z',
    inspector: '张三',
    remark: '',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClientLike> = {}): HttpClientLike {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => makeRecord()),
    ...overrides,
  } as unknown as HttpClientLike;
}

describe('subcontractQuality 校验层', () => {
  it('正常路径：合法查询与合法返工/关闭参数返回 null', () => {
    expect(validateListQuery({ status: 'REWORK', keyword: 'DSP', page: 1, pageSize: 20 })).toBeNull();
    expect(validateReworkPayload({ recordId: 'R-001', reworkQty: 5, reason: '尺寸超差' })).toBeNull();
    expect(validateClosePayload({ recordId: 'R-001', conclusion: '返工完成，合格入库' })).toBeNull();
  });

  it('参数非法：页码、状态、返工数量、原因、结论均被拦截', () => {
    expect(validateListQuery({ page: 0 })?.code).toBe('INVALID_PAGE');
    expect(validateListQuery({ pageSize: 999 })?.code).toBe('INVALID_PAGE_SIZE');
    expect(validateListQuery({ status: 'BAD' as never })?.code).toBe('INVALID_STATUS');
    expect(validateReworkPayload({ recordId: '', reworkQty: 1, reason: 'xx' })?.code).toBe('INVALID_RECORD_ID');
    expect(validateReworkPayload({ recordId: 'R-001', reworkQty: 0, reason: 'xx' })?.code).toBe('INVALID_REWORK_QTY');
    expect(validateReworkPayload({ recordId: 'R-001', reworkQty: 1, reason: 'x' })?.code).toBe('INVALID_REASON');
    expect(validateClosePayload({ recordId: 'R-001', conclusion: '' })?.code).toBe('INVALID_CONCLUSION');
  });

  it('重复提交（幂等）：同一幂等键重复调用 rework 只透传同一 key，服务端可去重', async () => {
    const post = vi.fn(async () => makeRecord({ status: 'REWORK' }));
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const service = createQualityService(http);
    const payload = { recordId: 'R-001', reworkQty: 3, reason: '毛刺' };
    const key = 'idem-fixed-key';
    const first = await service.rework(payload, key);
    const second = await service.rework(payload, key);
    expect(first.id).toBe(second.id);
    expect(post).toHaveBeenCalledTimes(2);
    const calls = post.mock.calls as unknown as Array<[string, unknown, Record<string, string>]>;
    expect(calls[0][2]['Idempotency-Key']).toBe(key);
    expect(calls[1][2]['Idempotency-Key']).toBe(key);
  });
});

describe('subcontractQuality 服务层', () => {
  it('正常路径：list 透传查询参数并返回分页结果', async () => {
    const result: RecoveryListResult = { items: [makeRecord()], total: 1, page: 1, pageSize: 20 } as unknown as RecoveryListResult;
    const get = vi.fn(async () => result);
    const service = createQualityService(makeHttp({ get } as unknown as Parameters<typeof makeHttp>[0]));
    const data = await service.list({ status: 'PENDING', keyword: 'DSP', page: 1, pageSize: 20 });
    expect(data.total).toBe(1);
    expect(get).toHaveBeenCalledWith('/recovery', {
      status: 'PENDING',
      keyword: 'DSP',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：list 与 detail 在本地直接抛 ApiError，不发起请求', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 }));
    const service = createQualityService(makeHttp({ get } as unknown as Parameters<typeof makeHttp>[0]));
    await expect(service.list({ page: -1 })).rejects.toBeInstanceOf(ApiError);
    await expect(service.detail('')).rejects.toMatchObject({ code: 'INVALID_RECORD_ID' });
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：close 使用同一幂等键重复提交，结果一致且 key 不变', async () => {
    const post = vi.fn(async () => makeRecord({ status: 'CLOSED' }));
    const service = createQualityService(makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]));
    const payload = { recordId: 'R-001', conclusion: '返工合格，关闭' };
    const key = 'close-idem-1';
    const a = await service.close(payload, key);
    const b = await service.close(payload, key);
    expect(a.status).toBe('CLOSED');
    expect(b.status).toBe('CLOSED');
    const calls = post.mock.calls as unknown as Array<[string, unknown, Record<string, string>]>;
    expect(calls).toHaveLength(2);
    expect(calls[0][0]).toBe('/close');
    expect(calls[0][2]['Idempotency-Key']).toBe(key);
    expect(calls[1][2]['Idempotency-Key']).toBe(key);
  });
});
