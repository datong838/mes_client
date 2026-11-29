import { describe, expect, it, vi } from 'vitest';
import {
  MANAGEMENT_OVERVIEW_ENDPOINT,
  ManagementOverviewError,
  ManagementOverviewErrorCode,
  assertApiClient,
  fetchManagementOverview,
  formatChange,
  formatMetricValue,
  parseManagementOverviewPayload,
  type ApiClient,
  type ManagementOverviewPayload,
} from './managementOverview.js';

function makePayload(): ManagementOverviewPayload {
  return {
    metrics: [
      { key: 'revenue', label: '营业收入', value: 1234567.89, unit: '万元', changePct: 5.2 },
      { key: 'margin', label: '毛利率', value: 32.5, unit: '%', changePct: -1.4 },
    ],
    risks: [
      {
        id: 'r-1',
        title: '应收账款逾期',
        level: 'high',
        domain: 'finance',
        detectedAt: '2024-05-01T08:00:00.000Z',
      },
      {
        id: 'r-2',
        title: '库存周转下降',
        level: 'medium',
        domain: 'supply',
        detectedAt: '2024-05-02T09:30:00.000Z',
      },
    ],
    generatedAt: '2024-05-03T00:00:00.000Z',
  };
}

function makeClient(payload: unknown): ApiClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as ApiClient;
}

describe('managementOverview 正常路径', () => {
  it('从真 API 客户端拉取并解析经营指标与风险', async () => {
    const payload = makePayload();
    const client = makeClient(payload);

    const result = await fetchManagementOverview(client);

    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(MANAGEMENT_OVERVIEW_ENDPOINT, undefined);
    expect(result.metrics).toHaveLength(2);
    expect(result.metrics[0]?.key).toBe('revenue');
    expect(result.risks[0]?.level).toBe('high');
    expect(result.generatedAt).toBe('2024-05-03T00:00:00.000Z');
  });

  it('格式化辅助函数输出正确', () => {
    expect(formatChange(5.2)).toBe('+5.2%');
    expect(formatChange(-1.4)).toBe('-1.4%');
    expect(formatChange(0)).toBe('0.0%');
    expect(formatMetricValue(1234567.89)).toBe('1,234,567.89');
  });

  it('透传 AbortSignal 给客户端', async () => {
    const controller = new AbortController();
    const client = makeClient(makePayload());

    await fetchManagementOverview(client, controller.signal);

    expect(client.get).toHaveBeenCalledWith(MANAGEMENT_OVERVIEW_ENDPOINT, {
      signal: controller.signal,
    });
  });
});

describe('managementOverview 参数非法', () => {
  it('客户端缺少 get 方法时抛出 INVALID_CLIENT', async () => {
    const badClient = {} as unknown as ApiClient;
    await expect(fetchManagementOverview(badClient)).rejects.toMatchObject({
      code: ManagementOverviewErrorCode.INVALID_CLIENT,
    });
    expect(() => assertApiClient(null)).toThrow(ManagementOverviewError);
  });

  it('响应结构非法时抛出 INVALID_RESPONSE', () => {
    expect(() => parseManagementOverviewPayload(null)).toThrow(ManagementOverviewError);
    expect(() =>
      parseManagementOverviewPayload({ metrics: 'x', risks: [], generatedAt: '2024-05-03T00:00:00.000Z' }),
    ).toThrow(/metrics 不是数组/);
    expect(() =>
      parseManagementOverviewPayload({
        metrics: [{ key: 'a', label: 'A', value: 'bad', unit: '元', changePct: 1 }],
        risks: [],
        generatedAt: '2024-05-03T00:00:00.000Z',
      }),
    ).toThrow(/value 非法/);
    expect(() =>
      parseManagementOverviewPayload({
        metrics: [],
        risks: [{ id: 'r', title: 't', level: 'critical', domain: 'd', detectedAt: '2024-05-03T00:00:00.000Z' }],
        generatedAt: '2024-05-03T00:00:00.000Z',
      }),
    ).toThrow(/level 非法/);
  });

  it('客户端请求失败时包装为 FETCH_FAILED', async () => {
    const client: ApiClient = {
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(fetchManagementOverview(client)).rejects.toMatchObject({
      code: ManagementOverviewErrorCode.FETCH_FAILED,
    });
  });
});

describe('managementOverview 重复提交（幂等）', () => {
  it('重复调用返回一致结果且不产生副作用', async () => {
    const payload = makePayload();
    const client = makeClient(payload);

    const first = await fetchManagementOverview(client);
    const second = await fetchManagementOverview(client);

    expect(client.get).toHaveBeenCalledTimes(2);
    expect(second).toEqual(first);
    expect(second).not.toBe(first);
  });

  it('并发重复请求各自独立解析，结果一致', async () => {
    const payload = makePayload();
    const client = makeClient(payload);

    const [a, b] = await Promise.all([
      fetchManagementOverview(client),
      fetchManagementOverview(client),
    ]);

    expect(a).toEqual(b);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('解析函数对同一输入幂等', () => {
    const payload = makePayload();
    const once = parseManagementOverviewPayload(payload);
    const twice = parseManagementOverviewPayload(payload);
    expect(twice).toEqual(once);
  });
});
