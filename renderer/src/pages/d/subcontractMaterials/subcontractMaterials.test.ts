import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  fetchSubcontractMaterials,
  SubcontractMaterialsError,
  SubcontractMaterialsErrorCode,
  SUBCONTRACT_MATERIALS_API_PATH,
  type TypedHttpClient,
  type SubcontractMaterialsPage,
} from './subcontractMaterials.js';

function makeClient(response: unknown): TypedHttpClient {
  return {
    get: vi.fn(async () => response),
  } as unknown as TypedHttpClient;
}

const sampleResponse = {
  items: [
    {
      id: 'm1',
      materialCode: 'AUX-001',
      materialName: '辅料A',
      spec: '10kg/袋',
      unit: '袋',
      outsourceQty: 100,
      custodyQty: 20,
      supplierName: '供应商甲',
      updatedAt: '2024-05-01T00:00:00Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('validateQuery', () => {
  it('正常路径：默认分页并裁剪空白关键字', () => {
    const q = validateQuery({ keyword: '  AUX  ' });
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
    expect(q.keyword).toBe('AUX');
    expect(q.supplierId).toBeUndefined();
  });

  it('参数非法：page 非正整数抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(SubcontractMaterialsError);
    try {
      validateQuery({ page: 0 });
    } catch (e) {
      expect((e as SubcontractMaterialsError).code).toBe(
        SubcontractMaterialsErrorCode.INVALID_QUERY,
      );
    }
  });

  it('参数非法：pageSize 越界抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ pageSize: 999 })).toThrowError(SubcontractMaterialsError);
  });

  it('参数非法：keyword 超长抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ keyword: 'x'.repeat(65) })).toThrowError(
      SubcontractMaterialsError,
    );
  });
});

describe('fetchSubcontractMaterials', () => {
  it('正常路径：调用真实 API 路径并归一化返回', async () => {
    const client = makeClient(sampleResponse);
    const page: SubcontractMaterialsPage = await fetchSubcontractMaterials(client, {
      keyword: 'AUX',
      page: 1,
      pageSize: 20,
    });
    expect(client.get).toHaveBeenCalledTimes(1);
    const call = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls[0]!;
    expect(call[0]).toBe(SUBCONTRACT_MATERIALS_API_PATH);
    expect(page.total).toBe(1);
    expect(page.items).toHaveLength(1);
    expect(page.items[0]!.materialCode).toBe('AUX-001');
    expect(page.items[0]!.custodyQty).toBe(20);
  });

  it('参数非法：非法查询不发起网络请求', async () => {
    const client = makeClient(sampleResponse);
    await expect(fetchSubcontractMaterials(client, { page: -1 })).rejects.toBeInstanceOf(
      SubcontractMaterialsError,
    );
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且不产生副作用', async () => {
    const client = makeClient(sampleResponse);
    const q = { keyword: 'AUX', page: 1, pageSize: 20 };
    const first = await fetchSubcontractMaterials(client, q);
    const second = await fetchSubcontractMaterials(client, q);
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('服务端返回结构非法：抛 SERVER 错误码', async () => {
    const client = makeClient({ items: 'not-array' });
    await expect(fetchSubcontractMaterials(client, {})).rejects.toMatchObject({
      code: SubcontractMaterialsErrorCode.SERVER,
    });
  });

  it('网络异常：抛 NETWORK 错误码', async () => {
    const client: TypedHttpClient = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    await expect(fetchSubcontractMaterials(client, {})).rejects.toMatchObject({
      code: SubcontractMaterialsErrorCode.NETWORK,
    });
  });
});
