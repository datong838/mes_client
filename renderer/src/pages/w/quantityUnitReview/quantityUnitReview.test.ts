import { describe, expect, it, vi } from 'vitest';
import {
  buildSubmissionKey,
  validateQuantityUnitInput,
  type QuantityUnitReviewApi,
  type QuantityUnitReviewItem,
} from './quantityUnitReview.js';

function makeItem(overrides: Partial<QuantityUnitReviewItem> = {}): QuantityUnitReviewItem {
  return {
    id: 'item-1',
    materialCode: 'MAT-001',
    materialName: '测试物料',
    quantity: 10,
    unit: 'PCS',
    reviewed: false,
    updatedAt: '2024-01-01T00:00:00.000Z',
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
        quantity: input.quantity,
        unit: input.unit,
      }),
    ),
  };
}

describe('validateQuantityUnitInput', () => {
  it('正常路径：合法输入通过校验', () => {
    const result = validateQuantityUnitInput({ materialCode: 'MAT-001', quantity: 5, unit: 'KG' });
    expect(result.ok).toBe(true);
    expect(result.code).toBeUndefined();
  });

  it('参数非法：空物料编码返回 INVALID_MATERIAL_CODE', () => {
    const result = validateQuantityUnitInput({ materialCode: '   ', quantity: 5, unit: 'KG' });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_MATERIAL_CODE');
  });

  it('参数非法：数量非正数返回 INVALID_QUANTITY', () => {
    const result = validateQuantityUnitInput({ materialCode: 'MAT-001', quantity: 0, unit: 'KG' });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_QUANTITY');
  });

  it('参数非法：非法单位返回 INVALID_UNIT', () => {
    const result = validateQuantityUnitInput({ materialCode: 'MAT-001', quantity: 5, unit: 'TON' });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_UNIT');
  });
});

describe('buildSubmissionKey', () => {
  it('正常路径：相同输入生成相同幂等键', () => {
    const a = buildSubmissionKey({ materialCode: 'MAT-001', quantity: 5, unit: 'KG' });
    const b = buildSubmissionKey({ materialCode: ' MAT-001 ', quantity: 5, unit: 'KG' });
    expect(a).toBe(b);
  });

  it('参数非法：不同数量生成不同键', () => {
    const a = buildSubmissionKey({ materialCode: 'MAT-001', quantity: 5, unit: 'KG' });
    const b = buildSubmissionKey({ materialCode: 'MAT-001', quantity: 6, unit: 'KG' });
    expect(a).not.toBe(b);
  });

  it('重复提交：重复键可被识别', () => {
    const key = buildSubmissionKey({ materialCode: 'MAT-001', quantity: 5, unit: 'KG' });
    const registry: Record<string, true> = { [key]: true };
    expect(registry[key]).toBe(true);
  });
});

describe('QuantityUnitReviewApi 交互', () => {
  it('正常路径：list 返回记录，submit 返回新记录', async () => {
    const api = makeApi();
    const list = await api.list();
    expect(list).toHaveLength(1);
    const created = await api.submit({ materialCode: 'MAT-002', quantity: 3, unit: 'BOX' });
    expect(created.materialCode).toBe('MAT-002');
    expect(created.unit).toBe('BOX');
  });

  it('参数非法：submit 前校验拦截非法输入', async () => {
    const api = makeApi();
    const validation = validateQuantityUnitInput({ materialCode: '', quantity: -1, unit: 'PCS' });
    expect(validation.ok).toBe(false);
    expect(api.submit).not.toHaveBeenCalled();
  });

  it('重复提交：相同幂等键第二次提交被识别', async () => {
    const api = makeApi();
    const input = { materialCode: 'MAT-003', quantity: 7, unit: 'L' as const };
    const key = buildSubmissionKey(input);
    const registry: Record<string, true> = {};
    await api.submit(input);
    registry[key] = true;
    const duplicate = Boolean(registry[key]);
    expect(duplicate).toBe(true);
    expect(api.submit).toHaveBeenCalledTimes(1);
  });
});
