import { describe, expect, it } from 'vitest';
import {
  PrintFallbackError,
  buildSubmitKey,
  createPrintFallbackService,
  validateFormInput,
  type PrintFallbackApi,
  type PrintFallbackFormInput,
  type PrintFallbackRecord,
} from './printFallback.js';

function makeRecord(overrides: Partial<PrintFallbackRecord> = {}): PrintFallbackRecord {
  return {
    id: 'rec-1',
    reportDate: '2024-05-01',
    line: 'L1',
    productName: 'Widget',
    plannedQty: 100,
    actualQty: 98,
    status: 'submitted',
    fallbackReason: '打印机卡纸',
    updatedAt: '2024-05-01T08:00:00.000Z',
    ...overrides,
  };
}

function makeApi(): { api: PrintFallbackApi; submitted: PrintFallbackFormInput[] } {
  const submitted: PrintFallbackFormInput[] = [];
  const api: PrintFallbackApi = {
    async list(params) {
      return [makeRecord({ reportDate: params.reportDate })];
    },
    async submit(payload) {
      submitted.push({ ...payload, plannedQty: String(payload.plannedQty), actualQty: String(payload.actualQty) });
      return makeRecord({
        id: `rec-${submitted.length}`,
        reportDate: payload.reportDate,
        line: payload.line,
        productName: payload.productName,
        plannedQty: payload.plannedQty,
        actualQty: payload.actualQty,
        fallbackReason: payload.fallbackReason,
      });
    },
  };
  return { api, submitted };
}

const validInput: PrintFallbackFormInput = {
  reportDate: '2024-05-01',
  line: 'L1',
  productName: 'Widget',
  plannedQty: '100',
  actualQty: '98',
  fallbackReason: '打印机卡纸',
};

describe('validateFormInput', () => {
  it('accepts a valid form input and normalizes numbers', () => {
    const result = validateFormInput(validInput);
    expect(result.reportDate).toBe('2024-05-01');
    expect(result.plannedQty).toBe(100);
    expect(result.actualQty).toBe(98);
    expect(buildSubmitKey(result)).toContain('2024-05-01|L1|Widget');
  });

  it('rejects invalid report date with INVALID_REPORT_DATE', () => {
    expect(() => validateFormInput({ ...validInput, reportDate: '2024/05/01' })).toThrowError(PrintFallbackError);
    try {
      validateFormInput({ ...validInput, reportDate: '2024/05/01' });
    } catch (err) {
      expect((err as PrintFallbackError).code).toBe('INVALID_REPORT_DATE');
    }
  });

  it('rejects negative quantity with INVALID_QTY', () => {
    try {
      validateFormInput({ ...validInput, actualQty: '-1' });
      throw new Error('expected throw');
    } catch (err) {
      expect(err).toBeInstanceOf(PrintFallbackError);
      expect((err as PrintFallbackError).code).toBe('INVALID_QTY');
    }
  });
});

describe('createPrintFallbackService', () => {
  it('loads records through the real api contract', async () => {
    const { api } = makeApi();
    const service = createPrintFallbackService(api);
    const list = await service.load('2024-05-01');
    expect(list).toHaveLength(1);
    expect(list[0]?.reportDate).toBe('2024-05-01');
  });

  it('rejects invalid report date on load', async () => {
    const { api } = makeApi();
    const service = createPrintFallbackService(api);
    await expect(service.load('bad-date')).rejects.toMatchObject({ code: 'INVALID_REPORT_DATE' });
  });

  it('submits once and rejects duplicate submission with DUPLICATE_SUBMIT', async () => {
    const { api, submitted } = makeApi();
    const service = createPrintFallbackService(api);
    const created = await service.submit(validInput);
    expect(created.id).toBe('rec-1');
    expect(submitted).toHaveLength(1);
    await expect(service.submit(validInput)).rejects.toMatchObject({ code: 'DUPLICATE_SUBMIT' });
    expect(submitted).toHaveLength(1);
  });
});
