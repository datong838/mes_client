import { describe, it, expect, vi } from 'vitest';
import {
  validatePrepareRequest,
  buildIdempotencyKey,
  type ApiClient,
  type SecondDeliveryRow,
  type SecondDeliveryListResponse,
  type PrepareSecondDeliveryResponse,
} from './orderSecondDelivery.js';

function makeRow(overrides: Partial<SecondDeliveryRow> = {}): SecondDeliveryRow {
  return {
    orderId: 'ORD-1',
    orderNo: 'NO-1',
    customerName: '客户A',
    firstDeliveredQty: 10,
    pendingQty: 5,
    changeApplied: true,
    shipmentReady: true,
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeApi(rows: SecondDeliveryRow[]): ApiClient {
  const list: SecondDeliveryListResponse = { rows, total: rows.length };
  return {
    get: vi.fn(async () => list),
    post: vi.fn(async () => ({
      shipmentId: 'SHIP-1',
      orderId: 'ORD-1',
      qty: 5,
      status: 'PREPARED',
    })) as unknown as ApiClient['post'],
  } as unknown as ApiClient;
}

/** 模拟页面提交编排逻辑（与组件内 handlePrepare 一致） */
async function submitPrepare(
  api: ApiClient,
  row: SecondDeliveryRow | undefined,
  qty: number,
  submittedKeys: Record<string, true>,
): Promise<{ ok: boolean; code?: string; key?: string }> {
  const validation = validatePrepareRequest(row, qty);
  if (validation) {
    return { ok: false, code: validation.code };
  }
  const target = row as SecondDeliveryRow;
  const key = buildIdempotencyKey(target.orderId, qty);
  if (submittedKeys[key]) {
    return { ok: false, code: 'E_DUPLICATE_SUBMIT' };
  }
  const resp = await api.post<PrepareSecondDeliveryResponse>(
    '/api/delivery/postShipment/prepareSecondDelivery',
    { orderId: target.orderId, qty },
  );
  if (resp.status === 'REJECTED') {
    return { ok: false, code: 'E_API_FAILED' };
  }
  return { ok: true, key };
}

describe('orderSecondDelivery 页面逻辑', () => {
  it('正常路径：合法行与数量可成功准备第二批交付', async () => {
    const api = makeApi([makeRow()]);
    const result = await submitPrepare(api, makeRow(), 5, {});
    expect(result.ok).toBe(true);
    expect(result.key).toBe('second-delivery:ORD-1:5');
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith(
      '/api/delivery/postShipment/prepareSecondDelivery',
      { orderId: 'ORD-1', qty: 5 },
    );
  });

  it('参数非法：数量非正整数或超过待交付数量时返回 E_INVALID_QTY', async () => {
    const api = makeApi([makeRow()]);
    const zero = await submitPrepare(api, makeRow(), 0, {});
    expect(zero.ok).toBe(false);
    expect(zero.code).toBe('E_INVALID_QTY');

    const tooMany = await submitPrepare(api, makeRow(), 99, {});
    expect(tooMany.ok).toBe(false);
    expect(tooMany.code).toBe('E_INVALID_QTY');

    const notReady = await submitPrepare(api, makeRow({ changeApplied: false }), 5, {});
    expect(notReady.ok).toBe(false);
    expect(notReady.code).toBe('E_ROW_NOT_READY');

    expect(api.post).not.toHaveBeenCalled();
  });

  it('重复提交：同一订单同一数量第二次提交返回 E_DUPLICATE_SUBMIT 且不重复调用 API', async () => {
    const api = makeApi([makeRow()]);
    const first = await submitPrepare(api, makeRow(), 5, {});
    expect(first.ok).toBe(true);
    const submitted: Record<string, true> = { [first.key as string]: true };

    const second = await submitPrepare(api, makeRow(), 5, submitted);
    expect(second.ok).toBe(false);
    expect(second.code).toBe('E_DUPLICATE_SUBMIT');
    expect(api.post).toHaveBeenCalledTimes(1);
  });
});
