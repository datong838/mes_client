import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  queryMaterialUse,
  fetchMaterialUseRecords,
  MaterialUseError,
  type HttpClient,
  type MaterialUseQuery,
  type MaterialUseResult,
} from './shopMaterialUse.js';

function makeClient(result: MaterialUseResult): HttpClient {
  return {
    get: vi.fn(async () => result),
  } as unknown as HttpClient;
}

const okResult: MaterialUseResult = {
  total: 1,
  records: [
    {
      id: 'r1',
      materialCode: 'M001',
      materialName: '面粉',
      quantity: 12,
      unit: 'kg',
      sourceType: '仓库领用',
      sourceNo: 'CK20240101',
      sourceName: '中心仓',
      useDate: '2024-01-01',
      operator: '张三',
    },
  ],
};

const validQuery: MaterialUseQuery = {
  siteCode: 'SITE001',
  useDate: '2024-01-01',
};

describe('shopMaterialUse service', () => {
  it('正常路径：合法入参返回记录', async () => {
    const client = makeClient(okResult);
    const res = await queryMaterialUse(client, validQuery);
    expect(res.total).toBe(1);
    expect(res.records[0]?.materialCode).toBe('M001');
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：siteCode 不合法抛 INVALID_SITE_CODE', async () => {
    const client = makeClient(okResult);
    await expect(
      queryMaterialUse(client, { siteCode: '!', useDate: '2024-01-01' }),
    ).rejects.toMatchObject({ code: 'INVALID_SITE_CODE' });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('参数非法：useDate 不合法抛 INVALID_USE_DATE', () => {
    expect(() => validateQuery({ siteCode: 'SITE001', useDate: '2024/01/01' })).toThrow(
      MaterialUseError,
    );
    try {
      validateQuery({ siteCode: 'SITE001', useDate: 'bad' });
    } catch (e) {
      expect((e as MaterialUseError).code).toBe('INVALID_USE_DATE');
    }
  });

  it('重复提交（幂等）：相同入参多次调用结果一致且无副作用', async () => {
    const client = makeClient(okResult);
    const a = await queryMaterialUse(client, validQuery);
    const b = await queryMaterialUse(client, validQuery);
    expect(a).toEqual(b);
    expect(client.get).toHaveBeenCalledTimes(2);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0]).toEqual(calls[1]);
  });

  it('repo 层：网络异常映射为 NETWORK_ERROR', async () => {
    const client: HttpClient = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    await expect(fetchMaterialUseRecords(client, validQuery)).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});
