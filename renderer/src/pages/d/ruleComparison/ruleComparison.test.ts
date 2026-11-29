import { describe, expect, it, vi } from 'vitest';
import {
  fetchRuleComparison,
  RuleComparisonError,
  RULE_COMPARISON_API_PATH,
  validateQuery,
  type ApiClient,
  type RuleComparisonItem,
} from './ruleComparison.js';

function makeItem(overrides: Partial<RuleComparisonItem> = {}): RuleComparisonItem {
  return {
    ruleId: 'R-001',
    ruleName: '超时阈值',
    scope: 'TNET',
    beforeValue: '30s',
    afterValue: '45s',
    changedAt: '2024-05-01T10:00:00Z',
    operator: 'alice',
    status: 'pending',
    ...overrides,
  };
}

function makeClient(payload: unknown): ApiClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as ApiClient;
}

describe('validateQuery', () => {
  it('正常路径：默认值填充', () => {
    const q = validateQuery({});
    expect(q).toEqual({ keyword: '', status: 'all', page: 1, pageSize: 20 });
  });

  it('参数非法：pageSize 越界抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ pageSize: 0 })).toThrowError(RuleComparisonError);
    try {
      validateQuery({ pageSize: 999 });
    } catch (err) {
      expect((err as RuleComparisonError).code).toBe('INVALID_QUERY');
    }
  });

  it('参数非法：status 不在枚举内', () => {
    expect(() => validateQuery({ status: 'unknown' as never })).toThrowError(/status 非法/);
  });
});

describe('fetchRuleComparison', () => {
  it('正常路径：调用真 API 路径并返回解析结果', async () => {
    const client = makeClient({ items: [makeItem()], total: 1 });
    const result = await fetchRuleComparison(client, { keyword: ' 超时 ', status: 'pending', page: 1 });
    expect(client.get).toHaveBeenCalledWith(RULE_COMPARISON_API_PATH, {
      keyword: '超时',
      status: 'pending',
      page: 1,
      pageSize: 20,
    });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].ruleId).toBe('R-001');
    expect(result.total).toBe(1);
  });

  it('参数非法：不发起请求直接抛错', async () => {
    const client = makeClient({ items: [], total: 0 });
    await expect(fetchRuleComparison(client, { page: -1 })).rejects.toMatchObject({
      code: 'INVALID_QUERY',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且请求参数相同', async () => {
    const client = makeClient({ items: [makeItem()], total: 1 });
    const query = { keyword: '超时', status: 'pending' as const, page: 1, pageSize: 20 };
    const first = await fetchRuleComparison(client, query);
    const second = await fetchRuleComparison(client, query);
    expect(second).toEqual(first);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0]).toEqual(calls[1]);
  });

  it('服务端响应非法：缺少 items 抛 SERVER_ERROR', async () => {
    const client = makeClient({ total: 0 });
    await expect(fetchRuleComparison(client, {})).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });
});
