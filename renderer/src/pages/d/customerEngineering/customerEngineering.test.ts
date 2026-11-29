import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  createCustomerEngineeringService,
  validateConfirmPayload,
  validateQuery,
  type CustomerEngineeringConfirmation,
  type HttpClientLike,
} from './customerEngineering.js';

function makeItem(overrides: Partial<CustomerEngineeringConfirmation> = {}): CustomerEngineeringConfirmation {
  return {
    id: 'ce-1',
    customerCode: 'C001',
    customerName: '客户甲',
    projectCode: 'P001',
    projectName: '项目甲',
    bomRevisionId: 'bom-1',
    bomRevisionCode: 'BOM-A.1',
    status: 'PENDING',
    requestedBy: 'alice',
    requestedAt: '2024-05-01T08:00:00Z',
    confirmedBy: null,
    confirmedAt: null,
    remark: '',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClientLike> = {}): HttpClientLike {
  return {
    get: vi.fn(async () => ({ items: [makeItem()], total: 1, page: 1, pageSize: 20 })),
    post: vi.fn(async () => makeItem({ status: 'CONFIRMED', confirmedBy: 'bob', confirmedAt: '2024-05-02T08:00:00Z' })),
    ...overrides,
  } as unknown as HttpClientLike;
}

describe('validateQuery', () => {
  it('正常路径：补全默认值', () => {
    const result = validateQuery({ keyword: '  甲  ' });
    expect(result).toEqual({ keyword: '甲', status: 'ALL', page: 1, pageSize: 20 });
  });

  it('参数非法：page/pageSize/status 非法抛 INVALID_ARGUMENT', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(ApiError);
    expect(() => validateQuery({ pageSize: 500 })).toThrowError(/pageSize/);
    expect(() => validateQuery({ status: 'BAD' as never })).toThrowError(/status/);
  });

  it('重复提交：相同查询参数校验结果稳定（幂等）', () => {
    const a = validateQuery({ keyword: 'k', status: 'PENDING', page: 2, pageSize: 10 });
    const b = validateQuery({ keyword: 'k', status: 'PENDING', page: 2, pageSize: 10 });
    expect(a).toEqual(b);
  });
});

describe('validateConfirmPayload', () => {
  it('正常路径：trim 后返回', () => {
    expect(validateConfirmPayload({ id: ' ce-1 ', decision: 'CONFIRMED', remark: ' ok ' })).toEqual({
      id: 'ce-1',
      decision: 'CONFIRMED',
      remark: 'ok',
    });
  });

  it('参数非法：空 id / 非法 decision / 超长 remark', () => {
    expect(() => validateConfirmPayload({ id: '  ', decision: 'CONFIRMED' })).toThrowError(/id/);
    expect(() => validateConfirmPayload({ id: 'ce-1', decision: 'X' as never })).toThrowError(/decision/);
    expect(() => validateConfirmPayload({ id: 'ce-1', decision: 'CONFIRMED', remark: 'x'.repeat(501) })).toThrowError(
      /remark/,
    );
  });

  it('重复提交：同一 payload 校验结果一致（幂等）', () => {
    const p = { id: 'ce-1', decision: 'REJECTED' as const, remark: 'r' };
    expect(validateConfirmPayload(p)).toEqual(validateConfirmPayload(p));
  });
});

describe('createCustomerEngineeringService', () => {
  it('正常路径：list 调用真 API 并解析响应', async () => {
    const http = makeHttp();
    const service = createCustomerEngineeringService(http);
    const result = await service.list({ keyword: '甲', status: 'PENDING', page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.id).toBe('ce-1');
    expect(http.get).toHaveBeenCalledWith('/api/tnet/customer-engineering/list', {
      keyword: '甲',
      status: 'PENDING',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：不发起请求直接抛错', async () => {
    const http = makeHttp();
    const service = createCustomerEngineeringService(http);
    await expect(service.list({ page: -1 })).rejects.toThrowError(ApiError);
    await expect(service.confirm({ id: '', decision: 'CONFIRMED' })).rejects.toThrowError(ApiError);
    expect(http.get).not.toHaveBeenCalled();
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：confirm 幂等返回同一结果', async () => {
    const http = makeHttp();
    const service = createCustomerEngineeringService(http);
    const first = await service.confirm({ id: 'ce-1', decision: 'CONFIRMED' });
    const second = await service.confirm({ id: 'ce-1', decision: 'CONFIRMED' });
    expect(first).toEqual(second);
    expect(http.post).toHaveBeenCalledTimes(2);
  });

  it('响应非法：字段缺失抛 INVALID_RESPONSE', async () => {
    const http = makeHttp({ get: vi.fn(async () => ({ items: [{ id: 1 }], total: 1 })) } as unknown as Parameters<typeof makeHttp>[0]);
    const service = createCustomerEngineeringService(http);
    await expect(service.list({})).rejects.toThrowError(/INVALID_RESPONSE|类型非法/);
  });
});
