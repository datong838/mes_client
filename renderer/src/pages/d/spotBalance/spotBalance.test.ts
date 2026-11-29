import { describe, expect, it, vi } from 'vitest';
import {
  fetchSpotBalance,
  isValidDate,
  validateResponse,
  type SpotBalanceClient,
  type SpotBalanceError,
  type SpotBalanceResponse,
} from './spotBalance.js';

const sampleResponse: SpotBalanceResponse = {
  date: '2024-05-01',
  rows: [
    {
      symbol: 'BTC/USDT',
      currency: 'BTC',
      available: 1.5,
      frozen: 0.5,
      total: 2,
      updatedAt: '2024-05-01T08:00:00Z',
    },
    {
      symbol: 'ETH/USDT',
      currency: 'ETH',
      available: 10,
      frozen: 2,
      total: 12,
      updatedAt: '2024-05-01T08:00:00Z',
    },
  ],
  summary: {
    totalAvailable: 11.5,
    totalFrozen: 2.5,
    totalBalance: 14,
    currencyCount: 2,
  },
};

function makeClient(payload: unknown): SpotBalanceClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as SpotBalanceClient;
}

describe('spotBalance 页面数据层', () => {
  it('正常路径：拉取并校验当日现货平衡数据', async () => {
    const client = makeClient(sampleResponse);
    const result = await fetchSpotBalance(client, '2024-05-01');
    expect(result.date).toBe('2024-05-01');
    expect(result.rows).toHaveLength(2);
    expect(result.summary.totalBalance).toBe(14);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/spot-balance', { date: '2024-05-01' });
  });

  it('参数非法：日期格式错误直接抛 INVALID_DATE 且不发起请求', async () => {
    const client = makeClient(sampleResponse);
    await expect(fetchSpotBalance(client, '2024/05/01')).rejects.toMatchObject({
      code: 'INVALID_DATE',
    });
    expect(client.get).not.toHaveBeenCalled();
    expect(isValidDate('2024-02-30')).toBe(false);
    expect(isValidDate('2024-02-29')).toBe(true);
  });

  it('重复提交（幂等）：相同日期多次请求返回一致结果', async () => {
    const client = makeClient(sampleResponse);
    const first = await fetchSpotBalance(client, '2024-05-01');
    const second = await fetchSpotBalance(client, '2024-05-01');
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('响应非法：字段缺失时抛 INVALID_RESPONSE', () => {
    expect(() => validateResponse({ date: '2024-05-01', rows: [], summary: {} })).toThrow();
    try {
      validateResponse({ date: 'bad', rows: [], summary: {} });
    } catch (error) {
      const err = error as SpotBalanceError;
      expect(err.code).toBe('INVALID_RESPONSE');
    }
  });

  it('网络异常：客户端抛错时映射为 NETWORK_ERROR', async () => {
    const client: SpotBalanceClient = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    await expect(fetchSpotBalance(client, '2024-05-01')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: 'boom',
    });
  });
});
