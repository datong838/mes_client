import { describe, it, expect, vi } from 'vitest';
import {
  validatePeriod,
  createHttpFundPlanPreviewApi,
  FundPlanPreviewError,
  type FundPlanPreviewSummary,
} from './fundPlanPreview.js';

function makeSummary(period: string): FundPlanPreviewSummary {
  return {
    period,
    openingPayable: 9330880.44,
    plannedIn: 120000,
    plannedOut: 80000,
    netCash: 40000,
    inCount: 3,
    outCount: 2,
    closingPayableEstimate: 9290880.44,
    source: ['legacy.full.hkhl', 'legacy.full.yfkqcye'],
  };
}

describe('validatePeriod', () => {
  it('正常路径：合法期间通过校验', () => {
    expect(() => validatePeriod('2024-06')).not.toThrow();
  });

  it('参数非法：格式错误抛出 INVALID_PERIOD', () => {
    try {
      validatePeriod('2024-13');
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(FundPlanPreviewError);
      expect((err as FundPlanPreviewError).code).toBe('INVALID_PERIOD');
    }
  });

  it('重复提交：相同非法入参多次调用均稳定抛错', () => {
    for (let i = 0; i < 3; i += 1) {
      expect(() => validatePeriod('bad')).toThrow(FundPlanPreviewError);
    }
  });
});

describe('createHttpFundPlanPreviewApi', () => {
  it('正常路径：请求真 API 并解析响应', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify(makeSummary('2024-06')), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const api = createHttpFundPlanPreviewApi('', fetchMock);
    const result = await api.fetchPreview('2024-06');
    expect(result.period).toBe('2024-06');
    expect(result.openingPayable).toBe(9330880.44);
    expect(result.inCount).toBe(3);
    expect(result.source).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('参数非法：期间非法时不发起请求', async () => {
    const fetchMock = vi.fn() as unknown as typeof fetch;
    const api = createHttpFundPlanPreviewApi('', fetchMock);
    await expect(api.fetchPreview('2024/06')).rejects.toMatchObject({
      code: 'INVALID_PERIOD',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('重复提交：相同期间多次请求均返回一致结果（幂等）', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify(makeSummary('2024-06')), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const api = createHttpFundPlanPreviewApi('', fetchMock);
    const first = await api.fetchPreview('2024-06');
    const second = await api.fetchPreview('2024-06');
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('服务端错误：非 2xx 抛出 SERVER_ERROR', async () => {
    const fetchMock = vi.fn(async () =>
      new Response('boom', { status: 500 }),
    ) as unknown as typeof fetch;
    const api = createHttpFundPlanPreviewApi('', fetchMock);
    await expect(api.fetchPreview('2024-06')).rejects.toMatchObject({
      code: 'SERVER_ERROR',
    });
  });
});
