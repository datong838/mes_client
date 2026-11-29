import { describe, it, expect, vi } from 'vitest';
import {
  validateCreatePayload,
  buildIdempotencyKey,
  type ShiftHandoffCreatePayload,
  type ApiClientLike,
  type ShiftHandoffRecord,
  type ShiftHandoffListResponse,
} from './shiftHandoff.js';

function makePayload(overrides: Partial<ShiftHandoffCreatePayload> = {}): ShiftHandoffCreatePayload {
  return {
    shiftDate: '2024-05-20',
    fromShift: '早班',
    toShift: '中班',
    operator: '张三',
    items: [
      {
        taskNo: 'T-001',
        productName: '齿轮箱',
        workCenter: 'WC-01',
        quantity: 10,
        unit: '件',
        status: 'pending',
        note: '注意温度',
      },
    ],
    ...overrides,
  };
}

function makeApiClient(): ApiClientLike & {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
} {
  const record: ShiftHandoffRecord = {
    id: 'r1',
    shiftDate: '2024-05-20',
    fromShift: '早班',
    toShift: '中班',
    operator: '张三',
    items: [],
    createdAt: '2024-05-20T08:00:00Z',
  };
  const list: ShiftHandoffListResponse = { records: [record], total: 1 };
  return {
    get: vi.fn().mockResolvedValue(list),
    post: vi.fn().mockResolvedValue(record),
  };
}

describe('validateCreatePayload', () => {
  it('正常路径：合法交接单通过校验', () => {
    expect(validateCreatePayload(makePayload())).toBeNull();
  });

  it('参数非法：日期格式错误返回 INVALID_SHIFT_DATE', () => {
    const err = validateCreatePayload(makePayload({ shiftDate: '2024/05/20' }));
    expect(err?.code).toBe('INVALID_SHIFT_DATE');
  });

  it('参数非法：班次相同返回 INVALID_SHIFT', () => {
    const err = validateCreatePayload(makePayload({ toShift: '早班' }));
    expect(err?.code).toBe('INVALID_SHIFT');
  });

  it('参数非法：空任务列表返回 EMPTY_ITEMS', () => {
    const err = validateCreatePayload(makePayload({ items: [] }));
    expect(err?.code).toBe('EMPTY_ITEMS');
  });

  it('参数非法：数量非正数返回 INVALID_ITEM', () => {
    const payload = makePayload();
    payload.items[0].quantity = 0;
    const err = validateCreatePayload(payload);
    expect(err?.code).toBe('INVALID_ITEM');
  });
});

describe('buildIdempotencyKey', () => {
  it('正常路径：相同内容生成相同幂等键', () => {
    const a = buildIdempotencyKey(makePayload());
    const b = buildIdempotencyKey(makePayload());
    expect(a).toBe(b);
  });

  it('参数非法：不同交接人生成不同幂等键', () => {
    const a = buildIdempotencyKey(makePayload({ operator: '张三' }));
    const b = buildIdempotencyKey(makePayload({ operator: '李四' }));
    expect(a).not.toBe(b);
  });

  it('重复提交：任务顺序不同但内容一致时幂等键相同', () => {
    const base = makePayload();
    const second = {
      taskNo: 'T-002',
      productName: '轴承',
      workCenter: 'WC-02',
      quantity: 5,
      unit: '件',
      status: 'done' as const,
      note: '',
    };
    const a = buildIdempotencyKey({ ...base, items: [base.items[0], second] });
    const b = buildIdempotencyKey({ ...base, items: [second, base.items[0]] });
    expect(a).toBe(b);
  });
});

describe('apiClient 交互（接真 API 约定）', () => {
  it('正常路径：提交合法交接单调用 POST 接口', async () => {
    const client = makeApiClient();
    const payload = makePayload();
    expect(validateCreatePayload(payload)).toBeNull();
    await client.post<ShiftHandoffRecord>('/api/tnet/shift-handoff', payload);
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(client.post).toHaveBeenCalledWith('/api/tnet/shift-handoff', payload);
  });

  it('参数非法：校验失败时不调用 POST 接口', async () => {
    const client = makeApiClient();
    const payload = makePayload({ operator: '' });
    const err = validateCreatePayload(payload);
    expect(err?.code).toBe('INVALID_OPERATOR');
    if (!err) {
      await client.post('/api/tnet/shift-handoff', payload);
    }
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同幂等键第二次提交被拦截', async () => {
    const client = makeApiClient();
    const payload = makePayload();
    const submitted: Record<string, true> = {};
    const key = buildIdempotencyKey(payload);

    const submit = async (): Promise<string | null> => {
      const validation = validateCreatePayload(payload);
      if (validation) return validation.code;
      if (submitted[key]) return 'DUPLICATE_SUBMIT';
      await client.post('/api/tnet/shift-handoff', payload);
      submitted[key] = true;
      return null;
    };

    expect(await submit()).toBeNull();
    expect(await submit()).toBe('DUPLICATE_SUBMIT');
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});
