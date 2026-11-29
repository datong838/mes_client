import { describe, expect, it, vi } from 'vitest';
import {
  YieldExceptionError,
  YieldExceptionErrorCode,
  computeYieldRate,
  createYieldExceptionRepo,
  createYieldExceptionService,
  formatPercent,
  isAbnormal,
  validateQuery,
  type HttpClient,
  type YieldExceptionPage,
  type YieldExceptionRecord,
} from './yieldException.js';

function makeRecord(overrides: Partial<YieldExceptionRecord> = {}): YieldExceptionRecord {
  return {
    id: 'r-1',
    lineCode: 'LINE-01',
    productCode: 'PROD-001',
    batchNo: 'B-20240101',
    totalCount: 1000,
    defectCount: 80,
    yieldRate: 0.92,
    exceptionReason: '设备异常',
    reportedAt: '2024-01-01T08:00:00Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({
      items: [makeRecord()],
      total: 1,
      page: 1,
      pageSize: 20,
    })) as HttpClient['get'],
    post: vi.fn(async () => makeRecord()) as HttpClient['post'],
    ...overrides,
  };
}

describe('validateQuery', () => {
  it('正常路径：补全默认分页参数', () => {
    const q = validateQuery({ lineCode: ' LINE-01 ' });
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
    expect(q.lineCode).toBe('LINE-01');
  });

  it('参数非法：pageSize 越界抛 INVALID_PARAM', () => {
    expect(() => validateQuery({ pageSize: 0 })).toThrowError(YieldExceptionError);
    try {
      validateQuery({ pageSize: 9999 });
    } catch (err) {
      expect((err as YieldExceptionError).code).toBe(YieldExceptionErrorCode.INVALID_PARAM);
    }
  });

  it('参数非法：from 晚于 to', () => {
    expect(() => validateQuery({ from: '2024-02-01', to: '2024-01-01' })).toThrowError(
      YieldExceptionError,
    );
  });
});

describe('createYieldExceptionService.loadPage', () => {
  it('正常路径：调用 repo 并返回分页数据', async () => {
    const http = makeHttp();
    const service = createYieldExceptionService(createYieldExceptionRepo(http));
    const result = await service.loadPage({ page: 1, pageSize: 10 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.batchNo).toBe('B-20240101');
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：page 为 0 时抛 INVALID_PARAM 且不触达上游', async () => {
    const http = makeHttp();
    const service = createYieldExceptionService(createYieldExceptionRepo(http));
    await expect(service.loadPage({ page: 0 })).rejects.toMatchObject({
      code: YieldExceptionErrorCode.INVALID_PARAM,
    });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 requestId 只调用一次上游', async () => {
    const http = makeHttp();
    const service = createYieldExceptionService(createYieldExceptionRepo(http));
    const payload = {
      lineCode: 'LINE-01',
      productCode: 'PROD-001',
      batchNo: 'B-20240101',
      totalCount: 1000,
      defectCount: 80,
      exceptionReason: '设备异常',
    };
    const [a, b] = await Promise.all([
      service.submit(payload, 'req-1'),
      service.submit(payload, 'req-1'),
    ]);
    expect(a.id).toBe(b.id);
    expect(http.post).toHaveBeenCalledTimes(1);
  });
});

describe('createYieldExceptionService.submit', () => {
  it('正常路径：提交成功返回记录', async () => {
    const http = makeHttp();
    const service = createYieldExceptionService(createYieldExceptionRepo(http));
    const rec = await service.submit(
      {
        lineCode: 'LINE-01',
        productCode: 'PROD-001',
        batchNo: 'B-20240101',
        totalCount: 1000,
        defectCount: 80,
        exceptionReason: '设备异常',
      },
      'req-ok',
    );
    expect(rec.id).toBe('r-1');
  });

  it('参数非法：defectCount 大于 totalCount', async () => {
    const http = makeHttp();
    const service = createYieldExceptionService(createYieldExceptionRepo(http));
    await expect(
      service.submit(
        {
          lineCode: 'LINE-01',
          productCode: 'PROD-001',
          batchNo: 'B-1',
          totalCount: 10,
          defectCount: 20,
          exceptionReason: 'x',
        },
        'req-bad',
      ),
    ).rejects.toMatchObject({ code: YieldExceptionErrorCode.INVALID_PARAM });
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：失败后可用同一 requestId 重试', async () => {
    let calls = 0;
    const http = makeHttp({
      post: vi.fn(async () => {
        calls += 1;
        if (calls === 1) throw new Error('network');
        return makeRecord();
      }) as HttpClient['post'],
    });
    const service = createYieldExceptionService(createYieldExceptionRepo(http));
    const payload = {
      lineCode: 'LINE-01',
      productCode: 'PROD-001',
      batchNo: 'B-20240101',
      totalCount: 1000,
      defectCount: 80,
      exceptionReason: '设备异常',
    };
    await expect(service.submit(payload, 'req-retry')).rejects.toMatchObject({
      code: YieldExceptionErrorCode.UPSTREAM_FAILED,
    });
    const rec = await service.submit(payload, 'req-retry');
    expect(rec.id).toBe('r-1');
    expect(http.post).toHaveBeenCalledTimes(2);
  });
});

describe('纯函数', () => {
  it('computeYieldRate 正常与边界', () => {
    expect(computeYieldRate(1000, 80)).toBeCloseTo(0.92, 5);
    expect(computeYieldRate(0, 0)).toBe(0);
    expect(computeYieldRate(10, 10)).toBe(0);
  });

  it('formatPercent 与 isAbnormal', () => {
    expect(formatPercent(0.9234)).toBe('92.34%');
    expect(isAbnormal(0.9)).toBe(true);
    expect(isAbnormal(0.99)).toBe(false);
  });

  it('repo 上游失败映射为 UPSTREAM_FAILED', async () => {
    const http = makeHttp({
      get: vi.fn(async () => {
        throw new Error('boom');
      }) as HttpClient['get'],
    });
    const repo = createYieldExceptionRepo(http);
    await expect(
      repo.fetchPage({ page: 1, pageSize: 20 }),
    ).rejects.toMatchObject({ code: YieldExceptionErrorCode.UPSTREAM_FAILED });
  });
});
