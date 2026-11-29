import { describe, expect, it, vi } from 'vitest';
import {
  InvoicingError,
  InvoicingErrorCode,
  createInvoicingHandler,
  createInvoicingRepo,
  createInvoicingService,
  validateAuditInput,
  validateRegisterInput,
  type HttpClient,
  type InvoicingPageData,
} from './invoicing.js';

function makeHttp(initial: InvoicingPageData): {
  http: HttpClient;
  state: InvoicingPageData;
  registerCalls: number;
  auditCalls: number;
} {
  // 深拷贝元素：只写 [...initial.periods] 是浅拷贝，元素对象仍与模块级 emptyData
  // 共享引用——前面的审核用例把 audited 改成 true 后，后面的用例就会拿到"已审核期间"，
  // 变成随用例顺序而红的 flaky 测试。
  const state: InvoicingPageData = {
    invoices: initial.invoices.map((inv) => ({ ...inv })),
    periods: initial.periods.map((p) => ({ ...p })),
  };
  const ctx = { registerCalls: 0, auditCalls: 0 };

  const http: HttpClient = {
    async get<T>(path: string): Promise<T> {
      if (path !== '/tnet/page/invoicing') {
        throw new Error(`unexpected GET ${path}`);
      }
      return {
        invoices: [...state.invoices],
        periods: [...state.periods],
      } as unknown as T;
    },
    async post<T>(path: string, body?: unknown): Promise<T> {
      if (path === '/tnet/page/invoicing/invoices') {
        ctx.registerCalls += 1;
        const input = body as {
          invoiceNo: string;
          period: string;
          amount: number;
          taxRate: number;
          remark?: string;
        };
        const record = {
          id: `inv-${state.invoices.length + 1}`,
          invoiceNo: input.invoiceNo,
          period: input.period,
          amount: input.amount,
          taxRate: input.taxRate,
          status: 'registered' as const,
          registeredAt: '2024-06-01T00:00:00.000Z',
          remark: input.remark,
        };
        state.invoices.push(record);
        return record as unknown as T;
      }
      if (path === '/tnet/page/invoicing/audit') {
        ctx.auditCalls += 1;
        const input = body as { period: string; auditedBy: string };
        const existing = state.periods.find((p) => p.period === input.period);
        const record = {
          period: input.period,
          audited: true,
          auditedAt: '2024-06-02T00:00:00.000Z',
          auditedBy: input.auditedBy,
        };
        if (existing) {
          existing.audited = true;
          existing.auditedAt = record.auditedAt;
          existing.auditedBy = record.auditedBy;
        } else {
          state.periods.push(record);
        }
        return record as unknown as T;
      }
      throw new Error(`unexpected POST ${path}`);
    },
  };

  return {
    http,
    state,
    get registerCalls() {
      return ctx.registerCalls;
    },
    get auditCalls() {
      return ctx.auditCalls;
    },
  };
}

function makeHandler(initial: InvoicingPageData) {
  const ctx = makeHttp(initial);
  const handler = createInvoicingHandler(
    createInvoicingService(createInvoicingRepo(ctx.http)),
  );
  return { handler, ctx };
}

const emptyData: InvoicingPageData = {
  invoices: [],
  periods: [{ period: '2024-05', audited: false }],
};

describe('invoicing handler - 正常路径', () => {
  it('登记税票成功并写入列表', async () => {
    const { handler, ctx } = makeHandler(emptyData);
    const created = await handler.handleRegister({
      invoiceNo: 'INV-2024-0001',
      period: '2024-05',
      amount: 1000,
      taxRate: 0.06,
      remark: '首张',
    });
    expect(created.invoiceNo).toBe('INV-2024-0001');
    expect(created.status).toBe('registered');
    expect(ctx.registerCalls).toBe(1);

    const loaded = await handler.handleLoad();
    expect(loaded.invoices).toHaveLength(1);
  });

  it('审核期间成功', async () => {
    const { handler, ctx } = makeHandler(emptyData);
    const result = await handler.handleAudit({ period: '2024-05', auditedBy: 'alice' });
    expect(result.audited).toBe(true);
    expect(result.auditedBy).toBe('alice');
    expect(ctx.auditCalls).toBe(1);
  });
});

describe('invoicing handler - 参数非法', () => {
  it('期间格式非法抛 E_INVALID_PERIOD', async () => {
    const { handler } = makeHandler(emptyData);
    await expect(
      handler.handleRegister({
        invoiceNo: 'INV-2024-0002',
        period: '2024-13',
        amount: 100,
        taxRate: 0.06,
      }),
    ).rejects.toMatchObject({ code: InvoicingErrorCode.E_INVALID_PERIOD });
  });

  it('金额非正抛 E_INVALID_AMOUNT', async () => {
    const { handler } = makeHandler(emptyData);
    await expect(
      handler.handleRegister({
        invoiceNo: 'INV-2024-0003',
        period: '2024-05',
        amount: 0,
        taxRate: 0.06,
      }),
    ).rejects.toMatchObject({ code: InvoicingErrorCode.E_INVALID_AMOUNT });
  });

  it('审核人缺失抛 E_INVALID_ARGUMENT', () => {
    expect(() => validateAuditInput({ period: '2024-05', auditedBy: '  ' })).toThrow(
      InvoicingError,
    );
    expect(() => validateRegisterInput(null)).toThrow(InvoicingError);
  });
});

describe('invoicing handler - 重复提交（幂等）', () => {
  it('同一期间同一发票号重复登记抛 E_DUPLICATE_INVOICE 且只调用一次', async () => {
    const { handler, ctx } = makeHandler(emptyData);
    const input = {
      invoiceNo: 'INV-2024-0009',
      period: '2024-05',
      amount: 500,
      taxRate: 0.06,
    };
    await handler.handleRegister(input);
    await expect(handler.handleRegister(input)).rejects.toMatchObject({
      code: InvoicingErrorCode.E_DUPLICATE_INVOICE,
    });
    expect(ctx.registerCalls).toBe(1);
  });

  it('已审核期间重复审核抛 E_PERIOD_ALREADY_AUDITED', async () => {
    const { handler, ctx } = makeHandler({
      invoices: [],
      periods: [{ period: '2024-05', audited: true, auditedBy: 'bob' }],
    });
    await expect(
      handler.handleAudit({ period: '2024-05', auditedBy: 'alice' }),
    ).rejects.toMatchObject({ code: InvoicingErrorCode.E_PERIOD_ALREADY_AUDITED });
    expect(ctx.auditCalls).toBe(0);
  });

  it('已审核期间禁止登记新税票', async () => {
    const { handler, ctx } = makeHandler({
      invoices: [],
      periods: [{ period: '2024-05', audited: true }],
    });
    await expect(
      handler.handleRegister({
        invoiceNo: 'INV-2024-0010',
        period: '2024-05',
        amount: 100,
        taxRate: 0.06,
      }),
    ).rejects.toMatchObject({ code: InvoicingErrorCode.E_PERIOD_ALREADY_AUDITED });
    expect(ctx.registerCalls).toBe(0);
  });
});

describe('invoicing repo - 网络错误映射', () => {
  it('fetch 失败映射为 E_NETWORK', async () => {
    const originalFetch = globalThis.fetch;
    const spy = vi.fn().mockRejectedValue(new Error('boom'));
    (globalThis as { fetch: unknown }).fetch = spy;
    try {
      const { createDefaultHttpClient } = await import('./invoicing.js');
      const http = createDefaultHttpClient();
      await expect(http.get('/tnet/page/invoicing')).rejects.toMatchObject({
        code: InvoicingErrorCode.E_NETWORK,
      });
    } finally {
      (globalThis as { fetch: unknown }).fetch = originalFetch;
    }
  });
});
