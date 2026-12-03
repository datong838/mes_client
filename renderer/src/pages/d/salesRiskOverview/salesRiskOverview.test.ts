import { describe, expect, it, vi } from 'vitest';
import {
  SALES_RISK_OVERVIEW_ENDPOINT,
  SalesRiskOverviewError,
  fetchSalesRiskOverview,
  formatMetric,
  parseSalesRiskOverview,
  type ApiClient,
} from './salesRiskOverview.js';

/** 服务端 page/salesRiskOverview 的真实返回（3 条指标 + source） */
function makePayload() {
  return {
    items: [
      { id: 'UNDELIVERED', metric: '未交付量(kg)', value: 1333819.36, level: 'normal' },
      { id: 'RETURN-RATE', metric: '退货单占比(%)', value: 11.01, level: 'normal' },
      { id: 'ORDER-COUNT', metric: '订单数', value: 11149, level: 'normal' },
    ],
    total: 3,
    page: 1,
    pageSize: 20,
    source: ['legacy.full.khddnr', 'legacy.full.xsfhdml'],
  };
}

describe('parseSalesRiskOverview', () => {
  it('正常路径：解析三条指标与来源', () => {
    const data = parseSalesRiskOverview(makePayload());
    expect(data.metrics).toHaveLength(3);
    expect(data.metrics[0]?.id).toBe('UNDELIVERED');
    expect(data.metrics[0]?.value).toBe(1333819.36);
    expect(data.source).toEqual(['legacy.full.khddnr', 'legacy.full.xsfhdml']);
  });

  it('参数非法：缺 items 抛 E_SCHEMA', () => {
    try {
      parseSalesRiskOverview({ total: 3 });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(SalesRiskOverviewError);
      expect((err as SalesRiskOverviewError).code).toBe('E_SCHEMA');
    }
  });

  it('参数非法：level 不在 high/medium/low/normal 内抛 E_SCHEMA', () => {
    const bad = makePayload();
    bad.items[0]!.level = 'weird';
    expect(() => parseSalesRiskOverview(bad)).toThrowError(SalesRiskOverviewError);
  });

  it('参数非法：value 不是数字抛 E_SCHEMA', () => {
    const bad = makePayload();
    (bad.items[0] as unknown as Record<string, unknown>).value = 'abc';
    expect(() => parseSalesRiskOverview(bad)).toThrowError(SalesRiskOverviewError);
  });
});

describe('fetchSalesRiskOverview', () => {
  it('正常路径：请求真接口', async () => {
    const get = vi.fn().mockResolvedValue(makePayload());
    const client = { get } as unknown as ApiClient;
    const data = await fetchSalesRiskOverview(client);
    expect(data.metrics[1]?.metric).toBe('退货单占比(%)');
    expect(get).toHaveBeenCalledWith(SALES_RISK_OVERVIEW_ENDPOINT);
  });

  it('重复查询（幂等）：多次调用结果一致', async () => {
    const client = { get: vi.fn().mockResolvedValue(makePayload()) } as unknown as ApiClient;
    const a = await fetchSalesRiskOverview(client);
    const b = await fetchSalesRiskOverview(client);
    expect(b).toEqual(a);
  });
});

describe('formatMetric', () => {
  it('按指标名里的括号取单位', () => {
    expect(formatMetric({ id: 'UNDELIVERED', metric: '未交付量(kg)', value: 1333819.36, level: 'normal' })).toBe(
      '1,333,819.36 kg',
    );
    expect(formatMetric({ id: 'RETURN-RATE', metric: '退货单占比(%)', value: 11.01, level: 'normal' })).toBe(
      '11.01 %',
    );
  });

  it('订单数按整数 + 单位「单」', () => {
    expect(formatMetric({ id: 'ORDER-COUNT', metric: '订单数', value: 11149, level: 'normal' })).toBe('11,149 单');
  });
});
