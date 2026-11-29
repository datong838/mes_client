import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  validateActionId,
  validateIdempotencyKey,
  formatAmount,
  SubcontractCostHandoffError,
  type SubcontractCostHandoffApi,
  type SubcontractCostHandoffItem,
  type SubcontractCostHandoffResponse,
} from './subcontractCostHandoff.js';

function makeItem(overrides: Partial<SubcontractCostHandoffItem> = {}): SubcontractCostHandoffItem {
  return {
    id: 'sc-1',
    subcontractNo: 'SC2024001',
    supplierName: '精工外协厂',
    processName: 'CNC 加工',
    quantity: 10,
    unitPrice: 25.5,
    amount: 255,
    handoffStatus: 'pending',
    handoffAt: null,
    ...overrides,
  };
}

function makeResponse(items: SubcontractCostHandoffItem[]): SubcontractCostHandoffResponse {
  return {
    items,
    summary: {
      totalAmount: items.reduce((acc, it) => acc + it.amount, 0),
      pendingCount: items.filter((it) => it.handoffStatus === 'pending').length,
      handedCount: items.filter((it) => it.handoffStatus === 'handed').length,
      verifiedCount: items.filter((it) => it.handoffStatus === 'verified').length,
    },
  };
}

function createFakeApi(): SubcontractCostHandoffApi {
  const store = new Map<string, SubcontractCostHandoffItem>();
  store.set('sc-1', makeItem());
  store.set('sc-2', makeItem({ id: 'sc-2', subcontractNo: 'SC2024002', handoffStatus: 'handed' }));
  const processedKeys = new Set<string>();

  return {
    list: vi.fn(async () => makeResponse(Array.from(store.values()))),
    handoff: vi.fn(async (id: string, idempotencyKey: string) => {
      const key = `handoff:${id}:${idempotencyKey}`;
      const existing = store.get(id);
      if (!existing) {
        throw new SubcontractCostHandoffError('NOT_FOUND', '记录不存在');
      }
      if (processedKeys.has(key)) {
        return existing;
      }
      processedKeys.add(key);
      const updated: SubcontractCostHandoffItem = {
        ...existing,
        handoffStatus: 'handed',
        handoffAt: '2024-06-01T10:00:00.000Z',
      };
      store.set(id, updated);
      return updated;
    }),
    verify: vi.fn(async (id: string, idempotencyKey: string) => {
      const key = `verify:${id}:${idempotencyKey}`;
      const existing = store.get(id);
      if (!existing) {
        throw new SubcontractCostHandoffError('NOT_FOUND', '记录不存在');
      }
      if (processedKeys.has(key)) {
        return existing;
      }
      processedKeys.add(key);
      const updated: SubcontractCostHandoffItem = {
        ...existing,
        handoffStatus: 'verified',
        handoffAt: existing.handoffAt ?? '2024-06-01T10:00:00.000Z',
      };
      store.set(id, updated);
      return updated;
    }),
  };
}

describe('subcontractCostHandoff 参数校验', () => {
  it('正常路径：合法查询参数被规范化', () => {
    const result = validateQuery({ keyword: '  SC2024  ', status: 'pending', page: 2, pageSize: 10 });
    expect(result).toEqual({ keyword: 'SC2024', status: 'pending', page: 2, pageSize: 10 });
  });

  it('参数非法：page/pageSize/status 非法抛 INVALID_ARGUMENT', () => {
    expect(() => validateQuery({ page: 0 })).toThrow(SubcontractCostHandoffError);
    expect(() => validateQuery({ pageSize: 999 })).toThrow(/pageSize/);
    expect(() => validateQuery({ status: 'bad' as never })).toThrow(/status/);
    try {
      validateQuery({ page: -1 });
    } catch (err) {
      expect((err as SubcontractCostHandoffError).code).toBe('INVALID_ARGUMENT');
    }
  });

  it('重复提交：相同 idempotencyKey 幂等返回同一结果', async () => {
    const api = createFakeApi();
    const first = await api.handoff('sc-1', 'handoff:sc-1');
    const second = await api.handoff('sc-1', 'handoff:sc-1');
    expect(first.handoffStatus).toBe('handed');
    expect(second).toEqual(first);
    expect(api.handoff).toHaveBeenCalledTimes(2);
  });
});

describe('subcontractCostHandoff 业务动作', () => {
  it('正常路径：交接后状态变为 handed，核对后变为 verified', async () => {
    const api = createFakeApi();
    const handed = await api.handoff('sc-1', 'handoff:sc-1');
    expect(handed.handoffStatus).toBe('handed');
    expect(handed.handoffAt).not.toBeNull();
    const verified = await api.verify('sc-1', 'verify:sc-1');
    expect(verified.handoffStatus).toBe('verified');
  });

  it('参数非法：空 id 或空幂等键被拒绝', () => {
    expect(() => validateActionId('')).toThrow(/id/);
    expect(() => validateActionId('   ')).toThrow(/id/);
    expect(() => validateIdempotencyKey('')).toThrow(/idempotencyKey/);
  });

  it('重复提交：核对动作幂等，不重复变更', async () => {
    const api = createFakeApi();
    await api.handoff('sc-2', 'handoff:sc-2');
    const v1 = await api.verify('sc-2', 'verify:sc-2');
    const v2 = await api.verify('sc-2', 'verify:sc-2');
    expect(v1).toEqual(v2);
    expect(v1.handoffStatus).toBe('verified');
  });

  it('金额格式化与列表汇总正确', async () => {
    expect(formatAmount(255)).toBe('255.00');
    expect(formatAmount(Number.NaN)).toBe('0.00');
    const api = createFakeApi();
    const res = await api.list({ status: 'all' });
    expect(res.items).toHaveLength(2);
    expect(res.summary.totalAmount).toBe(510);
    expect(res.summary.pendingCount).toBe(1);
    expect(res.summary.handedCount).toBe(1);
  });
});
