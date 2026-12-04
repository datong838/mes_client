import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  SALES_HANDOFF_ENDPOINT,
  fetchSalesHandoffPage,
  formatAmount,
  normalizeQuery,
  parsePageResult,
  type HttpClientLike,
} from './salesHandoff.js';

describe('normalizeQuery', () => {
  it('fills defaults for an empty query', () => {
    expect(normalizeQuery({})).toEqual({ page: 1, pageSize: 20, status: 'all' });
  });

  it('rejects invalid paging params with INVALID_PARAM', () => {
    expect(() => normalizeQuery({ page: 0 })).toThrowError(ApiError);
    try {
      normalizeQuery({ pageSize: 0 });
      throw new Error('expected throw');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).code).toBe('INVALID_PARAM');
    }
  });

  it('trims keyword and drops blank keyword', () => {
    expect(normalizeQuery({ keyword: '  acme  ' })).toEqual({
      page: 1,
      pageSize: 20,
      status: 'all',
      keyword: 'acme',
    });
    expect(normalizeQuery({ keyword: '   ' })).toEqual({ page: 1, pageSize: 20, status: 'all' });
  });
});

describe('parsePageResult', () => {
  it('parses a valid payload', () => {
    const result = parsePageResult({
      total: 1,
      items: [
        {
          id: 'H-1',
          customerName: 'Acme',
          owner: 'alice',
          amount: 1200.5,
          status: 'pending',
          createdAt: '2024-05-01T00:00:00Z',
        },
      ],
    });
    expect(result.total).toBe(1);
    expect(result.items[0]?.id).toBe('H-1');
  });

  it('throws INVALID_RESPONSE for non-array items', () => {
    try {
      parsePageResult({ total: 0, items: 'nope' });
      throw new Error('expected throw');
    } catch (err) {
      expect((err as ApiError).code).toBe('INVALID_RESPONSE');
    }
  });

  it('throws INVALID_RESPONSE for unknown status value', () => {
    expect(() =>
      parsePageResult({
        total: 1,
        items: [
          {
            id: 'H-2',
            customerName: 'Beta',
            owner: 'bob',
            amount: 1,
            status: 'unknown',
            createdAt: '2024-05-01T00:00:00Z',
          },
        ],
      }),
    ).toThrowError(ApiError);
  });
});

describe('fetchSalesHandoffPage', () => {
  it('calls the real endpoint with normalized query params', async () => {
    const get = vi.fn().mockResolvedValue({ total: 0, items: [] });
    const client: HttpClientLike = { get };
    const result = await fetchSalesHandoffPage(client, { keyword: 'acme', page: 2, pageSize: 10 });
    expect(result).toEqual({ total: 0, items: [] });
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith(SALES_HANDOFF_ENDPOINT, {
      page: 2,
      pageSize: 10,
      status: 'all',
      keyword: 'acme',
    });
  });

  it('propagates INVALID_PARAM without performing a request', async () => {
    const get = vi.fn().mockResolvedValue({ total: 0, items: [] });
    const client: HttpClientLike = { get };
    await expect(fetchSalesHandoffPage(client, { page: -1 })).rejects.toMatchObject({
      code: 'INVALID_PARAM',
    });
    expect(get).not.toHaveBeenCalled();
  });

  it('is idempotent for repeated identical submissions', async () => {
    const payload = {
      total: 1,
      items: [
        {
          id: 'H-9',
          customerName: 'Gamma',
          owner: 'carol',
          amount: 42,
          status: 'accepted',
          createdAt: '2024-06-01T00:00:00Z',
        },
      ],
    };
    const get = vi.fn().mockResolvedValue(payload);
    const client: HttpClientLike = { get };
    const first = await fetchSalesHandoffPage(client, { page: 1, pageSize: 20 });
    const second = await fetchSalesHandoffPage(client, { page: 1, pageSize: 20 });
    expect(second).toEqual(first);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[0]).toEqual(get.mock.calls[1]);
  });
});

describe('formatAmount', () => {
  it('formats finite numbers with two decimals', () => {
    expect(formatAmount(1200.5)).toBe('1200.50');
  });

  it('returns a dash for non-finite input', () => {
    expect(formatAmount(Number.NaN)).toBe('-');
    expect(formatAmount(Number.POSITIVE_INFINITY)).toBe('-');
  });
});
