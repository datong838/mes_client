import { describe, it, expect, vi } from 'vitest';
import {
  createMoldRepairHandler,
  MoldRepairError,
  MoldRepairErrorCode,
  type HttpClient,
  type RepairOrder,
  type RepairQualification,
} from './moldRepair.js';

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  const order: RepairOrder = {
    id: 'RO-1',
    moldCode: 'M-001',
    moldName: '注塑模A',
    status: 'pending',
    applicant: '张三',
    createdAt: '2024-01-01T00:00:00Z',
  };
  const qual: RepairQualification = {
    id: 'Q-1',
    moldCode: 'M-001',
    moldName: '注塑模A',
    qualified: true,
    validUntil: '2025-01-01',
    inspector: '李四',
  };
  return {
    get: vi.fn(async (url: string) => {
      if (url.includes('/qualifications')) return [qual] as unknown;
      return [order] as unknown;
    }) as HttpClient['get'],
    post: vi.fn(async () => order) as HttpClient['post'],
    ...overrides,
  };
}

describe('moldRepair handler', () => {
  it('正常路径：查询工单与资格、创建工单', async () => {
    const http = makeHttp();
    const handler = createMoldRepairHandler({ http });

    const orders = await handler.listOrders({ status: 'pending', keyword: 'M-001' });
    expect(orders).toHaveLength(1);
    expect(orders[0]?.moldCode).toBe('M-001');

    const quals = await handler.listQualifications();
    expect(quals).toHaveLength(1);
    expect(quals[0]?.qualified).toBe(true);

    const created = await handler.createOrder({
      moldCode: 'M-001',
      applicant: '张三',
      remark: ' 需返修 ',
      idempotencyKey: 'key-1',
    });
    expect(created.id).toBe('RO-1');
    expect(http.post).toHaveBeenCalledTimes(1);
    const postArg = (http.post as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    expect(postArg?.[1]).toMatchObject({ moldCode: 'M-001', applicant: '张三', remark: '需返修' });
  });

  it('参数非法：空 moldCode / 非法 status / 超长 keyword 均抛 INVALID_PARAM', async () => {
    const handler = createMoldRepairHandler({ http: makeHttp() });

    await expect(
      handler.createOrder({ moldCode: '   ', applicant: '张三', idempotencyKey: 'k' }),
    ).rejects.toMatchObject({ code: MoldRepairErrorCode.INVALID_PARAM });

    await expect(
      handler.listOrders({ status: 'unknown' as never }),
    ).rejects.toMatchObject({ code: MoldRepairErrorCode.INVALID_PARAM });

    await expect(
      handler.listOrders({ keyword: 'x'.repeat(65) }),
    ).rejects.toMatchObject({ code: MoldRepairErrorCode.INVALID_PARAM });

    await expect(
      handler.createOrder({ moldCode: 'M-1', applicant: '张三', idempotencyKey: 'k', remark: 'r'.repeat(201) }),
    ).rejects.toBeInstanceOf(MoldRepairError);
  });

  it('重复提交：相同幂等键第二次抛 DUPLICATE_SUBMIT 且不重复调用 API', async () => {
    const http = makeHttp();
    const handler = createMoldRepairHandler({ http });
    const input = { moldCode: 'M-001', applicant: '张三', idempotencyKey: 'dup-key' };

    await handler.createOrder(input);
    await expect(handler.createOrder(input)).rejects.toMatchObject({
      code: MoldRepairErrorCode.DUPLICATE_SUBMIT,
    });
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('提交失败后释放幂等键，可重试成功', async () => {
    let attempt = 0;
    const http = makeHttp({
      post: vi.fn(async () => {
        attempt += 1;
        if (attempt === 1) {
          throw new MoldRepairError(MoldRepairErrorCode.SERVER_ERROR, 'boom', 500);
        }
        return {
          id: 'RO-2',
          moldCode: 'M-002',
          moldName: '注塑模B',
          status: 'pending',
          applicant: '王五',
          createdAt: '2024-01-02T00:00:00Z',
        } as RepairOrder;
      }) as HttpClient['post'],
    });
    const handler = createMoldRepairHandler({ http });
    const input = { moldCode: 'M-002', applicant: '王五', idempotencyKey: 'retry-key' };

    await expect(handler.createOrder(input)).rejects.toMatchObject({
      code: MoldRepairErrorCode.SERVER_ERROR,
    });
    const created = await handler.createOrder(input);
    expect(created.id).toBe('RO-2');
    expect(http.post).toHaveBeenCalledTimes(2);
  });
});
