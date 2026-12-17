import { describe, expect, it } from 'vitest';
import {
  ENDPOINT,
  LINES_ENDPOINT,
  ShippingLedgerPage,
  VIEWS,
  monthLabel,
  pcs,
  perPiece,
  tons,
  viewNote,
} from './shipping.js';

describe('发货台账 · 数量与重量', () => {
  it('支数取整并带千分位', () => {
    expect(pcs(19983731)).toBe('19,983,731');
    expect(pcs(0)).toBe('0');
  });

  it('重量按吨保留 2 位', () => {
    expect(tons(5734151.39)).toBe('5,734.15');
    expect(tons(0)).toBe('0.00');
  });

  it('单支重量保留 3 位 —— 0.001kg 也要看得见', () => {
    expect(perPiece(894, 6000)).toBe('0.149');
    expect(perPiece(22.05, 1225)).toBe('0.018');
  });

  it('单支重量在数量为 0 时返回 —，不产生 Infinity', () => {
    expect(perPiece(100, 0)).toBe('—');
    expect(perPiece(Number.NaN, 10)).toBe('—');
  });

  it('非数字不产生 NaN 文本', () => {
    expect(pcs(Number.NaN)).toBe('—');
    expect(tons(Number.POSITIVE_INFINITY)).toBe('—');
  });
});

describe('发货台账 · 月份标签', () => {
  it('yyyy-MM 原样返回', () => {
    expect(monthLabel('2026-11')).toBe('2026-11');
  });

  it('空值显示 —，非法值原样带出', () => {
    expect(monthLabel('')).toBe('—');
    expect(monthLabel('202611')).toBe('202611');
  });
});

describe('发货台账 · 视图与端点', () => {
  it('四个视图与后端 view 取值对齐', () => {
    expect(VIEWS.map((v) => v.id)).toEqual(['all', 'return', 'noOrder', 'batchMissing']);
  });

  it('视图说明里不出现「通知单 / 确认出库」这类做不出来的说法', () => {
    // P10/F33：note 数字改为 viewNote(summary) 现算，静态 VIEWS 不再含业务数字。
    const joined = VIEWS.map((v) => viewNote(v.id, null)).join(' ');
    expect(joined).not.toContain('通知单');
    expect(joined).not.toContain('确认出库');
    // 现算版：null summary 不回落写死业务数字（「数字+量词」禁现；thbs=1 是字段值说明，不算）
    expect(joined).not.toMatch(/[0-9][0-9,，]*\s*(张|单|行|家|条)/);
  });

  it('台账与明细走两个端点', () => {
    expect(ENDPOINT).toBe('/api/tnet/page/shipping');
    expect(LINES_ENDPOINT).toBe('/api/tnet/page/shipping/lines');
  });

  it('页面组件已导出', () => {
    expect(typeof ShippingLedgerPage).toBe('function');
  });
});
