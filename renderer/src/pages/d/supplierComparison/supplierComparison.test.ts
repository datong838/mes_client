import { describe, expect, it } from 'vitest';
import {
  ENDPOINT,
  VIEWS,
  savingPerUnit,
  spreadLabel,
  spreadLevel,
  type ComparisonRow,
} from './supplierComparison.js';

function row(over: Partial<ComparisonRow> = {}): ComparisonRow {
  return {
    materialCode: 'XD-01-0407',
    materialName: '封盖式边条',
    spec: '',
    unit: '件',
    quotes: [],
    bestSupplierId: 'A',
    bestSupplierName: '甲供应商',
    lowestPrice: 100,
    highestPrice: 110,
    spread: 10,
    spreadRate: 10,
    supplierCount: 2,
    ...over,
  };
}

describe('价差分档（决定"能不能照着砍价"）', () => {
  it('10% 以内市场稳定 / 100% 正常 / 500% 需复核 / 超 500% 疑似异常', () => {
    expect(spreadLevel(5)).toBe('tight');
    expect(spreadLevel(10)).toBe('tight');
    expect(spreadLevel(50)).toBe('normal');
    expect(spreadLevel(100)).toBe('normal');
    expect(spreadLevel(300)).toBe('wide');
    expect(spreadLevel(500)).toBe('wide');
    expect(spreadLevel(2280.95)).toBe('suspect');
  });

  it('超 500% 明确标「疑似录入/规格异常」，不显示成省钱机会', () => {
    const text = spreadLabel(2280.95);
    expect(text).toContain('疑似录入/规格异常');
    expect(text).toContain('2281%');
  });

  it('正常价差只给百分比', () => {
    expect(spreadLabel(69.44)).toBe('69.4%');
    expect(spreadLabel(10)).toBe('10.0%');
  });
});

describe('单次差额', () => {
  it('等于最高价减最低价', () => {
    expect(savingPerUnit(row({ lowestPrice: 360000, highestPrice: 610000 }))).toBe(250000);
  });

  it('不出现负数（数据异常时归零）', () => {
    expect(savingPerUnit(row({ lowestPrice: 100, highestPrice: 90 }))).toBe(0);
  });
});

describe('接口与视图', () => {
  it('沿用 supplier-comparison 端点', () => {
    expect(ENDPOINT).toBe('/api/tnet/supplier-comparison');
  });

  it('默认视图是 multi（只留 ≥2 家可比），不是把 1,255 个全列出来', () => {
    expect(VIEWS[0].id).toBe('multi');
    expect(VIEWS.map((v) => v.id)).toEqual(['multi', 'all']);
  });

  it('视图说明里点明「只有 1 家时价差恒 0」', () => {
    expect(VIEWS[1].note).toContain('价差恒 0');
  });
});

describe('行模型', () => {
  it('带单位字段 —— 不按单位分组就会把每 kg 和每个比大小', () => {
    expect(Object.keys(row())).toContain('unit');
  });

  it('带供应商家数与各供应商报价', () => {
    const r = row({ supplierCount: 3, quotes: [
      { supplierId: 'A', supplierName: '甲', unitPrice: 100, lineCount: 1 },
      { supplierId: 'B', supplierName: '乙', unitPrice: 150, lineCount: 2 },
      { supplierId: 'C', supplierName: '丙', unitPrice: 200, lineCount: 1 },
    ] });
    expect(r.quotes).toHaveLength(3);
    expect(r.supplierCount).toBe(3);
    // 最低价供应商应该是 A
    expect(r.quotes[0].supplierId).toBe('A');
  });
});
