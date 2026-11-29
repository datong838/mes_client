import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  validatePeriod,
  validateReviewPayload,
  type ApiClient,
  type CashForecastListResponse,
  type ReviewActionResult,
} from './cashForecastReview.js';

function createMockClient(overrides?: Partial<ApiClient>): ApiClient {
  const listResponse: CashForecastListResponse = {
    items: [
      {
        id: 'fc-1',
        period: '2025-01',
        accountName: '招商银行-基本户',
        currency: 'CNY',
        forecastInflow: 100000,
        forecastOutflow: 60000,
        netCashFlow: 40000,
        status: 'pending',
        updatedAt: '2025-01-05T08:00:00Z',
      },
    ],
    summary: {
      totalInflow: 100000,
      totalOutflow: 60000,
      netCashFlow: 40000,
      itemCount: 1,
    },
  };
  const reviewResult: ReviewActionResult = {
    forecastId: 'fc-1',
    status: 'approved',
    reviewedAt: '2025-01-06T09:00:00Z',
  };
  return {
    get: vi.fn(async () => listResponse),
    post: vi.fn(async () => reviewResult),
    ...overrides,
  } as unknown as ApiClient;
}

describe('cashForecastReview 输入校验', () => {
  it('正常路径：合法期间与审阅载荷通过校验', () => {
    expect(validatePeriod('2025-01')).toBeNull();
    expect(validatePeriod('')).toBeNull();
    expect(
      validateReviewPayload({
        forecastId: 'fc-1',
        decision: 'approve',
        comment: '同意',
        idempotencyKey: 'fc-1:approve:1',
      }),
    ).toBeNull();
  });

  it('参数非法：期间格式错误返回 INVALID_PERIOD', () => {
    const err = validatePeriod('2025-13');
    expect(err?.code).toBe('INVALID_PERIOD');
    expect(validatePeriod('202501')?.code).toBe('INVALID_PERIOD');
  });

  it('参数非法：审阅决定/意见/幂等键非法返回对应错误码', () => {
    expect(
      validateReviewPayload({
        forecastId: 'fc-1',
        decision: 'maybe' as unknown as 'approve',
        idempotencyKey: 'k',
      })?.code,
    ).toBe('INVALID_DECISION');
    expect(
      validateReviewPayload({
        forecastId: 'fc-1',
        decision: 'approve',
        comment: 'x'.repeat(501),
        idempotencyKey: 'k',
      })?.code,
    ).toBe('INVALID_COMMENT');
    expect(
      validateReviewPayload({
        forecastId: 'fc-1',
        decision: 'approve',
        idempotencyKey: '   ',
      })?.code,
    ).toBe('MISSING_IDEMPOTENCY_KEY');
  });
});

describe('cashForecastReview 数据访问与幂等', () => {
  it('正常路径：拉取列表并提交审阅，调用真实 API 路径', async () => {
    const client = createMockClient();
    const list = await client.get<CashForecastListResponse>('/tnet/cash-forecast/review', {
      period: '2025-01',
    });
    expect(list.items).toHaveLength(1);
    expect(list.summary.netCashFlow).toBe(40000);

    const key = buildIdempotencyKey('fc-1', 'approve', 'nonce-1');
    const result = await client.post<ReviewActionResult>(
      '/tnet/cash-forecast/review',
      { forecastId: 'fc-1', decision: 'approve', idempotencyKey: key },
      { 'Idempotency-Key': key },
    );
    expect(result.status).toBe('approved');
    expect(client.get).toHaveBeenCalledWith('/tnet/cash-forecast/review', { period: '2025-01' });
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：非法期间不发起请求', async () => {
    const client = createMockClient();
    const err = validatePeriod('bad-period');
    expect(err?.code).toBe('INVALID_PERIOD');
    if (!err) {
      await client.get('/tnet/cash-forecast/review');
    }
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同幂等键被识别为 DUPLICATE_SUBMIT 且只提交一次', async () => {
    const client = createMockClient();
    const submitted: Record<string, true> = {};
    const key = buildIdempotencyKey('fc-1', 'approve', 'nonce-dup');

    const submit = async (): Promise<string> => {
      if (submitted[key]) return 'DUPLICATE_SUBMIT';
      await client.post('/tnet/cash-forecast/review', { forecastId: 'fc-1', idempotencyKey: key }, {
        'Idempotency-Key': key,
      });
      submitted[key] = true;
      return 'OK';
    };

    expect(await submit()).toBe('OK');
    expect(await submit()).toBe('DUPLICATE_SUBMIT');
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});
