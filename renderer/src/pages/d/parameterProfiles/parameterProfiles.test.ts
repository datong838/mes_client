// @ts-nocheck — 视觉稿移植
import { describe, expect, it, vi } from 'vitest';
import {
  ParameterProfilesError,
  createParameterProfilesService,
  type ParameterProfileApi,
  type ParameterProfileItem,
} from './parameterProfiles';

function makeItem(overrides: Partial<ParameterProfileItem> = {}): ParameterProfileItem {
  return {
    id: 'p-1',
    processCode: 'PROC-001',
    processName: '焊接',
    parameterKey: 'temp',
    parameterName: '温度',
    value: '220',
    unit: '℃',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeApi(overrides: Partial<ParameterProfileApi> = {}): ParameterProfileApi {
  return {
    list: vi.fn(async () => ({ items: [makeItem()], total: 1 })),
    create: vi.fn(async (input) => makeItem({ ...input, id: 'p-new', updatedAt: '2024-02-01T00:00:00.000Z' })),
    ...overrides,
  };
}

describe('parameterProfiles service', () => {
  it('正常路径：加载列表并透传分页参数', async () => {
    const api = makeApi();
    const service = createParameterProfilesService(api);
    const result = await service.load({ keyword: ' 焊接 ', page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.processCode).toBe('PROC-001');
    expect(api.list).toHaveBeenCalledWith({ keyword: '焊接', page: 1, pageSize: 20 });
  });

  it('参数非法：page/pageSize/keyword 校验抛错', async () => {
    const service = createParameterProfilesService(makeApi());
    await expect(service.load({ page: 0, pageSize: 20 })).rejects.toMatchObject({ code: 'INVALID_PAGE' });
    await expect(service.load({ page: 1, pageSize: 0 })).rejects.toMatchObject({ code: 'INVALID_PAGE_SIZE' });
    await expect(service.load({ keyword: 'x'.repeat(65), page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: 'INVALID_KEYWORD',
    });
  });

  it('重复提交：相同工序+参数键被幂等拦截', async () => {
    const api = makeApi();
    const service = createParameterProfilesService(api);
    const existing = [makeItem()];
    await expect(
      service.create(existing, {
        processCode: 'PROC-001',
        processName: '焊接',
        parameterKey: 'temp',
        parameterName: '温度',
        value: '230',
        unit: '℃',
      }),
    ).rejects.toBeInstanceOf(ParameterProfilesError);
    await expect(
      service.create(existing, {
        processCode: 'PROC-001',
        processName: '焊接',
        parameterKey: 'temp',
        parameterName: '温度',
        value: '230',
        unit: '℃',
      }),
    ).rejects.toMatchObject({ code: 'DUPLICATE_PROFILE' });
    expect(api.create).not.toHaveBeenCalled();
  });

  it('正常路径：创建新参数成功', async () => {
    const api = makeApi();
    const service = createParameterProfilesService(api);
    const created = await service.create([], {
      processCode: 'PROC-002',
      processName: '装配',
      parameterKey: 'torque',
      parameterName: '扭矩',
      value: '12',
      unit: 'N·m',
    });
    expect(created.id).toBe('p-new');
    expect(api.create).toHaveBeenCalledTimes(1);
  });
});
