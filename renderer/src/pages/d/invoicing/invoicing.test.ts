import { describe, expect, it, vi } from 'vitest';
import {
  InvoicingError,
  buildRegisterKey,
  createInvoicingRepo,
  validateAuditInput,
  validateRegisterInput,
  type HttpClient,
  type InvoiceRecord,
  type PeriodSummary,
} from './invoicing.js';

function makeInvoice(overrides: Partial<InvoiceRecord> = {}): InvoiceRecord {
  return {
    id: '2024060029',
    invoiceNo: '2024060029',
    amount: 13789.44,
    lineCount: 1,
    sourceBillCount: 1,
    customerCode: null,
    issuedOn: null,
    status: 'issued',
    voidedAt: null,
    ...overrides,
  };
}

function makeHttp(
  overrides: Partial<HttpClient> = {},
): HttpClient & { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> } {
  return {
    get: vi.fn(async (path: string) =>
      path.endsWith('/invoices')
        ? { items: [makeInvoice()], total: 10174 }
        : { items: [{ period: '202406', amount: 220114.44, invoiceCount: 2, audit: null }] },
    ),
    post: vi.fn(async () => makeInvoice()),
    ...overrides,
  } as unknown as HttpClient & { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };
}

describe('validateRegisterInput', () => {
  it('正常路径：规范化发票号/金额/客户/日期', () => {
    const input = validateRegisterInput({
      invoiceNo: ' 2024060029 ',
      amount: '13789.444',
      customerCode: ' 03 ',
      issuedOn: '2026-12-03',
    });
    expect(input).toEqual({
      invoiceNo: '2024060029',
      amount: 13789.44,
      customerCode: '03',
      issuedOn: '2026-12-03',
    });
  });

  it('参数非法：发票号格式与金额非正数', () => {
    expect(() => validateRegisterInput({ invoiceNo: 'ab', amount: 10 })).toThrowError(InvoicingError);
    expect(() => validateRegisterInput({ invoiceNo: '2024060029', amount: 0 })).toThrowError(InvoicingError);
    expect(() => validateRegisterInput({ invoiceNo: '2024060029', amount: 'x' })).toThrowError(InvoicingError);
  });

  it('开票日期非法时回退为当天，不阻断登记', () => {
    const input = validateRegisterInput({ invoiceNo: '2024060029', amount: 1, issuedOn: '2026/12/03' });
    expect(input.issuedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('validateAuditInput', () => {
  it('正常路径：期间为六位数字', () => {
    expect(validateAuditInput({ period: '202611', auditedBy: '张三' })).toEqual({
      period: '202611',
      auditedBy: '张三',
    });
  });

  it('参数非法：期间不是 YYYYMM 或审核人为空', () => {
    expect(() => validateAuditInput({ period: '2026-11', auditedBy: '张三' })).toThrowError(InvoicingError);
    expect(() => validateAuditInput({ period: '202611', auditedBy: '  ' })).toThrowError(InvoicingError);
  });
});

describe('createInvoicingRepo', () => {
  it('列表：发票走 /invoices，期间走 /periods，形状归一', async () => {
    const http = makeHttp();
    const repo = createInvoicingRepo(http);
    const inv = await repo.listInvoices(1, 20);
    const periods = await repo.listPeriods();
    expect(http.get).toHaveBeenCalledWith('/tnet/page/invoicing/invoices', { page: 1, pageSize: 20 });
    expect(http.get).toHaveBeenCalledWith('/tnet/page/invoicing/periods', { pageSize: 24 });
    expect(inv.total).toBe(10174);
    expect(inv.items[0]?.lineCount).toBe(1);
    expect(periods[0]).toMatchObject({ period: '202406', invoiceCount: 2 });
  });

  it('登记：POST 到 /register，带发票号/金额/客户/开票日', async () => {
    const http = makeHttp();
    const repo = createInvoicingRepo(http);
    await repo.register({ invoiceNo: '2024060029', amount: 100, customerCode: '03', issuedOn: '2026-12-03' });
    expect(http.post).toHaveBeenCalledWith('/tnet/page/invoicing/register', {
      invoiceNo: '2024060029',
      amount: 100,
      customerCode: '03',
      issuedOn: '2026-12-03',
      sourceBillNos: [],
    });
  });

  it('审核：POST 到 /periods/{YYYYMM}/audit', async () => {
    const http = makeHttp();
    const repo = createInvoicingRepo(http);
    await repo.audit({ period: '202611', auditedBy: '张三' });
    expect(http.post).toHaveBeenCalledWith('/tnet/page/invoicing/periods/202611/audit', {
      auditedBy: '张三',
    });
  });

  it('幂等：同一发票号生成稳定键', () => {
    const a = buildRegisterKey({ invoiceNo: '2024060029', amount: 1, customerCode: '', issuedOn: '2026-12-03' });
    const b = buildRegisterKey({ invoiceNo: '2024060029', amount: 2, customerCode: 'x', issuedOn: '2026-12-04' });
    expect(a).toBe(b);
    expect(a).toBe('invoice:2024060029');
  });

  it('期间汇总空数组时不抛错', async () => {
    const http = makeHttp({ get: vi.fn(async () => ({ items: [] })) as never });
    const repo = createInvoicingRepo(http);
    const periods: PeriodSummary[] = await repo.listPeriods();
    expect(periods).toEqual([]);
  });
});
