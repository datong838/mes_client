import { describe, expect, it } from 'vitest';
import {
  ResourceLoadError,
  buildLoadSummary,
  fetchResourceLoad,
  loadResourceLoad,
  validateQuery,
  type HttpClient,
  type ResourceLoadQuery,
  type ResourceLoadResponse,
  type ResourceScheduleItem,
} from './resourceLoad.js';

const validQuery: ResourceLoadQuery = {
  resourceId: 'DEV-001',
  from: '2024-01-01T00:00:00.000Z',
  to: '2024-01-01T08:00:00.000Z',
};

const items: ResourceScheduleItem[] = [
  {
    id: 't1',
    resourceId: 'DEV-001',
    taskName: '任务A',
    startAt: '2024-01-01T00:00:00.000Z',
    endAt: '2024-01-01T02:00:00.000Z',
    loadPercent: 80,
  },
  {
    id: 't2',
    resourceId: 'DEV-001',
    taskName: '任务B',
    startAt: '2024-01-01T03:00:00.000Z',
    endAt: '2024-01-01T04:30:00.000Z',
    loadPercent: 40,
  },
];

const response: ResourceLoadResponse = {
  resourceId: 'DEV-001',
  from: validQuery.from,
  to: validQuery.to,
  items,
};

function makeClient(payload: unknown): HttpClient {
  return {
    async get<T>(_path: string, _query?: Record<string, string>): Promise<T> {
      return payload as T;
    },
  };
}

describe('validateQuery', () => {
  it('接受合法查询', () => {
    expect(() => validateQuery(validQuery)).not.toThrow();
  });

  it('拒绝空 resourceId', () => {
    expect(() => validateQuery({ ...validQuery, resourceId: '  ' })).toThrow(ResourceLoadError);
  });

  it('拒绝 to 不晚于 from', () => {
    expect(() =>
      validateQuery({ ...validQuery, to: '2023-12-31T00:00:00.000Z' }),
    ).toThrow(ResourceLoadError);
  });
});

describe('fetchResourceLoad', () => {
  it('正常路径返回数据', async () => {
    const data = await fetchResourceLoad(validQuery, makeClient(response));
    expect(data.resourceId).toBe('DEV-001');
    expect(data.items).toHaveLength(2);
  });

  it('参数非法时抛错', async () => {
    await expect(
      fetchResourceLoad({ ...validQuery, from: '' }, makeClient(response)),
    ).rejects.toBeInstanceOf(ResourceLoadError);
  });

  it('重复提交幂等：多次调用结果一致', async () => {
    const client = makeClient(response);
    const first = await fetchResourceLoad(validQuery, client);
    const second = await fetchResourceLoad(validQuery, client);
    expect(second).toEqual(first);
  });

  it('响应格式非法时抛 INVALID_RESPONSE', async () => {
    await expect(fetchResourceLoad(validQuery, makeClient({ items: 'bad' }))).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });
});

describe('buildLoadSummary', () => {
  it('计算汇总', () => {
    const summary = buildLoadSummary(items);
    expect(summary.totalTasks).toBe(2);
    expect(summary.totalMinutes).toBe(210);
    expect(summary.averageLoadPercent).toBe(60);
    expect(summary.peakLoadPercent).toBe(80);
  });

  it('空列表返回零值', () => {
    expect(buildLoadSummary([])).toEqual({
      totalTasks: 0,
      totalMinutes: 0,
      averageLoadPercent: 0,
      peakLoadPercent: 0,
    });
  });

  it('非法时间不计入时长', () => {
    const summary = buildLoadSummary([
      { ...items[0], startAt: 'not-a-date', endAt: 'also-bad' },
    ]);
    expect(summary.totalMinutes).toBe(0);
    expect(summary.totalTasks).toBe(1);
  });
});

describe('loadResourceLoad', () => {
  it('正常路径返回 data 与 summary', async () => {
    const result = await loadResourceLoad(validQuery, makeClient(response));
    expect(result.data.items).toHaveLength(2);
    expect(result.summary.totalTasks).toBe(2);
  });

  it('参数非法时抛错', async () => {
    await expect(
      loadResourceLoad({ ...validQuery, resourceId: '' }, makeClient(response)),
    ).rejects.toBeInstanceOf(ResourceLoadError);
  });

  it('重复提交幂等', async () => {
    const client = makeClient(response);
    const a = await loadResourceLoad(validQuery, client);
    const b = await loadResourceLoad(validQuery, client);
    expect(b).toEqual(a);
  });
});
