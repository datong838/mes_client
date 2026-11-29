import { describe, expect, it, vi } from 'vitest';
import {
  MeterReadingError,
  fetchMeterReadings,
  validateQuery,
  type ApiClientLike,
  type MeterReadingListResult,
} from './meterReading.js';

function createApiClient(result: MeterReadingListResult): ApiClientLike {
  return {
    get: vi.fn(async () => result),
  } as unknown as ApiClientLike;
}

const sampleResult: MeterReadingListResult = {
  items: [
    {
      id: 'r1',
      meterId: 'M-001',
      meterName: '一号电表',
      readingValue: 1234.5,
      unit: 'kWh',
      readAt: '2024-05-01T08:00:00Z',
      status: 'normal',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('validateQuery', () => {
  it('正常路径：填充默认值并裁剪关键字', () => {
    const safe = validateQuery({ keyword: '  电表  ' });
    expect(safe).toEqual({ keyword: '电表', status: 'all', page: 1, pageSize: 20 });
  });

  it('参数非法：page 非正整数抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(MeterReadingError);
    try {
      validateQuery({ page: 0 });
    } catch (err) {
      expect((err as MeterReadingError).code).toBe('INVALID_QUERY');
    }
  });

  it('参数非法：pageSize 超上限抛 INVALID_QUERY', () => {
    try {
      validateQuery({ pageSize: 9999 });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(MeterReadingError);
      expect((err as MeterReadingError).code).toBe('INVALID_QUERY');
    }
  });

  it('参数非法：status 不在枚举内抛 INVALID_QUERY', () => {
    try {
      validateQuery({ status: 'unknown' as never });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as MeterReadingError).code).toBe('INVALID_QUERY');
    }
  });
});

describe('fetchMeterReadings', () => {
  it('正常路径：调用真 API 并返回列表', async () => {
    const client = createApiClient(sampleResult);
    const result = await fetchMeterReadings(client, { keyword: '电表', status: 'normal' });
    expect(result.total).toBe(1);
    expect(result.items[0]?.meterId).toBe('M-001');
    expect(client.get).toHaveBeenCalledWith('/api/tnet/meter-readings', {
      keyword: '电表',
      status: 'normal',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：不发起请求直接抛 INVALID_QUERY', async () => {
    const client = createApiClient(sampleResult);
    await expect(fetchMeterReadings(client, { page: -1 })).rejects.toMatchObject({
      code: 'INVALID_QUERY',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：并发相同查询各自独立完成且结果一致', async () => {
    const client = createApiClient(sampleResult);
    const [a, b] = await Promise.all([
      fetchMeterReadings(client, { page: 1 }),
      fetchMeterReadings(client, { page: 1 }),
    ]);
    expect(a).toEqual(b);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('接口异常：包装为 FETCH_FAILED', async () => {
    const client: ApiClientLike = {
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(fetchMeterReadings(client, {})).rejects.toMatchObject({
      code: 'FETCH_FAILED',
    });
  });
});
