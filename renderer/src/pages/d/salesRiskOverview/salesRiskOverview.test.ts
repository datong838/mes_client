import { describe, expect, it, vi } from 'vitest';
import {
  SALES_RISK_OVERVIEW_ENDPOINT,
  SalesRiskOverviewError,
  fetchSalesRiskOverview,
  parseSalesRiskOverview,
  validateQuery,
  type ApiClient,
  type SalesRiskOverviewData,
} from './salesRiskOverview.js';

function makeValidPayload(): SalesRiskOverviewData {
  return {
    generatedAt: '2024-06-01T08:00:00Z',
    totalOrders: 3,
    highRiskCount: 1,
    mediumRiskCount: 1,
    lowRiskCount: 1,
    orders: [
      {
        orderId: 'SO-001',
        customerName: '客户甲',
        amount: 12000.5,
        currency: 'CNY',
        riskLevel: 'high',
        riskReason: '交付延期',
        deliveryDate: '2024-06-10',
        owner: '张三',
      },
      {
        orderId: 'SO-002',
        customerName: '客户乙',
        amount: 800,
        currency: 'CNY',
        riskLevel: 'medium',
        riskReason: '回款逾期',
        deliveryDate: '2024-06-15',
        owner: '李四',
      },
      {
        orderId: 'SO-003',
        customerName: '客户丙',
        amount: 300,
        currency: 'CNY',
        riskLevel: 'low',
        riskReason: '正常',
        deliveryDate: '2024-06-20',
        owner: '王五',
      },
    ],
    handovers: [
      {
        handoverId: 'HO-001',
        orderId: 'SO-001',
        fromOwner: '张三',
        toOwner: '李四',
        handoverAt: '2024-06-02T10:00:00Z',
        note: '客户要求换人跟进',
      },
    ],
  };
}

function makeClient(payload: unknown): ApiClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as ApiClient;
}

describe('parseSalesRiskOverview', () => {
  it('正常路径：解析合法响应', () => {
    const data = parseSalesRiskOverview(makeValidPayload());
    expect(data.totalOrders).toBe(3);
    expect(data.orders).toHaveLength(3);
    expect(data.orders[0]?.riskLevel).toBe('high');
    expect(data.handovers[0]?.handoverId).toBe('HO-001');
  });

  it('参数非法：riskLevel 非法抛 E_SCHEMA', () => {
    const bad = makeValidPayload() as unknown as Record<string, unknown>;
    const orders = (bad.orders as Array<Record<string, unknown>>).slice();
    orders[0] = { ...orders[0], riskLevel: 'critical' };
    bad.orders = orders;
    expect(() => parseSalesRiskOverview(bad)).toThrowError(SalesRiskOverviewError);
    try {
      parseSalesRiskOverview(bad);
    } catch (err) {
      expect((err as SalesRiskOverviewError).code).toBe('E_SCHEMA');
    }
  });

  it('重复提交（幂等）：同一响应多次解析结果一致', () => {
    const payload = makeValidPayload();
    const a = parseSalesRiskOverview(payload);
    const b = parseSalesRiskOverview(payload);
    expect(a).toEqual(b);
  });
});

describe('validateQuery', () => {
  it('正常路径：合法 riskLevel 透传', () => {
    expect(validateQuery({ riskLevel: 'high' })).toEqual({ riskLevel: 'high' });
    expect(validateQuery({})).toEqual({ riskLevel: undefined });
  });

  it('参数非法：非法 riskLevel 抛 E_INVALID_PARAM', () => {
    expect(() => validateQuery({ riskLevel: 'urgent' as never })).toThrowError(SalesRiskOverviewError);
    try {
      validateQuery({ riskLevel: 'urgent' as never });
    } catch (err) {
      expect((err as SalesRiskOverviewError).code).toBe('E_INVALID_PARAM');
    }
  });

  it('重复提交（幂等）：相同入参校验结果稳定', () => {
    const q = { riskLevel: 'medium' as const };
    expect(validateQuery(q)).toEqual(validateQuery(q));
  });
});

describe('fetchSalesRiskOverview', () => {
  it('正常路径：调用真 API 端点并返回解析数据', async () => {
    const payload = makeValidPayload();
    const client = makeClient(payload);
    const data = await fetchSalesRiskOverview(client, { riskLevel: 'high' });
    expect(data.orders).toHaveLength(3);
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(SALES_RISK_OVERVIEW_ENDPOINT, { riskLevel: 'high' });
  });

  it('参数非法：非法 riskLevel 不发起请求', async () => {
    const client = makeClient(makeValidPayload());
    await expect(fetchSalesRiskOverview(client, { riskLevel: 'bad' as never })).rejects.toMatchObject({
      code: 'E_INVALID_PARAM',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：多次调用结果一致且每次仅一次请求', async () => {
    const payload = makeValidPayload();
    const client = makeClient(payload);
    const first = await fetchSalesRiskOverview(client);
    const second = await fetchSalesRiskOverview(client);
    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});
