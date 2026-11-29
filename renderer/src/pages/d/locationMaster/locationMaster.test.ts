import { describe, expect, it, vi } from 'vitest';
import {
  createLocationMasterService,
  LocationMasterError,
  validateCreateInput,
  validateListQuery,
  validateRetireInput,
  type ApiClient,
  type CreateLocationMasterInput,
  type LocationMasterListResult,
  type LocationMasterRecord,
} from './locationMaster.js';

function makeRecord(overrides: Partial<LocationMasterRecord> = {}): LocationMasterRecord {
  return {
    id: 'loc-1',
    code: 'A-01-01',
    name: 'A区01排01位',
    warehouseCode: 'WH-A',
    zoneCode: 'Z-01',
    status: 'ACTIVE',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeClient(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({
      items: [makeRecord()],
      total: 1,
      page: 1,
      pageSize: 20,
    })) as unknown as ApiClient['get'],
    post: vi.fn(async () => makeRecord()) as unknown as ApiClient['post'],
    ...overrides,
  };
}

describe('locationMaster service - list', () => {
  it('正常路径：返回分页结果并透传查询参数', async () => {
    const client = makeClient();
    const service = createLocationMasterService(client);
    const result = await service.list({ keyword: 'A-01', page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.code).toBe('A-01-01');
    expect(client.get).toHaveBeenCalledWith('/api/tnet/page/locationMaster/list', {
      keyword: 'A-01',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：page 小于 1 抛 INVALID_ARGUMENT 且不发起请求', async () => {
    const client = makeClient();
    const service = createLocationMasterService(client);
    await expect(service.list({ page: 0, pageSize: 20 })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致', async () => {
    const client = makeClient();
    const service = createLocationMasterService(client);
    const q = { keyword: 'A', page: 1, pageSize: 20 };
    const r1 = await service.list(q);
    const r2 = await service.list(q);
    expect(r1).toEqual(r2);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});

describe('locationMaster service - create', () => {
  const validInput: CreateLocationMasterInput = {
    code: 'A-01-02',
    name: 'A区01排02位',
    warehouseCode: 'WH-A',
    zoneCode: 'Z-01',
  };

  it('正常路径：创建成功返回记录', async () => {
    const client = makeClient({
      post: vi.fn(async () => makeRecord({ code: 'A-01-02' })) as unknown as ApiClient['post'],
    });
    const service = createLocationMasterService(client);
    const record = await service.create(validInput);
    expect(record.code).toBe('A-01-02');
    expect(client.post).toHaveBeenCalledWith(
      '/api/tnet/page/locationMaster/create',
      validInput,
    );
  });

  it('参数非法：code 格式错误抛 INVALID_ARGUMENT', async () => {
    const client = makeClient();
    const service = createLocationMasterService(client);
    await expect(service.create({ ...validInput, code: 'bad code!' })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：服务端返回 DUPLICATE_CODE 时映射为业务错误码', async () => {
    const client = makeClient({
      post: vi.fn(async () => {
        throw { code: 'DUPLICATE_CODE', message: '库位编码已存在' };
      }) as unknown as ApiClient['post'],
    });
    const service = createLocationMasterService(client);
    await expect(service.create(validInput)).rejects.toMatchObject({
      code: 'DUPLICATE_CODE',
    });
  });
});

describe('locationMaster service - retire', () => {
  it('正常路径：停用成功返回 RETIRED 记录', async () => {
    const client = makeClient({
      post: vi.fn(async () => makeRecord({ status: 'RETIRED' })) as unknown as ApiClient['post'],
    });
    const service = createLocationMasterService(client);
    const record = await service.retire({ id: 'loc-1', reason: '页面手动停用' });
    expect(record.status).toBe('RETIRED');
  });

  it('参数非法：reason 为空抛 INVALID_ARGUMENT', async () => {
    const client = makeClient();
    const service = createLocationMasterService(client);
    await expect(service.retire({ id: 'loc-1', reason: '   ' })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：已停用时映射为 ALREADY_RETIRED', async () => {
    const client = makeClient({
      post: vi.fn(async () => {
        throw { code: 'ALREADY_RETIRED', message: '库位已停用' };
      }) as unknown as ApiClient['post'],
    });
    const service = createLocationMasterService(client);
    await expect(service.retire({ id: 'loc-1', reason: '再次停用' })).rejects.toMatchObject({
      code: 'ALREADY_RETIRED',
    });
  });
});

describe('locationMaster validators', () => {
  it('validateListQuery 接受合法参数', () => {
    expect(() => validateListQuery({ page: 1, pageSize: 20 })).not.toThrow();
  });

  it('validateCreateInput 拒绝超长 name', () => {
    expect(() =>
      validateCreateInput({
        code: 'A-01',
        name: 'x'.repeat(65),
        warehouseCode: 'WH-A',
        zoneCode: 'Z-01',
      }),
    ).toThrow(LocationMasterError);
  });

  it('validateRetireInput 拒绝空 id', () => {
    expect(() => validateRetireInput({ id: '', reason: 'r' })).toThrow(LocationMasterError);
  });
});

describe('locationMaster list result shape', () => {
  it('返回结构符合 LocationMasterListResult', async () => {
    const client = makeClient();
    const service = createLocationMasterService(client);
    const result: LocationMasterListResult = await service.list({ page: 1, pageSize: 20 });
    expect(Array.isArray(result.items)).toBe(true);
    expect(typeof result.total).toBe('number');
  });
});
