import { describe, it, expect, vi } from 'vitest';
import {
  createPurchaseService,
  validateCreateDispatch,
  validatePurchaseOrderId,
  ErrorCodes,
  type PurchaseRepo,
  type PurchaseOrder,
  type SubcontractDispatch,
  type CreateDispatchInput,
} from './reviewPurchaseSubcontract.js';

function makeOrder(overrides: Partial<PurchaseOrder> = {}): PurchaseOrder {
  return {
    id: 'po-1',
    orderNo: 'PO-0001',
    supplierId: 'sup-1',
    supplierName: '供应商A',
    status: 'adopted',
    totalAmount: 1000,
    currency: 'CNY',
    createdAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeDispatch(overrides: Partial<SubcontractDispatch> = {}): SubcontractDispatch {
  return {
    id: 'sd-1',
    purchaseOrderId: 'po-1',
    subcontractorId: 'sub-1',
    subcontractorName: '委外厂A',
    quantity: 10,
    status: 'pending',
    dispatchedAt: null,
    ...overrides,
  };
}

function makeRepo(overrides: Partial<PurchaseRepo> = {}): PurchaseRepo {
  return {
    listAdoptedOrders: vi.fn(async () => [makeOrder()]),
    listDispatches: vi.fn(async () => [makeDispatch()]),
    createDispatch: vi.fn(async (input: CreateDispatchInput) =>
      makeDispatch({ purchaseOrderId: input.purchaseOrderId, quantity: input.quantity }),
    ),
    ...overrides,
  };
}

describe('reviewPurchaseSubcontract service', () => {
  it('正常路径：加载采购单与派工记录并成功发起派工', async () => {
    const repo = makeRepo();
    const service = createPurchaseService(repo);

    const orders = await service.loadOrders();
    expect(orders.ok).toBe(true);
    if (orders.ok) {
      expect(orders.data).toHaveLength(1);
      expect(orders.data[0]?.orderNo).toBe('PO-0001');
    }

    const dispatches = await service.loadDispatches('po-1');
    expect(dispatches.ok).toBe(true);
    if (dispatches.ok) {
      expect(dispatches.data[0]?.id).toBe('sd-1');
    }

    const created = await service.dispatch({
      purchaseOrderId: 'po-1',
      subcontractorId: 'sub-1',
      quantity: 5,
    });
    expect(created.ok).toBe(true);
    if (created.ok) {
      expect(created.data.quantity).toBe(5);
    }
    expect(repo.createDispatch).toHaveBeenCalledTimes(1);
  });

  it('参数非法：空 purchaseOrderId / 非法 quantity 返回 INVALID_ARGUMENT 且不调用 repo', async () => {
    const repo = makeRepo();
    const service = createPurchaseService(repo);

    const badOrder = await service.loadDispatches('   ');
    expect(badOrder.ok).toBe(false);
    if (!badOrder.ok) {
      expect(badOrder.error.code).toBe(ErrorCodes.INVALID_ARGUMENT);
    }

    const badDispatch = await service.dispatch({
      purchaseOrderId: 'po-1',
      subcontractorId: 'sub-1',
      quantity: 0,
    });
    expect(badDispatch.ok).toBe(false);
    if (!badDispatch.ok) {
      expect(badDispatch.error.code).toBe(ErrorCodes.INVALID_ARGUMENT);
    }

    const badSub = await service.dispatch({
      purchaseOrderId: 'po-1',
      subcontractorId: '',
      quantity: 1,
    });
    expect(badSub.ok).toBe(false);

    expect(repo.createDispatch).not.toHaveBeenCalled();
    expect(repo.listDispatches).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同请求第二次返回 CONFLICT 错误码', async () => {
    let callCount = 0;
    const repo = makeRepo({
      createDispatch: vi.fn(async (input: CreateDispatchInput) => {
        callCount += 1;
        if (callCount > 1) {
          throw Object.assign(new Error('重复派工'), { code: ErrorCodes.CONFLICT });
        }
        return makeDispatch({ purchaseOrderId: input.purchaseOrderId, quantity: input.quantity });
      }),
    });
    const service = createPurchaseService(repo);
    const input: CreateDispatchInput = {
      purchaseOrderId: 'po-1',
      subcontractorId: 'sub-1',
      quantity: 3,
    };

    const first = await service.dispatch(input);
    expect(first.ok).toBe(true);

    const second = await service.dispatch(input);
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error.code).toBe(ErrorCodes.CONFLICT);
    }
    expect(repo.createDispatch).toHaveBeenCalledTimes(2);
  });
});

describe('reviewPurchaseSubcontract validators', () => {
  it('validatePurchaseOrderId 正常与非法', () => {
    const ok = validatePurchaseOrderId(' po-1 ');
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.data).toBe('po-1');

    const bad = validatePurchaseOrderId('');
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error.code).toBe(ErrorCodes.INVALID_ARGUMENT);
  });

  it('validateCreateDispatch 拒绝非整数数量', () => {
    const res = validateCreateDispatch({
      purchaseOrderId: 'po-1',
      subcontractorId: 'sub-1',
      quantity: 1.5,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_ARGUMENT);
  });

  it('validateCreateDispatch 正常返回裁剪后的入参', () => {
    const res = validateCreateDispatch({
      purchaseOrderId: ' po-1 ',
      subcontractorId: ' sub-1 ',
      quantity: 2,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.purchaseOrderId).toBe('po-1');
      expect(res.data.subcontractorId).toBe('sub-1');
      expect(res.data.quantity).toBe(2);
    }
  });
});
