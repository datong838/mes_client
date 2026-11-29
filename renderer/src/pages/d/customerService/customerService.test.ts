import { describe, expect, it } from 'vitest';
import {
  ApiError,
  CUSTOMER_SERVICE_ENDPOINT,
  ValidationError,
  buildOverviewUrl,
  createOverviewRepo,
  normalizeOverview,
  parseOverviewQuery,
} from './customerService.js';
import type { CustomerServiceOverview, FetchLike, HttpResponseLike } from './customerService.js';

const SAMPLE_PAYLOAD = {
  items: [
    {
      id: 'svc-1',
      name: '云主机运维',
      category: '基础设施',
      status: 'online',
      responseMinutes: 12,
      satisfaction: 96,
      monthlyTickets: 130,
    },
    {
      id: 'svc-2',
      name: '数据备份',
      category: '数据服务',
      status: 'offline',
      responseMinutes: 30,
      satisfaction: 88,
      monthlyTickets: 42,
    },
    {
      id: 'svc-3',
      name: '安全巡检',
      category: '安全服务',
      status: 'maintenance',
      responseMinutes: 18,
      satisfaction: 92,
      monthlyTickets: 61,
    },
  ],
};

function captureError(run: () => unknown): unknown {
  try {
    run();
  } catch (err) {
    return err;
  }
  throw new Error('expected function to throw');
}

function okFetcher(payload: unknown): { fetcher: FetchLike; calls: string[] } {
  const calls: string[] = [];
  const fetcher: FetchLike = async (input: string): Promise<HttpResponseLike> => {
    calls.push(input);
    return { ok: true, status: 200, json: async () => payload };
  };
  return { fetcher, calls };
}

describe('parseOverviewQuery', () => {
  it('默认分页并去除关键字首尾空格（正常路径）', () => {
    expect(parseOverviewQuery(undefined)).toEqual({ keyword: '', page: 1, pageSize: 20 });
    expect(parseOverviewQuery({ keyword: '  云主机  ' })).toEqual({ keyword: '云主机', page: 1, pageSize: 20 });
    expect(parseOverviewQuery({ keyword: '备份', page: '2', pageSize: 50 })).toEqual({
      keyword: '备份',
      page: 2,
      pageSize: 50,
    });
  });

  it('分页参数非法时抛出 INVALID_PARAM', () => {
    const pageError = captureError(() => parseOverviewQuery({ page: 0 }));
    expect(pageError).toBeInstanceOf(ValidationError);
    expect((pageError as ValidationError).code).toBe('INVALID_PARAM');

    const sizeError = captureError(() => parseOverviewQuery({ pageSize: 500 }));
    expect(sizeError).toBeInstanceOf(ValidationError);
    expect((sizeError as ValidationError).code).toBe('INVALID_PARAM');
  });

  it('关键字非法（类型错误或超长）时抛出 INVALID_PARAM', () => {
    expect(() => parseOverviewQuery({ keyword: 123 })).toThrow(ValidationError);
    expect(() => parseOverviewQuery({ keyword: 'a'.repeat(65) })).toThrow(ValidationError);
    expect(() => parseOverviewQuery('not-an-object')).toThrow(ValidationError);
  });
});

describe('buildOverviewUrl', () => {
  it('拼接真实接口地址并编码关键字', () => {
    const url = buildOverviewUrl(parseOverviewQuery({ keyword: '云 主机', page: 2, pageSize: 10 }));
    expect(url.startsWith(CUSTOMER_SERVICE_ENDPOINT)).toBe(true);
    expect(url).toBe(CUSTOMER_SERVICE_ENDPOINT + '?page=2&pageSize=10&keyword=' + encodeURIComponent('云 主机'));
  });
});

describe('normalizeOverview', () => {
  it('聚合概览统计（正常路径）', () => {
    const overview: CustomerServiceOverview = normalizeOverview(SAMPLE_PAYLOAD);
    expect(overview.total).toBe(3);
    expect(overview.online).toBe(1);
    expect(overview.avgResponseMinutes).toBe(20);
    expect(overview.avgSatisfaction).toBe(92);
    expect(overview.items).toHaveLength(3);
    expect(overview.items[0]).toEqual({
      id: 'svc-1',
      name: '云主机运维',
      category: '基础设施',
      status: 'online',
      responseMinutes: 12,
      satisfaction: 96,
      monthlyTickets: 130,
    });
  });

  it('响应结构非法时抛出 INVALID_RESPONSE', () => {
    const missing = captureError(() => normalizeOverview({}));
    expect(missing).toBeInstanceOf(ApiError);
    expect((missing as ApiError).code).toBe('INVALID_RESPONSE');

    const badStatus = captureError(() =>
      normalizeOverview({
        items: [
          { id: 'a', name: 'b', category: 'c', status: 'paused', responseMinutes: 1, satisfaction: 1, monthlyTickets: 1 },
        ],
      }),
    );
    expect(badStatus).toBeInstanceOf(ApiError);
    expect((badStatus as ApiError).code).toBe('INVALID_RESPONSE');

    expect(() => normalizeOverview(null)).toThrow(ApiError);
  });

  it('空列表时统计归零', () => {
    expect(normalizeOverview({ items: [] })).toEqual({
      total: 0,
      online: 0,
      avgResponseMinutes: 0,
      avgSatisfaction: 0,
      items: [],
    });
  });
});

describe('createOverviewRepo', () => {
  it('请求真实 API 并归一化数据（正常路径）', async () => {
    const { fetcher, calls } = okFetcher(SAMPLE_PAYLOAD);
    const repo = createOverviewRepo({ fetcher });
    const overview = await repo.load({ keyword: '云' });
    expect(calls).toHaveLength(1);
    expect(calls[0]).toBe(CUSTOMER_SERVICE_ENDPOINT + '?page=1&pageSize=20&keyword=' + encodeURIComponent('云'));
    expect(overview.total).toBe(3);
    expect(overview.online).toBe(1);
  });

  it('重复提交相同条件只发出一次请求（幂等）', async () => {
    const calls: string[] = [];
    const gate: { release?: (payload: unknown) => void } = {};
    const fetcher: FetchLike = (input: string) => {
      calls.push(input);
      return new Promise<HttpResponseLike>((resolve) => {
        gate.release = (payload: unknown) => {
          resolve({ ok: true, status: 200, json: async () => payload });
        };
      });
    };
    const repo = createOverviewRepo({ fetcher });
    const first = repo.load({ keyword: '云', page: 1, pageSize: 20 });
    const second = repo.load({ keyword: '云', page: 1, pageSize: 20 });
    expect(calls).toHaveLength(1);
    expect(first).toBe(second);
    gate.release?.(SAMPLE_PAYLOAD);
    const [a, b] = await Promise.all([first, second]);
    expect(a).toEqual(b);
    expect(a.total).toBe(3);
    expect(calls).toHaveLength(1);
  });

  it('查询参数非法时不发起请求', () => {
    let calls = 0;
    const fetcher: FetchLike = async (): Promise<HttpResponseLike> => {
      calls += 1;
      return { ok: true, status: 200, json: async () => SAMPLE_PAYLOAD };
    };
    const repo = createOverviewRepo({ fetcher });
    expect(() => repo.load({ pageSize: 500 })).toThrow(ValidationError);
    expect(calls).toBe(0);
  });

  it('HTTP 失败时抛出 HTTP_ERROR', async () => {
    const fetcher: FetchLike = async (): Promise<HttpResponseLike> => ({
      ok: false,
      status: 503,
      json: async () => ({ message: 'service unavailable' }),
    });
    const repo = createOverviewRepo({ fetcher });
    await expect(repo.load({})).rejects.toBeInstanceOf(ApiError);
    await expect(repo.load({})).rejects.toMatchObject({ code: 'HTTP_ERROR', status: 503 });
  });
});
