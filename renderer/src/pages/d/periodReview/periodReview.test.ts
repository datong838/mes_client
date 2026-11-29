import { describe, it, expect, vi } from 'vitest';
import {
  loadPeriodReview,
  validatePeriod,
  createPeriodReviewApi,
  currentPeriod,
  PeriodReviewError,
  PeriodReviewErrorCode,
  type PeriodReviewApi,
  type PeriodReviewSummary,
  type HttpClientLike,
} from './periodReview.js';

function makeSummary(period: string): PeriodReviewSummary {
  return {
    period,
    ready: false,
    totalChecks: 2,
    passed: 1,
    warned: 0,
    failed: 1,
    checks: [
      { code: 'UNPOSTED_VOUCHER', name: '未过账凭证', status: 'fail', message: '存在未过账凭证', count: 3 },
      { code: 'BANK_RECON', name: '银行对账', status: 'pass', message: '已完成', count: 0 },
    ],
    generatedAt: '2024-06-01T00:00:00.000Z',
  } as unknown as PeriodReviewSummary;
}

describe('periodReview service', () => {
  it('正常路径：返回期间结账准备数据', async () => {
    const api: PeriodReviewApi = {
      getPeriodReview: vi.fn(async (period: string) => makeSummary(period)),
    };
    const result = await loadPeriodReview(api, '2024-06');
    expect(result.period).toBe('2024-06');
    expect(result.checks).toHaveLength(2);
    expect(api.getPeriodReview).toHaveBeenCalledWith('2024-06');
  });

  it('参数非法：期间格式错误抛出 INVALID_PERIOD', async () => {
    const api: PeriodReviewApi = {
      getPeriodReview: vi.fn(async (period: string) => makeSummary(period)),
    };
    await expect(loadPeriodReview(api, '2024-13')).rejects.toMatchObject({
      code: PeriodReviewErrorCode.INVALID_PERIOD,
    });
    await expect(loadPeriodReview(api, 'abc')).rejects.toBeInstanceOf(PeriodReviewError);
    expect(api.getPeriodReview).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同期间多次查询结果一致', async () => {
    const api: PeriodReviewApi = {
      getPeriodReview: vi.fn(async (period: string) => makeSummary(period)),
    };
    const first = await loadPeriodReview(api, '2024-06');
    const second = await loadPeriodReview(api, '2024-06');
    expect(second).toEqual(first);
    expect(api.getPeriodReview).toHaveBeenCalledTimes(2);
  });

  it('上游异常：包装为 FETCH_FAILED', async () => {
    const api: PeriodReviewApi = {
      getPeriodReview: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(loadPeriodReview(api, '2024-06')).rejects.toMatchObject({
      code: PeriodReviewErrorCode.FETCH_FAILED,
    });
  });

  it('空响应：抛出 EMPTY_RESPONSE', async () => {
    const api: PeriodReviewApi = {
      getPeriodReview: vi.fn(async () => ({} as PeriodReviewSummary)),
    };
    await expect(loadPeriodReview(api, '2024-06')).rejects.toMatchObject({
      code: PeriodReviewErrorCode.EMPTY_RESPONSE,
    });
  });
});

describe('validatePeriod', () => {
  it('合法期间通过', () => {
    expect(() => validatePeriod('2024-01')).not.toThrow();
    expect(() => validatePeriod('2024-12')).not.toThrow();
  });

  it('非法期间抛错', () => {
    expect(() => validatePeriod('2024-00')).toThrow(PeriodReviewError);
    expect(() => validatePeriod('2024-1')).toThrow(PeriodReviewError);
    expect(() => validatePeriod('')).toThrow(PeriodReviewError);
  });
});

describe('createPeriodReviewApi', () => {
  it('正常路径：调用真实 HTTP 客户端', async () => {
    const http: HttpClientLike = {
      get: vi.fn(async () => makeSummary('2024-06')),
    } as unknown as HttpClientLike;
    const api = createPeriodReviewApi(http);
    const result = await api.getPeriodReview('2024-06');
    expect(result.period).toBe('2024-06');
    expect(http.get).toHaveBeenCalledWith('/tnet/page/period-review', { period: '2024-06' });
  });

  it('参数非法：HTTP 客户端收到非法期间仍透传（由 service 校验）', async () => {
    const http: HttpClientLike = {
      get: vi.fn(async () => makeSummary('bad')),
    } as unknown as HttpClientLike;
    const api = createPeriodReviewApi(http);
    await expect(loadPeriodReview(api, 'bad')).rejects.toMatchObject({
      code: PeriodReviewErrorCode.INVALID_PERIOD,
    });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：多次调用返回一致', async () => {
    const http: HttpClientLike = {
      get: vi.fn(async () => makeSummary('2024-06')),
    } as unknown as HttpClientLike;
    const api = createPeriodReviewApi(http);
    const a = await api.getPeriodReview('2024-06');
    const b = await api.getPeriodReview('2024-06');
    expect(b).toEqual(a);
    expect(http.get).toHaveBeenCalledTimes(2);
  });
});

describe('currentPeriod', () => {
  it('返回 YYYY-MM 格式', () => {
    expect(currentPeriod(new Date('2024-03-15T00:00:00Z'))).toBe('2024-03');
  });
});
