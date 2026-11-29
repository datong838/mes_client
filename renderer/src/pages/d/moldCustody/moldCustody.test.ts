import { describe, expect, it, vi } from 'vitest';
import {
  MoldCustodyApiError,
  fetchMoldCustodyPage,
  validateQuery,
  type HttpClientLike,
  type MoldCustodyPage,
  type MoldCustodyQuery,
} from './moldCustody.js';

function makeClient(payload: unknown): HttpClientLike {
  return {
    get: vi.fn(async <T,>(_url: string, _params?: Record<string, string | number | undefined>): Promise<T> => {
      return payload as T;
    }),
  } as unknown as HttpClientLike;}

const baseQuery: MoldCustodyQuery = { page: 1, pageSize: 10 };

const samplePayload = {
  items: [
    {
      id: 'r1',
      moldCode: 'M-001',
      moldName: '前模',
      fromUser: '张三',
      toUser: '李四',
      fromDept: '注塑一车间',
      toDept: '注塑二车间',
      handoverAt: '2024-05-01 10:00:00',
      status: 'PENDING',
      remark: '正常交接',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 10,
};

describe('fetchMoldCustodyPage', () => {
  it('正常路径：返回解析后的分页数据', async () => {
    const client = makeClient(samplePayload);
    const result: MoldCustodyPage = await fetchMoldCustodyPage(client, {
      ...baseQuery,
      moldCode: 'M-001',
      status: 'PENDING',
    });
    expect(result.total).toBe(1);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].moldCode).toBe('M-001');
    expect(result.items[0].status).toBe('PENDING');
    expect(client.get).toHaveBeenCalledTimes(1);
    const call = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    expect(call[0]).toBe('/api/tnet/mold-custody');
    expect(call[1]).toMatchObject({ page: 1, pageSize: 10, moldCode: 'M-001', status: 'PENDING' });
  });

  it('参数非法：page 非法时抛 INVALID_QUERY 且不发起请求', async () => {
    const client = makeClient(samplePayload);
    await expect(fetchMoldCustodyPage(client, { page: 0, pageSize: 10 })).rejects.toMatchObject({
      code: 'INVALID_QUERY',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致', async () => {
    const client = makeClient(samplePayload);
    const first = await fetchMoldCustodyPage(client, baseQuery);
    const second = await fetchMoldCustodyPage(client, baseQuery);
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('响应格式非法：items 非数组时抛 INVALID_RESPONSE', async () => {
    const client = makeClient({ items: 'bad', total: 0, page: 1, pageSize: 10 });
    await expect(fetchMoldCustodyPage(client, baseQuery)).rejects.toBeInstanceOf(MoldCustodyApiError);
  });
});

describe('validateQuery', () => {
  it('正常路径：合法查询不抛错', () => {
    expect(() => validateQuery({ page: 1, pageSize: 20, status: 'ACCEPTED' })).not.toThrow();
  });

  it('参数非法：pageSize 越界抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 1, pageSize: 500 })).toThrowError(/pageSize/);
  });

  it('参数非法：status 非法值抛 INVALID_QUERY', () => {
    expect(() =>
      validateQuery({ page: 1, pageSize: 10, status: 'UNKNOWN' as MoldCustodyQuery['status'] }),
    ).toThrowError(/status/);
  });
});
