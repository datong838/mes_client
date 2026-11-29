import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  WAREHOUSE_JOURNEY_API,
  WarehouseJourneyError,
  fetchWarehouseJourney,
  normalizePage,
  validateQuery,
  type HttpClientLike,
  type WarehouseJourneyPage,
} from './warehouseJourney.js';

function makeClient(payload: unknown): HttpClientLike {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClientLike;
}

const samplePayload: WarehouseJourneyPage = {
  rows: [
    {
      id: 'wj-1',
      warehouseCode: 'WH01',
      warehouseName: '华东成品仓',
      sku: 'SKU-001',
      productName: '成品A',
      finishedStock: 120,
      pendingDelivery: 30,
      deliveredQty: 90,
      unit: '件',
      status: 'PARTIAL_DELIVERED',
      updatedAt: '2024-05-01T10:00:00Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('warehouseJourney validateQuery', () => {
  it('正常路径：默认值填充', () => {
    const q = validateQuery({});
    expect(q).toEqual({ keyword: '', status: 'ALL', page: 1, pageSize: 20 });
  });

  it('参数非法：pageSize 越界抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ pageSize: 0 })).toThrowError(WarehouseJourneyError);
    try {
      validateQuery({ pageSize: 999 });
    } catch (err) {
      expect((err as WarehouseJourneyError).code).toBe(ERROR_CODES.INVALID_QUERY);
    }
  });

  it('参数非法：status 非法值', () => {
    expect(() => validateQuery({ status: 'BAD' as never })).toThrowError(/status 非法/);
  });
});

describe('warehouseJourney fetchWarehouseJourney', () => {
  it('正常路径：调用真 API 路径并返回规范化数据', async () => {
    const client = makeClient(samplePayload);
    const result = await fetchWarehouseJourney(client, { keyword: 'SKU', status: 'ALL', page: 1, pageSize: 20 });
    expect(client.get).toHaveBeenCalledWith(WAREHOUSE_JOURNEY_API, {
      keyword: 'SKU',
      status: 'ALL',
      page: 1,
      pageSize: 20,
    });
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]?.sku).toBe('SKU-001');
    expect(result.total).toBe(1);
  });

  it('参数非法：不发起请求直接抛错', async () => {
    const client = makeClient(samplePayload);
    await expect(fetchWarehouseJourney(client, { page: -1 })).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_QUERY,
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且请求参数相同', async () => {
    const client = makeClient(samplePayload);
    const q = { keyword: 'A', status: 'IN_STOCK' as const, page: 1, pageSize: 10 };
    const first = await fetchWarehouseJourney(client, q);
    const second = await fetchWarehouseJourney(client, q);
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0]).toEqual(calls[1]);
  });
});

describe('warehouseJourney normalizePage', () => {
  it('正常路径：数值字段被强制转换', () => {
    const page = normalizePage({
      rows: [
        {
          id: 1,
          warehouseCode: 'WH02',
          warehouseName: '华南仓',
          sku: 'SKU-9',
          productName: '成品B',
          finishedStock: '5',
          pendingDelivery: '2',
          deliveredQty: '3',
          unit: '箱',
          status: 'IN_STOCK',
          updatedAt: '2024-06-01',
        },
      ],
      total: '1',
      page: '1',
      pageSize: '20',
    });
    expect(page.rows[0]?.finishedStock).toBe(5);
    expect(page.total).toBe(1);
  });

  it('参数非法：rows 缺失抛 SERVER 错误', () => {
    expect(() => normalizePage({ total: 0 })).toThrowError(/rows/);
  });

  it('重复提交（幂等）：同一响应多次规范化结果一致', () => {
    const a = normalizePage(samplePayload);
    const b = normalizePage(samplePayload);
    expect(b).toEqual(a);
  });
});
