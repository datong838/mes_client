import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  computeSummary,
  loadExposure,
  createExposureRepo,
  levelOf,
  ExposureError,
  type HttpClient,
  type ExposureResponse,
} from './aluminiumExposure.js';

/**
 * 2026-12-05：整组用例随页面重写。旧断言把「采购需求/已覆盖/缺口/覆盖率」这套
 * 后端不存在的模型写成了契约；真实接口是每日铝价（现货/期货/基差），
 * summary 由基差档位算出来。
 */
const sample: ExposureResponse = {
  items: [
    { id: '2026-08-07', symbol: 'AL', tradeDate: '2026-08-07', spotPrice: 23970, futuresPrice: 23990, basis: 20, positionTons: 0, platform: '2' },
    { id: '2026-08-06', symbol: 'AL', tradeDate: '2026-08-06', spotPrice: 23790, futuresPrice: 23840, basis: 50, positionTons: 0, platform: '2' },
    { id: '2026-08-05', symbol: 'AL', tradeDate: '2026-08-05', spotPrice: 23790, futuresPrice: 23795, basis: 5, positionTons: 0, platform: '2' },
  ],
  total: 2931,
  page: 1,
  pageSize: 20,
  note: '老库无持仓数据；positionTons 恒 0',
  summary: { highCount: 1, mediumCount: 1, lowCount: 1, maxAbsExposure: 50, positionMissing: true },
};

function makeHttp(payload: unknown): HttpClient {
  return { get: vi.fn(async () => payload) } as unknown as HttpClient;
}

describe('validateQuery', () => {
  it('正常路径：合法分页通过', () => {
    expect(() => validateQuery({ page: 1, pageSize: 20 })).not.toThrow();
  });

  it('参数非法：page/pageSize 越界抛错', () => {
    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrow(ExposureError);
    expect(() => validateQuery({ page: 1, pageSize: 999 })).toThrow(ExposureError);
  });
});

describe('levelOf', () => {
  it('档位：>30 高、10~30 中、≤10 低', () => {
    expect(levelOf(31)).toBe('high');
    expect(levelOf(30)).toBe('medium');
    expect(levelOf(11)).toBe('medium');
    expect(levelOf(10)).toBe('low');
    expect(levelOf(-5)).toBe('low');
  });
});

describe('computeSummary', () => {
  it('正常路径：按基差档聚合，total 取后端总数', () => {
    const s = computeSummary(sample);
    expect(s.total).toBe(2931);
    expect(s.pageRows).toBe(3);
    expect(s.high).toBe(1);
    expect(s.medium).toBe(1);
    expect(s.low).toBe(1);
    expect(s.maxAbsBasis).toBe(50);
    expect(s.positionMissing).toBe(true);
    expect(s.rows[1]?.level).toBe('high');
  });

  it('空 items：全零且不抛错', () => {
    const s = computeSummary({ items: [], total: 0, page: 1, pageSize: 20 });
    expect(s).toMatchObject({ total: 0, pageRows: 0, high: 0, medium: 0, low: 0, maxAbsBasis: 0 });
  });

  it('重复计算幂等', () => {
    expect(computeSummary(sample)).toEqual(computeSummary(sample));
  });
});

describe('loadExposure', () => {
  it('正常路径：通过 repo 拉取并聚合', async () => {
    const repo = createExposureRepo(makeHttp(sample));
    const s = await loadExposure({ repo }, { page: 1, pageSize: 20 });
    expect(s.total).toBe(2931);
    expect(s.rows).toHaveLength(3);
  });

  it('参数非法：分页越界不发请求', async () => {
    const http = makeHttp(sample);
    const repo = createExposureRepo(http);
    await expect(loadExposure({ repo }, { page: 0, pageSize: 20 })).rejects.toBeInstanceOf(ExposureError);
    expect(http.get).not.toHaveBeenCalled();
  });

  it('响应非法：缺 items 抛 BAD_RESPONSE', async () => {
    const repo = createExposureRepo(makeHttp({ total: 1 }));
    await expect(loadExposure({ repo }, { page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: 'BAD_RESPONSE',
    });
  });

  it('repo 用真实路径与分页参数', async () => {
    const http = makeHttp(sample);
    const repo = createExposureRepo(http);
    await repo.fetchExposure({ page: 2, pageSize: 50 });
    expect(http.get).toHaveBeenCalledWith('/api/tnet/aluminium-exposure', {
      page: '2',
      pageSize: '50',
    });
  });
});
