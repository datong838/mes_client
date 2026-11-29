import { describe, expect, it, vi } from 'vitest';
import {
  MaterialStatsError,
  createMaterialStatsRepo,
  createMaterialStatsService,
  validateQuery,
  type HttpClient,
  type MaterialStatsResult,
} from './materialStats.js';

function makeResult(overrides: Partial<MaterialStatsResult> = {}): MaterialStatsResult {
  return {
    rows: [
      {
        materialId: 'M-001',
        materialName: 'Q235 钢板',
        category: 'steel',
        totalWeightKg: 1200.5,
        totalQuantity: 30,
        orderCount: 4,
      },
    ],
    total: 1,
    page: 1,
    pageSize: 20,
    totalWeightKg: 1200.5,
    ...overrides,
  };
}

function makeHttp(result: MaterialStatsResult): HttpClient {
  return {
    get: vi.fn(async () => result),
  } as unknown as HttpClient;
}

describe('validateQuery', () => {
  it('正常路径：合法参数通过校验并补默认值', () => {
    const q = validateQuery({ from: '2024-01-01', to: '2024-01-31' });
    expect(q).toEqual({
      from: '2024-01-01',
      to: '2024-01-31',
      page: 1,
      pageSize: 20,
      category: undefined,
    });
  });

  it('参数非法：日期格式错误抛 INVALID_ARGUMENT', () => {
    expect(() => validateQuery({ from: '2024/01/01', to: '2024-01-31' })).toThrowError(
      MaterialStatsError,
    );
    try {
      validateQuery({ from: '2024-02-31', to: '2024-03-01' });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(MaterialStatsError);
      expect((err as MaterialStatsError).code).toBe('INVALID_ARGUMENT');
    }
  });

  it('参数非法：pageSize 越界抛 INVALID_ARGUMENT', () => {
    try {
      validateQuery({ from: '2024-01-01', to: '2024-01-31', pageSize: 999 });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(MaterialStatsError);
      expect((err as MaterialStatsError).code).toBe('INVALID_ARGUMENT');
    }
  });
});

describe('createMaterialStatsService', () => {
  it('正常路径：调用 repo 并返回统计结果', async () => {
    const http = makeHttp(makeResult());
    const service = createMaterialStatsService(createMaterialStatsRepo(http));
    const data = await service.load({ from: '2024-01-01', to: '2024-01-31' });
    expect(data.total).toBe(1);
    expect(data.rows[0]?.materialId).toBe('M-001');
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不调用 repo 直接抛 INVALID_ARGUMENT', async () => {
    const http = makeHttp(makeResult());
    const service = createMaterialStatsService(createMaterialStatsRepo(http));
    await expect(service.load({ from: 'bad', to: '2024-01-31' })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询在途时只发起一次请求', async () => {
    let resolveFn: ((v: MaterialStatsResult) => void) | null = null;
    const get = vi.fn(
      () =>
        new Promise<MaterialStatsResult>((resolve) => {
          resolveFn = resolve;
        }),
    );
    const http: HttpClient = { get } as unknown as HttpClient;
    const service = createMaterialStatsService(createMaterialStatsRepo(http));

    const p1 = service.load({ from: '2024-01-01', to: '2024-01-31' });
    const p2 = service.load({ from: '2024-01-01', to: '2024-01-31' });

    expect(get).toHaveBeenCalledTimes(1);
    expect(resolveFn).not.toBeNull();
    resolveFn!(makeResult());

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toEqual(r2);
    expect(get).toHaveBeenCalledTimes(1);
  });
});

describe('createMaterialStatsRepo', () => {
  it('正常路径：把查询参数透传给 HTTP 客户端', async () => {
    const http = makeHttp(makeResult());
    const repo = createMaterialStatsRepo(http);
    await repo.fetchStats({
      from: '2024-01-01',
      to: '2024-01-31',
      category: 'steel',
      page: 2,
      pageSize: 10,
    });
    expect(http.get).toHaveBeenCalledWith('/api/tnet/material-stats', {
      from: '2024-01-01',
      to: '2024-01-31',
      category: 'steel',
      page: 2,
      pageSize: 10,
    });
  });

  it('参数非法：服务端返回结构非法时抛 SERVER_ERROR', async () => {
    const http: HttpClient = {
      get: vi.fn(async () => ({ rows: null }) as unknown as MaterialStatsResult),
    } as unknown as HttpClient;
    const repo = createMaterialStatsRepo(http);
    await expect(
      repo.fetchStats({ from: '2024-01-01', to: '2024-01-31', page: 1, pageSize: 20 }),
    ).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });

  it('重复提交（幂等）：service 层对相同查询复用同一 Promise', async () => {
    const http = makeHttp(makeResult());
    const service = createMaterialStatsService(createMaterialStatsRepo(http));
    const input = { from: '2024-01-01', to: '2024-01-31', page: 1, pageSize: 20 };
    const [a, b] = await Promise.all([service.load(input), service.load(input)]);
    expect(a).toEqual(b);
    expect(http.get).toHaveBeenCalledTimes(1);
  });
});
