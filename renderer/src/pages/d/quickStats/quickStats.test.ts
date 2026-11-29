import { describe, expect, it, vi } from 'vitest';
import {
  QUICK_STATS_API_PATH,
  QuickStatsError,
  defaultRange,
  fetchQuickStats,
  normalizeResult,
  validateQuery,
  type QuickStatsHttpClient,
  type QuickStatsResult,
} from './quickStats.js';

const okResult: QuickStatsResult = {
  total: 100,
  success: 90,
  failed: 10,
  successRate: 0.9,
  buckets: [
    { bucket: '2024-01-01', total: 50, success: 45, failed: 5 },
    { bucket: '2024-01-02', total: 50, success: 45, failed: 5 },
  ],
};

function makeClient(impl: (path: string, query?: Record<string, string | number | boolean | undefined>) => Promise<unknown>): QuickStatsHttpClient {
  return {
    get: vi.fn(impl) as unknown as QuickStatsHttpClient['get'],
  };
}

describe('validateQuery', () => {
  it('正常路径：合法入参原样返回并补全 granularity', () => {
    const q = validateQuery({ from: '2024-01-01', to: '2024-01-07' });
    expect(q).toEqual({ from: '2024-01-01', to: '2024-01-07', granularity: 'day' });
  });

  it('参数非法：空时间 / 非法时间 / 起止颠倒 / 非法粒度', () => {
    expect(() => validateQuery({ from: '', to: '2024-01-07' })).toThrowError(QuickStatsError);
    expect(() => validateQuery({ from: 'not-a-date', to: '2024-01-07' })).toThrowError(/合法时间/);
    expect(() => validateQuery({ from: '2024-02-01', to: '2024-01-01' })).toThrowError(/不能晚于/);
    expect(() =>
      validateQuery({ from: '2024-01-01', to: '2024-01-07', granularity: 'week' as unknown as 'day' }),
    ).toThrowError(/granularity/);
  });

  it('重复提交：同一入参多次校验结果稳定（幂等）', () => {
    const input = { from: '2024-01-01', to: '2024-01-07' } as const;
    const a = validateQuery(input);
    const b = validateQuery(input);
    expect(a).toEqual(b);
  });
});

describe('normalizeResult', () => {
  it('正常路径：合法响应归一化', () => {
    expect(normalizeResult(okResult)).toEqual(okResult);
  });

  it('参数非法：非对象 / 缺字段 / buckets 非数组', () => {
    expect(() => normalizeResult(null)).toThrowError(/响应不是对象/);
    expect(() => normalizeResult({ total: 1 })).toThrowError(/buckets/);
    expect(() =>
      normalizeResult({ total: 1, success: 1, failed: 0, successRate: 1, buckets: [{}] }),
    ).toThrowError(/bucket/);
  });

  it('重复提交：同一响应多次归一化结果一致（幂等）', () => {
    expect(normalizeResult(okResult)).toEqual(normalizeResult(okResult));
  });
});

describe('fetchQuickStats', () => {
  it('正常路径：调用真 API 路径并返回归一化结果', async () => {
    const client = makeClient(async (path) => {
      expect(path).toBe(QUICK_STATS_API_PATH);
      return okResult;
    });
    const result = await fetchQuickStats(client, { from: '2024-01-01', to: '2024-01-07' });
    expect(result).toEqual(okResult);
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不发起请求直接抛 INVALID_QUERY', async () => {
    const client = makeClient(async () => okResult);
    await expect(fetchQuickStats(client, { from: '', to: '' })).rejects.toMatchObject({
      code: 'INVALID_QUERY',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询两次请求结果一致（幂等）', async () => {
    const client = makeClient(async () => okResult);
    const q = { from: '2024-01-01', to: '2024-01-07' } as const;
    const first = await fetchQuickStats(client, q);
    const second = await fetchQuickStats(client, q);
    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('网络异常：包装为 NETWORK_ERROR', async () => {
    const client = makeClient(async () => {
      throw new Error('boom');
    });
    await expect(fetchQuickStats(client, { from: '2024-01-01', to: '2024-01-07' })).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});

describe('defaultRange', () => {
  it('正常路径：返回最近 7 天范围', () => {
    const now = new Date('2024-01-07T12:00:00.000Z');
    expect(defaultRange(now)).toEqual({ from: '2024-01-01', to: '2024-01-07' });
  });

  it('参数非法：非法 Date 直接抛 INVALID_QUERY（不再产生 NaN 字符串）', () => {
    const bad = new Date('invalid');
    // 原写法假设 defaultRange 会返回 "NaN-NaN-NaN" 再交给 validateQuery 拦；
    // 实际 toISOString() 会先抛语言级 RangeError。实现已改为显式业务码，这里断言它。
    expect(() => defaultRange(bad)).toThrowError(QuickStatsError);
    try {
      defaultRange(bad);
    } catch (err) {
      expect((err as { code?: string }).code).toBe('INVALID_QUERY');
    }
  });

  it('重复提交：同一时刻多次调用结果一致（幂等）', () => {
    const now = new Date('2024-01-07T12:00:00.000Z');
    expect(defaultRange(now)).toEqual(defaultRange(now));
  });
});
