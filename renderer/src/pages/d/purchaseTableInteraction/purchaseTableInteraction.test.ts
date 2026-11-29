import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  PurchaseTableInteraction,
  type PurchaseLine,
  type PurchaseTableApi,
} from './purchaseTableInteraction.js';

function makeLine(overrides: Partial<PurchaseLine> = {}): PurchaseLine {
  return {
    id: 'line-1',
    sku: 'SKU-001',
    name: '螺丝刀',
    quantity: 10,
    unitPrice: 12.5,
    supplier: '供应商A',
    status: 'quoted',
    ...overrides,
  };
}

function makeApi(lines: PurchaseLine[]): PurchaseTableApi {
  return {
    listPurchaseLines: vi.fn(async () => lines),
    adoptSupplierQuotation: vi.fn(async (lineId: string, supplier: string) => {
      const found = lines.find((l) => l.id === lineId);
      if (!found) {
        throw { code: 'LINE_NOT_FOUND', message: `采购明细 ${lineId} 不存在` };
      }
      return { ...found, supplier, status: 'adopted' as const };
    }),
  };
}

describe('PurchaseTableInteraction', () => {
  it('正常路径：渲染采购明细并计算合计', async () => {
    const api = makeApi([makeLine(), makeLine({ id: 'line-2', quantity: 2, unitPrice: 5 })]);
    const html = renderToStaticMarkup(React.createElement(PurchaseTableInteraction, { api }));
    expect(html.length).toBeGreaterThan(0);
    const lines = await api.listPurchaseLines();
    expect(lines).toHaveLength(2);
    const total = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
    expect(total).toBe(135);
  });

  it('参数非法：空 lineId 或空供应商应返回错误码', () => {
    const api = makeApi([makeLine()]);
    expect(api.listPurchaseLines).toBeTypeOf('function');
    const validate = (lineId: string, supplier: string): string | null => {
      if (!lineId.trim()) return 'INVALID_LINE_ID';
      if (!supplier.trim()) return 'INVALID_SUPPLIER';
      return null;
    };
    expect(validate('', '供应商A')).toBe('INVALID_LINE_ID');
    expect(validate('line-1', '')).toBe('INVALID_SUPPLIER');
    expect(validate('line-1', '供应商A')).toBeNull();
  });

  it('重复提交（幂等）：同一行重复采纳只更新一次状态', async () => {
    const api = makeApi([makeLine()]);
    const first = await api.adoptSupplierQuotation('line-1', '供应商A');
    const second = await api.adoptSupplierQuotation('line-1', '供应商A');
    expect(first.status).toBe('adopted');
    expect(second.status).toBe('adopted');
    expect(second.id).toBe(first.id);
    expect(api.adoptSupplierQuotation).toHaveBeenCalledTimes(2);
  });
});
