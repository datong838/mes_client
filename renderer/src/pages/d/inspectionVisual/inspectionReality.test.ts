// F15 真数契约测试（2026-12-12）
// 页面数值只从 GET page/inspection-samples-reality 搬运；loading/error 时不冒充真值，
// 也不在失败时用 0 兜底把"读取失败"伪装成"确实没有"。
import { describe, expect, it } from 'vitest';
import { describeInspectionReality, type InspectionReality } from './useInspectionReality';

const base: InspectionReality = {
  loading: false, error: '', collections: 0, requirements: 0, observations: 0,
  attempts: 0, characteristics: 1, inspections: 1, inspectionResults: 0,
  inspectionsReal: 0, receipts: 4610, lots: 6413,
};

describe('F15 检验真数口径', () => {
  it('loading 时只说核对中，不把 0 当结论', () => {
    expect(describeInspectionReality({...base, loading: true})).toBe('正在核对现有检验记录…');
  });

  it('读取失败如实报失败，不静默兜底 0', () => {
    const text = describeInspectionReality({...base, error: 'HTTP 500'});
    expect(text).toContain('读取失败');
    expect(text).toContain('HTTP 500');
  });

  it('真数按端点字段逐项上屏，LEGACY 锚点单列不冒充真实检验单', () => {
    const text = describeInspectionReality(base);
    expect(text).toContain('检验单 0 张');
    expect(text).toContain('1 条历史迁移记录');
    expect(text).toContain('检验结果 0');
    expect(text).toContain('原值观察 0');
    expect(text).toContain('测量尝试 0');
    expect(text).toContain('4,610');
    expect(text).toContain('6,413');
  });
});
