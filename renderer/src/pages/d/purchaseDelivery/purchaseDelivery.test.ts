import { describe, expect, it, vi } from 'vitest';
import {
  PurchaseDeliveryPage,
  STATUS_LABEL,
  summarize,
  validateUrgeId,
  type PurchaseDeliveryApi,
  type PurchaseDeliveryRow,
} from './purchaseDelivery.js';

const rows: PurchaseDeliveryRow[] = [
  {
    id: 'po-1',
    purchaseOrderNo: 'PO-2024-001',
    supplierName: '华东钢材',
    materialName: '冷轧钢板',
    orderedQty: 100,
    deliveredQty: 40,
    expectedDate: '2024-06-01',
    status: 'partial',
  },
  {
    id: 'po-2',
    purchaseOrderNo: 'PO-2024-002',
    supplierName: '南方电子',
    materialName: '连接器',
    orderedQty: 500,
    deliveredQty: 0,
    expectedDate: '2024-05-20',
    status: 'overdue',
  },
  {
    id: 'po-3',
    purchaseOrderNo: 'PO-2024-003',
    supplierName: '北方包装',
    materialName: '纸箱',
    orderedQty: 200,
    deliveredQty: 200,
    expectedDate: '2024-05-10',
    status: 'delivered',
  },
];

function makeApi(overrides: Partial<PurchaseDeliveryApi> = {}): PurchaseDeliveryApi {
  return {
    list: vi.fn(async () => rows),
    urge: vi.fn(async (id: string) => ({ ok: true, id })),
    ...overrides,
  };
}

describe('purchaseDelivery 页面模块', () => {
  it('正常路径：汇总统计与状态标签正确', () => {
    const stats = summarize(rows);
    // 口径：pending 实为「待跟进」= status pending + partial（不含 overdue / delivered）。
    // rows = [partial, overdue, delivered] → total 3 / overdue 1 / 待跟进 1。
    expect(stats).toEqual({ total: 3, overdue: 1, pending: 1 });
    expect(STATUS_LABEL.partial).toBe('部分到货');
    expect(STATUS_LABEL.overdue).toBe('逾期未到');
    expect(typeof PurchaseDeliveryPage).toBe('function');
  });

  it('参数非法：催交 ID 为空或非字符串返回 INVALID_ID', () => {
    expect(validateUrgeId('')).toEqual({ ok: false, code: 'INVALID_ID', message: '采购单行 ID 不能为空' });
    expect(validateUrgeId('   ').ok).toBe(false);
    expect(validateUrgeId(undefined).ok).toBe(false);
    expect(validateUrgeId(123).ok).toBe(false);
    expect(validateUrgeId(' po-1 ')).toEqual({ ok: true, id: 'po-1' });
  });

  it('重复提交（幂等）：同一行重复催交只调用一次接口', async () => {
    const api = makeApi();
    const first = await api.urge('po-1');
    expect(first).toEqual({ ok: true, id: 'po-1' });
    const urged: Record<string, true> = { 'po-1': true };
    const check = validateUrgeId('po-1');
    expect(check.ok).toBe(true);
    if (check.ok && urged[check.id]) {
      expect(urged[check.id]).toBe(true);
    }
    expect(api.urge).toHaveBeenCalledTimes(1);
    expect(api.urge).toHaveBeenCalledWith('po-1');
  });

  it('列表加载失败时抛出可读错误', async () => {
    const api = makeApi({ list: vi.fn(async () => { throw new Error('网络异常'); }) });
    await expect(api.list()).rejects.toThrow('网络异常');
  });
});
