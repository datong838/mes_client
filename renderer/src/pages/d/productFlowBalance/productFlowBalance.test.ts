import { describe, expect, it, vi } from 'vitest';
import {
  ERR_API_FAILED,
  ERR_BAD_RESPONSE,
  ERR_INVALID_PERIOD,
  ERR_INVALID_PRODUCT_CODE,
  PRODUCT_FLOW_BALANCE_API,
  ProductFlowBalanceError,
  computeBalanceRows,
  fetchBalanceFromApi,
  loadBalance,
  summarize,
  validateQuery,
  type HttpClientLike,
  type ProductFlowBalanceResponse,
} from './productFlowBalance.js';

function makeClient(response: ProductFlowBalanceResponse): HttpClientLike {
  return {
    get: vi.fn(async () => response),
  } as unknown as HttpClientLike;
}

const sampleResponse: ProductFlowBalanceResponse = {
  total: 2,
  rows: [
    {
      productCode: 'P-1001',
      productName: '螺丝 A',
      period: '2024-05',
      openingQty: 100,
      inflowQty: 50,
      outflowQty: 30,
      closingQty: 120,
    },
    {
      productCode: 'P-1002',
      productName: '螺母 B',
      period: '2024-05',
      openingQty: 200,
      inflowQty: 10,
      outflowQty: 40,
      closingQty: 165,
    },
  ],
};

describe('validateQuery 参数校验', () => {
  it('正常路径：合法参数被规范化', () => {
    const q = validateQuery({ productCode: ' P-1001 ', period: '2024-05' });
    expect(q).toEqual({ productCode: 'P-1001', period: '2024-05' });
  });

  it('参数非法：产品编码含非法字符抛错', () => {
    expect(() => validateQuery({ productCode: 'P 1001!' })).toThrowError(ProductFlowBalanceError);
    try {
      validateQuery({ productCode: 'P 1001!' });
    } catch (e) {
      expect((e as ProductFlowBalanceError).code).toBe(ERR_INVALID_PRODUCT_CODE);
    }
  });

  it('参数非法：期间格式错误抛错', () => {
    try {
      validateQuery({ period: '2024-13' });
      throw new Error('should not reach');
    } catch (e) {
      expect(e).toBeInstanceOf(ProductFlowBalanceError);
      expect((e as ProductFlowBalanceError).code).toBe(ERR_INVALID_PERIOD);
    }
  });

  it('重复提交：相同参数多次校验结果一致（幂等）', () => {
    const a = validateQuery({ productCode: 'P-1001', period: '2024-05' });
    const b = validateQuery({ productCode: 'P-1001', period: '2024-05' });
    expect(a).toEqual(b);
  });
});

describe('computeBalanceRows / summarize 业务计算', () => {
  it('正常路径：平衡行与不平衡行被正确标记', () => {
    const rows = computeBalanceRows(sampleResponse.rows);
    expect(rows).toHaveLength(2);
    expect(rows[0].expectedClosingQty).toBe(120);
    expect(rows[0].diffQty).toBe(0);
    expect(rows[0].balanced).toBe(true);
    expect(rows[1].expectedClosingQty).toBe(170);
    expect(rows[1].diffQty).toBe(-5);
    expect(rows[1].balanced).toBe(false);
  });

  it('参数非法：空数组得到零值汇总', () => {
    const summary = summarize(computeBalanceRows([]));
    expect(summary).toEqual({
      rowCount: 0,
      unbalancedCount: 0,
      totalOpening: 0,
      totalInflow: 0,
      totalOutflow: 0,
      totalClosing: 0,
    });
  });

  it('重复提交：同一输入多次计算结果一致（幂等）', () => {
    const first = computeBalanceRows(sampleResponse.rows);
    const second = computeBalanceRows(sampleResponse.rows);
    expect(first).toEqual(second);
    expect(summarize(first)).toEqual(summarize(second));
  });
});

describe('fetchBalanceFromApi 数据访问', () => {
  it('正常路径：调用真实 API 路径并返回数据', async () => {
    const client = makeClient(sampleResponse);
    const resp = await fetchBalanceFromApi(client, { productCode: 'P-1001', period: '2024-05' });
    expect(resp.total).toBe(2);
    expect(client.get).toHaveBeenCalledWith(PRODUCT_FLOW_BALANCE_API, {
      productCode: 'P-1001',
      period: '2024-05',
    });
  });

  it('参数非法：响应结构非法抛 E_BAD_RESPONSE', async () => {
    const badClient: HttpClientLike = {
      get: vi.fn(async () => ({ rows: [{ productCode: 1 }], total: 1 })),
    } as unknown as HttpClientLike;
    await expect(fetchBalanceFromApi(badClient, {})).rejects.toMatchObject({
      code: ERR_BAD_RESPONSE,
    });
  });

  it('重复提交：相同查询多次调用结果一致（幂等）', async () => {
    const client = makeClient(sampleResponse);
    const a = await fetchBalanceFromApi(client, { period: '2024-05' });
    const b = await fetchBalanceFromApi(client, { period: '2024-05' });
    expect(a).toEqual(b);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});

describe('loadBalance 编排', () => {
  it('正常路径：返回计算后的行与汇总', async () => {
    const client = makeClient(sampleResponse);
    const result = await loadBalance(client, { period: '2024-05' });
    expect(result.total).toBe(2);
    expect(result.rows).toHaveLength(2);
    expect(result.summary.unbalancedCount).toBe(1);
    expect(result.summary.totalOpening).toBe(300);
  });

  it('参数非法：非法期间在请求前被拦截', async () => {
    const client = makeClient(sampleResponse);
    await expect(loadBalance(client, { period: '2024/05' })).rejects.toMatchObject({
      code: ERR_INVALID_PERIOD,
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询多次加载结果一致（幂等）', async () => {
    const client = makeClient(sampleResponse);
    const a = await loadBalance(client, { productCode: 'P-1001' });
    const b = await loadBalance(client, { productCode: 'P-1001' });
    expect(a).toEqual(b);
  });

  it('API 失败：包装为 E_API_FAILED', async () => {
    const failing: HttpClientLike = {
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(loadBalance(failing, {})).rejects.toMatchObject({ code: ERR_API_FAILED });
  });
});
