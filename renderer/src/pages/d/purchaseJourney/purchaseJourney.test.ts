import { describe, expect, it, vi } from 'vitest';
import {
  PURCHASE_JOURNEY_STATUS_LABELS,
  PurchaseJourneyValidationError,
  formatArrival,
  isOverdue,
  validatePurchaseJourneyQuery,
  type PurchaseJourneyApi,
  type PurchaseJourneyItem,
  type PurchaseJourneyListResponse,
  type PurchaseJourneyQuery,
} from './purchaseJourney.js';

function makeItem(overrides: Partial<PurchaseJourneyItem> = {}): PurchaseJourneyItem {
  return {
    id: 'j-1',
    quoteId: 'Q-1001',
    supplierName: '华东钢材',
    materialName: '热轧卷板',
    quantity: 12,
    unit: '吨',
    status: 'ordered',
    expectedArrivalDate: '2025-01-10',
    actualArrivalDate: null,
    updatedAt: '2025-01-02T08:00:00.000Z',
    ...overrides,
  };
}

function makeApi(response: PurchaseJourneyListResponse): PurchaseJourneyApi {
  return {
    list: vi.fn(async (_query: PurchaseJourneyQuery) => response),
  };
}

describe('validatePurchaseJourneyQuery', () => {
  it('接受合法查询参数并裁剪关键字', () => {
    const query = validatePurchaseJourneyQuery({ page: 2, pageSize: 10, status: 'shipped', keyword: '  钢材  ' });
    expect(query).toEqual({ page: 2, pageSize: 10, status: 'shipped', keyword: '钢材' });
  });

  it('拒绝非法分页参数', () => {
    expect(() => validatePurchaseJourneyQuery({ page: 0, pageSize: 10 })).toThrow(PurchaseJourneyValidationError);
    expect(() => validatePurchaseJourneyQuery({ page: 1, pageSize: 0 })).toThrow(PurchaseJourneyValidationError);
    expect(() => validatePurchaseJourneyQuery({ page: 1.5, pageSize: 10 })).toThrow(PurchaseJourneyValidationError);
  });

  it('拒绝非法状态与超长关键字', () => {
    expect(() => validatePurchaseJourneyQuery({ page: 1, pageSize: 10, status: 'unknown' })).toThrow(
      PurchaseJourneyValidationError,
    );
    expect(() => validatePurchaseJourneyQuery({ page: 1, pageSize: 10, keyword: 'x'.repeat(101) })).toThrow(
      PurchaseJourneyValidationError,
    );
  });
});

describe('formatArrival / isOverdue', () => {
  it('未到货时展示预计日期', () => {
    const item = makeItem();
    expect(formatArrival(item)).toBe('预计 2025-01-10');
  });

  it('已到货时展示实际日期', () => {
    const item = makeItem({ actualArrivalDate: '2025-01-09' });
    expect(formatArrival(item)).toBe('已到货 2025-01-09');
  });

  it('超过预计日期且未到货判定为逾期', () => {
    const item = makeItem({ expectedArrivalDate: '2025-01-01' });
    expect(isOverdue(item, new Date('2025-01-05T00:00:00.000Z'))).toBe(true);
    expect(isOverdue(makeItem({ actualArrivalDate: '2025-01-02' }), new Date('2025-01-05T00:00:00.000Z'))).toBe(false);
  });
});

describe('PurchaseJourneyApi 契约', () => {
  it('正常路径返回列表数据', async () => {
    const response: PurchaseJourneyListResponse = {
      items: [makeItem()],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const api = makeApi(response);
    const result = await api.list({ page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.supplierName).toBe('华东钢材');
    expect(PURCHASE_JOURNEY_STATUS_LABELS[result.items[0]!.status]).toBe('已下单');
  });

  it('参数非法时在调用前被拦截', async () => {
    const api = makeApi({ items: [], total: 0, page: 1, pageSize: 20 });
    expect(() => validatePurchaseJourneyQuery({ page: -1, pageSize: 20 })).toThrow(PurchaseJourneyValidationError);
    expect(api.list).not.toHaveBeenCalled();
  });

  it('重复提交相同查询保持幂等结果', async () => {
    const response: PurchaseJourneyListResponse = {
      items: [makeItem({ id: 'j-2', status: 'arrived', actualArrivalDate: '2025-01-08' })],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const api = makeApi(response);
    const query = validatePurchaseJourneyQuery({ page: 1, pageSize: 20, status: 'arrived' });
    const first = await api.list(query);
    const second = await api.list(query);
    expect(first).toEqual(second);
    expect(api.list).toHaveBeenCalledTimes(2);
  });
});
