import { describe, it, expect } from 'vitest';
import {
  validateQuery,
  classifyRisk,
  computeRiskSummary,
  buildExposureResult,
  fetchExposureFromApi,
  loadExposure,
  ExposureRequestError,
  formatCurrency,
  type ExposureQuery,
  type ExposureRow,
  type HttpClientLike,
} from './exposureReview.js';

const validQuery: ExposureQuery = { symbol: 'AL', from: '2024-01-01', to: '2024-01-31' };

const sampleRows: ExposureRow[] = [
  {
    id: 'r1',
    symbol: 'AL',
    tradeDate: '2024-01-02',
    spotPrice: 19000,
    futuresPrice: 18800,
    positionTons: 500,
  },
  {
    id: 'r2',
    symbol: 'AL',
    tradeDate: '2024-01-03',
    spotPrice: 19100,
    futuresPrice: 19200,
    positionTons: 1000,
  },
];

function createFakeClient(rows: ExposureRow[]): HttpClientLike {
  return {
    async get<T>(_path: string, _params?: Record<string, string>): Promise<T> {
      return { rows } as unknown as T;
    },
  };
}

describe('validateQuery (参数非法)', () => {
  it('接受合法入参', () => {
    expect(validateQuery(validQuery)).toBeNull();
  });

  it('拒绝非法品种代码', () => {
    const err = validateQuery({ ...validQuery, symbol: 'al-1' });
    expect(err?.code).toBe('INVALID_SYMBOL');
  });

  it('拒绝非法日期范围', () => {
    const err = validateQuery({ ...validQuery, from: '2024-02-01', to: '2024-01-01' });
    expect(err?.code).toBe('INVALID_DATE_RANGE');
  });
});

describe('classifyRisk / computeRiskSummary (业务计算)', () => {
  it('按敞口金额分级', () => {
    expect(classifyRisk(100)).toBe('low');
    expect(classifyRisk(2_000_000)).toBe('medium');
    expect(classifyRisk(-6_000_000)).toBe('high');
  });

  it('汇总统计正确', () => {
    const result = buildExposureResult(sampleRows);
    expect(result.items).toHaveLength(2);
    expect(result.items[0]?.basis).toBe(200);
    expect(result.items[0]?.exposureAmount).toBe(100_000);
    expect(result.summary.totalExposure).toBe(100_000 - 100_000);
    expect(result.summary.lowCount).toBe(2);
  });

  it('空列表汇总为零', () => {
    const summary = computeRiskSummary([]);
    expect(summary).toEqual({
      totalExposure: 0,
      highCount: 0,
      mediumCount: 0,
      lowCount: 0,
      maxAbsExposure: 0,
    });
  });
});

describe('fetchExposureFromApi / loadExposure (正常路径 + 幂等)', () => {
  it('正常路径返回计算结果', async () => {
    const client = createFakeClient(sampleRows);
    const result = await loadExposure(client, validQuery);
    expect(result.items).toHaveLength(2);
    expect(result.summary.lowCount).toBe(2);
  });

  it('响应结构非法时抛 BAD_RESPONSE', async () => {
    const badClient: HttpClientLike = {
      async get<T>(): Promise<T> {
        return { rows: [{ id: 1 }] } as unknown as T;
      },
    };
    await expect(fetchExposureFromApi(badClient, validQuery)).rejects.toThrow('BAD_RESPONSE');
  });

  it('重复提交（幂等）结果一致', async () => {
    const client = createFakeClient(sampleRows);
    const first = await loadExposure(client, validQuery);
    const second = await loadExposure(client, validQuery);
    expect(second).toEqual(first);
  });

  it('非法入参在编排层被拦截', async () => {
    const client = createFakeClient(sampleRows);
    await expect(
      loadExposure(client, { ...validQuery, symbol: 'bad!' }),
    ).rejects.toBeInstanceOf(ExposureRequestError);
  });
});

describe('formatCurrency', () => {
  it('格式化金额', () => {
    expect(formatCurrency(1234.5)).toContain('1');
  });
});
