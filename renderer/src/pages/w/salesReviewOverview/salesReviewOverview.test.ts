import { describe, expect, it } from 'vitest';
import {
  buildQueryString,
  createReviewSubmitter,
  DEFAULT_PAGE_SIZE,
  loadOverview,
  parseOverviewQuery,
  SALES_REVIEW_OVERVIEW_PATH,
  SALES_REVIEW_SUBMIT_PATH,
  validateSubmitPayload,
  type HttpClientLike,
  type HttpRequestOptions,
  type SalesReviewItem,
} from './salesReviewOverview.js';

interface RecordingClient extends HttpClientLike {
  readonly calls: HttpRequestOptions[];
}

function createRecordingClient(responder: (options: HttpRequestOptions) => unknown): RecordingClient {
  const calls: HttpRequestOptions[] = [];
  return {
    calls,
    async request<T>(options: HttpRequestOptions): Promise<T> {
      calls.push(options);
      return responder(options) as T;
    },
  };
}

const sampleItem: SalesReviewItem = {
  id: 'sr-1001',
  customerName: '华远制造',
  ownerName: '李雷',
  period: '2024-06',
  revenue: 1280000,
  target: 1500000,
  completionRate: 85.33,
  status: 'submitted',
  updatedAt: '2024-06-30T09:00:00.000Z',
};

describe('W.page.salesReviewOverview', () => {
  it('正常路径：解析合法筛选参数并通过真接口路径加载复盘数据', async () => {
    const parsed = parseOverviewQuery({
      period: '2024-06',
      keyword: ' 华远 ',
      status: 'submitted',
      page: '2',
      pageSize: '10',
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.data).toEqual({ period: '2024-06', keyword: '华远', status: 'submitted', page: 2, pageSize: 10 });

    const client = createRecordingClient(() => ({
      items: [sampleItem],
      kpis: { totalRevenue: 1280000, totalTarget: 1500000, completionRate: 85.33, customerCount: 1, reviewCount: 1 },
      page: 2,
      pageSize: 10,
      total: 21,
    }));

    const result = await loadOverview(client, parsed.data);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.items).toHaveLength(1);
    expect(result.data.items[0].customerName).toBe('华远制造');
    expect(result.data.kpis.completionRate).toBe(85.33);
    expect(result.data.total).toBe(21);

    expect(client.calls).toHaveLength(1);
    expect(client.calls[0].path).toBe(SALES_REVIEW_OVERVIEW_PATH);
    expect(client.calls[0].method).toBe('GET');
    expect(client.calls[0].query?.period).toBe('2024-06');
    expect(client.calls[0].query?.status).toBe('submitted');
    expect(buildQueryString({ period: '2024-06', page: 2, keyword: '' })).toBe('?period=2024-06&page=2');
    expect(DEFAULT_PAGE_SIZE).toBe(20);
  });

  it('参数非法：拦截非法周期/分页/状态/关键字并返回 INVALID_ARGUMENT', async () => {
    const invalidInputs: unknown[] = [
      null,
      { period: '2024-13' },
      { period: '202406' },
      { period: '2024-06', page: 0 },
      { period: '2024-06', pageSize: 101 },
      { period: '2024-06', status: 'unknown' },
      { period: '2024-06', keyword: 'x'.repeat(51) },
    ];

    for (const input of invalidInputs) {
      const result = parseOverviewQuery(input);
      expect(result.ok).toBe(false);
      if (result.ok) continue;
      expect(result.code).toBe('INVALID_ARGUMENT');
    }

    const client = createRecordingClient(() => {
      throw new Error('参数非法时不应发起请求');
    });
    const parsed = parseOverviewQuery({ period: '2024-06' });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const result = await loadOverview(client, { ...parsed.data, page: -3 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('INVALID_ARGUMENT');
    expect(client.calls).toHaveLength(0);

    const invalidSubmit = validateSubmitPayload({ reviewId: '', idempotencyKey: 'key-x', conclusion: '复盘' });
    expect(invalidSubmit.ok).toBe(false);
    if (!invalidSubmit.ok) expect(invalidSubmit.code).toBe('INVALID_ARGUMENT');
  });

  it('重复提交：相同幂等键只发起一次请求且结果一致', async () => {
    const client = createRecordingClient(() => ({
      reviewId: 'sr-1001',
      status: 'submitted',
      submittedAt: '2024-06-30T10:00:00.000Z',
      idempotencyKey: 'key-001',
    }));
    const submitter = createReviewSubmitter(client);
    const payload = { reviewId: 'sr-1001', idempotencyKey: 'key-001', conclusion: '达成季度目标' };

    const [first, second] = await Promise.all([submitter.submit(payload), submitter.submit(payload)]);
    expect(first.ok).toBe(true);
    expect(second).toEqual(first);
    expect(client.calls).toHaveLength(1);

    const third = await submitter.submit(payload);
    expect(third).toEqual(first);
    expect(client.calls).toHaveLength(1);
    expect(client.calls[0].path).toBe(SALES_REVIEW_SUBMIT_PATH);
    expect(client.calls[0].method).toBe('POST');
    expect(client.calls[0].headers?.['Idempotency-Key']).toBe('key-001');
    expect(submitter.completedCount()).toBe(1);
    expect(submitter.inFlightCount()).toBe(0);
  });

  it('接口异常：错误码透传且失败后可重试', async () => {
    let attempt = 0;
    const client = createRecordingClient(() => {
      attempt += 1;
      if (attempt === 1) {
        throw new Error('socket hang up');
      }
      return {
        reviewId: 'sr-1002',
        status: 'reviewed',
        submittedAt: '2024-07-01T00:00:00.000Z',
        idempotencyKey: 'key-002',
      };
    });
    const submitter = createReviewSubmitter(client);
    const payload = { reviewId: 'sr-1002', idempotencyKey: 'key-002', conclusion: '复盘完成' };

    const failed = await submitter.submit(payload);
    expect(failed.ok).toBe(false);
    if (!failed.ok) expect(failed.code).toBe('UPSTREAM_ERROR');

    const retried = await submitter.submit(payload);
    expect(retried.ok).toBe(true);
    if (retried.ok) expect(retried.data.status).toBe('reviewed');
    expect(client.calls).toHaveLength(2);
  });
});
