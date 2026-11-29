import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  fetchFollowupList,
  submitFollowup,
  validateListQuery,
  validateSubmitInput,
  type HttpClientLike,
  type FollowupListResult,
  type SubmitFollowupResult,
} from './supplierDeliveryFollowupWorkspace.js';

function makeClient(overrides: Partial<HttpClientLike> = {}): HttpClientLike {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({
      id: 'x',
      status: 'FOLLOWING',
      promisedDate: '2025-01-01',
      lastFollowupAt: '2025-01-01T00:00:00Z',
    })),
    ...overrides,
  } as unknown as HttpClientLike;
}

describe('validateListQuery', () => {
  it('正常参数返回 null', () => {
    expect(validateListQuery({ status: 'ALL', keyword: 'abc', page: 1, pageSize: 20 })).toBeNull();
  });

  it('非法 page 返回错误码', () => {
    const err = validateListQuery({ page: 0, pageSize: 20 });
    expect(err?.code).toBe('INVALID_PAGE');
  });

  it('非法 pageSize 返回错误码', () => {
    const err = validateListQuery({ page: 1, pageSize: 999 });
    expect(err?.code).toBe('INVALID_PAGE_SIZE');
  });
});

describe('validateSubmitInput', () => {
  it('正常输入返回 null', () => {
    expect(validateSubmitInput({ id: 'a1', note: '已电话确认', promisedDate: '2025-02-01' })).toBeNull();
  });

  it('空备注返回 INVALID_NOTE', () => {
    const err = validateSubmitInput({ id: 'a1', note: '   ', promisedDate: '2025-02-01' });
    expect(err?.code).toBe('INVALID_NOTE');
  });

  it('非法日期返回 INVALID_PROMISED_DATE', () => {
    const err = validateSubmitInput({ id: 'a1', note: 'ok', promisedDate: '2025/02/01' });
    expect(err?.code).toBe('INVALID_PROMISED_DATE');
  });
});

describe('fetchFollowupList', () => {
  it('正常路径调用 client.get 并透传查询参数', async () => {
    const result: FollowupListResult = { items: [], total: 0, page: 1, pageSize: 20 } as unknown as FollowupListResult;
    const get = vi.fn(async () => result);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    const out = await fetchFollowupList(client, { status: 'PENDING', keyword: '  ACME  ', page: 1, pageSize: 20 });
    expect(out).toBe(result);
    expect(get).toHaveBeenCalledTimes(1);
    const [path, query] = get.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(path).toBe('/api/tnet/delivery/supplier-followup');
    expect(query.status).toBe('PENDING');
    expect(query.keyword).toBe('ACME');
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(20);
  });

  it('参数非法时抛 ApiError 且不调用 client', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 }));
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    await expect(fetchFollowupList(client, { page: -1, pageSize: 20 })).rejects.toBeInstanceOf(ApiError);
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交同一查询（幂等读取）结果一致', async () => {
    const result: FollowupListResult = { items: [], total: 0, page: 1, pageSize: 20 } as unknown as FollowupListResult;
    const get = vi.fn(async () => result);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    const q = { status: 'ALL' as const, keyword: '', page: 1, pageSize: 20 };
    const a = await fetchFollowupList(client, q);
    const b = await fetchFollowupList(client, q);
    expect(a).toEqual(b);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('submitFollowup', () => {
  it('正常路径调用 client.post 并返回结果', async () => {
    const result: SubmitFollowupResult = {
      id: 'po-1',
      status: 'CONFIRMED',
      promisedDate: '2025-03-01',
      lastFollowupAt: '2025-02-10T08:00:00Z',
    } as unknown as SubmitFollowupResult;
    const post = vi.fn(async () => result);
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const out = await submitFollowup(client, { id: 'po-1', note: ' 已确认 ', promisedDate: '2025-03-01' });
    expect(out).toBe(result);
    expect(post).toHaveBeenCalledTimes(1);
    const [path, body] = post.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(path).toBe('/api/tnet/delivery/supplier-followup/po-1/followup');
    expect(body.note).toBe('已确认');
    expect(body.promisedDate).toBe('2025-03-01');
  });

  it('参数非法时抛 ApiError 且不调用 client', async () => {
    const post = vi.fn(async () => ({}));
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    await expect(
      submitFollowup(client, { id: '', note: 'x', promisedDate: '2025-03-01' }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交相同内容时后端幂等返回同一结果', async () => {
    const result: SubmitFollowupResult = {
      id: 'po-2',
      status: 'FOLLOWING',
      promisedDate: '2025-04-01',
      lastFollowupAt: '2025-02-11T08:00:00Z',
    } as unknown as SubmitFollowupResult;
    const post = vi.fn(async () => result);
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const input = { id: 'po-2', note: '重复提交', promisedDate: '2025-04-01' };
    const a = await submitFollowup(client, input);
    const b = await submitFollowup(client, input);
    expect(a).toEqual(b);
    expect(post).toHaveBeenCalledTimes(2);
  });
});
