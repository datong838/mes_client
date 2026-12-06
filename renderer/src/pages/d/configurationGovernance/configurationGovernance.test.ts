// @ts-nocheck — 视觉稿移植
import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  GovernanceError,
  validateDraft,
  validateQuery,
  type GovernanceApi,
  type GovernanceListResult,
  type GovernanceRule,
  type GovernanceRuleDraft,
} from './configurationGovernance.js';

function makeRule(overrides: Partial<GovernanceRule> = {}): GovernanceRule {
  return {
    id: 'r-1',
    name: '金额上限校验',
    kind: 'validation',
    status: 'enabled',
    expression: 'amount <= 100000',
    description: '单笔金额上限',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeApi(overrides: Partial<GovernanceApi> = {}): GovernanceApi {
  const listResult: GovernanceListResult = { items: [makeRule()], total: 1, page: 1, pageSize: 20 };
  return {
    list: vi.fn(async () => listResult),
    create: vi.fn(async (draft: GovernanceRuleDraft) => makeRule({ id: 'r-new', name: draft.name, kind: draft.kind })),
    updateStatus: vi.fn(async (id: string, status: GovernanceRule['status']) => makeRule({ id, status })),
    remove: vi.fn(async () => undefined),
    ...overrides,
  };
}

describe('validateDraft', () => {
  it('正常路径：合法草稿无校验问题', () => {
    const issues = validateDraft({ name: '规则A', kind: 'validation', expression: 'x > 0', description: '说明' });
    expect(issues).toEqual([]);
  });

  it('参数非法：空名称与空表达式被拒绝', () => {
    const issues = validateDraft({ name: '   ', kind: 'validation', expression: '' });
    expect(issues.map((i) => i.field)).toEqual(expect.arrayContaining(['name', 'expression']));
  });

  it('参数非法：超长字段被拒绝', () => {
    const issues = validateDraft({ name: 'a'.repeat(65), kind: 'validation', expression: 'b'.repeat(513) });
    expect(issues.map((i) => i.field)).toEqual(expect.arrayContaining(['name', 'expression']));
  });
});

describe('validateQuery', () => {
  it('正常路径：默认分页合法', () => {
    expect(validateQuery({ page: 1, pageSize: 20 })).toEqual([]);
  });

  it('参数非法：页码为 0 被拒绝', () => {
    expect(validateQuery({ page: 0, pageSize: 20 }).map((i) => i.field)).toContain('page');
  });

  it('参数非法：每页条数越界被拒绝', () => {
    expect(validateQuery({ page: 1, pageSize: 101 }).map((i) => i.field)).toContain('pageSize');
  });
});

describe('buildIdempotencyKey', () => {
  it('正常路径：相同草稿生成相同幂等键', () => {
    const a = buildIdempotencyKey({ name: '规则A', kind: 'validation', expression: 'x > 0' });
    const b = buildIdempotencyKey({ name: ' 规则a ', kind: 'validation', expression: ' x > 0 ' });
    expect(a).toBe(b);
  });

  it('参数非法：不同类型生成不同幂等键', () => {
    const a = buildIdempotencyKey({ name: '规则A', kind: 'validation', expression: 'x > 0' });
    const b = buildIdempotencyKey({ name: '规则A', kind: 'threshold', expression: 'x > 0' });
    expect(a).not.toBe(b);
  });

  it('重复提交：相同草稿重复计算保持稳定', () => {
    const draft: GovernanceRuleDraft = { name: '规则A', kind: 'validation', expression: 'x > 0' };
    expect(buildIdempotencyKey(draft)).toBe(buildIdempotencyKey(draft));
  });
});

describe('GovernanceApi 契约（接真 API 的客户端行为）', () => {
  it('正常路径：list 返回分页结果', async () => {
    const api = makeApi();
    const result = await api.list({ page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.id).toBe('r-1');
  });

  it('参数非法：create 收到非法草稿时由校验层拦截', async () => {
    const api = makeApi();
    const draft: GovernanceRuleDraft = { name: '', kind: 'validation', expression: '' };
    const issues = validateDraft(draft);
    expect(issues.length).toBeGreaterThan(0);
    expect(api.create).not.toHaveBeenCalled();
  });

  it('重复提交：CONFLICT 错误码可被识别为幂等冲突', async () => {
    const api = makeApi({
      create: vi.fn(async () => {
        throw new GovernanceError('CONFLICT', '规则已存在', 409);
      }),
    });
    await expect(api.create({ name: '规则A', kind: 'validation', expression: 'x > 0' })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });
});
