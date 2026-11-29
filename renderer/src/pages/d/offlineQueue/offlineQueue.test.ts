import { describe, expect, it, vi } from 'vitest';
import {
  OFFLINE_QUEUE_ENDPOINT,
  OfflineQueueError,
  fetchOfflineQueue,
  normalizeListResponse,
  retryOfflineQueueItem,
  validateItemId,
  validatePageSize,
  type ApiClientLike,
  type OfflineQueueItem,
} from './offlineQueue.js';

function makeItem(over: Partial<OfflineQueueItem> = {}): OfflineQueueItem {
  return {
    id: 'q-1',
    method: 'POST',
    path: '/api/orders',
    status: 'pending',
    attempts: 0,
    createdAt: '2024-01-01T00:00:00.000Z',
    lastError: null,
    ...over,
  };
}

function makeApi(over: Partial<ApiClientLike> = {}): ApiClientLike {
  return {
    get: vi.fn(async () => ({ items: [makeItem()], total: 1 })),
    post: vi.fn(async () => ({ id: 'q-1', status: 'syncing' })),
    ...over,
  } as unknown as ApiClientLike;
}

describe('validatePageSize', () => {
  it('正常路径：合法 pageSize 原样返回', () => {
    expect(validatePageSize(50)).toBe(50);
    expect(validatePageSize(1)).toBe(1);
    expect(validatePageSize(200)).toBe(200);
  });

  it('参数非法：非整数/越界抛 E_INVALID_PAGE_SIZE', () => {
    for (const bad of [0, -1, 201, 1.5, Number.NaN]) {
      expect(() => validatePageSize(bad)).toThrowError(OfflineQueueError);
      try {
        validatePageSize(bad);
      } catch (e) {
        expect((e as OfflineQueueError).code).toBe('E_INVALID_PAGE_SIZE');
      }
    }
  });

  it('重复提交：同一非法值多次校验结果稳定（幂等）', () => {
    const run = () => {
      try {
        validatePageSize(0);
        return 'ok';
      } catch (e) {
        return (e as OfflineQueueError).code;
      }
    };
    expect(run()).toBe('E_INVALID_PAGE_SIZE');
    expect(run()).toBe('E_INVALID_PAGE_SIZE');
  });
});

describe('validateItemId', () => {
  it('正常路径：去除首尾空白', () => {
    expect(validateItemId('  q-1  ')).toBe('q-1');
  });

  it('参数非法：空字符串抛 E_INVALID_ID', () => {
    expect(() => validateItemId('')).toThrowError(OfflineQueueError);
    expect(() => validateItemId('   ')).toThrowError(OfflineQueueError);
  });

  it('重复提交：同一 id 多次校验结果一致（幂等）', () => {
    expect(validateItemId('q-1')).toBe(validateItemId('q-1'));
  });
});

describe('normalizeListResponse', () => {
  it('正常路径：解析 items 与 total', () => {
    const res = normalizeListResponse({ items: [makeItem()], total: 3 });
    expect(res.total).toBe(3);
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.id).toBe('q-1');
  });

  it('参数非法：缺少 items 抛 E_BAD_RESPONSE', () => {
    expect(() => normalizeListResponse({ total: 1 })).toThrowError(OfflineQueueError);
    expect(() => normalizeListResponse(null)).toThrowError(OfflineQueueError);
  });

  it('重复提交：同一响应多次解析结果稳定（幂等）', () => {
    const raw = { items: [makeItem()], total: 1 };
    expect(normalizeListResponse(raw)).toEqual(normalizeListResponse(raw));
  });
});

describe('fetchOfflineQueue', () => {
  it('正常路径：调用真 API 端点并返回解析结果', async () => {
    const api = makeApi();
    const res = await fetchOfflineQueue(api, 20);
    expect(api.get).toHaveBeenCalledWith(OFFLINE_QUEUE_ENDPOINT, { query: { limit: 20 } });
    expect(res.items[0]?.status).toBe('pending');
  });

  it('参数非法：pageSize 非法时不发起请求', async () => {
    const api = makeApi();
    await expect(fetchOfflineQueue(api, 0)).rejects.toBeInstanceOf(OfflineQueueError);
    expect(api.get).not.toHaveBeenCalled();
  });

  it('重复提交：连续两次拉取均命中同一端点（幂等）', async () => {
    const api = makeApi();
    await fetchOfflineQueue(api, 10);
    await fetchOfflineQueue(api, 10);
    expect(api.get).toHaveBeenCalledTimes(2);
    expect(api.get).toHaveBeenNthCalledWith(1, OFFLINE_QUEUE_ENDPOINT, { query: { limit: 10 } });
    expect(api.get).toHaveBeenNthCalledWith(2, OFFLINE_QUEUE_ENDPOINT, { query: { limit: 10 } });
  });
});

describe('retryOfflineQueueItem', () => {
  it('正常路径：POST 重试端点并返回状态', async () => {
    const api = makeApi();
    const res = await retryOfflineQueueItem(api, 'q-1');
    expect(api.post).toHaveBeenCalledWith(`${OFFLINE_QUEUE_ENDPOINT}/q-1/retry`, {});
    expect(res).toEqual({ id: 'q-1', status: 'syncing' });
  });

  it('参数非法：空 id 抛 E_INVALID_ID 且不发起请求', async () => {
    const api = makeApi();
    await expect(retryOfflineQueueItem(api, '  ')).rejects.toBeInstanceOf(OfflineQueueError);
    expect(api.post).not.toHaveBeenCalled();
  });

  it('重复提交：同一 id 连续重试均命中同一端点（幂等）', async () => {
    const api = makeApi();
    await retryOfflineQueueItem(api, 'q-1');
    await retryOfflineQueueItem(api, 'q-1');
    expect(api.post).toHaveBeenCalledTimes(2);
    expect(api.post).toHaveBeenNthCalledWith(1, `${OFFLINE_QUEUE_ENDPOINT}/q-1/retry`, {});
    expect(api.post).toHaveBeenNthCalledWith(2, `${OFFLINE_QUEUE_ENDPOINT}/q-1/retry`, {});
  });
});
