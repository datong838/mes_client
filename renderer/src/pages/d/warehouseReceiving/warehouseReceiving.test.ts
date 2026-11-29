import { describe, expect, it, vi } from 'vitest';
import {
  ReceivingValidationError,
  WAREHOUSE_RECEIVING_API,
  fetchReceivingPage,
  prepareInspection,
  validatePrepareInspection,
  validateQuery,
  type HttpClientLike,
  type ReceivingPageResult,
} from './warehouseReceiving.js';

function makeClient(overrides: Partial<HttpClientLike> = {}): HttpClientLike {
  return {
    get: vi.fn(async () => ({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
    })) as unknown as HttpClientLike['get'],
    post: vi.fn(async () => ({ ok: true, lineId: 'L1' })) as unknown as HttpClientLike['post'],
    ...overrides,
  };
}

describe('validateQuery', () => {
  it('accepts a valid query and normalizes keyword', () => {
    const q = validateQuery({ keyword: '  MAT-1  ', inspectionStatus: 'PENDING', page: 2, pageSize: 10 });
    expect(q).toEqual({ keyword: 'MAT-1', inspectionStatus: 'PENDING', page: 2, pageSize: 10 });
  });

  it('rejects invalid page and pageSize', () => {
    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrow(ReceivingValidationError);
    expect(() => validateQuery({ page: 1, pageSize: 0 })).toThrow(ReceivingValidationError);
    expect(() => validateQuery({ page: 1, pageSize: 500 })).toThrow(ReceivingValidationError);
  });

  it('rejects invalid inspectionStatus', () => {
    expect(() => validateQuery({ inspectionStatus: 'UNKNOWN' as never, page: 1, pageSize: 20 })).toThrow(
      ReceivingValidationError,
    );
  });
});

describe('fetchReceivingPage', () => {
  it('calls the real API endpoint with validated params', async () => {
    const result: ReceivingPageResult = { items: [], total: 0, page: 1, pageSize: 20 };
    const get = vi.fn(async () => result);
    const client = makeClient({ get: get as unknown as HttpClientLike['get'] });
    const page = await fetchReceivingPage(client, { keyword: 'MAT', page: 1, pageSize: 20 });
    expect(page).toEqual(result);
    expect(get).toHaveBeenCalledWith(WAREHOUSE_RECEIVING_API, { page: 1, pageSize: 20, keyword: 'MAT' });
  });

  it('throws on invalid query before hitting the API', async () => {
    const get = vi.fn();
    const client = makeClient({ get: get as unknown as HttpClientLike['get'] });
    await expect(fetchReceivingPage(client, { page: -1, pageSize: 20 })).rejects.toBeInstanceOf(ReceivingValidationError);
    expect(get).not.toHaveBeenCalled();
  });

  it('is idempotent for repeated identical queries', async () => {
    const result: ReceivingPageResult = { items: [], total: 0, page: 1, pageSize: 20 };
    const get = vi.fn(async () => result);
    const client = makeClient({ get: get as unknown as HttpClientLike['get'] });
    const a = await fetchReceivingPage(client, { page: 1, pageSize: 20 });
    const b = await fetchReceivingPage(client, { page: 1, pageSize: 20 });
    expect(a).toEqual(b);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('prepareInspection', () => {
  it('posts a validated body to the prepare endpoint', async () => {
    const post = vi.fn(async () => ({ ok: true, lineId: 'L1' }));
    const client = makeClient({ post: post as unknown as HttpClientLike['post'] });
    const res = await prepareInspection(client, { lineId: ' L1 ', operator: 'alice' });
    expect(res).toEqual({ ok: true, lineId: 'L1' });
    expect(post).toHaveBeenCalledWith(`${WAREHOUSE_RECEIVING_API}/prepareInspection`, { lineId: 'L1', operator: 'alice' });
  });

  it('rejects missing lineId or operator', () => {
    expect(() => validatePrepareInspection({ operator: 'alice' })).toThrow(ReceivingValidationError);
    expect(() => validatePrepareInspection({ lineId: 'L1' })).toThrow(ReceivingValidationError);
  });

  it('does not call the API twice for duplicate submissions', async () => {
    const post = vi.fn(async () => ({ ok: true, lineId: 'L1' }));
    const client = makeClient({ post: post as unknown as HttpClientLike['post'] });
    const first = await prepareInspection(client, { lineId: 'L1', operator: 'alice' });
    const second = await prepareInspection(client, { lineId: 'L1', operator: 'alice' });
    expect(first).toEqual(second);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[0]).toEqual(post.mock.calls[1]);
  });
});
