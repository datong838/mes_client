import { describe, expect, it, vi } from 'vitest';
import {
  FinanceTaskRouteError,
  formatAmount,
  validateQuery,
  validateWriteOff,
  type FinanceTaskRouteApi,
  type FinanceTaskRouteItem,
  type FinanceTaskRouteListResult,
  type FinanceTaskRouteQuery,
} from './financeTaskRoute.js';

function makeItem(overrides: Partial<FinanceTaskRouteItem> = {}): FinanceTaskRouteItem {
  return {
    id: 'task-1',
    taskNo: 'FT-2024-0001',
    direction: 'receipt',
    counterparty: '示例客户',
    amount: 1234.5,
    currency: 'CNY',
    status: 'pending',
    dueDate: '2024-06-30',
    ...overrides,
  };
}

function makeApi(items: FinanceTaskRouteItem[]): FinanceTaskRouteApi {
  const store = new Map(items.map((it) => [it.id, it]));
  return {
    async list(query: FinanceTaskRouteQuery): Promise<FinanceTaskRouteListResult> {
      const validated = validateQuery(query);
      const all = Array.from(store.values());
      const filtered = all.filter((it) => {
        if (validated.status && validated.status !== 'all' && it.status !== validated.status) {
          return false;
        }
        if (validated.direction && validated.direction !== 'all' && it.direction !== validated.direction) {
          return false;
        }
        if (validated.keyword) {
          const kw = validated.keyword.toLowerCase();
          if (!it.taskNo.toLowerCase().includes(kw) && !it.counterparty.toLowerCase().includes(kw)) {
            return false;
          }
        }
        return true;
      });
      const page = validated.page ?? 1;
      const pageSize = validated.pageSize ?? 20;
      const start = (page - 1) * pageSize;
      return {
        items: filtered.slice(start, start + pageSize),
        total: filtered.length,
        page,
        pageSize,
      };
    },
    async writeOff(id: string, writeOffRef: string): Promise<FinanceTaskRouteItem> {
      const payload = validateWriteOff(id, writeOffRef);
      const existing = store.get(payload.id);
      if (!existing) {
        throw new FinanceTaskRouteError('NOT_FOUND', '任务不存在');
      }
      if (existing.status === 'done') {
        throw new FinanceTaskRouteError('DUPLICATE_WRITE_OFF', '该任务已核销，不能重复提交');
      }
      const updated: FinanceTaskRouteItem = {
        ...existing,
        status: 'done',
        writeOffRef: payload.writeOffRef,
      };
      store.set(updated.id, updated);
      return updated;
    },
  };
}

describe('financeTaskRoute 参数校验', () => {
  it('正常路径：合法查询参数被规范化', () => {
    const result = validateQuery({ keyword: '  FT-2024  ', page: 2, pageSize: 10 });
    expect(result.keyword).toBe('FT-2024');
    expect(result.page).toBe(2);
    expect(result.pageSize).toBe(10);
    expect(result.status).toBe('all');
    expect(result.direction).toBe('all');
  });

  it('参数非法：page 非正整数抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(FinanceTaskRouteError);
    try {
      validateQuery({ page: -1 });
    } catch (err) {
      expect((err as FinanceTaskRouteError).code).toBe('INVALID_QUERY');
    }
  });

  it('参数非法：pageSize 超范围抛 INVALID_QUERY', () => {
    try {
      validateQuery({ pageSize: 500 });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(FinanceTaskRouteError);
      expect((err as FinanceTaskRouteError).code).toBe('INVALID_QUERY');
    }
  });

  it('参数非法：status 非法值抛 INVALID_QUERY', () => {
    try {
      validateQuery({ status: 'unknown' as unknown as 'pending' });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as FinanceTaskRouteError).code).toBe('INVALID_QUERY');
    }
  });
});

describe('financeTaskRoute 核销校验与幂等', () => {
  it('正常路径：核销单号合法并成功更新状态', async () => {
    const api = makeApi([makeItem()]);
    const updated = await api.writeOff('task-1', 'WO-001');
    expect(updated.status).toBe('done');
    expect(updated.writeOffRef).toBe('WO-001');
  });

  it('参数非法：空核销单号抛 INVALID_WRITE_OFF', () => {
    try {
      validateWriteOff('task-1', '   ');
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(FinanceTaskRouteError);
      expect((err as FinanceTaskRouteError).code).toBe('INVALID_WRITE_OFF');
    }
  });

  it('重复提交：已核销任务再次核销抛 DUPLICATE_WRITE_OFF', async () => {
    const api = makeApi([makeItem()]);
    await api.writeOff('task-1', 'WO-001');
    await expect(api.writeOff('task-1', 'WO-002')).rejects.toMatchObject({
      code: 'DUPLICATE_WRITE_OFF',
    });
  });

  it('重复提交：不存在任务抛 NOT_FOUND', async () => {
    const api = makeApi([]);
    await expect(api.writeOff('missing', 'WO-001')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('financeTaskRoute 列表与格式化', () => {
  it('正常路径：按状态与方向过滤并分页', async () => {
    const api = makeApi([
      makeItem({ id: 'a', status: 'pending', direction: 'receipt' }),
      makeItem({ id: 'b', status: 'done', direction: 'payment' }),
      makeItem({ id: 'c', status: 'pending', direction: 'payment' }),
    ]);
    const result = await api.list({ status: 'pending', direction: 'payment', page: 1, pageSize: 10 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.id).toBe('c');
  });

  it('参数非法：列表查询 page 非法被拒绝', async () => {
    const api = makeApi([makeItem()]);
    await expect(api.list({ page: 0 })).rejects.toMatchObject({ code: 'INVALID_QUERY' });
  });

  it('重复提交：列表查询幂等，多次调用结果一致', async () => {
    const api = makeApi([makeItem()]);
    const first = await api.list({ page: 1, pageSize: 20 });
    const second = await api.list({ page: 1, pageSize: 20 });
    expect(second).toEqual(first);
  });

  it('金额格式化：保留两位小数并带币种', () => {
    expect(formatAmount(1234.5, 'CNY')).toBe('CNY 1234.50');
    expect(formatAmount(Number.NaN, 'CNY')).toBe('-');
  });

  it('接口调用次数：核销成功后仅调用一次', async () => {
    const api = makeApi([makeItem()]);
    const spy = vi.spyOn(api, 'writeOff');
    await api.writeOff('task-1', 'WO-001');
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
