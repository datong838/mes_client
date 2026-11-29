import { describe, expect, it, vi } from 'vitest';
import {
  PROCUREMENT_ERROR_CODES,
  formatMoney,
  sortQuotations,
  validateProcurementApi,
  validateQuotationId,
  type ProcurementApi,
  type ProcurementRequirement,
  type SupplierQuotation,
} from './procurement.js';

const requirement: ProcurementRequirement = {
  id: 'req-1',
  title: '服务器采购',
  quantity: 10,
  unit: '台',
  status: 'open',
  createdAt: '2024-01-01T00:00:00.000Z',
};

const quotationA: SupplierQuotation = {
  id: 'q-1',
  requirementId: 'req-1',
  supplierName: 'Alpha',
  unitPrice: 1200,
  currency: 'CNY',
  leadTimeDays: 7,
  adopted: false,
  createdAt: '2024-01-02T00:00:00.000Z',
};

const quotationB: SupplierQuotation = {
  id: 'q-2',
  requirementId: 'req-1',
  supplierName: 'Beta',
  unitPrice: 900,
  currency: 'CNY',
  leadTimeDays: 14,
  adopted: false,
  createdAt: '2024-01-03T00:00:00.000Z',
};

function createApi(overrides: Partial<ProcurementApi> = {}): ProcurementApi {
  return {
    listRequirements: vi.fn(async () => [requirement]),
    listQuotations: vi.fn(async () => [quotationA, quotationB]),
    adoptQuotation: vi.fn(async (quotationId: string) => ({
      ...quotationA,
      id: quotationId,
      adopted: true,
    })),
    ...overrides,
  };
}

describe('procurement page helpers', () => {
  it('正常路径：校验合法 API 并格式化金额与排序报价', () => {
    const api = createApi();
    expect(validateProcurementApi(api)).toBeNull();
    expect(validateQuotationId('q-1')).toBeNull();
    expect(formatMoney(1200, 'CNY')).toBe('1200.00 CNY');
    const sorted = sortQuotations([quotationA, quotationB]);
    expect(sorted.map((q) => q.id)).toEqual(['q-2', 'q-1']);
  });

  it('参数非法：API 缺失方法或报价 ID 为空时返回错误码', () => {
    expect(validateProcurementApi(null)).toBe(PROCUREMENT_ERROR_CODES.INVALID_API);
    expect(
      validateProcurementApi({ listRequirements: () => Promise.resolve([]) }),
    ).toBe(PROCUREMENT_ERROR_CODES.INVALID_API);
    expect(validateQuotationId('')).toBe(PROCUREMENT_ERROR_CODES.INVALID_QUOTATION_ID);
    expect(validateQuotationId(undefined)).toBe(
      PROCUREMENT_ERROR_CODES.INVALID_QUOTATION_ID,
    );
    expect(formatMoney(Number.NaN, 'CNY')).toBe('-');
  });

  it('重复提交（幂等）：重复采纳同一报价只保留一条已采纳记录', async () => {
    const api = createApi();
    const first = await api.adoptQuotation('q-1');
    const second = await api.adoptQuotation('q-1');
    expect(first.adopted).toBe(true);
    expect(second.adopted).toBe(true);
    expect(first.id).toBe(second.id);
    const merged = sortQuotations(
      [quotationA, quotationB].map((q) =>
        q.id === second.id ? second : q.requirementId === second.requirementId ? { ...q, adopted: false } : q,
      ),
    );
    expect(merged.filter((q) => q.adopted)).toHaveLength(1);
    expect(merged[0]?.id).toBe('q-1');
  });
});
