import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  buildComparisonRows,
  createSupplierComparisonService,
  validateQuery,
  type ApiError,
  type HttpClientLike,
  type SupplierQuote,
} from './supplierComparison.js';

function makeQuote(overrides: Partial<SupplierQuote> = {}): SupplierQuote {
  return {
    supplierId: 'S1',
    supplierName: 'Supplier One',
    materialCode: 'M1',
    materialName: 'Material One',
    unitPrice: 10,
    currency: 'CNY',
    leadTimeDays: 5,
    moq: 100,
    validUntil: '2025-12-31',
    ...overrides,
  };
}

function makeHttp(quotes: SupplierQuote[]): HttpClientLike {
  return {
    get: vi.fn(async <T,>(): Promise<T> => ({ quotes }) as unknown as T),
  } as unknown as HttpClientLike;}

describe('validateQuery', () => {
  it('accepts valid query and trims values', () => {
    const q = validateQuery({ materialCodes: [' M1 '], supplierIds: ['S1'] });
    expect(q).toEqual({ materialCodes: ['M1'], supplierIds: ['S1'] });
  });

  it('rejects non-object input', () => {
    expect(() => validateQuery(null)).toThrowError();
    try {
      validateQuery(null);
    } catch (err) {
      const e = err as ApiError;
      expect(e.code).toBe(ERROR_CODES.INVALID_INPUT);
    }
  });

  it('rejects empty materialCodes', () => {
    try {
      validateQuery({ materialCodes: [], supplierIds: ['S1'] });
      throw new Error('should have thrown');
    } catch (err) {
      const e = err as ApiError;
      expect(e.code).toBe(ERROR_CODES.EMPTY_MATERIAL_CODES);
    }
  });
});

describe('buildComparisonRows', () => {
  it('groups quotes and computes best/lowest/highest/spread', () => {
    const rows = buildComparisonRows([
      makeQuote({ supplierId: 'S1', unitPrice: 12 }),
      makeQuote({ supplierId: 'S2', unitPrice: 9 }),
      makeQuote({ supplierId: 'S3', materialCode: 'M2', materialName: 'Material Two', unitPrice: 5 }),
    ]);
    expect(rows).toHaveLength(2);
    const m1 = rows.find((r) => r.materialCode === 'M1');
    expect(m1).toBeDefined();
    if (m1) {
      expect(m1.bestSupplierId).toBe('S2');
      expect(m1.lowestPrice).toBe(9);
      expect(m1.highestPrice).toBe(12);
      expect(m1.spread).toBe(3);
      expect(m1.quotes.map((q) => q.supplierId)).toEqual(['S2', 'S1']);
    }
  });

  it('rejects invalid quote entries', () => {
    const bad = [{ supplierId: 'S1' }] as unknown as SupplierQuote[];
    try {
      buildComparisonRows(bad);
      throw new Error('should have thrown');
    } catch (err) {
      const e = err as ApiError;
      expect(e.code).toBe(ERROR_CODES.INVALID_QUOTE);
    }
  });

  it('returns empty array for empty input', () => {
    expect(buildComparisonRows([])).toEqual([]);
  });
});

describe('createSupplierComparisonService', () => {
  it('calls http client and returns comparison rows', async () => {
    const http = makeHttp([
      makeQuote({ supplierId: 'S1', unitPrice: 20 }),
      makeQuote({ supplierId: 'S2', unitPrice: 15 }),
    ]);
    const service = createSupplierComparisonService(http);
    const rows = await service.compare({ materialCodes: ['M1'], supplierIds: ['S1', 'S2'] });
    expect(rows).toHaveLength(1);
    expect(rows[0].bestSupplierId).toBe('S2');
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid input before calling http', async () => {
    const http = makeHttp([]);
    const service = createSupplierComparisonService(http);
    await expect(service.compare({ materialCodes: [], supplierIds: ['S1'] })).rejects.toMatchObject({
      code: ERROR_CODES.EMPTY_MATERIAL_CODES,
    });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('is idempotent for repeated identical submissions', async () => {
    const http = makeHttp([makeQuote({ supplierId: 'S1', unitPrice: 10 })]);
    const service = createSupplierComparisonService(http);
    const input = { materialCodes: ['M1'], supplierIds: ['S1'] };
    const first = await service.compare(input);
    const second = await service.compare(input);
    expect(second).toEqual(first);
    expect(http.get).toHaveBeenCalledTimes(2);
  });
});
