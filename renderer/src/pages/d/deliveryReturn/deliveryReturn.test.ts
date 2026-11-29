import { describe, it, expect, vi } from 'vitest';
import {
  DeliveryReturnError,
  fetchDeliveryReturnPage,
  submitFollowUp,
  validateFollowUp,
  validatePageQuery,
  type DeliveryReturnApiClient,
  type DeliveryReturnPageResult,
} from './deliveryReturn.js';

function createClient(overrides?: Partial<DeliveryReturnApiClient>): DeliveryReturnApiClient {
  return {
    get: vi.fn(async () => ({
      items: [
        {
          id: 'r1',
          shipmentNo: 'SR-001',
          customerName: '客户A',
          returnReason: '包装破损',
          quantity: 3,
          status: 'PENDING',
          createdAt: '2024-01-01T00:00:00Z',
          followUpNote: '',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    })) as unknown as DeliveryReturnApiClient['get'],
    post: vi.fn(async () => ({ ok: true })) as unknown as DeliveryReturnApiClient['post'],
    ...overrides,
  };
}

describe('validatePageQuery', () => {
  it('正常路径：默认值补齐', () => {
    const q = validatePageQuery({});
    expect(q).toEqual({ keyword: '', status: 'ALL', page: 1, pageSize: 20 });
  });

  it('参数非法：page 非正整数', () => {
    expect(() => validatePageQuery({ page: 0 })).toThrowError(DeliveryReturnError);
    try {
      validatePageQuery({ page: -1 });
    } catch (err) {
      expect((err as DeliveryReturnError).code).toBe('INVALID_QUERY');
    }
  });

  it('参数非法：status 非法值', () => {
    expect(() => validatePageQuery({ status: 'BAD' as never })).toThrowError(/status/);
  });
});

describe('fetchDeliveryReturnPage', () => {
  it('正常路径：返回分页数据', async () => {
    const client = createClient();
    const result: DeliveryReturnPageResult = await fetchDeliveryReturnPage(client, { page: 1, pageSize: 20 });
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：pageSize 超限', async () => {
    const client = createClient();
    await expect(fetchDeliveryReturnPage(client, { pageSize: 999 })).rejects.toMatchObject({
      code: 'INVALID_QUERY',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交/幂等：相同查询多次调用结果一致', async () => {
    const client = createClient();
    const a = await fetchDeliveryReturnPage(client, { keyword: 'SR', page: 1, pageSize: 20 });
    const b = await fetchDeliveryReturnPage(client, { keyword: 'SR', page: 1, pageSize: 20 });
    expect(a).toEqual(b);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});

describe('validateFollowUp', () => {
  it('正常路径：合法输入被 trim', () => {
    expect(validateFollowUp({ id: ' r1 ', note: ' 已联系客户 ' })).toEqual({ id: 'r1', note: '已联系客户' });
  });

  it('参数非法：id 为空', () => {
    expect(() => validateFollowUp({ id: '', note: '已联系客户' })).toThrowError(/id/);
  });

  it('参数非法：备注过短', () => {
    expect(() => validateFollowUp({ id: 'r1', note: 'a' })).toThrowError(/备注/);
  });
});

describe('submitFollowUp', () => {
  it('正常路径：提交成功并记录已提交', async () => {
    const client = createClient();
    const submitted = new Set<string>();
    const res = await submitFollowUp(client, { id: 'r1', note: '已联系客户' }, submitted);
    expect(res).toEqual({ id: 'r1', note: '已联系客户' });
    expect(submitted.has('r1')).toBe(true);
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：备注超长', async () => {
    const client = createClient();
    const submitted = new Set<string>();
    await expect(submitFollowUp(client, { id: 'r1', note: 'x'.repeat(501) }, submitted)).rejects.toMatchObject({
      code: 'INVALID_FOLLOW_UP',
    });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：同一 id 第二次提交被拒绝', async () => {
    const client = createClient();
    const submitted = new Set<string>();
    await submitFollowUp(client, { id: 'r1', note: '已联系客户' }, submitted);
    await expect(submitFollowUp(client, { id: 'r1', note: '再次跟进' }, submitted)).rejects.toMatchObject({
      code: 'DUPLICATE_SUBMIT',
    });
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});
