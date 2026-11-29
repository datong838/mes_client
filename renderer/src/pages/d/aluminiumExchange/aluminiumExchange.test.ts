import { describe, it, expect, vi } from 'vitest';
import {
  AluminiumExchangeError,
  computeRodWeight,
  createAluminiumExchangeHandler,
  createAluminiumExchangeRepo,
  createIdempotencyKey,
  validateRequest,
  type AluminiumExchangeRequest,
  type AluminiumExchangeResult,
  type HttpClient,
} from './aluminiumExchange.js';

function makeRequest(overrides: Partial<AluminiumExchangeRequest> = {}): AluminiumExchangeRequest {
  return {
    customerId: 'C-001',
    idempotencyKey: 'alx-test',
    items: [{ scrapType: '铝屑', scrapWeightKg: 100, exchangeRate: 0.85 }],
    ...overrides,
  } as unknown as AluminiumExchangeRequest;
}

describe('computeRodWeight', () => {
  it('正常路径：按重量与系数折算并保留两位小数', () => {
    const total = computeRodWeight([
      { scrapType: '铝屑', scrapWeightKg: 100, exchangeRate: 0.85 },
      { scrapType: '铝块', scrapWeightKg: 50, exchangeRate: 0.9 },
    ]);
    expect(total).toBe(130);
  });

  it('参数非法：空明细返回 0', () => {
    expect(computeRodWeight([])).toBe(0);
  });

  it('重复提交：相同输入计算结果稳定', () => {
    const items = [{ scrapType: '铝屑', scrapWeightKg: 33.33, exchangeRate: 0.85 }];
    expect(computeRodWeight(items)).toBe(computeRodWeight(items));
  });
});

describe('createIdempotencyKey', () => {
  it('正常路径：生成带前缀的键', () => {
    expect(createIdempotencyKey('abc')).toMatch(/^alx-/);
  });

  it('参数非法：空字符串也能生成稳定键', () => {
    expect(createIdempotencyKey('')).toBe(createIdempotencyKey(''));
  });

  it('重复提交：相同种子生成相同键', () => {
    const seed = JSON.stringify({ customerId: 'C-001' });
    expect(createIdempotencyKey(seed)).toBe(createIdempotencyKey(seed));
  });
});

describe('validateRequest', () => {
  it('正常路径：合法请求不抛错', () => {
    expect(() => validateRequest(makeRequest())).not.toThrow();
  });

  it('参数非法：客户编号为空抛 INVALID_CUSTOMER', () => {
    try {
      validateRequest(makeRequest({ customerId: '  ' }));
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(AluminiumExchangeError);
      expect((err as AluminiumExchangeError).code).toBe('INVALID_CUSTOMER');
    }
  });

  it('参数非法：重量非正抛 INVALID_WEIGHT', () => {
    try {
      validateRequest(makeRequest({ items: [{ scrapType: '铝屑', scrapWeightKg: 0, exchangeRate: 0.85 }] }));
      throw new Error('should not reach');
    } catch (err) {
      expect((err as AluminiumExchangeError).code).toBe('INVALID_WEIGHT');
    }
  });
});

describe('createAluminiumExchangeHandler', () => {
  it('正常路径：调用 repo 并返回结果', async () => {
    const http: HttpClient = {
      post: vi.fn(async () => ({ orderNo: 'NO-1', rodWeightKg: 85, status: 'CREATED' as const })),
    } as unknown as HttpClient;
    const handler = createAluminiumExchangeHandler(createAluminiumExchangeRepo(http));
    const res = await handler.handle(makeRequest());
    expect(res.orderNo).toBe('NO-1');
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：校验失败不调用 repo', async () => {
    const http: HttpClient = { post: vi.fn() };
    const handler = createAluminiumExchangeHandler(createAluminiumExchangeRepo(http));
    await expect(handler.handle(makeRequest({ items: [] }))).rejects.toBeInstanceOf(AluminiumExchangeError);
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同幂等键返回 DUPLICATED', async () => {
    const seen = new Map<string, AluminiumExchangeResult>();
    const http: HttpClient = {
      post: vi.fn(async (path: string, body: unknown) => {
        void path;
        const req = body as AluminiumExchangeRequest;
        const existing = seen.get(req.idempotencyKey);
        if (existing) {
          return { ...existing, status: 'DUPLICATED' as const };
        }
        const created: AluminiumExchangeResult = { orderNo: 'NO-2', rodWeightKg: 85, status: 'CREATED' };
        seen.set(req.idempotencyKey, created);
        return created;
      }),
    } as unknown as HttpClient;
    const handler = createAluminiumExchangeHandler(createAluminiumExchangeRepo(http));
    const req = makeRequest({ idempotencyKey: 'alx-dup' });
    const first = await handler.handle(req);
    const second = await handler.handle(req);
    expect(first.status).toBe('CREATED');
    expect(second.status).toBe('DUPLICATED');
    expect(second.orderNo).toBe(first.orderNo);
  });
});
