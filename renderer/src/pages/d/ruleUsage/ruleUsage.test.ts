import { describe, expect, it, vi } from 'vitest';
import {
  RuleUsageError,
  RuleUsageErrorCode,
  createRuleUsageRepo,
  filterRules,
  formatAmountRange,
  toRuleUsageError,
  validateQuery,
  validateToggleInput,
  type HttpClient,
  type RuleUsageItem,
  type RuleUsageListResponse,
  type ToggleRuleResponse,
} from './ruleUsage.js';

function makeItem(overrides: Partial<RuleUsageItem> = {}): RuleUsageItem {
  return {
    id: 'r-1',
    name: '小额采购审核',
    minAmount: 0,
    maxAmount: 10000,
    auditLevel: 'L1',
    status: 'enabled',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0 })),
    post: vi.fn(async () => ({ id: 'r-1', status: 'disabled', updatedAt: '2024-01-02T00:00:00Z' })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateQuery', () => {
  it('正常路径：缺省参数归一化为空关键字 + all', () => {
    expect(validateQuery({})).toEqual({ keyword: '', status: 'all' });
    expect(validateQuery({ keyword: '  采购  ', status: 'enabled' })).toEqual({
      keyword: '采购',
      status: 'enabled',
    });
  });

  it('参数非法：非对象 / keyword 非字符串 / status 非法 / keyword 超长', () => {
    expect(() => validateQuery(null)).toThrowError(RuleUsageError);
    expect(() => validateQuery({ keyword: 123 })).toThrowError(/keyword 必须是字符串/);
    expect(() => validateQuery({ status: 'paused' })).toThrowError(/status 只能是/);
    expect(() => validateQuery({ keyword: 'x'.repeat(65) })).toThrowError(/长度不能超过 64/);
  });

  it('重复提交：相同入参多次校验结果稳定（幂等）', () => {
    const input = { keyword: '采购', status: 'disabled' };
    const a = validateQuery(input);
    const b = validateQuery(input);
    expect(a).toEqual(b);
  });
});

describe('validateToggleInput', () => {
  it('正常路径：合法 id 与状态', () => {
    expect(validateToggleInput({ id: ' r-1 ', nextStatus: 'enabled' })).toEqual({
      id: 'r-1',
      nextStatus: 'enabled',
    });
  });

  it('参数非法：空 id / 非法状态 / 非对象', () => {
    expect(() => validateToggleInput({ id: '', nextStatus: 'enabled' })).toThrowError(/id 不能为空/);
    expect(() => validateToggleInput({ id: 'r-1', nextStatus: 'on' })).toThrowError(
      /nextStatus 只能是/,
    );
    expect(() => validateToggleInput(undefined)).toThrowError(/切换参数必须是对象/);
  });

  it('重复提交：同一入参校验结果一致（幂等）', () => {
    const input = { id: 'r-2', nextStatus: 'disabled' };
    expect(validateToggleInput(input)).toEqual(validateToggleInput(input));
  });
});

describe('filterRules', () => {
  const items: RuleUsageItem[] = [
    makeItem({ id: 'r-1', name: '小额采购审核', auditLevel: 'L1', status: 'enabled' }),
    makeItem({ id: 'r-2', name: '大额采购审核', auditLevel: 'L3', status: 'disabled' }),
  ];

  it('正常路径：按关键字与状态过滤', () => {
    expect(filterRules(items, { keyword: '大额', status: 'all' })).toHaveLength(1);
    expect(filterRules(items, { keyword: '', status: 'enabled' })).toHaveLength(1);
    expect(filterRules(items, { keyword: 'l3', status: 'all' })[0]?.id).toBe('r-2');
  });

  it('参数非法：非法查询对象抛错', () => {
    expect(() => validateQuery({ status: 'bad' })).toThrowError(RuleUsageError);
  });

  it('重复提交：相同查询多次过滤结果一致（幂等）', () => {
    const q = { keyword: '采购', status: 'all' as const };
    expect(filterRules(items, q)).toEqual(filterRules(items, q));
  });
});

describe('formatAmountRange', () => {
  it('正常路径：有上限与无上限', () => {
    expect(formatAmountRange(0, 10000)).toBe('0.00 ~ 10,000.00 元');
    expect(formatAmountRange(50000, null)).toBe('≥ 50,000.00 元');
  });

  it('参数非法：非数字输入产生 NaN 文本而非崩溃', () => {
    expect(() => formatAmountRange(Number.NaN, null)).not.toThrow();
  });

  it('重复提交：相同入参输出稳定（幂等）', () => {
    expect(formatAmountRange(100, 200)).toBe(formatAmountRange(100, 200));
  });
});

describe('createRuleUsageRepo', () => {
  it('正常路径：list 与 toggle 调用真 API 路径', async () => {
    const listRes: RuleUsageListResponse = { items: [makeItem()], total: 1 };
    const toggleRes: ToggleRuleResponse = {
      id: 'r-1',
      status: 'disabled',
      updatedAt: '2024-01-02T00:00:00Z',
    } as unknown as ToggleRuleResponse;
    const get = vi.fn(async () => listRes);
    const post = vi.fn(async () => toggleRes);
    const repo = createRuleUsageRepo(makeHttp({ get, post } as unknown as Parameters<typeof makeHttp>[0]));

    const list = await repo.list({ keyword: '采购', status: 'enabled' });
    expect(list.total).toBe(1);
    expect(get).toHaveBeenCalledWith('/tnet/page/ruleUsage/rules', {
      keyword: '采购',
      status: 'enabled',
    });

    const toggled = await repo.toggle({ id: 'r-1', nextStatus: 'disabled' });
    expect(toggled.status).toBe('disabled');
    expect(post).toHaveBeenCalledWith('/tnet/page/ruleUsage/rules/r-1/toggle', {
      status: 'disabled',
    });
  });

  it('参数非法：响应格式非法抛 UNKNOWN 错误码', async () => {
    const repo = createRuleUsageRepo(
      makeHttp({ get: vi.fn(async () => ({ bad: true })) as unknown as HttpClient['get'] }),
    );
    await expect(repo.list({ keyword: '', status: 'all' })).rejects.toMatchObject({
      code: RuleUsageErrorCode.UNKNOWN,
    });
  });

  it('重复提交：相同 toggle 入参多次调用产生相同请求（幂等）', async () => {
    const post = vi.fn(async () => ({
      id: 'r-1',
      status: 'enabled',
      updatedAt: '2024-01-03T00:00:00Z',
    }));
    const repo = createRuleUsageRepo(makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]));
    const input = { id: 'r-1', nextStatus: 'enabled' as const };
    await repo.toggle(input);
    await repo.toggle(input);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[0]).toEqual(post.mock.calls[1]);
  });
});

describe('toRuleUsageError', () => {
  it('正常路径：透传已有 RuleUsageError', () => {
    const err = new RuleUsageError(RuleUsageErrorCode.INVALID_QUERY, 'bad');
    expect(toRuleUsageError(err)).toBe(err);
  });

  it('参数非法：普通 Error 映射为 NETWORK_ERROR', () => {
    expect(toRuleUsageError(new Error('boom')).code).toBe(RuleUsageErrorCode.NETWORK_ERROR);
  });

  it('重复提交：非 Error 值多次映射结果一致（幂等）', () => {
    expect(toRuleUsageError('x').code).toBe(toRuleUsageError('x').code);
  });
});
