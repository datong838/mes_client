import { describe, expect, it, vi } from 'vitest';
import {
  ReceivingError,
  ReceivingService,
  createInitialState,
  pageReducer,
  validateConfirmInput,
  validateContainerNo,
  validateReceivedQty,
  type ConfirmReceiptInput,
  type HttpClient,
  type HttpRequest,
  type HttpResponse,
  type ReceivingOrder,
} from './mobileReceiving.js';

function makeHttp(handler: (req: HttpRequest) => HttpResponse | Promise<HttpResponse>): HttpClient {
  return {
    request: vi.fn(async (req: HttpRequest) => handler(req)),
  };
}

const sampleOrder: ReceivingOrder = {
  orderNo: 'PO-1001',
  containerNo: 'CONT-0001',
  status: 'OPEN',
  lines: [
    {
      lineId: 'L1',
      sku: 'SKU-1',
      description: 'Widget',
      expectedQty: 10,
      receivedQty: 0,
      uom: 'EA',
    },
  ],
};

const validConfirm: ConfirmReceiptInput = {
  orderNo: 'PO-1001',
  containerNo: 'CONT-0001',
  lines: [{ lineId: 'L1', receivedQty: 10 }],
  idempotencyKey: 'idem-1',
};

describe('validateContainerNo', () => {
  it('normalises a valid container number', () => {
    expect(validateContainerNo('  cont-0001 ')).toBe('CONT-0001');
  });

  it('rejects an empty container number', () => {
    expect(() => validateContainerNo('   ')).toThrowError(ReceivingError);
    try {
      validateContainerNo('');
    } catch (err) {
      expect((err as ReceivingError).code).toBe('INVALID_INPUT');
    }
  });

  it('rejects illegal characters', () => {
    expect(() => validateContainerNo('bad container!')).toThrowError(/4-32 chars/);
  });
});

describe('validateReceivedQty', () => {
  it('accepts a quantity within bounds', () => {
    expect(validateReceivedQty(5, 10)).toBe(5);
  });

  it('rejects a negative quantity', () => {
    expect(() => validateReceivedQty(-1, 10)).toThrowError(/negative/);
  });

  it('rejects a quantity above expected', () => {
    expect(() => validateReceivedQty(11, 10)).toThrowError(/exceed/);
  });
});

describe('validateConfirmInput', () => {
  it('returns the input when valid', () => {
    expect(validateConfirmInput(validConfirm)).toBe(validConfirm);
  });

  it('rejects missing idempotency key', () => {
    expect(() => validateConfirmInput({ ...validConfirm, idempotencyKey: '' })).toThrowError(
      /Idempotency key/,
    );
  });

  it('rejects empty lines', () => {
    expect(() => validateConfirmInput({ ...validConfirm, lines: [] })).toThrowError(
      /At least one receiving line/,
    );
  });
});

describe('ReceivingService.lookupOrder', () => {
  it('returns a parsed order on success', async () => {
    const http = makeHttp(() => ({ status: 200, body: sampleOrder }));
    const service = new ReceivingService(http);
    const order = await service.lookupOrder('cont-0001');
    expect(order.orderNo).toBe('PO-1001');
    expect(order.lines).toHaveLength(1);
    expect(http.request).toHaveBeenCalledWith({
      method: 'GET',
      path: '/tnet/receiving/orders',
      query: { containerNo: 'CONT-0001' },
    });
  });

  it('rejects invalid input before calling the API', async () => {
    const http = makeHttp(() => ({ status: 200, body: sampleOrder }));
    const service = new ReceivingService(http);
    await expect(service.lookupOrder('')).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    expect(http.request).not.toHaveBeenCalled();
  });

  it('maps 404 to NOT_FOUND', async () => {
    const http = makeHttp(() => ({ status: 404, body: {} }));
    const service = new ReceivingService(http);
    await expect(service.lookupOrder('CONT-0001')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('ReceivingService.confirmReceipt', () => {
  it('confirms a receipt on success', async () => {
    const http = makeHttp(() => ({
      status: 200,
      body: { orderNo: 'PO-1001', status: 'RECEIVED', receivedAt: '2024-01-01T00:00:00Z' },
    }));
    const service = new ReceivingService(http);
    const result = await service.confirmReceipt(validConfirm);
    expect(result.status).toBe('RECEIVED');
    expect(http.request).toHaveBeenCalledWith({
      method: 'POST',
      path: '/tnet/receiving/confirm',
      body: {
        orderNo: 'PO-1001',
        containerNo: 'CONT-0001',
        lines: [{ lineId: 'L1', receivedQty: 10 }],
      },
      query: { idempotencyKey: 'idem-1' },
    });
  });

  it('rejects invalid input before calling the API', async () => {
    const http = makeHttp(() => ({ status: 200, body: {} }));
    const service = new ReceivingService(http);
    await expect(
      service.confirmReceipt({ ...validConfirm, lines: [] }),
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    expect(http.request).not.toHaveBeenCalled();
  });

  it('maps duplicate submission (409) to CONFLICT', async () => {
    const http = makeHttp(() => ({ status: 409, body: {} }));
    const service = new ReceivingService(http);
    await expect(service.confirmReceipt(validConfirm)).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });
});

describe('pageReducer', () => {
  it('populates quantities on lookup success', () => {
    const initial = createInitialState('idem-1');
    const next = pageReducer(initial, { type: 'LOOKUP_SUCCESS', order: sampleOrder });
    expect(next.order?.orderNo).toBe('PO-1001');
    expect(next.quantities).toEqual({ L1: '0' });
    expect(next.loading).toBe(false);
  });

  it('records an error and clears loading', () => {
    const initial = pageReducer(createInitialState('idem-1'), { type: 'LOOKUP_START' });
    const next = pageReducer(initial, {
      type: 'FAIL',
      error: { code: 'NOT_FOUND', message: 'missing' },
    });
    expect(next.error?.code).toBe('NOT_FOUND');
    expect(next.loading).toBe(false);
  });

  it('resets state but keeps the idempotency key', () => {
    const initial = pageReducer(createInitialState('idem-1'), {
      type: 'LOOKUP_SUCCESS',
      order: sampleOrder,
    });
    const next = pageReducer(initial, { type: 'RESET' });
    expect(next.order).toBeNull();
    expect(next.idempotencyKey).toBe('idem-1');
  });
});
