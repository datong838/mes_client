import { describe, expect, it, vi } from 'vitest';
import {
  ReviewBusinessBrowseError,
  fetchReviewBusinessBrowse,
  validateQuery,
  type ReviewBusinessBrowseResult,
  type TypedHttpClient,
} from './reviewBusinessBrowse.js';

function makeClient(result: ReviewBusinessBrowseResult): TypedHttpClient {
  return {
    get: vi.fn(async () => result),
  } as unknown as TypedHttpClient;
}

const sample: ReviewBusinessBrowseResult = {
  items: [
    {
      id: 'b-1',
      title: '合同审批',
      businessType: 'contract',
      status: 'pending',
      owner: 'alice',
      updatedAt: '2024-01-01T00:00:00Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('validateQuery', () => {
  it('accepts a valid query and applies defaults', () => {
    const q = validateQuery({});
    expect(q).toEqual({ keyword: '', status: 'all', page: 1, pageSize: 20 });
  });

  it('rejects invalid page / pageSize / status', () => {
    expect(() => validateQuery({ page: 0 })).toThrow(ReviewBusinessBrowseError);
    expect(() => validateQuery({ pageSize: 0 })).toThrow(ReviewBusinessBrowseError);
    expect(() => validateQuery({ pageSize: 500 })).toThrow(ReviewBusinessBrowseError);
    expect(() => validateQuery({ status: 'bogus' as never })).toThrow(ReviewBusinessBrowseError);
  });

  it('is idempotent for repeated identical input', () => {
    const a = validateQuery({ keyword: ' x ', status: 'pending', page: 2, pageSize: 10 });
    const b = validateQuery({ keyword: ' x ', status: 'pending', page: 2, pageSize: 10 });
    expect(a).toEqual(b);
  });
});

describe('fetchReviewBusinessBrowse', () => {
  it('returns server payload on the happy path', async () => {
    const client = makeClient(sample);
    const result = await fetchReviewBusinessBrowse(client, { keyword: '合同', page: 1, pageSize: 20 });
    expect(result).toEqual(sample);
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/review/business-browse', {
      keyword: '合同',
      status: 'all',
      page: 1,
      pageSize: 20,
    });
  });

  it('throws INVALID_QUERY before hitting the network on bad params', async () => {
    const client = makeClient(sample);
    await expect(fetchReviewBusinessBrowse(client, { page: -1 })).rejects.toMatchObject({
      code: 'INVALID_QUERY',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('is idempotent for repeated identical submissions', async () => {
    const client = makeClient(sample);
    const first = await fetchReviewBusinessBrowse(client, { keyword: 'k', page: 1, pageSize: 20 });
    const second = await fetchReviewBusinessBrowse(client, { keyword: 'k', page: 1, pageSize: 20 });
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('wraps transport failures as NETWORK_ERROR', async () => {
    const client: TypedHttpClient = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    await expect(fetchReviewBusinessBrowse(client, {})).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});
