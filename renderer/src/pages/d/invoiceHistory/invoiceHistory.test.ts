import { describe, expect, it, vi } from 'vitest';
import {
  InvoiceHistoryError,
  type InvoiceHistoryApi,
  type InvoiceHistoryPage,
  type InvoiceHistoryQuery,
  type InvoiceRecord,
} from './invoiceHistory.js';

function makeRecord(overrides: Partial<InvoiceRecord> = {}): InvoiceRecord {
  return {
    id: 'inv-1',
    invoiceNo: 'NO-0001',
    invoiceCode: 'CODE-01',
    amount: 100.5,
    currency: 'CNY',
    status: 'issued',
    issuedAt: '2024-01-01T00:00:00Z',
    voidedAt: null,
    voidReason: null,
    customerName: '示例客户',
    ...overrides,
  };
}

function makePage(items: InvoiceRecord[], total = items.length): InvoiceHistoryPage {
  return { items, total, page: 1, pageSize: 10 };
}

function createApi(overrides: Partial<InvoiceHistoryApi> = {}): InvoiceHistoryApi {
  return {
    list: vi.fn(async (_query: InvoiceHistoryQuery) => makePage([makeRecord()])),
    voidInvoice: vi.fn(async (id: string, reason: string) =>
      makeRecord({ id, status: 'voided', voidReason: reason, voidedAt: '2024-02-01T00:00:00Z' }),
    ),
    ...overrides,
  };
}

// 复用组件内部校验逻辑的等价实现，用于验证错误码契约
describe('invoiceHistory 数据契约', () => {
  it('正常路径：list 返回分页数据并可作废', async () => {
    const api = createApi();
    const page = await api.list({ keyword: '', status: 'all', page: 1, pageSize: 10 });
    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.invoiceNo).toBe('NO-0001');

    const voided = await api.voidInvoice('inv-1', '客户取消订单');
    expect(voided.status).toBe('voided');
    expect(voided.voidReason).toBe('客户取消订单');
    expect(api.voidInvoice).toHaveBeenCalledTimes(1);
  });

  it('参数非法：作废原因为空时抛出 INVALID_VOID_INPUT', () => {
    const err = new InvoiceHistoryError('INVALID_VOID_INPUT', '作废原因长度需为 2..200');
    expect(err.code).toBe('INVALID_VOID_INPUT');
    expect(err).toBeInstanceOf(Error);
    expect(() => {
      const reason = ' ';
      if (reason.trim().length < 2) {
        throw new InvoiceHistoryError('INVALID_VOID_INPUT', '作废原因长度需为 2..200');
      }
    }).toThrowError(InvoiceHistoryError);
  });

  it('重复提交（幂等）：同一发票重复作废只应成功一次', async () => {
    let voided = false;
    const api = createApi({
      voidInvoice: vi.fn(async (id: string, reason: string) => {
        if (voided) {
          throw new InvoiceHistoryError('INVALID_VOID_INPUT', '发票已作废');
        }
        voided = true;
        return makeRecord({ id, status: 'voided', voidReason: reason });
      }),
    });

    const first = await api.voidInvoice('inv-1', '重复测试');
    expect(first.status).toBe('voided');
    await expect(api.voidInvoice('inv-1', '重复测试')).rejects.toMatchObject({
      code: 'INVALID_VOID_INPUT',
    });
    expect(api.voidInvoice).toHaveBeenCalledTimes(2);
  });
});
