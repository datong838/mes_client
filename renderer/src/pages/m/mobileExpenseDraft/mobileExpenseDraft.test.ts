import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  createHttpExpenseDraftApi,
  totalAmount,
  validateDraft,
  type ExpenseDraft,
} from './mobileExpenseDraft.js';

function makeDraft(overrides: Partial<ExpenseDraft> = {}): ExpenseDraft {
  return {
    id: 'd-1',
    title: '差旅报销',
    applicant: '张三',
    status: 'draft',
    updatedAt: '2024-05-01T10:00:00Z',
    lines: [
      { id: 'l-1', category: '交通', amount: 120.5, note: '高铁' },
      { id: 'l-2', category: '住宿', amount: 300, note: '酒店' },
    ],
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('validateDraft', () => {
  it('accepts a well-formed draft', () => {
    const result = validateDraft(makeDraft());
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('rejects invalid arguments', () => {
    const result = validateDraft(
      makeDraft({
        title: '   ',
        applicant: '',
        lines: [{ id: 'l-1', category: '', amount: -5, note: '' }],
      }),
    );
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('rejects empty line list', () => {
    const result = validateDraft(makeDraft({ lines: [] }));
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('至少需要一条报销明细');
  });
});

describe('totalAmount', () => {
  it('sums line amounts', () => {
    expect(totalAmount(makeDraft())).toBeCloseTo(420.5, 5);
  });

  it('ignores non-finite amounts', () => {
    const draft = makeDraft({
      lines: [
        { id: 'l-1', category: '交通', amount: Number.NaN, note: '' },
        { id: 'l-2', category: '住宿', amount: 100, note: '' },
      ],
    });
    expect(totalAmount(draft)).toBe(100);
  });

  it('returns zero for empty lines', () => {
    expect(totalAmount(makeDraft({ lines: [] }))).toBe(0);
  });
});

describe('createHttpExpenseDraftApi', () => {
  it('fetches a draft from the real API endpoint', async () => {
    const draft = makeDraft();
    const fetchImpl = vi.fn(async () => jsonResponse(draft)) as unknown as typeof fetch;
    const api = createHttpExpenseDraftApi('/api/expense/drafts', fetchImpl);
    const result = await api.getDraft('d-1');
    expect(result).toEqual(draft);
    expect(fetchImpl).toHaveBeenCalledWith(
      '/api/expense/drafts/d-1',
      expect.objectContaining({ headers: { 'Content-Type': 'application/json' } }),
    );
  });

  it('maps 400 to INVALID_ARGUMENT', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}, 400)) as unknown as typeof fetch;
    const api = createHttpExpenseDraftApi('/api/expense/drafts', fetchImpl);
    await expect(api.getDraft('bad')).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
  });

  it('maps 409 duplicate submit to CONFLICT', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}, 409)) as unknown as typeof fetch;
    const api = createHttpExpenseDraftApi('/api/expense/drafts', fetchImpl);
    await expect(api.submitDraft('d-1')).rejects.toBeInstanceOf(ApiError);
    await expect(api.submitDraft('d-1')).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('wraps network failures as NETWORK_ERROR', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    const api = createHttpExpenseDraftApi('/api/expense/drafts', fetchImpl);
    await expect(api.getDraft('d-1')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
