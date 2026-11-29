import { describe, expect, it, vi } from 'vitest';
import {
  adoptionRate,
  createQuoteAdoptionHandler,
  createQuoteAdoptionRepo,
  createQuoteAdoptionService,
  formatMoney,
  validateQuery,
  type HttpClient,
  type QuoteAdoptionView,
} from './quoteAdoption.js';

function makeView(overrides: Partial<QuoteAdoptionView> = {}): QuoteAdoptionView {
  return {
    customerId: 'C-001',
    customerName: '示例客户',
    draftId: 'D-001',
    groups: [
      {
        groupId: 'G-1',
        groupName: '主材',
        lines: [
          {
            lineId: 'L-1',
            itemCode: 'M-100',
            itemName: '钢板',
            unit: '吨',
            quantity: 2,
            unitPrice: 1000,
            amount: 2000,
            adopted: true,
          },
          {
            lineId: 'L-2',
            itemCode: 'M-200',
            itemName: '螺栓',
            unit: '个',
            quantity: 10,
            unitPrice: 5,
            amount: 50,
            adopted: false,
          },
        ],
        adoptedAmount: 2000,
        totalAmount: 2050,
      },
    ],
    adoptedAmount: 2000,
    totalAmount: 2050,
    fetchedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeHttp(payload: unknown): HttpClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClient;
}

function makeHandler(payload: unknown) {
  const http = makeHttp(payload);
  const repo = createQuoteAdoptionRepo(http);
  const service = createQuoteAdoptionService(repo);
  return { handler: createQuoteAdoptionHandler(service), http };
}

describe('quoteAdoption handler', () => {
  it('正常路径：返回客户拟采纳范围', async () => {
    const { handler, http } = makeHandler(makeView());
    const result = await handler.handle({ customerId: 'C-001', draftId: 'D-001' });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.customerName).toBe('示例客户');
      expect(result.data.groups).toHaveLength(1);
      expect(result.data.adoptedAmount).toBe(2000);
      expect(result.data.totalAmount).toBe(2050);
    }
    expect(http.get).toHaveBeenCalledWith('/api/tnet/quote/adoption', {
      customerId: 'C-001',
      draftId: 'D-001',
    });
  });

  it('参数非法：customerId 为空返回 INVALID_ARGUMENT 且不发起请求', async () => {
    const { handler, http } = makeHandler(makeView());
    const result = await handler.handle({ customerId: '   ', draftId: 'D-001' });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_ARGUMENT');
    }
    expect(http.get).not.toHaveBeenCalled();
  });

  it('参数非法：draftId 缺失返回 INVALID_ARGUMENT', () => {
    const error = validateQuery({ customerId: 'C-001', draftId: '' });
    expect(error).not.toBeNull();
    expect(error?.code).toBe('INVALID_ARGUMENT');
  });

  it('重复提交（幂等）：相同入参多次调用结果一致且请求参数稳定', async () => {
    const { handler, http } = makeHandler(makeView());
    const first = await handler.handle({ customerId: 'C-001', draftId: 'D-001' });
    const second = await handler.handle({ customerId: 'C-001', draftId: 'D-001' });

    expect(first).toEqual(second);
    expect(http.get).toHaveBeenCalledTimes(2);
    expect(http.get).toHaveBeenNthCalledWith(1, '/api/tnet/quote/adoption', {
      customerId: 'C-001',
      draftId: 'D-001',
    });
    expect(http.get).toHaveBeenNthCalledWith(2, '/api/tnet/quote/adoption', {
      customerId: 'C-001',
      draftId: 'D-001',
    });
  });

  it('上游异常：404 映射为 NOT_FOUND', async () => {
    const http: HttpClient = {
      get: vi.fn(async () => {
        throw new Error('HTTP 404 Not Found');
      }),
    };
    const handler = createQuoteAdoptionHandler(
      createQuoteAdoptionService(createQuoteAdoptionRepo(http)),
    );
    const result = await handler.handle({ customerId: 'C-001', draftId: 'D-001' });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('NOT_FOUND');
    }
  });

  it('service 去重：相同 groupId 只保留一个分组', async () => {
    const view = makeView();
    const duplicated: QuoteAdoptionView = {
      ...view,
      groups: [view.groups[0], { ...view.groups[0] }],
    };
    const { handler } = makeHandler(duplicated);
    const result = await handler.handle({ customerId: 'C-001', draftId: 'D-001' });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.groups).toHaveLength(1);
    }
  });
});

describe('quoteAdoption 展示辅助', () => {
  it('formatMoney 保留两位小数', () => {
    expect(formatMoney(2000)).toBe('2000.00');
    expect(formatMoney(Number.NaN)).toBe('0.00');
  });

  it('adoptionRate 处理非法总额', () => {
    expect(adoptionRate(2000, 2050)).toBeCloseTo(0.9756, 3);
    expect(adoptionRate(10, 0)).toBe(0);
  });
});
