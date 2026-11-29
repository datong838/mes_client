import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  SETTLEMENT_SOURCE_ENDPOINT,
  SettlementSourceError,
  fetchSettlementSource,
  normalizePage,
  validateQuery,
  type HttpClientLike,
} from './settlementSource.js';

function makeClient(payload: unknown): HttpClientLike {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClientLike;
}

describe('validateQuery', () => {
  it('正常路径：合法入参被裁剪并保留', () => {
    const q = validateQuery({ page: 2, pageSize: 20, keyword: '  BATCH-1  ', status: ' SETTLED ' });
    expect(q).toEqual({ page: 2, pageSize: 20, keyword: 'BATCH-1', status: 'SETTLED' });
  });

  it('参数非法：page/pageSize 越界抛 E_INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrowError(SettlementSourceError);
    try {
      validateQuery({ page: 1, pageSize: 0 });
    } catch (err) {
      expect((err as SettlementSourceError).code).toBe(ERROR_CODES.INVALID_QUERY);
    }
  });

  it('重复提交：相同入参多次校验结果稳定（幂等）', () => {
    const input = { page: 1, pageSize: 10, keyword: 'X' };
    expect(validateQuery(input)).toEqual(validateQuery(input));
  });
});

describe('normalizePage', () => {
  it('正常路径：字段归一化', () => {
    const page = normalizePage({
      items: [{ id: 'a', batchNo: 'B1', sourceType: 'ORDER', sourceRef: 'R1', amount: 12.5, currency: 'CNY', settledAt: '2024-01-01', status: 'SETTLED' }],
      total: 1,
      page: 1,
      pageSize: 20,
    });
    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.amount).toBe(12.5);
    expect(page.total).toBe(1);
  });

  it('参数非法：非对象响应抛 E_SERVER', () => {
    expect(() => normalizePage(null)).toThrowError(SettlementSourceError);
    try {
      normalizePage('bad');
    } catch (err) {
      expect((err as SettlementSourceError).code).toBe(ERROR_CODES.SERVER);
    }
  });

  it('重复提交：同一响应多次归一化结果一致（幂等）', () => {
    const raw = { items: [], total: 0, page: 1, pageSize: 20 };
    expect(normalizePage(raw)).toEqual(normalizePage(raw));
  });
});

describe('fetchSettlementSource', () => {
  it('正常路径：调用真 API 端点并返回数据', async () => {
    const client = makeClient({ items: [], total: 0, page: 1, pageSize: 20 });
    const result = await fetchSettlementSource(client, { page: 1, pageSize: 20 });
    expect(result.total).toBe(0);
    expect(client.get).toHaveBeenCalledWith(SETTLEMENT_SOURCE_ENDPOINT, { page: 1, pageSize: 20 });
  });

  it('参数非法：不发起请求直接抛错', async () => {
    const client = makeClient({ items: [] });
    await expect(fetchSettlementSource(client, { page: -1, pageSize: 20 })).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_QUERY,
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询多次请求结果一致（幂等）', async () => {
    const client = makeClient({ items: [], total: 0, page: 1, pageSize: 20 });
    const q = { page: 1, pageSize: 20, keyword: 'K' };
    const a = await fetchSettlementSource(client, q);
    const b = await fetchSettlementSource(client, q);
    expect(a).toEqual(b);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});
