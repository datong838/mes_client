import { describe, it, expect, vi } from 'vitest';
import {
  fetchDesignVersions,
  validateQuery,
  DesignVersionsError,
  type HttpClient,
  type DesignVersionsPage,
} from './designVersions.js';

function makeClient(impl: (path: string, query?: Record<string, string | number | undefined>) => Promise<unknown>): HttpClient {
  return {
    get: vi.fn(impl) as unknown as HttpClient['get'],
  };
}

const samplePage: DesignVersionsPage = {
  items: [
    {
      id: 'v1',
      productId: 'p-1',
      version: '1.0.0',
      status: 'released',
      author: 'alice',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-02T00:00:00Z',
      note: 'first release',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('validateQuery', () => {
  it('正常路径：合法入参返回规范化结果', () => {
    const q = validateQuery({ productId: '  p-1  ', page: 2, pageSize: 10, status: 'draft' });
    expect(q.productId).toBe('p-1');
    expect(q.page).toBe(2);
    expect(q.pageSize).toBe(10);
    expect(q.status).toBe('draft');
  });

  it('参数非法：productId 为空抛 INVALID_PRODUCT_ID', () => {
    expect(() => validateQuery({ productId: '   ' })).toThrowError(DesignVersionsError);
    try {
      validateQuery({ productId: '' });
    } catch (e) {
      expect((e as DesignVersionsError).code).toBe('INVALID_PRODUCT_ID');
    }
  });

  it('参数非法：pageSize 越界抛 INVALID_PAGE_SIZE', () => {
    try {
      validateQuery({ productId: 'p-1', pageSize: 999 });
      throw new Error('should throw');
    } catch (e) {
      expect(e).toBeInstanceOf(DesignVersionsError);
      expect((e as DesignVersionsError).code).toBe('INVALID_PAGE_SIZE');
    }
  });
});

describe('fetchDesignVersions', () => {
  it('正常路径：调用真 API 并返回分页数据', async () => {
    const client = makeClient(async () => samplePage);
    const res = await fetchDesignVersions(client, { productId: 'p-1' });
    expect(res.total).toBe(1);
    expect(res.items[0]?.version).toBe('1.0.0');
    expect(client.get).toHaveBeenCalledWith('/api/tnet/page/designVersions', {
      productId: 'p-1',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：不发起请求直接抛错', async () => {
    const client = makeClient(async () => samplePage);
    await expect(fetchDesignVersions(client, { productId: '' })).rejects.toMatchObject({
      code: 'INVALID_PRODUCT_ID',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同入参多次调用结果一致且请求参数相同', async () => {
    const client = makeClient(async () => samplePage);
    const q = { productId: 'p-1', page: 1, pageSize: 20 } as const;
    const r1 = await fetchDesignVersions(client, q);
    const r2 = await fetchDesignVersions(client, q);
    expect(r1).toEqual(r2);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls.length).toBe(2);
    expect(calls[0]).toEqual(calls[1]);
  });

  it('网络错误：包装为 NETWORK_ERROR', async () => {
    const client = makeClient(async () => {
      throw new Error('boom');
    });
    await expect(fetchDesignVersions(client, { productId: 'p-1' })).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});
