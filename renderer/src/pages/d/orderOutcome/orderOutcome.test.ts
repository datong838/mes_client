import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_PAGE_SIZE,
  OrderOutcomeError,
  OrderOutcomeErrorCode,
  createOrderOutcomeRepo,
  createOrderOutcomeService,
  formatDateTime,
  formatQty,
  formatRate,
  validateQuery,
  type HttpClient,
  type OrderOutcomePage,
} from './orderOutcome.js';

function makePage(overrides: Partial<OrderOutcomePage> = {}): OrderOutcomePage {
  return {
    summary: {
      orderNo: 'SO-1001',
      customerName: '测试客户',
      totalPlannedQty: 100,
      totalDeliveredQty: 60,
      deliveryRate: 0.6,
      lastDeliveredAt: '2024-05-01T08:30:00.000Z',
    },
    items: [
      {
        batchNo: 'B-001',
        productCode: 'P-001',
        productName: '产品一',
        plannedQty: 100,
        deliveredQty: 60,
        unit: '件',
        deliveredAt: '2024-05-01T08:30:00.000Z',
        status: 'PARTIAL',
      },
    ],
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    total: 1,
    ...overrides,
  };
}

function makeHttp(response: OrderOutcomePage): HttpClient & { get: ReturnType<typeof vi.fn> } {
  const get = vi.fn(async () => response);
  return { get } as unknown as HttpClient & { get: ReturnType<typeof vi.fn> };
}

describe('validateQuery', () => {
  it('正常路径：合法入参返回规范化结果', () => {
    const result = validateQuery({ orderNo: '  SO-1001  ', batchNo: ' B-001 ', page: 2, pageSize: 10 });
    expect(result).toEqual({ orderNo: 'SO-1001', batchNo: 'B-001', page: 2, pageSize: 10 });
  });

  it('参数非法：订单号为空抛出 INVALID_ARGUMENT', () => {
    expect(() => validateQuery({ orderNo: '   ' })).toThrowError(OrderOutcomeError);
    try {
      validateQuery({ orderNo: '' });
    } catch (err) {
      expect((err as OrderOutcomeError).code).toBe(OrderOutcomeErrorCode.INVALID_ARGUMENT);
    }
  });

  it('参数非法：pageSize 越界抛出 INVALID_ARGUMENT', () => {
    expect(() => validateQuery({ orderNo: 'SO-1', pageSize: 999 })).toThrowError(
      /每页条数必须为/,
    );
  });
});

describe('createOrderOutcomeService', () => {
  it('正常路径：通过 repo 拉取真实结构数据', async () => {
    const page = makePage();
    const http = makeHttp(page);
    const service = createOrderOutcomeService(createOrderOutcomeRepo(http));
    const result = await service.load({ orderNo: 'SO-1001' });
    expect(result.summary.orderNo).toBe('SO-1001');
    expect(result.items).toHaveLength(1);
    expect(http.get).toHaveBeenCalledTimes(1);
    expect(http.get).toHaveBeenCalledWith('/api/tnet/page/orderOutcome', {
      orderNo: 'SO-1001',
      batchNo: undefined,
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
    });
  });

  it('参数非法：非法入参不触发 HTTP 请求', async () => {
    const http = makeHttp(makePage());
    const service = createOrderOutcomeService(createOrderOutcomeRepo(http));
    await expect(service.load({ orderNo: '' })).rejects.toMatchObject({
      code: OrderOutcomeErrorCode.INVALID_ARGUMENT,
    });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询在途时复用同一 Promise，仅请求一次', async () => {
    let resolveFn: ((value: OrderOutcomePage) => void) | undefined;
    const pending = new Promise<OrderOutcomePage>((resolve) => {
      resolveFn = resolve;
    });
    const get = vi.fn(() => pending);
    const http = { get } as unknown as HttpClient;
    const service = createOrderOutcomeService(createOrderOutcomeRepo(http));

    const p1 = service.load({ orderNo: 'SO-1001' });
    const p2 = service.load({ orderNo: 'SO-1001' });
    expect(get).toHaveBeenCalledTimes(1);
    expect(p1).toBe(p2);

    resolveFn?.(makePage());
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.summary.orderNo).toBe('SO-1001');
    expect(r2.summary.orderNo).toBe('SO-1001');

    // 完成后再次提交应重新请求
    await service.load({ orderNo: 'SO-1001' });
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('createOrderOutcomeRepo', () => {
  it('正常路径：返回服务端数据', async () => {
    const http = makeHttp(makePage());
    const repo = createOrderOutcomeRepo(http);
    const result = await repo.fetchPage({ orderNo: 'SO-1001', page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
  });

  it('参数非法：服务端返回结构非法抛出 SERVER_ERROR', async () => {
    const http = { get: vi.fn(async () => ({ items: null })) } as unknown as HttpClient;
    const repo = createOrderOutcomeRepo(http);
    await expect(repo.fetchPage({ orderNo: 'SO-1', page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: OrderOutcomeErrorCode.SERVER_ERROR,
    });
  });

  it('重复提交（幂等）：repo 层每次调用独立请求，由 service 层去重', async () => {
    const http = makeHttp(makePage());
    const repo = createOrderOutcomeRepo(http);
    await repo.fetchPage({ orderNo: 'SO-1', page: 1, pageSize: 20 });
    await repo.fetchPage({ orderNo: 'SO-1', page: 1, pageSize: 20 });
    expect(http.get).toHaveBeenCalledTimes(2);
  });
});

describe('格式化辅助函数', () => {
  it('正常路径：数量/比率/时间格式化', () => {
    expect(formatQty(1234)).toBe('1,234');
    expect(formatRate(0.6)).toBe('60.0%');
    expect(formatDateTime('2024-05-01T08:30:00.000Z')).toMatch(/^2024-05-01 \d{2}:\d{2}$/);
  });

  it('参数非法：非法输入返回占位符', () => {
    expect(formatQty(Number.NaN)).toBe('-');
    expect(formatRate(Number.POSITIVE_INFINITY)).toBe('-');
    expect(formatDateTime('not-a-date')).toBe('-');
  });

  it('重复提交（幂等）：纯函数多次调用结果一致', () => {
    expect(formatQty(100)).toBe(formatQty(100));
    expect(formatRate(0.5)).toBe(formatRate(0.5));
    expect(formatDateTime(null)).toBe('-');
  });
});
