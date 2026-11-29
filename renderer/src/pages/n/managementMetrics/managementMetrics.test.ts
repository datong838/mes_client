import { describe, expect, it, vi } from 'vitest';
import {
  MANAGEMENT_METRICS_API,
  MetricsServiceError,
  changeTone,
  currentPeriod,
  fetchManagementMetrics,
  formatChangeRate,
  formatValue,
  isManagementMetricsResponse,
  validatePeriod,
  type HttpClient,
  type ManagementMetricsResponse,
} from './managementMetrics.js';

function makeResponse(period: string): ManagementMetricsResponse {
  return {
    period,
    generatedAt: '2024-06-30T12:00:00.000Z',
    items: [
      {
        code: 'revenue',
        name: '营业收入',
        value: 1234567.89,
        unit: '元',
        changeRate: 5.23,
        period,
      },
      {
        code: 'grossMargin',
        name: '毛利率',
        value: 32.5,
        unit: '%',
        changeRate: -1.1,
        period,
      },
    ],
  };
}

function makeClient(payload: unknown): HttpClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClient;
}

describe('validatePeriod', () => {
  it('接受合法周期', () => {
    expect(validatePeriod('2024-06')).toBeNull();
    expect(validatePeriod('2024-12')).toBeNull();
  });

  it('拒绝非法周期', () => {
    expect(validatePeriod('')?.code).toBe('INVALID_PERIOD');
    expect(validatePeriod('2024-13')?.code).toBe('INVALID_PERIOD');
    expect(validatePeriod('2024/06')?.code).toBe('INVALID_PERIOD');
  });
});

describe('fetchManagementMetrics', () => {
  it('正常路径：返回校验后的数据', async () => {
    const client = makeClient(makeResponse('2024-06'));
    const data = await fetchManagementMetrics(client, '2024-06');
    expect(data.period).toBe('2024-06');
    expect(data.items).toHaveLength(2);
    expect(client.get).toHaveBeenCalledWith(MANAGEMENT_METRICS_API, {
      period: '2024-06',
    });
  });

  it('参数非法：抛 INVALID_PERIOD 且不发起请求', async () => {
    const client = makeClient(makeResponse('2024-06'));
    await expect(fetchManagementMetrics(client, 'bad')).rejects.toMatchObject({
      code: 'INVALID_PERIOD',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同周期多次调用结果一致', async () => {
    const client = makeClient(makeResponse('2024-06'));
    const first = await fetchManagementMetrics(client, '2024-06');
    const second = await fetchManagementMetrics(client, '2024-06');
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('网络错误映射为 NETWORK_ERROR', async () => {
    const client: HttpClient = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    await expect(fetchManagementMetrics(client, '2024-06')).rejects.toBeInstanceOf(
      MetricsServiceError,
    );
    await expect(fetchManagementMetrics(client, '2024-06')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });

  it('响应结构非法映射为 BAD_RESPONSE', async () => {
    const client = makeClient({ period: '2024-06', items: 'oops' });
    await expect(fetchManagementMetrics(client, '2024-06')).rejects.toMatchObject({
      code: 'BAD_RESPONSE',
    });
  });
});

describe('isManagementMetricsResponse', () => {
  it('识别合法响应', () => {
    expect(isManagementMetricsResponse(makeResponse('2024-06'))).toBe(true);
  });

  it('拒绝非对象与缺字段', () => {
    expect(isManagementMetricsResponse(null)).toBe(false);
    expect(isManagementMetricsResponse({ period: '2024-06' })).toBe(false);
    expect(
      isManagementMetricsResponse({
        period: '2024-06',
        generatedAt: 'x',
        items: [{ code: 'a' }],
      }),
    ).toBe(false);
  });
});

describe('展示辅助函数', () => {
  it('formatValue 按单位格式化', () => {
    expect(formatValue(32.5, '%')).toBe('32.50%');
    expect(formatValue(1000, '元')).toContain('元');
    expect(formatValue(12, '单')).toContain('单');
  });

  it('formatChangeRate 带符号', () => {
    expect(formatChangeRate(5.23)).toBe('+5.23%');
    expect(formatChangeRate(-1.1)).toBe('-1.10%');
    expect(formatChangeRate(0)).toBe('0.00%');
  });

  it('changeTone 判定涨跌', () => {
    expect(changeTone(1)).toBe('up');
    expect(changeTone(-1)).toBe('down');
    expect(changeTone(0)).toBe('flat');
  });

  it('currentPeriod 输出 YYYY-MM', () => {
    expect(currentPeriod(new Date('2024-06-15T00:00:00Z'))).toMatch(/^\d{4}-\d{2}$/);
  });
});
