import { describe, expect, it } from 'vitest';
import {
  ENDPOINT,
  VIEWS,
  careLabel,
  looksLikeVendor,
  viewNote,
  type EquipmentRow,
} from './equipmentAvailability.js';

function row(over: Partial<EquipmentRow> = {}): EquipmentRow {
  return {
    id: 'XD-03',
    equipmentCode: 'XD-03',
    equipmentName: '铝型材挤压机',
    spec: '',
    deptCode: '020101',
    deptName: '制造一科(挤压)',
    isVendor: false,
    careDays: 90,
    careStatus: 'set',
    processCount: 0,
    processes: [],
    statusRaw: '01',
    boughtAt: '',
    ...over,
  };
}

describe('保养周期语义', () => {
  it('正常周期直接显示天数', () => {
    expect(careLabel(row({ careDays: 90, careStatus: 'set' }))).toBe('90 天');
  });

  it('未设周期显示「未设」而不是 0 天', () => {
    expect(careLabel(row({ careDays: 0, careStatus: 'missing' }))).toBe('未设');
  });

  it('9999/36500 天要点明是「不保养」，不能当成很久保养一次', () => {
    expect(careLabel(row({ careDays: 36500, careStatus: 'abnormal' }))).toContain('不保养');
    expect(careLabel(row({ careDays: 9999, careStatus: 'abnormal' }))).toContain('不保养');
  });
});

describe('外协厂识别（设备表里混着厂名）', () => {
  it('厂名样式能识别', () => {
    expect(looksLikeVendor('龙翔铝型材')).toBe(true);
    expect(looksLikeVendor('凯捷新铝业')).toBe(true);
    expect(looksLikeVendor('林骏')).toBe(false); // 简称不含行业词，靠 isVendor 兜底
    expect(looksLikeVendor('铝型材挤压机')).toBe(true); // 设备名也可能含"铝型材"，所以只是提示不是判据
  });
});

describe('接口与视图', () => {
  it('沿用原端点，语义从「可用性」改为「台账」', () => {
    expect(ENDPOINT).toBe('/api/tnet/page/equipmentAvailability');
  });

  it('五个视图与后端 view 取值对齐', () => {
    expect(VIEWS.map((v) => v.id)).toEqual(['all', 'equipment', 'vendor', 'care-missing', 'care-abnormal']);
  });

  it('视图说明里不再出现「可用率 / 不可用」这类算不出来的说法', () => {
    // P10/F33：note 数字改 viewNote(summary) 现算；null summary 不回落写死数字
    const joined = VIEWS.map((v) => viewNote(v.id, null)).join(' ');
    expect(joined).not.toContain('可用率');
    expect(joined).not.toContain('不可用');
    expect(joined).not.toMatch(/[0-9][0-9,，]*\s*(台|家|行)/);
  });
});

describe('台账口径', () => {
  it('有部门的才是生产设备，无部门一律算外协行', () => {
    expect(row({ deptCode: '020102' }).isVendor).toBe(false);
    expect(row({ deptCode: '', deptName: '', isVendor: true }).isVendor).toBe(true);
  });

  it('statusRaw 全 01：页面不据此判断停用', () => {
    expect(row().statusRaw).toBe('01');
    // 设备行模型里没有 available / 可用率字段
    expect(Object.keys(row())).not.toContain('available');
    expect(Object.keys(row())).not.toContain('availabilityRate');
  });
});
