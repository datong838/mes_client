import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  fetchUnstartedDemand,
  UnstartedDemandValidationError,
  UNSTARTED_DEMAND_API_PATH,
  type HttpClientLike,
  type UnstartedDemandResponse,
} from './unstartedDemand.js';

function makeClient(response: UnstartedDemandResponse): HttpClientLike & { get: ReturnType<typeof vi.fn> } {
  const get = vi.fn(async () => response);
  return { get } as unknown as HttpClientLike & { get: ReturnType<typeof vi.fn> };
}

const sampleResponse: UnstartedDemandResponse = {
  rows: [
    {
      orderNo: 'SO-001',
      customerName: '客户A',
      profileCode: 'P-100',
      profileName: '型材100',
      material: '6063',
      barQuantity: 12,
      weightKg: 34.5,
      deliveryDate: '2025-01-10',
    },
    {
      orderNo: 'SO-002',
      customerName: '客户B',
      profileCode: 'P-200',
      profileName: '型材200',
      material: '6061',
      barQuantity: 8,
      weightKg: 20.25,
      deliveryDate: '2025-01-12',
    },
  ],
  totalBarQuantity: 20,
  totalWeightKg: 54.75,
};

describe('validateQuery', () => {
  it('正常路径：合法参数被规范化', () => {
    const result = validateQuery({ customerName: '  客户A  ', dateFrom: '2025-01-01', dateTo: '2025-01-31' });
    expect(result).toEqual({ customerName: '客户A', dateFrom: '2025-01-01', dateTo: '2025-01-31' });
  });

  it('参数非法：日期格式错误抛错误码', () => {
    expect(() => validateQuery({ dateFrom: '2025/01/01' })).toThrowError(UnstartedDemandValidationError);
    try {
      validateQuery({ dateFrom: '2025/01/01' });
    } catch (e) {
      expect((e as UnstartedDemandValidationError).code).toBe('E_PARAM_DATE_FROM');
    }
  });

  it('参数非法：开始日期晚于结束日期', () => {
    try {
      validateQuery({ dateFrom: '2025-02-01', dateTo: '2025-01-01' });
      throw new Error('should not reach');
    } catch (e) {
      expect((e as UnstartedDemandValidationError).code).toBe('E_PARAM_DATE_RANGE');
    }
  });
});

describe('fetchUnstartedDemand', () => {
  it('正常路径：调用真实 API 路径并汇总棒量与重量', async () => {
    const client = makeClient(sampleResponse);
    const result = await fetchUnstartedDemand(client, { customerName: '客户A' });
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(UNSTARTED_DEMAND_API_PATH, { customerName: '客户A' });
    expect(result.rows).toHaveLength(2);
    expect(result.totalBarQuantity).toBe(20);
    expect(result.totalWeightKg).toBeCloseTo(54.75, 2);
  });

  it('参数非法：不发起请求直接抛错', async () => {
    const client = makeClient(sampleResponse);
    await expect(fetchUnstartedDemand(client, { dateTo: 'bad-date' })).rejects.toMatchObject({
      code: 'E_PARAM_DATE_TO',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且请求参数稳定', async () => {
    const client = makeClient(sampleResponse);
    const q = { customerName: '客户A', dateFrom: '2025-01-01', dateTo: '2025-01-31' };
    const first = await fetchUnstartedDemand(client, q);
    const second = await fetchUnstartedDemand(client, q);
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
    const firstArgs = client.get.mock.calls[0];
    const secondArgs = client.get.mock.calls[1];
    expect(secondArgs).toEqual(firstArgs);
  });

  it('响应结构非法：抛 E_RESPONSE_INVALID', async () => {
    const badClient: HttpClientLike = {
      get: async <T,>() => ({ rows: null } as unknown as T),
    };
    await expect(fetchUnstartedDemand(badClient, {})).rejects.toMatchObject({ code: 'E_RESPONSE_INVALID' });
  });
});
