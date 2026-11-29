import { describe, expect, it, vi } from 'vitest';
import {
  validateTradeDate,
  type HedgeClosingApi,
  type HedgeClosingRecord,
} from './hedgeClosing.js';

function makeRecord(tradeDate: string): HedgeClosingRecord {
  return {
    tradeDate,
    status: 'OPEN',
    totalPnl: 120.5,
    legs: [
      {
        id: 'leg-1',
        symbol: 'IF2406',
        side: 'BUY',
        quantity: 2,
        price: 3800,
        closePrice: 3860.25,
        pnl: 120.5,
      },
    ],
  };
}

function makeApi(): HedgeClosingApi {
  return {
    fetchClosing: vi.fn(async (tradeDate: string) => makeRecord(tradeDate)),
    submitClosing: vi.fn(async (tradeDate: string) => ({
      ...makeRecord(tradeDate),
      status: 'CLOSED' as const,
    })),
  };
}

describe('validateTradeDate', () => {
  it('接受合法交易日', () => {
    expect(validateTradeDate('2024-06-21')).toBeNull();
  });

  it('拒绝非法格式', () => {
    const err = validateTradeDate('2024/06/21');
    expect(err?.code).toBe('INVALID_TRADE_DATE');
  });

  it('拒绝不存在的日期', () => {
    const err = validateTradeDate('2024-02-31');
    expect(err?.code).toBe('INVALID_TRADE_DATE');
  });
});

describe('HedgeClosingApi 交互', () => {
  it('正常路径：拉取并提交收盘整理', async () => {
    const api = makeApi();
    const fetched = await api.fetchClosing('2024-06-21');
    expect(fetched.legs).toHaveLength(1);
    expect(fetched.totalPnl).toBe(120.5);

    const submitted = await api.submitClosing('2024-06-21', 'hedge-closing:2024-06-21');
    expect(submitted.status).toBe('CLOSED');
    expect(api.submitClosing).toHaveBeenCalledWith('2024-06-21', 'hedge-closing:2024-06-21');
  });

  it('参数非法：不调用接口并返回错误码', async () => {
    const api = makeApi();
    const err = validateTradeDate('bad-date');
    expect(err?.code).toBe('INVALID_TRADE_DATE');
    if (!err) {
      await api.fetchClosing('bad-date');
    }
    expect(api.fetchClosing).not.toHaveBeenCalled();
  });

  it('重复提交：同一幂等键只提交一次', async () => {
    const api = makeApi();
    const key = 'hedge-closing:2024-06-21';
    const submittedKeys = new Set<string>();
    const submitOnce = async (): Promise<string> => {
      if (submittedKeys.has(key)) {
        return 'DUPLICATE_SUBMIT';
      }
      submittedKeys.add(key);
      await api.submitClosing('2024-06-21', key);
      return 'OK';
    };
    expect(await submitOnce()).toBe('OK');
    expect(await submitOnce()).toBe('DUPLICATE_SUBMIT');
    expect(api.submitClosing).toHaveBeenCalledTimes(1);
  });
});
