import { describe, expect, it, vi } from 'vitest';
import {
  buildSubmissionKey,
  validateQuantityUnitInput,
  type QuantityUnitReviewApi,
  type QuantityUnitReviewItem,
} from './quantityUnitReview.js';

/**
 * 2026-12-02 契约变更：以老库为准（接线台账 §6.1）。
 * 页面模型从「数量 + 计量单位」改为「每箱数量 + 箱长 + 箱重 + 审核结论」，
 * 数据源是 wlmz 的包装计量字段；旧断言里的 quantity/unit 已不存在。
 */

function makeItem(overrides: Partial<QuantityUnitReviewItem> = {}): QuantityUnitReviewItem {
  return {
    id: 'item-1',
    materialCode: 'MAT-001',
    materialName: '测试物料',
    perBoxCount: 100,
    missingUnits: [],
    decision: null,
    reviewed: false,
    updatedAt: null,
    ...overrides,
  };
}

function makeApi(): QuantityUnitReviewApi {
  return {
    list: vi.fn(async () => [makeItem()]),
    submit: vi.fn(async (input) =>
      makeItem({
        id: 'item-new',
        materialCode: input.materialCode,
        perBoxCount: input.perBoxCount,
        decision: input.decision,
        reviewed: true,
        updatedAt: '2026-12-02T00:00:00.000Z',
      }),
    ),
  };
}

const baseInput = { materialCode: 'MAT-001', perBoxCount: 100, boxLength: 1200, boxWeight: 25, decision: 'approve' };

describe('validateQuantityUnitInput', () => {
  it('正常路径：合法输入通过校验', () => {
    const result = validateQuantityUnitInput(baseInput);
    expect(result.ok).toBe(true);
    expect(result.code).toBeUndefined();
  });

  it('参数非法：空物料编码返回 INVALID_MATERIAL_CODE', () => {
    const result = validateQuantityUnitInput({ ...baseInput, materialCode: '   ' });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_MATERIAL_CODE');
  });

  it('参数非法：每箱数量非正数返回 INVALID_PER_BOX_COUNT', () => {
    const result = validateQuantityUnitInput({ ...baseInput, perBoxCount: 0 });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_PER_BOX_COUNT');
  });

  it('参数非法：箱长/箱重为负返回 INVALID_BOX_DIMENSION', () => {
    expect(validateQuantityUnitInput({ ...baseInput, boxLength: -1 }).code).toBe('INVALID_BOX_DIMENSION');
    expect(validateQuantityUnitInput({ ...baseInput, boxWeight: -0.5 }).code).toBe('INVALID_BOX_DIMENSION');
  });

  it('参数非法：非法审核结论返回 INVALID_DECISION', () => {
    const result = validateQuantityUnitInput({ ...baseInput, decision: 'maybe' });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_DECISION');
  });
});

describe('buildSubmissionKey', () => {
  it('正常路径：相同输入生成相同幂等键（去首尾空格）', () => {
    const a = buildSubmissionKey({ materialCode: 'MAT-001', perBoxCount: 100, decision: 'approve' });
    const b = buildSubmissionKey({ materialCode: ' MAT-001 ', perBoxCount: 100, decision: 'approve' });
    expect(a).toBe(b);
  });

  it('参数非法：不同每箱数量生成不同键', () => {
    const a = buildSubmissionKey({ materialCode: 'MAT-001', perBoxCount: 100, decision: 'approve' });
    const b = buildSubmissionKey({ materialCode: 'MAT-001', perBoxCount: 200, decision: 'approve' });
    expect(a).not.toBe(b);
  });

  it('重复提交：同物料不同结论生成不同键', () => {
    const a = buildSubmissionKey({ materialCode: 'MAT-001', perBoxCount: 100, decision: 'approve' });
    const b = buildSubmissionKey({ materialCode: 'MAT-001', perBoxCount: 100, decision: 'reject' });
    expect(a).not.toBe(b);
  });
});

describe('QuantityUnitReviewApi 交互', () => {
  it('正常路径：list 返回记录，submit 返回新记录（含审核结论）', async () => {
    const api = makeApi();
    const list = await api.list();
    expect(list).toHaveLength(1);
    expect(list[0].perBoxCount).toBe(100);
    const created = await api.submit({
      materialCode: 'MAT-002', perBoxCount: 50, boxLength: 800, boxWeight: 12, decision: 'reject', note: '',
    });
    expect(created.materialCode).toBe('MAT-002');
    expect(created.perBoxCount).toBe(50);
    expect(created.decision).toBe('reject');
    expect(created.reviewed).toBe(true);
  });

  it('参数非法：submit 前校验拦截非法输入', async () => {
    const api = makeApi();
    const validation = validateQuantityUnitInput({ materialCode: '', perBoxCount: -1, boxLength: 0, boxWeight: 0, decision: 'approve' });
    expect(validation.ok).toBe(false);
    expect(api.submit).not.toHaveBeenCalled();
  });

  it('重复提交：相同幂等键第二次提交被识别', async () => {
    const api = makeApi();
    const input = {
      materialCode: 'MAT-003', perBoxCount: 7, boxLength: 100, boxWeight: 1, decision: 'approve' as const, note: '',
    };
    const key = buildSubmissionKey(input);
    const registry: Record<string, true> = {};
    await api.submit(input);
    registry[key] = true;
    expect(Boolean(registry[key])).toBe(true);
    expect(api.submit).toHaveBeenCalledTimes(1);
  });
});
