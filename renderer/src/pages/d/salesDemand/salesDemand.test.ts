import { describe, it, expect, vi } from 'vitest';
import {
  fetchSalesDemandList,
  authorizeDemandDraft,
  SalesDemandError,
  SALES_DEMAND_LIST_PATH,
  AUTHORIZE_DRAFT_PATH,
  type ApiClient,
  type SalesDemandListResponse,
  type AuthorizeDraftResponse,
} from './salesDemand.js';

function makeApi(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(),
    post: vi.fn(),
    ...overrides,
  } as ApiClient;
}

const sampleList: SalesDemandListResponse = {
  items: [
    {
      id: 'D-1',
      customerName: '客户A',
      demandTitle: '需求A',
      quantity: 10,
      expectedDate: '2025-01-01',
      status: 'DRAFT',
      updatedAt: '2024-12-01T00:00:00Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('fetchSalesDemandList', () => {
  it('正常路径：返回列表并携带分页参数', async () => {
    const get = vi.fn().mockResolvedValue(sampleList);
    const api = makeApi({ get });
    const res = await fetchSalesDemandList(api, 1, 20);
    expect(res.total).toBe(1);
    expect(res.items[0]?.id).toBe('D-1');
    expect(get).toHaveBeenCalledWith(SALES_DEMAND_LIST_PATH, { page: 1, pageSize: 20 });
  });

  it('参数非法：page/pageSize 越界抛 E_INVALID_*', async () => {
    const api = makeApi();
    await expect(fetchSalesDemandList(api, 0, 20)).rejects.toMatchObject({
      code: 'E_INVALID_PAGE',
    });
    await expect(fetchSalesDemandList(api, 1, 0)).rejects.toMatchObject({
      code: 'E_INVALID_PAGE_SIZE',
    });
    await expect(fetchSalesDemandList(api, 1, 999)).rejects.toBeInstanceOf(SalesDemandError);
  });

  it('重复提交（幂等）：相同分页重复请求结果一致且不产生副作用', async () => {
    const get = vi.fn().mockResolvedValue(sampleList);
    const api = makeApi({ get });
    const first = await fetchSalesDemandList(api, 1, 20);
    const second = await fetchSalesDemandList(api, 1, 20);
    expect(second).toEqual(first);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('authorizeDemandDraft', () => {
  const okResp: AuthorizeDraftResponse = {
    demandId: 'D-1',
    status: 'AUTHORIZED',
    authorizedAt: '2024-12-02T00:00:00Z',
  };

  it('正常路径：授权成功返回新状态', async () => {
    const post = vi.fn().mockResolvedValue(okResp);
    const api = makeApi({ post });
    const res = await authorizeDemandDraft(api, { demandId: 'D-1', operator: 'u1' });
    expect(res.status).toBe('AUTHORIZED');
    expect(post).toHaveBeenCalledWith(AUTHORIZE_DRAFT_PATH, { demandId: 'D-1', operator: 'u1' });
  });

  it('参数非法：demandId/operator 为空抛错', async () => {
    const api = makeApi();
    await expect(
      authorizeDemandDraft(api, { demandId: '', operator: 'u1' }),
    ).rejects.toMatchObject({ code: 'E_INVALID_DEMAND_ID' });
    await expect(
      authorizeDemandDraft(api, { demandId: 'D-1', operator: '' }),
    ).rejects.toMatchObject({ code: 'E_INVALID_OPERATOR' });
  });

  it('重复提交（幂等）：重复授权同一 demandId 返回一致结果', async () => {
    const post = vi.fn().mockResolvedValue(okResp);
    const api = makeApi({ post });
    const a = await authorizeDemandDraft(api, { demandId: 'D-1', operator: 'u1' });
    const b = await authorizeDemandDraft(api, { demandId: 'D-1', operator: 'u1' });
    expect(b).toEqual(a);
    expect(post).toHaveBeenCalledTimes(2);
  });
});
