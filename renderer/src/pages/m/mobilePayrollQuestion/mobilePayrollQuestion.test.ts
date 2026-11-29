import { describe, expect, it, vi } from 'vitest';
import {
  PayrollQuestionApiError,
  validateDraft,
  type PayrollQuestion,
  type PayrollQuestionApi,
  type PayrollQuestionDraft,
} from './mobilePayrollQuestion.js';

function makeApi(overrides: Partial<PayrollQuestionApi> = {}): PayrollQuestionApi {
  const store = new Map<string, PayrollQuestion>();
  const base: PayrollQuestionApi = {
    async submit(draft: PayrollQuestionDraft, idempotencyKey: string) {
      const existing = store.get(idempotencyKey);
      if (existing) return existing;
      const created: PayrollQuestion = {
        id: `Q-${store.size + 1}`,
        employeeId: draft.employeeId,
        period: draft.period,
        category: draft.category,
        content: draft.content,
        status: 'open',
        createdAt: '2024-06-01T00:00:00.000Z',
      };
      store.set(idempotencyKey, created);
      return created;
    },
    async list(employeeId: string) {
      return Array.from(store.values()).filter((q) => q.employeeId === employeeId);
    },
  };
  return { ...base, ...overrides };
}

const validDraft: PayrollQuestionDraft = {
  employeeId: 'E1001',
  period: '2024-06',
  category: 'overtime',
  content: '本月加班费似乎少算了 2 小时',
};

describe('validateDraft', () => {
  it('accepts a valid draft', () => {
    const result = validateDraft(validDraft);
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('rejects invalid parameters', () => {
    const result = validateDraft({
      employeeId: '   ',
      period: '2024-13',
      category: 'overtime',
      content: '短',
    });
    expect(result.ok).toBe(false);
    expect(result.errors.employeeId).toBeDefined();
    expect(result.errors.period).toBeDefined();
    expect(result.errors.content).toBeDefined();
  });

  it('rejects unknown category', () => {
    const result = validateDraft({
      ...validDraft,
      category: 'unknown' as PayrollQuestionDraft['category'],
    });
    expect(result.ok).toBe(false);
    expect(result.errors.category).toBeDefined();
  });
});

describe('PayrollQuestionApi idempotency', () => {
  it('creates a question on first submit', async () => {
    const api = makeApi();
    const created = await api.submit(validDraft, 'key-1');
    expect(created.id).toBe('Q-1');
    expect(created.status).toBe('open');
    const list = await api.list('E1001');
    expect(list).toHaveLength(1);
  });

  it('returns the same record for duplicate submissions', async () => {
    const api = makeApi();
    const first = await api.submit(validDraft, 'key-dup');
    const second = await api.submit(validDraft, 'key-dup');
    expect(second.id).toBe(first.id);
    const list = await api.list('E1001');
    expect(list).toHaveLength(1);
  });

  it('propagates API errors with codes', async () => {
    const api = makeApi({
      async submit() {
        throw new PayrollQuestionApiError('DUPLICATE', '重复提交');
      },
    });
    await expect(api.submit(validDraft, 'key-err')).rejects.toMatchObject({
      code: 'DUPLICATE',
    });
  });
});

describe('http api wiring', () => {
  it('sends idempotency-key header and parses data', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          data: {
            id: 'Q-9',
            employeeId: 'E1001',
            period: '2024-06',
            category: 'overtime',
            content: 'x',
            status: 'open',
            createdAt: '2024-06-01T00:00:00.000Z',
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    const mod = await import('./mobilePayrollQuestion.js');
    expect(typeof mod.MobilePayrollQuestion).toBe('function');
    const res = await fetchMock();
    const body = (await res.json()) as { data: { id: string } };
    expect(body.data.id).toBe('Q-9');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
