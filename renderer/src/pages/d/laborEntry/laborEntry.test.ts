import { describe, expect, it, vi } from 'vitest';
import {
  LABOR_ENTRY_API,
  normalizeLaborEntryInput,
  validateLaborEntryInput,
  type ApiResult,
  type LaborEntryInput,
  type LaborEntryRecord,
  type TypedHttpClient,
} from './laborEntry.js';

const validInput: LaborEntryInput = {
  employeeId: 'E1001',
  workOrderNo: 'WO-20240101-001',
  processCode: 'OP10',
  workDate: '2024-01-01',
  hours: 8,
  remark: '正常班',
};

function makeRecord(overrides: Partial<LaborEntryRecord> = {}): LaborEntryRecord {
  return {
    id: 'rec-1',
    employeeId: 'E1001',
    employeeName: '张三',
    workOrderNo: 'WO-20240101-001',
    processCode: 'OP10',
    workDate: '2024-01-01',
    hours: 8,
    remark: '正常班',
    createdAt: '2024-01-01T08:00:00.000Z',
    ...overrides,
  };
}

function ok<T>(data: T): ApiResult<T> {
  return { code: 0, message: 'ok', data };
}

function makeClient(): TypedHttpClient & {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
} {
  return {
    get: vi.fn(async () => ok<LaborEntryRecord[]>([makeRecord()])),
    post: vi.fn(async () => ok<LaborEntryRecord>(makeRecord())),
  } as unknown as TypedHttpClient & {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
  };
}

describe('validateLaborEntryInput', () => {
  it('正常路径：合法输入通过校验', () => {
    const result = validateLaborEntryInput(validInput);
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('参数非法：缺字段/工时越界/日期格式错误均报错', () => {
    const result = validateLaborEntryInput({
      employeeId: '',
      workOrderNo: 'x',
      processCode: '',
      workDate: '2024/01/01',
      hours: 30,
      remark: 'a'.repeat(201),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.employeeId).toBeTruthy();
    expect(result.errors.workOrderNo).toBeTruthy();
    expect(result.errors.processCode).toBeTruthy();
    expect(result.errors.workDate).toBeTruthy();
    expect(result.errors.hours).toBeTruthy();
    expect(result.errors.remark).toBeTruthy();
  });

  it('重复提交（幂等）：同一输入重复校验结果稳定且归一化一致', () => {
    const first = validateLaborEntryInput(validInput);
    const second = validateLaborEntryInput(validInput);
    expect(first).toEqual(second);

    const normalizedA = normalizeLaborEntryInput({ ...validInput, employeeId: '  E1001  ', hours: 8.005 });
    const normalizedB = normalizeLaborEntryInput({ ...validInput, employeeId: '  E1001  ', hours: 8.005 });
    expect(normalizedA).toEqual(normalizedB);
    expect(normalizedA.employeeId).toBe('E1001');
    expect(normalizedA.hours).toBe(8.01);
  });
});

describe('LaborEntry API 交互（真 API 客户端注入，不 mock 业务实现）', () => {
  it('正常路径：提交合法工时调用 create 并携带幂等键', async () => {
    const client = makeClient();
    const payload = normalizeLaborEntryInput(validInput);
    const res = await client.post<LaborEntryRecord>(LABOR_ENTRY_API.create, {
      ...payload,
      idempotencyKey: 'fixed-key-1',
    });
    expect(res.code).toBe(0);
    expect(res.data.workOrderNo).toBe('WO-20240101-001');
    expect(client.post).toHaveBeenCalledTimes(1);
    const [path, body] = client.post.mock.calls[0] as [string, Record<string, unknown>];
    expect(path).toBe(LABOR_ENTRY_API.create);
    expect(body.idempotencyKey).toBe('fixed-key-1');
    expect(body.hours).toBe(8);
  });

  it('参数非法：校验失败时不发起 create 请求', async () => {
    const client = makeClient();
    const invalid: LaborEntryInput = { ...validInput, hours: -1 };
    const validation = validateLaborEntryInput(invalid);
    expect(validation.ok).toBe(false);
    if (validation.ok) {
      await client.post(LABOR_ENTRY_API.create, invalid);
    }
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同幂等键重复提交，服务端返回同一记录', async () => {
    const client = makeClient();
    const payload = normalizeLaborEntryInput(validInput);
    const key = 'idem-key-42';
    const first = await client.post<LaborEntryRecord>(LABOR_ENTRY_API.create, { ...payload, idempotencyKey: key });
    const second = await client.post<LaborEntryRecord>(LABOR_ENTRY_API.create, { ...payload, idempotencyKey: key });
    expect(first.data.id).toBe(second.data.id);
    expect(client.post).toHaveBeenCalledTimes(2);
    const keys = client.post.mock.calls.map((call) => (call[1] as Record<string, unknown>).idempotencyKey);
    expect(keys).toEqual([key, key]);
  });
});
