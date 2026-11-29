import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  computeSummary,
  loadExposure,
  createExposureRepo,
  ExposureError,
  type HttpClient,
  type ExposureResponse,
  type ExposureQuery,
} from './aluminiumExposure.js';

function makeHttp(payload: ExposureResponse): HttpClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClient;
}

const sample: ExposureResponse = {
  period: '2024-06',
  items: [
    { materialCode: 'AL-001', materialName: '铝锭', demandQty: 100, coveredQty: 80, unit: 't' },
    { materialCode: 'AL-002', materialName: '铝板', demandQty: 50, coveredQty: 50, unit: 't' },
  ],
};

describe('validateQuery', () => {
  it('正常路径：合法 period 通过校验', () => {
    expect(() => validateQuery({ period: '2024-06' })).not.toThrow();
  });

  it('参数非法：period 格式错误抛 INVALID_PERIOD', () => {
    try {
      validateQuery({ period: '2024-13' });
      throw new Error('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ExposureError);
      expect((err as ExposureError).code).toBe('INVALID_PERIOD');
    }
  });

  it('参数非法：materialCode 非法抛 INVALID_MATERIAL_CODE', () => {
    try {
      validateQuery({ period: '2024-06', materialCode: 'bad code!' });
      throw new Error('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ExposureError);
      expect((err as ExposureError).code).toBe('INVALID_MATERIAL_CODE');
    }
  });
});

describe('computeSummary', () => {
  it('正常路径：计算总需求/覆盖/缺口/覆盖率', () => {
    const s = computeSummary(sample);
    expect(s.totalDemand).toBe(150);
    expect(s.totalCovered).toBe(130);
    expect(s.totalGap).toBe(20);
    expect(s.coverageRate).toBeCloseTo(130 / 150, 5);
    expect(s.rows[0].gapQty).toBe(20);
    expect(s.rows[1].coverageRate).toBe(1);
  });

  it('参数非法：空 items 返回零值汇总', () => {
    const s = computeSummary({ period: '2024-06', items: [] });
    expect(s.totalDemand).toBe(0);
    expect(s.coverageRate).toBe(0);
    expect(s.rows).toHaveLength(0);
  });

  it('重复提交：同一响应多次计算幂等', () => {
    const a = computeSummary(sample);
    const b = computeSummary(sample);
    expect(a).toEqual(b);
  });
});

describe('loadExposure', () => {
  it('正常路径：通过 repo 拉取并聚合', async () => {
    const http = makeHttp(sample);
    const repo = createExposureRepo(http);
    const s = await loadExposure({ repo }, { period: '2024-06' });
    expect(s.totalDemand).toBe(150);
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：period 非法时不发起请求', async () => {
    const http = makeHttp(sample);
    const repo = createExposureRepo(http);
    await expect(
      loadExposure({ repo }, { period: 'bad' } as ExposureQuery),
    ).rejects.toMatchObject({ code: 'INVALID_PERIOD' });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询多次调用结果一致（幂等）', async () => {
    const http = makeHttp(sample);
    const repo = createExposureRepo(http);
    const q: ExposureQuery = { period: '2024-06' };
    const r1 = await loadExposure({ repo }, q);
    const r2 = await loadExposure({ repo }, q);
    expect(r1).toEqual(r2);
    expect(http.get).toHaveBeenCalledTimes(2);
  });
});
