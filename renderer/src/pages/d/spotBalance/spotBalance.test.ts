import { describe, expect, it, vi } from 'vitest';
import {
  fetchSpotBalance,
  validateResponse,
  type SpotBalanceClient,
  type SpotBalanceError,
  type SpotBalanceResponse,
} from './spotBalance.js';

/** 服务端 /api/tnet/spot-balance 的真实形状（items + summary，无 date） */
const sampleResponse = {
  items: [
    {
      symbol: 'XD-01-0373',
      currency: 'CNY',
      available: 120126,
      frozen: 0,
      total: 120126,
      estimatedValue: 2879420.22,
      priceDate: '2026-08-07',
      updatedAt: '',
    },
    {
      symbol: 'XD-27-0016',
      currency: 'CNY',
      available: 40373,
      frozen: 0,
      total: 40373,
      estimatedValue: 967740.81,
      priceDate: '2026-08-07',
      updatedAt: '',
    },
  ],
  summary: {
    totalAvailable: 160499,
    totalFrozen: 0,
    totalBalance: 160499,
    currencyCount: 1,
    latestAlPrice: 23970,
  },
  note: 'frozen 恒 0：老库无冻结/占用字段；估值 = 结存kg/1000 × 当日铝价',
};

const parsed: SpotBalanceResponse = {
  rows: [
    {
      symbol: 'XD-01-0373',
      currency: 'CNY',
      available: 120126,
      frozen: 0,
      total: 120126,
      estimatedValue: 2879420.22,
      priceDate: '2026-08-07',
      updatedAt: '',
    },
  ],
  summary: {
    totalAvailable: 160499,
    totalFrozen: 0,
    totalBalance: 160499,
    currencyCount: 1,
    latestAlPrice: 23970,
  },
};

function makeClient(payload: unknown): SpotBalanceClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as SpotBalanceClient;
}

describe('spotBalance 页面数据层', () => {
  it('正常路径：解析 items/summary 并带上 sku 过滤', async () => {
    const client = makeClient(sampleResponse);
    const result = await fetchSpotBalance(client, 'XD-01');
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]?.estimatedValue).toBe(2879420.22);
    expect(result.summary.latestAlPrice).toBe(23970);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/spot-balance', { sku: 'XD-01' });
  });

  it('不传 sku 时不带查询参数（全部物料）', async () => {
    const client = makeClient(sampleResponse);
    await fetchSpotBalance(client);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/spot-balance', {});
  });

  it('重复查询（幂等）：相同条件多次请求返回一致结果', async () => {
    const client = makeClient(sampleResponse);
    const first = await fetchSpotBalance(client, 'XD-01');
    const second = await fetchSpotBalance(client, 'XD-01');
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('响应非法：缺 items / 缺 summary 时抛 INVALID_RESPONSE', () => {
    expect(() => validateResponse({ summary: parsed.summary })).toThrow();
    try {
      validateResponse({ items: [], summary: {} });
    } catch (error) {
      expect((error as SpotBalanceError).code).toBe('INVALID_RESPONSE');
    }
  });

  it('网络异常：客户端抛错时映射为 NETWORK_ERROR', async () => {
    const client: SpotBalanceClient = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    await expect(fetchSpotBalance(client, 'XD-01')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: 'boom',
    });
  });
});
