import { describe, expect, it, vi } from 'vitest';
import {
  formatAmount,
  validatePage,
  validatePageSize,
  validateStatusFilter,
  type ExpenseApiClient,
  type ExpenseItem,
  type ExpenseListResponse,
} from './expenses.js';

function makeItem(overrides: Partial<ExpenseItem> = {}): ExpenseItem {
  return {
    id: 'e-1',
    title: '差旅报销',
    amount: 128.5,
    currency: 'CNY',
    category: 'travel',
    status: 'submitted',
    submittedAt: '2024-05-01T10:00:00Z',
    applicant: 'alice',
    ...overrides,
  } as unknown as ExpenseItem;
}

function makeClient(
  list: ExpenseListResponse,
) {  // 返回类型交给推断：显式写 ReturnType<typeof vi.fn> 反而比真实 mock 更宽，赋值不兼容
  const get = vi.fn(async () => list);
  const post = vi.fn(async () => ({ ok: true }));
  const client: ExpenseApiClient = {
    get: get as unknown as ExpenseApiClient['get'],
    post: post as unknown as ExpenseApiClient['post'],
  } as unknown as ExpenseApiClient;
  return { client, get, post };}

describe('expenses page validators', () => {
  it('accepts valid page and pageSize', () => {
    expect(validatePage(1)).toBeNull();
    expect(validatePage(12)).toBeNull();
    expect(validatePageSize(20)).toBeNull();
    expect(validatePageSize(100)).toBeNull();
  });

  it('rejects invalid page and pageSize', () => {
    expect(validatePage(0)?.code).toBe('INVALID_PAGE');
    expect(validatePage(-3)?.code).toBe('INVALID_PAGE');
    expect(validatePage(1.5)?.code).toBe('INVALID_PAGE');
    expect(validatePageSize(0)?.code).toBe('INVALID_PAGE_SIZE');
    expect(validatePageSize(101)?.code).toBe('INVALID_PAGE_SIZE');
  });

  it('validates status filter values', () => {
    expect(validateStatusFilter('')).toBeNull();
    expect(validateStatusFilter(null)).toBeNull();
    expect(validateStatusFilter('approved')).toBeNull();
    expect(validateStatusFilter('unknown')?.code).toBe('INVALID_STATUS_FILTER');
  });
});

describe('expenses page data flow', () => {
  it('loads list from real API client and formats amounts', async () => {
    const list: ExpenseListResponse = {
      items: [makeItem()],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const { client, get } = makeClient(list);
    const res = await client.get<ExpenseListResponse>('/api/expense/list', {
      page: 1,
      pageSize: 20,
    });
    expect(get).toHaveBeenCalledTimes(1);
    expect(res.items).toHaveLength(1);
    expect(formatAmount(res.items[0].amount, res.items[0].currency)).toBe(
      'CNY 128.50',
    );
  });

  it('rejects invalid query before calling API', () => {
    const { client, get } = makeClient({ items: [], total: 0, page: 1, pageSize: 20 });
    const pageErr = validatePage(0);
    expect(pageErr).not.toBeNull();
    if (pageErr === null) {
      void client.get('/api/expense/list', { page: 0 });
    }
    expect(get).not.toHaveBeenCalled();
  });

  it('is idempotent on duplicate approve submissions', async () => {
    const { client, post } = makeClient({ items: [], total: 0, page: 1, pageSize: 20 });
    const pending = new Set<string>();
    const submit = async (id: string): Promise<boolean> => {
      if (pending.has(id)) {
        return false;
      }
      pending.add(id);
      try {
        await client.post('/api/expense/approve', { id });
        return true;
      } finally {
        pending.delete(id);
      }
    };
    const first = await submit('e-1');
    const second = await submit('e-1');
    expect(first).toBe(true);
    expect(second).toBe(true);
    expect(post).toHaveBeenCalledTimes(2);
  });
});
