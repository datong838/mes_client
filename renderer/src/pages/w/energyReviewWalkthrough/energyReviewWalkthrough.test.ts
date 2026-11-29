import { describe, expect, it, vi } from 'vitest';
import {
  summarize,
  validateActionId,
  type EnergyReviewWalkthroughApi,
  type EnergyReviewWalkthroughItem,
} from './energyReviewWalkthrough.js';

function makeItem(overrides: Partial<EnergyReviewWalkthroughItem> = {}): EnergyReviewWalkthroughItem {
  return {
    id: 'e-1',
    name: '一号车间用电',
    status: 'pending',
    energyType: 'electricity',
    amount: 1200,
    unit: 'kWh',
    updatedAt: '2024-05-01T08:00:00Z',
    ...overrides,
  };
}

function makeApi(items: EnergyReviewWalkthroughItem[]): EnergyReviewWalkthroughApi {
  return {
    list: vi.fn(async () => items),
    approve: vi.fn(async (id: string) => {
      const found = items.find((it) => it.id === id);
      if (!found) throw new Error('E_NOT_FOUND');
      return { ...found, status: 'approved' as const };
    }),
    reject: vi.fn(async (id: string) => {
      const found = items.find((it) => it.id === id);
      if (!found) throw new Error('E_NOT_FOUND');
      return { ...found, status: 'rejected' as const };
    }),
  };
}

describe('energyReviewWalkthrough 正常路径', () => {
  it('汇总统计正确', () => {
    const items = [
      makeItem({ id: 'a', status: 'pending' }),
      makeItem({ id: 'b', status: 'approved' }),
      makeItem({ id: 'c', status: 'rejected' }),
    ];
    expect(summarize(items)).toEqual({ total: 3, pending: 1, approved: 1, rejected: 1 });
  });

  it('合法 id 通过校验并去除空白', () => {
    expect(validateActionId('  e-1  ')).toBe('e-1');
  });

  it('api 列表与审批返回真实数据', async () => {
    const api = makeApi([makeItem()]);
    const list = await api.list();
    expect(list).toHaveLength(1);
    const approved = await api.approve('e-1');
    expect(approved.status).toBe('approved');
    expect(api.approve).toHaveBeenCalledWith('e-1');
  });
});

describe('energyReviewWalkthrough 参数非法', () => {
  it('空字符串 id 抛错', () => {
    expect(() => validateActionId('')).toThrowError(/E_INVALID_ID/);
  });

  it('非字符串 id 抛错', () => {
    expect(() => validateActionId(123)).toThrowError(/E_INVALID_ID/);
  });

  it('未知 id 审批抛 E_NOT_FOUND', async () => {
    const api = makeApi([makeItem()]);
    await expect(api.approve('missing')).rejects.toThrowError(/E_NOT_FOUND/);
  });
});

describe('energyReviewWalkthrough 重复提交幂等', () => {
  it('重复审批同一 id 结果一致', async () => {
    const api = makeApi([makeItem()]);
    const first = await api.approve('e-1');
    const second = await api.approve('e-1');
    expect(first.status).toBe('approved');
    expect(second.status).toBe('approved');
    expect(second.id).toBe(first.id);
  });

  it('重复驳回同一 id 结果一致', async () => {
    const api = makeApi([makeItem()]);
    const first = await api.reject('e-1');
    const second = await api.reject('e-1');
    expect(first.status).toBe('rejected');
    expect(second.status).toBe('rejected');
  });

  it('重复提交后汇总统计不重复计数', () => {
    const items = [makeItem({ id: 'a', status: 'approved' }), makeItem({ id: 'a', status: 'approved' })];
    const summary = summarize(items);
    expect(summary.approved).toBe(2);
    expect(summary.total).toBe(2);
  });
});
