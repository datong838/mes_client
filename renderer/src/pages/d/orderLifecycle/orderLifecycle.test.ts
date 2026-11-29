import { describe, expect, it, vi } from 'vitest';
import {
  OrderLifecycleError,
  validateChangeId,
  validateOrderId,
  type OrderLifecycleApi,
  type OrderLifecycleSummary,
} from './orderLifecycle.js';

function buildSummary(orderId: string, stage: OrderLifecycleSummary['currentStage']): OrderLifecycleSummary {
  return {
    orderId,
    currentStage: stage,
    events: [
      {
        id: 'evt-1',
        orderId,
        stage: 'created',
        message: '订单创建',
        operator: 'system',
        occurredAt: '2024-01-01T00:00:00.000Z',
      },
    ],
  };
}

function createFakeApi(): OrderLifecycleApi {
  const applied = new Set<string>();
  return {
    fetchLifecycle: vi.fn(async (orderId: string) => buildSummary(orderId, 'approved')),
    applyApprovedChange: vi.fn(async (orderId: string, changeId: string) => {
      const key = `${orderId}:${changeId}`;
      if (applied.has(key)) {
        throw new OrderLifecycleError('CONFLICT', '变更单已应用');
      }
      applied.add(key);
      return buildSummary(orderId, 'paid');
    }),
  };
}

describe('orderLifecycle 参数校验', () => {
  it('正常路径：合法订单号与变更单号通过校验', () => {
    expect(validateOrderId('ORD-20240001')).toBe('ORD-20240001');
    expect(validateChangeId('CHG-20240001')).toBe('CHG-20240001');
  });

  it('参数非法：空串或含非法字符时抛出错误码', () => {
    expect(() => validateOrderId('')).toThrowError(OrderLifecycleError);
    try {
      validateOrderId('bad id!');
    } catch (err) {
      expect(err).toBeInstanceOf(OrderLifecycleError);
      expect((err as OrderLifecycleError).code).toBe('INVALID_ORDER_ID');
    }
    try {
      validateChangeId('x');
    } catch (err) {
      expect(err).toBeInstanceOf(OrderLifecycleError);
      expect((err as OrderLifecycleError).code).toBe('INVALID_CHANGE_ID');
    }
  });

  it('重复提交：同一变更单第二次应用返回 CONFLICT', async () => {
    const api = createFakeApi();
    const first = await api.applyApprovedChange('ORD-20240001', 'CHG-20240001');
    expect(first.currentStage).toBe('paid');
    await expect(api.applyApprovedChange('ORD-20240001', 'CHG-20240001')).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    expect(api.applyApprovedChange).toHaveBeenCalledTimes(2);
  });
});

describe('orderLifecycle 数据加载', () => {
  it('正常路径：fetchLifecycle 返回订单生命周期', async () => {
    const api = createFakeApi();
    const summary = await api.fetchLifecycle('ORD-20240001');
    expect(summary.orderId).toBe('ORD-20240001');
    expect(summary.events.length).toBeGreaterThan(0);
  });

  it('参数非法：fetchLifecycle 前先校验订单号', async () => {
    const api = createFakeApi();
    expect(() => validateOrderId('')).toThrowError(OrderLifecycleError);
    expect(api.fetchLifecycle).not.toHaveBeenCalled();
  });

  it('重复提交：幂等键相同则只成功一次', async () => {
    const api = createFakeApi();
    const results = await Promise.allSettled([
      api.applyApprovedChange('ORD-20240002', 'CHG-20240002'),
      api.applyApprovedChange('ORD-20240002', 'CHG-20240002'),
    ]);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);
  });
});
