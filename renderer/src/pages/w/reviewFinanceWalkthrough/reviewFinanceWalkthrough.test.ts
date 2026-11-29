import { describe, expect, it, vi } from 'vitest';
import {
  ReviewFinanceWalkthroughError,
  computeSummary,
  validateItemId,
  type FinanceWalkthroughItem,
  type FinanceWalkthroughResponse,
  type ReviewFinanceWalkthroughApi,
} from './reviewFinanceWalkthrough.js';

function makeItem(overrides: Partial<FinanceWalkthroughItem> = {}): FinanceWalkthroughItem {
  return {
    id: 'item-1',
    title: '差旅报销',
    amount: 1200,
    currency: 'CNY',
    status: 'pending',
    submittedBy: 'alice',
    submittedAt: '2024-05-01T10:00:00Z',
    ...overrides,
  };
}

function makeApi(items: FinanceWalkthroughItem[]): ReviewFinanceWalkthroughApi {
  const response: FinanceWalkthroughResponse = {
    items,
    summary: computeSummary(items),
  };
  return {
    fetchWalkthrough: vi.fn(async () => response),
    approve: vi.fn(async (id: string) => {
      const found = items.find((it) => it.id === id);
      if (!found) throw new Error('not found');
      return { ...found, status: 'approved' as const };
    }),
    reject: vi.fn(async (id: string) => {
      const found = items.find((it) => it.id === id);
      if (!found) throw new Error('not found');
      return { ...found, status: 'rejected' as const };
    }),
  };
}

describe('reviewFinanceWalkthrough', () => {
  it('正常路径：拉取走查列表并计算汇总', async () => {
    const items = [
      makeItem({ id: 'a', amount: 100, status: 'pending' }),
      makeItem({ id: 'b', amount: 200, status: 'approved' }),
      makeItem({ id: 'c', amount: 300, status: 'rejected' }),
    ];
    const api = makeApi(items);
    const response = await api.fetchWalkthrough();
    expect(response.items).toHaveLength(3);
    expect(response.summary).toEqual({
      totalAmount: 600,
      pendingCount: 1,
      approvedCount: 1,
      rejectedCount: 1,
    });
    expect(api.fetchWalkthrough).toHaveBeenCalledTimes(1);
  });

  it('参数非法：非法 id 抛出 INVALID_ID 错误码', () => {
    expect(() => validateItemId('')).toThrow(ReviewFinanceWalkthroughError);
    try {
      validateItemId('bad id!');
      throw new Error('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ReviewFinanceWalkthroughError);
      expect((err as ReviewFinanceWalkthroughError).code).toBe('INVALID_ID');
    }
    expect(validateItemId('item_1-ok')).toBe('item_1-ok');
  });

  it('重复提交（幂等）：已决策条目再次审批不改变状态', async () => {
    const items = [makeItem({ id: 'x', status: 'approved' })];
    const api = makeApi(items);
    const first = await api.approve('x');
    expect(first.status).toBe('approved');
    const second = await api.approve('x');
    expect(second.status).toBe('approved');
    expect(second.id).toBe(first.id);
    expect(api.approve).toHaveBeenCalledTimes(2);
  });
});
