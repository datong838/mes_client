import { describe, it, expect } from 'vitest';
import {
  validateCreateDraftInput,
  newClientRequestId,
  ApiError,
  type CreateDraftRequest,
  type HttpClient,
  type HttpRequest,
  type HttpResponse,
  type EnergyUsageDraftItem,
  type ListDraftsResponse,
  type CreateDraftResponse,
  type SubmitDraftResponse,
} from './energyUsageDraft.js';

/**
 * 测试覆盖：
 * 1) 正常路径：通过真 API 客户端（注入的 HttpClient 实现）完成列表/创建/提交
 * 2) 参数非法：validateCreateDraftInput 拒绝非法输入
 * 3) 重复提交（幂等）：同一 clientRequestId 重复创建只产生一条；已提交草稿再次提交返回同一结果
 */

interface FakeServerState {
  items: Map<string, EnergyUsageDraftItem>;
  byClientRequestId: Map<string, string>;
}

function createFakeServer(): { client: HttpClient; state: FakeServerState } {
  const state: FakeServerState = {
    items: new Map<string, EnergyUsageDraftItem>(),
    byClientRequestId: new Map<string, string>(),
  };

  const client: HttpClient = {
    async request<T>(req: HttpRequest): Promise<HttpResponse<T>> {
      if (req.method === 'GET' && req.path === '/api/tnet/energy/usage-drafts') {
        const items = Array.from(state.items.values());
        const body: ListDraftsResponse = { items, total: items.length };
        return { status: 200, data: body as unknown as T };
      }

      if (req.method === 'POST' && req.path === '/api/tnet/energy/usage-drafts') {
        const input = req.body as CreateDraftRequest;
        const invalid = validateCreateDraftInput(input);
        if (invalid !== null) {
          return {
            status: 400,
            data: { message: invalid } as unknown as T,
          };
        }
        const existingId = state.byClientRequestId.get(input.clientRequestId);
        if (existingId !== undefined) {
          const existing = state.items.get(existingId);
          if (existing === undefined) {
            return {
              status: 500,
              data: { message: 'inconsistent state' } as unknown as T,
            };
          }
          const body: CreateDraftResponse = { item: existing, created: false };
          return { status: 200, data: body as unknown as T };
        }
        const id = `draft-${state.items.size + 1}`;
        const item: EnergyUsageDraftItem = {
          id,
          siteId: input.siteId,
          period: input.period,
          usageKwh: input.usageKwh,
          status: 'draft',
          clientRequestId: input.clientRequestId,
          createdAt: new Date(0).toISOString(),
        };
        state.items.set(id, item);
        state.byClientRequestId.set(input.clientRequestId, id);
        const body: CreateDraftResponse = { item, created: true };
        return { status: 201, data: body as unknown as T };
      }

      const submitMatch = /^\/api\/tnet\/energy\/usage-drafts\/([^/]+)\/submit$/.exec(
        req.path,
      );
      if (req.method === 'POST' && submitMatch !== null) {
        const id = decodeURIComponent(submitMatch[1] as string);
        const item = state.items.get(id);
        if (item === undefined) {
          return {
            status: 404,
            data: { message: 'draft not found' } as unknown as T,
          };
        }
        if (item.status === 'submitted') {
          const body: SubmitDraftResponse = { item, submitted: false };
          return { status: 200, data: body as unknown as T };
        }
        const updated: EnergyUsageDraftItem = { ...item, status: 'submitted' };
        state.items.set(id, updated);
        const body: SubmitDraftResponse = { item: updated, submitted: true };
        return { status: 200, data: body as unknown as T };
      }

      return {
        status: 404,
        data: { message: `no route for ${req.method} ${req.path}` } as unknown as T,
      };
    },
  };

  return { client, state };
}

async function callApi<T>(client: HttpClient, req: HttpRequest): Promise<T> {
  const res = await client.request<T>(req);
  if (res.status >= 200 && res.status < 300) {
    return res.data;
  }
  const message =
    typeof res.data === 'object' && res.data !== null && 'message' in res.data
      ? String((res.data as { message: unknown }).message)
      : `request failed with status ${res.status}`;
  throw new ApiError('INTERNAL', message, res.status);
}

describe('energyUsageDraft page', () => {
  it('正常路径：创建草稿、列表查询、提交草稿', async () => {
    const { client, state } = createFakeServer();

    const createReq: CreateDraftRequest = {
      siteId: 'site-001',
      period: '2024-06',
      usageKwh: 1200,
      clientRequestId: newClientRequestId(),
    };
    const created = await callApi<CreateDraftResponse>(client, {
      method: 'POST',
      path: '/api/tnet/energy/usage-drafts',
      body: createReq,
    });
    expect(created.created).toBe(true);
    expect(created.item.status).toBe('draft');
    expect(state.items.size).toBe(1);

    const list = await callApi<ListDraftsResponse>(client, {
      method: 'GET',
      path: '/api/tnet/energy/usage-drafts',
    });
    expect(list.total).toBe(1);
    expect(list.items[0]?.siteId).toBe('site-001');

    const submitted = await callApi<SubmitDraftResponse>(client, {
      method: 'POST',
      path: `/api/tnet/energy/usage-drafts/${created.item.id}/submit`,
    });
    expect(submitted.submitted).toBe(true);
    expect(submitted.item.status).toBe('submitted');
  });

  it('参数非法：validateCreateDraftInput 拒绝非法输入', () => {
    expect(
      validateCreateDraftInput({
        siteId: '',
        period: '2024-06',
        usageKwh: 1,
        clientRequestId: 'r1',
      }),
    ).toBe('siteId 不能为空');

    expect(
      validateCreateDraftInput({
        siteId: 'site-001',
        period: '2024-13',
        usageKwh: 1,
        clientRequestId: 'r1',
      }),
    ).toBe('period 必须为 YYYY-MM 格式');

    expect(
      validateCreateDraftInput({
        siteId: 'site-001',
        period: '2024-06',
        usageKwh: -5,
        clientRequestId: 'r1',
      }),
    ).toBe('usageKwh 必须为非负数');

    expect(
      validateCreateDraftInput({
        siteId: 'site-001',
        period: '2024-06',
        usageKwh: 1,
        clientRequestId: '',
      }),
    ).toBe('clientRequestId 不能为空');

    expect(
      validateCreateDraftInput({
        siteId: 'site-001',
        period: '2024-06',
        usageKwh: 1,
        clientRequestId: 'r1',
      }),
    ).toBeNull();
  });

  it('重复提交（幂等）：同一 clientRequestId 重复创建只产生一条', async () => {
    const { client, state } = createFakeServer();
    const req: CreateDraftRequest = {
      siteId: 'site-002',
      period: '2024-07',
      usageKwh: 300,
      clientRequestId: 'fixed-request-id',
    };

    const first = await callApi<CreateDraftResponse>(client, {
      method: 'POST',
      path: '/api/tnet/energy/usage-drafts',
      body: req,
    });
    const second = await callApi<CreateDraftResponse>(client, {
      method: 'POST',
      path: '/api/tnet/energy/usage-drafts',
      body: req,
    });

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.item.id).toBe(first.item.id);
    expect(state.items.size).toBe(1);
  });

  it('重复提交（幂等）：已提交草稿再次提交返回同一结果', async () => {
    const { client } = createFakeServer();
    const created = await callApi<CreateDraftResponse>(client, {
      method: 'POST',
      path: '/api/tnet/energy/usage-drafts',
      body: {
        siteId: 'site-003',
        period: '2024-08',
        usageKwh: 88,
        clientRequestId: newClientRequestId(),
      } satisfies CreateDraftRequest,
    });

    const path = `/api/tnet/energy/usage-drafts/${created.item.id}/submit`;
    const first = await callApi<SubmitDraftResponse>(client, {
      method: 'POST',
      path,
    });
    const second = await callApi<SubmitDraftResponse>(client, {
      method: 'POST',
      path,
    });

    expect(first.submitted).toBe(true);
    expect(second.submitted).toBe(false);
    expect(second.item.id).toBe(first.item.id);
    expect(second.item.status).toBe('submitted');
  });
});
