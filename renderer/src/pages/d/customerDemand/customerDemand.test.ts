import { describe, expect, it, vi } from 'vitest';
import {
  CustomerDemandService,
  ERROR_CODES,
  IdempotencyGuard,
  buildIdempotencyKey,
  validateAuthorizeDraft,
  validateCreateDemand,
  type CustomerDemand,
  type DemandApiClient,
  type PageResult,
} from './customerDemand.js';

function makeDemand(overrides: Partial<CustomerDemand> = {}): CustomerDemand {
  return {
    id: 'd-1',
    customerId: 'c-1',
    customerName: '示例客户',
    title: '示例需求',
    description: '示例描述',
    status: 'draft',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeClient(overrides: Partial<DemandApiClient> = {}): DemandApiClient {
  const page: PageResult<CustomerDemand> = {
    items: [makeDemand()],
    total: 1,
    page: 1,
    pageSize: 20,
  };
  return {
    listDemands: vi.fn(async () => page),
    createDemand: vi.fn(async (input) => makeDemand({ customerId: input.customerId, title: input.title })),
    authorizeDraft: vi.fn(async (input) => makeDemand({ id: input.demandId, status: 'authorized' })),
    ...overrides,
  };
}

describe('validateCreateDemand', () => {
  it('正常路径：合法输入通过校验并 trim', () => {
    const result = validateCreateDemand({ customerId: ' c-1 ', title: ' 标题 ', description: ' 描述 ' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual({ customerId: 'c-1', title: '标题', description: '描述' });
    }
  });

  it('参数非法：空客户 ID / 空标题 / 空描述', () => {
    const r1 = validateCreateDemand({ customerId: '', title: 't', description: 'd' });
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.error.code).toBe(ERROR_CODES.INVALID_CUSTOMER_ID);

    const r2 = validateCreateDemand({ customerId: 'c', title: '   ', description: 'd' });
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.error.code).toBe(ERROR_CODES.INVALID_TITLE);

    const r3 = validateCreateDemand({ customerId: 'c', title: 't', description: '' });
    expect(r3.ok).toBe(false);
    if (!r3.ok) expect(r3.error.code).toBe(ERROR_CODES.INVALID_DESCRIPTION);
  });

  it('重复提交：相同输入生成相同幂等键', () => {
    const a = { customerId: 'c-1', title: 't', description: 'd' };
    const b = { customerId: 'c-1', title: 't', description: 'd' };
    expect(buildIdempotencyKey(a)).toBe(buildIdempotencyKey(b));
  });
});

describe('validateAuthorizeDraft', () => {
  it('正常路径：合法输入通过', () => {
    const result = validateAuthorizeDraft({ demandId: 'd-1', operator: 'alice' });
    expect(result.ok).toBe(true);
  });

  it('参数非法：空 demandId / 空 operator', () => {
    const r1 = validateAuthorizeDraft({ demandId: '', operator: 'alice' });
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.error.code).toBe(ERROR_CODES.INVALID_DEMAND_ID);

    const r2 = validateAuthorizeDraft({ demandId: 'd-1', operator: '  ' });
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.error.code).toBe(ERROR_CODES.INVALID_OPERATOR);
  });

  it('重复提交：同一 demandId 重复授权由服务端幂等处理，校验层保持稳定', () => {
    const a = validateAuthorizeDraft({ demandId: 'd-1', operator: 'alice' });
    const b = validateAuthorizeDraft({ demandId: 'd-1', operator: 'alice' });
    expect(a).toEqual(b);
  });
});

describe('CustomerDemandService', () => {
  it('正常路径：list 归一化分页参数并调用客户端', async () => {
    const client = makeClient();
    const service = new CustomerDemandService(client);
    const result = await service.list({ page: 0, pageSize: 9999, keyword: '  abc  ' });
    expect(result.total).toBe(1);
    expect(client.listDemands).toHaveBeenCalledWith({ page: 1, pageSize: 20, keyword: 'abc' });
  });

  it('参数非法：create 校验失败抛错且不调用客户端', async () => {
    const client = makeClient();
    const service = new CustomerDemandService(client);
    await expect(service.create({ customerId: '', title: 't', description: 'd' })).rejects.toThrow(
      ERROR_CODES.INVALID_CUSTOMER_ID,
    );
    expect(client.createDemand).not.toHaveBeenCalled();
  });

  it('重复提交：并发相同输入只放行一次', async () => {
    let resolveCreate: ((value: CustomerDemand) => void) | undefined;
    const pending = new Promise<CustomerDemand>((resolve) => {
      resolveCreate = resolve;
    });
    const client = makeClient({
      createDemand: vi.fn(() => pending),
    });
    const service = new CustomerDemandService(client);
    const input = { customerId: 'c-1', title: 't', description: 'd' };

    const first = service.create(input);
    await expect(service.create(input)).rejects.toThrow(ERROR_CODES.DUPLICATE_SUBMIT);
    expect(client.createDemand).toHaveBeenCalledTimes(1);

    resolveCreate?.(makeDemand());
    await expect(first).resolves.toMatchObject({ id: 'd-1' });
  });

  it('正常路径：authorizeDraft 调用客户端并返回已授权需求', async () => {
    const client = makeClient();
    const service = new CustomerDemandService(client);
    const result = await service.authorizeDraft({ demandId: 'd-1', operator: 'alice' });
    expect(result.status).toBe('authorized');
    expect(client.authorizeDraft).toHaveBeenCalledWith({ demandId: 'd-1', operator: 'alice' });
  });
});

describe('IdempotencyGuard', () => {
  it('正常路径：首次获取成功', () => {
    const guard = new IdempotencyGuard();
    expect(guard.tryAcquire('k')).toBe(true);
    expect(guard.has('k')).toBe(true);
  });

  it('参数非法：空 key 也可被追踪（不抛错）', () => {
    const guard = new IdempotencyGuard();
    expect(guard.tryAcquire('')).toBe(true);
    expect(guard.tryAcquire('')).toBe(false);
  });

  it('重复提交：release 后可再次获取', () => {
    const guard = new IdempotencyGuard();
    expect(guard.tryAcquire('k')).toBe(true);
    expect(guard.tryAcquire('k')).toBe(false);
    guard.release('k');
    expect(guard.tryAcquire('k')).toBe(true);
  });
});
