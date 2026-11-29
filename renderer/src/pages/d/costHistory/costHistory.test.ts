import { describe, expect, it, vi } from 'vitest';
import {
  COST_HISTORY_API_PATH,
  CostHistoryRequestError,
  fetchCostHistory,
  formatAmount,
  validatePeriod,
  type ApiClient,
  type CostHistoryResponse,
} from './costHistory.js';

function makeResponse(period: string): CostHistoryResponse {
  return {
    period: {
      period,
      startDate: `${period}-01T00:00:00.000Z`,
      endDate: `${period}-28T23:59:59.999Z`,
    },
    summary: { totalCents: 123456, currency: 'CNY', itemCount: 2 },
    items: [
      { id: 'c1', name: '服务器', category: 'infra', amountCents: 100000, currency: 'CNY' },
      { id: 'c2', name: '带宽', category: 'network', amountCents: 23456, currency: 'CNY' },
    ],
  };
}

function makeClient(impl: (path: string, query?: Record<string, string | number | undefined>) => Promise<unknown>): ApiClient {
  return {
    get: vi.fn(impl) as unknown as ApiClient['get'],
  };
}

describe('validatePeriod', () => {
  it('接受合法期间与空值', () => {
    expect(validatePeriod('2024-01')).toBeNull();
    expect(validatePeriod('2024-12')).toBeNull();
    expect(validatePeriod(undefined)).toBeNull();
    expect(validatePeriod('')).toBeNull();
  });

  it('拒绝非法期间格式', () => {
    const err = validatePeriod('2024-13');
    expect(err).not.toBeNull();
    expect(err?.code).toBe('INVALID_PERIOD');
    expect(validatePeriod('2024-1')?.code).toBe('INVALID_PERIOD');
    expect(validatePeriod('abc')?.code).toBe('INVALID_PERIOD');
  });
});

describe('formatAmount', () => {
  it('正常格式化金额', () => {
    expect(formatAmount(123456, 'CNY')).toContain('1,234.56');
  });

  it('非法金额返回占位符', () => {
    expect(formatAmount(Number.NaN, 'CNY')).toBe('-');
  });

  it('未知币种回退为数字加币种', () => {
    expect(formatAmount(100, 'NOT_A_CURRENCY')).toBe('1.00 NOT_A_CURRENCY');
  });
});

describe('fetchCostHistory', () => {
  it('正常路径：调用真实 API 路径并返回数据', async () => {
    const response = makeResponse('2024-01');
    const client = makeClient(async () => response);

    const result = await fetchCostHistory(client, { period: '2024-01' });

    expect(result).toEqual(response);
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(COST_HISTORY_API_PATH, { period: '2024-01' });
  });

  it('参数非法：期间格式错误时抛出 INVALID_PERIOD 且不发起请求', async () => {
    const client = makeClient(async () => makeResponse('2024-01'));

    await expect(fetchCostHistory(client, { period: '2024-99' })).rejects.toMatchObject({
      code: 'INVALID_PERIOD',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同期间多次请求返回一致结果', async () => {
    const response = makeResponse('2024-02');
    const client = makeClient(async () => response);

    const first = await fetchCostHistory(client, { period: '2024-02' });
    const second = await fetchCostHistory(client, { period: '2024-02' });

    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
    expect(client.get).toHaveBeenNthCalledWith(1, COST_HISTORY_API_PATH, { period: '2024-02' });
    expect(client.get).toHaveBeenNthCalledWith(2, COST_HISTORY_API_PATH, { period: '2024-02' });
  });

  it('服务端返回不完整数据时抛出 EMPTY_RESPONSE', async () => {
    const client = makeClient(async () => ({ period: null }));

    await expect(fetchCostHistory(client, { period: '2024-03' })).rejects.toBeInstanceOf(
      CostHistoryRequestError,
    );
    await expect(fetchCostHistory(client, { period: '2024-03' })).rejects.toMatchObject({
      code: 'EMPTY_RESPONSE',
    });
  });
});
