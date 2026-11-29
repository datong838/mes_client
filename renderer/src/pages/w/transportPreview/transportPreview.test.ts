import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  fetchTransportPreview,
  TransportPreviewError,
  ERROR_CODES,
  TRANSPORT_PREVIEW_ENDPOINT,
  type HttpClientLike,
  type TransportPreviewResult,
} from './transportPreview.js';

function makeClient(result: TransportPreviewResult): HttpClientLike {
  return {
    get: vi.fn(async () => result),
  } as unknown as HttpClientLike;
}

const sample: TransportPreviewResult = {
  items: [
    {
      consignmentId: 'c-1',
      consignmentNo: 'TN20240001',
      carrier: '顺丰',
      origin: '上海',
      destination: '北京',
      status: 'signed',
      dispatchedAt: '2024-01-01T08:00:00Z',
      deliveredAt: '2024-01-02T08:00:00Z',
      signedAt: '2024-01-02T09:00:00Z',
      signee: '张三',
      goodsCount: 3,
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('validateQuery', () => {
  it('正常路径: 缺省值被规范化', () => {
    const q = validateQuery({});
    expect(q).toEqual({ keyword: '', status: 'all', page: 1, pageSize: 20 });
  });

  it('参数非法: pageSize 越界抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ pageSize: 0 })).toThrowError(TransportPreviewError);
    try {
      validateQuery({ pageSize: 999 });
    } catch (e) {
      expect((e as TransportPreviewError).code).toBe(ERROR_CODES.INVALID_QUERY);
    }
  });

  it('参数非法: status 非法值抛错', () => {
    expect(() => validateQuery({ status: 'unknown' as never })).toThrowError(/status 非法/);
  });
});

describe('fetchTransportPreview', () => {
  it('正常路径: 调用真 API 端点并返回结果', async () => {
    const client = makeClient(sample);
    const res = await fetchTransportPreview(client, { keyword: 'TN', status: 'signed', page: 1, pageSize: 20 });
    expect(res.total).toBe(1);
    expect(res.items[0]?.consignmentNo).toBe('TN20240001');
    expect(client.get).toHaveBeenCalledWith(TRANSPORT_PREVIEW_ENDPOINT, {
      page: 1,
      pageSize: 20,
      keyword: 'TN',
      status: 'signed',
    });
  });

  it('参数非法: 不发起请求直接抛错', async () => {
    const client = makeClient(sample);
    await expect(fetchTransportPreview(client, { page: -1 })).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_QUERY,
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交(幂等): 相同查询多次调用结果一致且参数相同', async () => {
    const client = makeClient(sample);
    const q = { keyword: 'TN', status: 'all' as const, page: 1, pageSize: 20 };
    const r1 = await fetchTransportPreview(client, q);
    const r2 = await fetchTransportPreview(client, q);
    expect(r1).toEqual(r2);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls.length).toBe(2);
    expect(calls[0]).toEqual(calls[1]);
  });

  it('异常路径: 客户端报错包装为 FETCH_FAILED', async () => {
    const client: HttpClientLike = {
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(fetchTransportPreview(client, {})).rejects.toMatchObject({
      code: ERROR_CODES.FETCH_FAILED,
    });
  });
});
