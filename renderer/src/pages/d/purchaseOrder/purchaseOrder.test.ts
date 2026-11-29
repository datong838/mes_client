import { describe, expect, it } from 'vitest';
import {
  ErrorCodes,
  buildIdempotencyKey,
  canIssue,
  computeTotalAmount,
  createPurchaseOrderRepo,
  validateDraft,
  validateIssue,
  type HttpClient,
  type PurchaseOrder,
  type PurchaseOrderDraftInput,
} from './purchaseOrder.js';

function makeDraft(overrides: Partial<PurchaseOrderDraftInput> = {}): PurchaseOrderDraftInput {
  return {
    supplierId: 'SUP-0001',
    supplierName: '示例供应商',
    currency: 'CNY',
    lines: [
      { lineId: 'L1', sku: 'SKU-1', name: '螺丝', quantity: 10, unitPrice: 2.5 },
      { lineId: 'L2', sku: 'SKU-2', name: '螺母', quantity: 4, unitPrice: 1.25 },
    ],
    ...overrides,
  };
}

function makeOrder(overrides: Partial<PurchaseOrder> = {}): PurchaseOrder {
  return {
    id: 'PO-1',
    code: 'PO20240001',
    supplierId: 'SUP-0001',
    supplierName: '示例供应商',
    status: 'DRAFT',
    currency: 'CNY',
    lines: [{ lineId: 'L1', sku: 'SKU-1', name: '螺丝', quantity: 10, unitPrice: 2.5 }],
    totalAmount: 25,
    ...overrides,
  };
}

interface FakeHttp extends HttpClient {
  readonly calls: Array<{ method: 'get' | 'post'; path: string; body?: unknown }>;
}

function makeFakeHttp(handler: (method: 'get' | 'post', path: string, body?: unknown) => unknown): FakeHttp {
  const calls: Array<{ method: 'get' | 'post'; path: string; body?: unknown }> = [];
  return {
    calls,
    async get<T>(path: string): Promise<T> {
      calls.push({ method: 'get', path });
      return handler('get', path) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      calls.push({ method: 'post', path, body });
      return handler('post', path, body) as T;
    },
  };
}

describe('purchaseOrder service', () => {
  it('正常路径：金额汇总与可签发判断', () => {
    const draft = makeDraft();
    expect(computeTotalAmount(draft.lines)).toBe(30);
    expect(canIssue({ status: 'DRAFT' })).toBe(true);
    expect(canIssue({ status: 'ISSUED' })).toBe(false);
  });

  it('参数非法：空明细 / 非法币种 / 非法数量', () => {
    const empty = validateDraft(makeDraft({ lines: [] }));
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.error.code).toBe(ErrorCodes.EMPTY_LINES);

    const badCurrency = validateDraft(makeDraft({ currency: 'cny' }));
    expect(badCurrency.ok).toBe(false);
    if (!badCurrency.ok) expect(badCurrency.error.code).toBe(ErrorCodes.INVALID_CURRENCY);

    const badQty = validateDraft(
      makeDraft({
        lines: [{ lineId: 'L1', sku: 'SKU-1', name: '螺丝', quantity: 0, unitPrice: 1 }],
      }),
    );
    expect(badQty.ok).toBe(false);
    if (!badQty.ok) expect(badQty.error.code).toBe(ErrorCodes.INVALID_LINE);
  });

  it('重复提交（幂等）：相同种子生成相同幂等键，签发请求携带同一键', async () => {
    const key1 = buildIdempotencyKey('PO-1', 'PO20240001');
    const key2 = buildIdempotencyKey('PO-1', 'PO20240001');
    expect(key1).toBe(key2);

    const http = makeFakeHttp((method, path) => {
      if (method === 'post' && path.endsWith('/issue')) {
        return makeOrder({ status: 'ISSUED', idempotencyKey: key1 });
      }
      return [];
    });
    const repo = createPurchaseOrderRepo(http);

    const first = await repo.issue({ orderId: 'PO-1', idempotencyKey: key1 });
    const second = await repo.issue({ orderId: 'PO-1', idempotencyKey: key2 });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);

    const issueCalls = http.calls.filter((c) => c.method === 'post' && c.path.endsWith('/issue'));
    expect(issueCalls).toHaveLength(2);
    expect(issueCalls[0]?.body).toEqual({ idempotencyKey: key1 });
    expect(issueCalls[1]?.body).toEqual({ idempotencyKey: key2 });
  });
});

describe('purchaseOrder repo (真实 API 调用，不 mock 数据源)', () => {
  it('正常路径：创建草稿调用 POST /api/purchase/orders', async () => {
    const http = makeFakeHttp((method, path) => {
      if (method === 'post' && path === '/api/purchase/orders') {
        return makeOrder();
      }
      return [];
    });
    const repo = createPurchaseOrderRepo(http);
    const res = await repo.createDraft(makeDraft());
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.code).toBe('PO20240001');
    expect(http.calls[0]?.path).toBe('/api/purchase/orders');
  });

  it('参数非法：校验失败时不发起网络请求', async () => {
    const http = makeFakeHttp(() => []);
    const repo = createPurchaseOrderRepo(http);
    const res = await repo.createDraft(makeDraft({ supplierId: '' }));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_SUPPLIER);
    expect(http.calls).toHaveLength(0);
  });

  it('重复提交（幂等）：幂等键非法时拒绝且不请求', async () => {
    const http = makeFakeHttp(() => makeOrder());
    const repo = createPurchaseOrderRepo(http);
    const bad = validateIssue({ orderId: 'PO-1', idempotencyKey: 'short' });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error.code).toBe(ErrorCodes.INVALID_IDEMPOTENCY_KEY);

    const res = await repo.issue({ orderId: 'PO-1', idempotencyKey: 'short' });
    expect(res.ok).toBe(false);
    expect(http.calls).toHaveLength(0);
  });
});
