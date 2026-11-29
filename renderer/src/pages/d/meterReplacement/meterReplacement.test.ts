import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  ERROR_CODES,
  createMeterReplacementService,
  validateSubmitPayload,
  type MeterReplacementOrder,
  type MeterReplacementSubmitResult,
  type TypedHttpClient,
} from './meterReplacement.js';

function makeClient(overrides?: Partial<Record<keyof TypedHttpClient, unknown>>): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ items: [] as MeterReplacementOrder[] })),
    post: vi.fn(async () => ({ orderId: 'ORD-1', accepted: true, message: 'ok' })),
    ...overrides,
  } as unknown as TypedHttpClient;
}

const validPayload = {
  orderId: 'ORD-1',
  oldMeterNo: 'M-0001',
  newMeterNo: 'M-0002',
  reading: 123.5,
  operator: 'alice',
  remark: '正常换表',
};

describe('validateSubmitPayload', () => {
  it('正常路径：合法输入通过校验', () => {
    const res = validateSubmitPayload(validPayload);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.orderId).toBe('ORD-1');
      expect(res.value.reading).toBe(123.5);
    }
  });

  it('参数非法：新旧表号相同被拒绝', () => {
    const res = validateSubmitPayload({ ...validPayload, newMeterNo: 'M-0001' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ERROR_CODES.INVALID_METER_NO);
    }
  });

  it('参数非法：读数为负被拒绝', () => {
    const res = validateSubmitPayload({ ...validPayload, reading: -1 });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ERROR_CODES.INVALID_READING);
    }
  });
});

describe('createMeterReplacementService', () => {
  it('正常路径：listOrders 返回工单列表', async () => {
    const orders: MeterReplacementOrder[] = [
      {
        orderId: 'ORD-1',
        meterNo: 'M-0001',
        customerName: '张三',
        address: '某路 1 号',
        status: 'PENDING',
        plannedDate: '2024-06-01',
      },
    ];
    const client = makeClient({ get: vi.fn(async () => ({ items: orders })) } as unknown as Parameters<typeof makeClient>[0]);
    const service = createMeterReplacementService(client);
    const result = await service.listOrders();
    expect(result).toHaveLength(1);
    expect(result[0]?.orderId).toBe('ORD-1');
  });

  it('参数非法：submit 校验失败抛出 ApiError', async () => {
    const client = makeClient();
    const service = createMeterReplacementService(client);
    await expect(
      service.submit({ ...validPayload, operator: '' }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_OPERATOR });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：同一工单第二次提交被幂等拦截', async () => {
    const client = makeClient({
      post: vi.fn(async () => ({ orderId: 'ORD-1', accepted: true, message: 'ok' }) as MeterReplacementSubmitResult),
    });
    const service = createMeterReplacementService(client);
    const first = await service.submit(validPayload);
    expect(first.accepted).toBe(true);
    await expect(service.submit(validPayload)).rejects.toBeInstanceOf(ApiError);
    await expect(service.submit(validPayload)).rejects.toMatchObject({
      code: ERROR_CODES.DUPLICATE_SUBMIT,
    });
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});
