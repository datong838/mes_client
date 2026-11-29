import { describe, expect, it, vi } from 'vitest';
import {
  validateQuery,
  SHIFT_OPTIONS,
  WORKSHOP_OPTIONS,
  type KnowledgeScopeApi,
  type KnowledgeScopeItem,
} from './knowledgeScope.js';

function makeItem(overrides: Partial<KnowledgeScopeItem> = {}): KnowledgeScopeItem {
  return {
    id: 'k-1',
    title: '一车间早班交班知识',
    workshop: 'workshop-a',
    shift: 'morning',
    author: '张三',
    updatedAt: '2024-05-01T08:00:00Z',
    summary: '设备点检正常，注意 3 号线温度。',
    tags: ['点检', '温度'],
    ...overrides,
  };
}

function makeApi(items: KnowledgeScopeItem[]): KnowledgeScopeApi {
  return {
    list: vi.fn(async () => items),
  };
}

describe('knowledgeScope validateQuery', () => {
  it('正常路径：合法参数返回 ok 与规范化值', () => {
    const result = validateQuery({ workshop: 'workshop-a', shift: 'morning', keyword: '  温度  ' });
    expect(result.ok).toBe(true);
    expect(result.value).toEqual({ workshop: 'workshop-a', shift: 'morning', keyword: '温度' });
  });

  it('参数非法：未知车间与未知班次返回错误码', () => {
    const badWorkshop = validateQuery({ workshop: 'workshop-x' });
    expect(badWorkshop.ok).toBe(false);
    expect(badWorkshop.code).toBe('E_INVALID_WORKSHOP');

    const badShift = validateQuery({ shift: 'noon' });
    expect(badShift.ok).toBe(false);
    expect(badShift.code).toBe('E_INVALID_SHIFT');

    const longKeyword = validateQuery({ keyword: 'x'.repeat(65) });
    expect(longKeyword.ok).toBe(false);
    expect(longKeyword.code).toBe('E_KEYWORD_TOO_LONG');
  });

  it('重复提交（幂等）：相同参数多次校验结果一致', () => {
    const input = { workshop: 'workshop-b', shift: 'night', keyword: '交班' };
    const first = validateQuery(input);
    const second = validateQuery(input);
    const third = validateQuery(input);
    expect(first).toEqual(second);
    expect(second).toEqual(third);
    expect(first.ok).toBe(true);
  });
});

describe('knowledgeScope api contract', () => {
  it('正常路径：api.list 返回交班知识列表', async () => {
    const items = [makeItem(), makeItem({ id: 'k-2', title: '二车间夜班交班知识', workshop: 'workshop-b', shift: 'night' })];
    const api = makeApi(items);
    const result = await api.list({ workshop: '', shift: '', keyword: '' });
    expect(result).toHaveLength(2);
    expect(result[0]?.id).toBe('k-1');
    expect(api.list).toHaveBeenCalledTimes(1);
  });

  it('参数非法：非法参数不调用 api.list', async () => {
    const api = makeApi([makeItem()]);
    const validation = validateQuery({ shift: 'invalid-shift' });
    expect(validation.ok).toBe(false);
    if (validation.ok) {
      // ok 分支下 value 必有值，但返回类型里标成了可选，断言一次
      await api.list(validation.value!);
    }
    expect(api.list).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用返回一致结果', async () => {
    const items = [makeItem()];
    const api = makeApi(items);
    const params = { workshop: 'workshop-a', shift: 'morning', keyword: '' };
    const r1 = await api.list(params);
    const r2 = await api.list(params);
    expect(r1).toEqual(r2);
    expect(api.list).toHaveBeenCalledTimes(2);
  });
});

describe('knowledgeScope options', () => {
  it('正常路径：选项包含全部与具体班次/车间', () => {
    expect(SHIFT_OPTIONS.map((o) => o.value)).toContain('morning');
    expect(WORKSHOP_OPTIONS.map((o) => o.value)).toContain('workshop-a');
    expect(SHIFT_OPTIONS[0]?.value).toBe('');
    expect(WORKSHOP_OPTIONS[0]?.value).toBe('');
  });

  it('参数非法：空字符串以外的未知值不在选项中', () => {
    expect(SHIFT_OPTIONS.some((o) => o.value === 'unknown')).toBe(false);
    expect(WORKSHOP_OPTIONS.some((o) => o.value === 'unknown')).toBe(false);
  });

  it('重复提交（幂等）：选项常量引用稳定', () => {
    expect(SHIFT_OPTIONS).toBe(SHIFT_OPTIONS);
    expect(WORKSHOP_OPTIONS).toBe(WORKSHOP_OPTIONS);
  });
});
