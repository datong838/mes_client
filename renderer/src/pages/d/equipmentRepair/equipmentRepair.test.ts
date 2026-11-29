import { describe, expect, it, vi } from 'vitest';
import {
  EquipmentRepairError,
  EquipmentRepairErrorCode,
  createEquipmentRepairHandler,
  createEquipmentRepairRepo,
  createEquipmentRepairService,
  createInMemoryIdempotencyStore,
  validateRepairInput,
  type EquipmentRepairRecord,
  type HttpClient,
} from './equipmentRepair.js';

function makeRecord(overrides: Partial<EquipmentRepairRecord> = {}): EquipmentRepairRecord {
  return {
    id: 'repair-1',
    equipmentCode: 'EQ-0001',
    reporter: '张三',
    faultDescription: '设备无法启动，指示灯不亮',
    priority: 'high',
    status: 'submitted',
    createdAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeHttp(record: EquipmentRepairRecord): HttpClient {
  return {
    post: vi.fn(async () => record),
    get: vi.fn(async () => [record]),
  } as unknown as HttpClient;
}

const validInput = {
  equipmentCode: 'EQ-0001',
  reporter: '张三',
  faultDescription: '设备无法启动，指示灯不亮',
  priority: 'high' as const,
  idempotencyKey: 'key-001',
};

describe('equipmentRepair handler', () => {
  it('正常路径：合法入参提交成功并调用真实 repo', async () => {
    const record = makeRecord();
    const http = makeHttp(record);
    const repo = createEquipmentRepairRepo(http);
    const service = createEquipmentRepairService(repo);
    const handler = createEquipmentRepairHandler(service);

    const result = await handler.handleSubmit(validInput);

    expect(result.idempotent).toBe(false);
    expect(result.record).toEqual(record);
    expect(http.post).toHaveBeenCalledTimes(1);
    expect(http.post).toHaveBeenCalledWith('/api/equipment/repair', validInput);
  });

  it('参数非法：缺少必填字段抛出 INVALID_ARGUMENT', async () => {
    const http = makeHttp(makeRecord());
    const handler = createEquipmentRepairHandler(
      createEquipmentRepairService(createEquipmentRepairRepo(http)),
    );

    await expect(
      handler.handleSubmit({ ...validInput, equipmentCode: '', faultDescription: '短' }),
    ).rejects.toMatchObject({ code: EquipmentRepairErrorCode.INVALID_ARGUMENT });

    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同幂等键返回已有记录且不重复调用 API', async () => {
    const record = makeRecord();
    const http = makeHttp(record);
    const handler = createEquipmentRepairHandler(
      createEquipmentRepairService(createEquipmentRepairRepo(http)),
    );

    const first = await handler.handleSubmit(validInput);
    const second = await handler.handleSubmit(validInput);

    expect(first.idempotent).toBe(false);
    expect(second.idempotent).toBe(true);
    expect(second.record).toEqual(first.record);
    expect(http.post).toHaveBeenCalledTimes(1);
  });
});

describe('validateRepairInput', () => {
  it('合法入参无校验问题', () => {
    expect(validateRepairInput(validInput)).toEqual([]);
  });

  it('非对象入参返回问题', () => {
    const issues = validateRepairInput(null);
    expect(issues.length).toBeGreaterThan(0);
    expect(issues[0]?.field).toBe('$');
  });

  it('非法优先级返回问题', () => {
    const issues = validateRepairInput({ ...validInput, priority: 'unknown' });
    expect(issues.some((i) => i.field === 'priority')).toBe(true);
  });
});

describe('EquipmentRepairError', () => {
  it('携带错误码与消息', () => {
    const err = new EquipmentRepairError(EquipmentRepairErrorCode.DUPLICATE_SUBMIT, '重复提交');
    expect(err.code).toBe(EquipmentRepairErrorCode.DUPLICATE_SUBMIT);
    expect(err.message).toBe('重复提交');
    expect(err).toBeInstanceOf(Error);
  });
});

describe('idempotency store', () => {
  it('可存取记录', () => {
    const store = createInMemoryIdempotencyStore();
    const record = makeRecord();
    expect(store.get('k')).toBeUndefined();
    store.set('k', record);
    expect(store.get('k')).toEqual(record);
  });
});
