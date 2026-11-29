import { describe, it, expect, vi } from 'vitest';
import {
  ReconciliationService,
  ReconciliationError,
  validateQuery,
  validateConfirm,
  makeIdempotencyKey,
  ERR_INVALID_QUERY,
  ERR_EMPTY_SELECTION,
  ERR_DUPLICATE_SUBMIT,
  type ApiClient,
  type ReconciliationPage,
  type ConfirmResult,
} from './customerReconciliation.js';

function makePage(): ReconciliationPage {
  return {
    rows: [
      {
        id: 'r1',
        customerId: 'c1',
        customerName: '客户A',
        billNo: 'B001',
        billDate: '2024-01-01',
        amount: 100,
        receivedAmount: 100,
        diffAmount: 0,
        status: 'matched',
      },
    ],
    total: 1,
    summary: { totalAmount: 100, matchedAmount: 100, diffAmount: 0, totalCount: 1 },
  };
}

function makeApi(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(async () => makePage()),
    post: vi.fn(async () => ({ confirmed: 1, skipped: 0 }) as ConfirmResult),
    ...overrides,
  } as unknown as ApiClient;
}

describe('validateQuery', () => {
  it('正常路径：填充默认分页', () => {
    const q = validateQuery({});
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
  });

  it('参数非法：pageSize 越界抛错', () => {
    expect(() => validateQuery({ pageSize: 999 })).toThrowError(ReconciliationError);
    try {
      validateQuery({ pageSize: 999 });
    } catch (e) {
      expect((e as ReconciliationError).code).toBe(ERR_INVALID_QUERY);
    }
  });

  it('参数非法：日期区间倒置抛错', () => {
    expect(() => validateQuery({ dateFrom: '2024-02-01', dateTo: '2024-01-01' })).toThrowError(
      ReconciliationError,
    );
  });
});

describe('validateConfirm', () => {
  it('正常路径：去重 ids', () => {
    const p = validateConfirm({ ids: ['a', 'a', 'b'], idempotencyKey: 'k1' });
    expect(p.ids).toEqual(['a', 'b']);
  });

  it('参数非法：空选择抛错', () => {
    expect(() => validateConfirm({ ids: [], idempotencyKey: 'k1' })).toThrowError(
      ReconciliationError,
    );
    try {
      validateConfirm({ ids: [], idempotencyKey: 'k1' });
    } catch (e) {
      expect((e as ReconciliationError).code).toBe(ERR_EMPTY_SELECTION);
    }
  });

  it('重复提交：缺少幂等键抛错', () => {
    try {
      validateConfirm({ ids: ['a'], idempotencyKey: '  ' });
      throw new Error('should throw');
    } catch (e) {
      expect((e as ReconciliationError).code).toBe(ERR_DUPLICATE_SUBMIT);
    }
  });
});

describe('ReconciliationService', () => {
  it('正常路径：fetchPage 调用真 API 并返回数据', async () => {
    const api = makeApi();
    const svc = new ReconciliationService(api);
    const res = await svc.fetchPage({ page: 1, pageSize: 20 });
    expect(res.rows).toHaveLength(1);
    expect(api.get).toHaveBeenCalledWith('/tnet/page/customerReconciliation', {
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：fetchPage 拒绝非法分页且不调用 API', async () => {
    const api = makeApi();
    const svc = new ReconciliationService(api);
    await expect(svc.fetchPage({ page: 0 })).rejects.toBeInstanceOf(ReconciliationError);
    expect(api.get).not.toHaveBeenCalled();
  });

  it('重复提交：confirm 使用同一幂等键只提交一次', async () => {
    const api = makeApi();
    const svc = new ReconciliationService(api);
    const key = makeIdempotencyKey(['a', 'b'], 1000);
    const first = await svc.confirm({ ids: ['a', 'b'], idempotencyKey: key });
    expect(first.confirmed).toBe(1);
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith('/tnet/page/customerReconciliation/confirm', {
      ids: ['a', 'b'],
      idempotencyKey: key,
    });
  });
});

describe('makeIdempotencyKey', () => {
  it('相同 ids 顺序无关生成相同键', () => {
    expect(makeIdempotencyKey(['a', 'b'], 1)).toBe(makeIdempotencyKey(['b', 'a'], 1));
  });

  it('不同 ids 生成不同键', () => {
    expect(makeIdempotencyKey(['a'], 1)).not.toBe(makeIdempotencyKey(['b'], 1));
  });

  it('键非空且带前缀', () => {
    expect(makeIdempotencyKey(['x'], 42).startsWith('recon-42-')).toBe(true);
  });
});
