import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  buildPreviewPath,
  fetchOrderChangePreview,
  isOrderChangePreview,
  validateParams,
  type HttpClient,
  type OrderChangePreview,
} from './orderChangePreview.js';

function makePreview(): OrderChangePreview {
  return {
    orderId: 'ORD-1',
    orderNo: 'SO-20240101-0001',
    customerName: 'Acme Corp',
    changeRequestId: 'CR-1',
    requestedBy: 'alice',
    requestedAt: '2024-01-01T00:00:00Z',
    status: 'PENDING',
    lines: [
      {
        lineId: 'L1',
        sku: 'SKU-1',
        productName: 'Widget',
        batchNo: 'B-001',
        quantity: 3,
        unitPrice: 12.5,
        changeType: 'ADD',
      },
    ],
  };
}

function makeHttp(payload: unknown): HttpClient {
  return {
    get: vi.fn(async <T,>(_path: string): Promise<T> => payload as T),
  } as unknown as HttpClient;}

describe('validateParams', () => {
  it('returns null for valid params', () => {
    expect(validateParams('ORD-1', 'CR-1')).toBeNull();
  });

  it('rejects empty orderId', () => {
    const err = validateParams('', 'CR-1');
    expect(err).not.toBeNull();
    expect(err?.code).toBe(ERROR_CODES.INVALID_ORDER_ID);
  });

  it('rejects empty changeRequestId', () => {
    const err = validateParams('ORD-1', '   ');
    expect(err).not.toBeNull();
    expect(err?.code).toBe(ERROR_CODES.INVALID_CHANGE_REQUEST_ID);
  });
});

describe('buildPreviewPath', () => {
  it('builds encoded path', () => {
    expect(buildPreviewPath('ORD 1', 'CR/1')).toBe(
      '/api/tnet/orders/ORD%201/change-requests/CR%2F1/preview',
    );
  });

  it('is stable for repeated calls (idempotent)', () => {
    expect(buildPreviewPath('ORD-1', 'CR-1')).toBe(buildPreviewPath('ORD-1', 'CR-1'));
  });

  it('differs when ids differ', () => {
    expect(buildPreviewPath('ORD-1', 'CR-1')).not.toBe(buildPreviewPath('ORD-2', 'CR-1'));
  });
});

describe('isOrderChangePreview', () => {
  it('accepts a valid preview', () => {
    expect(isOrderChangePreview(makePreview())).toBe(true);
  });

  it('rejects non-object values', () => {
    expect(isOrderChangePreview(null)).toBe(false);
    expect(isOrderChangePreview('x')).toBe(false);
  });

  it('rejects invalid status', () => {
    const bad = { ...makePreview(), status: 'UNKNOWN' };
    expect(isOrderChangePreview(bad)).toBe(false);
  });
});

describe('fetchOrderChangePreview', () => {
  it('returns parsed preview on success', async () => {
    const http = makeHttp(makePreview());
    const result = await fetchOrderChangePreview(http, 'ORD-1', 'CR-1');
    expect(result.orderNo).toBe('SO-20240101-0001');
    expect(http.get).toHaveBeenCalledWith(buildPreviewPath('ORD-1', 'CR-1'));
  });

  it('throws on invalid params', async () => {
    const http = makeHttp(makePreview());
    await expect(fetchOrderChangePreview(http, '', 'CR-1')).rejects.toThrow(
      ERROR_CODES.INVALID_ORDER_ID,
    );
  });

  it('throws on invalid response shape', async () => {
    const http = makeHttp({ foo: 'bar' });
    await expect(fetchOrderChangePreview(http, 'ORD-1', 'CR-1')).rejects.toThrow(
      ERROR_CODES.INVALID_RESPONSE,
    );
  });

  it('is idempotent for repeated identical requests', async () => {
    const http = makeHttp(makePreview());
    const first = await fetchOrderChangePreview(http, 'ORD-1', 'CR-1');
    const second = await fetchOrderChangePreview(http, 'ORD-1', 'CR-1');
    expect(second).toEqual(first);
    expect(http.get).toHaveBeenCalledTimes(2);
  });
});
