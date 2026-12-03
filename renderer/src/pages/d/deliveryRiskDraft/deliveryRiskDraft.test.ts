import { describe, it, expect, vi } from 'vitest';
import {
  createDeliveryRiskDraftService,
  validateCreateDraftInput,
  draftFingerprint,
  ValidationError,
  ERROR_CODES,
  type HttpClient,
  type CreateDraftInput,
  type DeliveryRiskDraft,
  type ListDraftsResponse,
} from './deliveryRiskDraft.js';

function makeDraft(overrides: Partial<DeliveryRiskDraft> = {}): DeliveryRiskDraft {
  return {
    id: 'draft-1',
    shipmentId: 'SHIP-001',
    title: '延迟风险',
    riskLevel: 'high',
    status: 'draft',
    description: '港口拥堵',
    owner: 'alice',
    dueDate: '2025-01-31',
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
    ...overrides,
  };
}

function validInput(overrides: Partial<CreateDraftInput> = {}): CreateDraftInput {
  return {
    shipmentId: 'SHIP-001',
    title: '延迟风险',
    riskLevel: 'high',
    description: '港口拥堵',
    owner: 'alice',
    dueDate: '2025-01-31',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0 }) as ListDraftsResponse),
    post: vi.fn(async () => makeDraft()),
    ...overrides,
  } as unknown as HttpClient;
}

describe('deliveryRiskDraft service', () => {
  it('正常路径：创建草稿并调用真 API 客户端', async () => {
    const http = makeHttp();
    const service = createDeliveryRiskDraftService(http);
    const created = await service.createDraft(validInput());

    expect(created.id).toBe('draft-1');
    expect(http.post).toHaveBeenCalledTimes(1);
    expect(http.post).toHaveBeenCalledWith('/api/tnet/delivery/risk-drafts', {
      shipmentId: 'SHIP-001',
      title: '延迟风险',
      riskLevel: 'high',
      description: '港口拥堵',
      owner: 'alice',
      dueDate: '2025-01-31',
    });
  });

  it('列表查询透传 shipmentId 与分页参数（服务端已改真分页）', async () => {
    const http = makeHttp({
      get: vi.fn(async () => ({ items: [makeDraft()], total: 6319 }) as ListDraftsResponse),
    });
    const service = createDeliveryRiskDraftService(http);
    const res = await service.listDrafts('SHIP-001', 3, 20);

    expect(res.total).toBe(6319);
    expect(res.items).toHaveLength(1);
    expect(http.get).toHaveBeenCalledWith('/api/tnet/delivery/risk-drafts', {
      shipmentId: 'SHIP-001',
      page: 3,
      pageSize: 20,
    });
  });

  it('不传分页时给默认值 1 / 20，避免服务端拿不到 page', async () => {
    const http = makeHttp({ get: vi.fn(async () => ({ items: [], total: 0 }) as ListDraftsResponse) });
    const service = createDeliveryRiskDraftService(http);
    await service.listDrafts();
    expect(http.get).toHaveBeenCalledWith('/api/tnet/delivery/risk-drafts', {
      shipmentId: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('byLevel / asOf / dirtyDates 透传给页面（派生段的口径证据）', async () => {
    const http = makeHttp({
      get: vi.fn(async () => ({
        items: [],
        total: 6319,
        asOf: '2026-12-03',
        byLevel: { high: 6003, medium: 229, low: 87 },
        dirtyDates: 1,
        note: '派生',
      }) as ListDraftsResponse),
    });
    const service = createDeliveryRiskDraftService(http);
    const res = await service.listDrafts(undefined, 1, 20);
    expect(res.byLevel).toEqual({ high: 6003, medium: 229, low: 87 });
    expect(res.asOf).toBe('2026-12-03');
    expect(res.dirtyDates).toBe(1);
  });

  it('参数非法：空 shipmentId 抛出校验错误且不调用 API', async () => {
    const http = makeHttp();
    const service = createDeliveryRiskDraftService(http);

    await expect(service.createDraft(validInput({ shipmentId: '   ' }))).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_SHIPMENT_ID,
    });
    expect(http.post).not.toHaveBeenCalled();
  });

  it('参数非法：非法 riskLevel 与 dueDate 被拒绝', () => {
    expect(() => validateCreateDraftInput(validInput({ riskLevel: 'unknown' as never }))).toThrow(
      ValidationError,
    );
    expect(() => validateCreateDraftInput(validInput({ dueDate: '2025/01/31' }))).toThrow(
      ValidationError,
    );
  });

  it('重复提交（幂等）：相同输入指纹一致，服务端重复提交返回同一草稿', async () => {
    const existing = makeDraft();
    const http = makeHttp({ post: vi.fn(async () => existing) } as unknown as Parameters<typeof makeHttp>[0]);
    const service = createDeliveryRiskDraftService(http);

    const input = validInput();
    const fp1 = draftFingerprint(input);
    const fp2 = draftFingerprint({ ...input });
    expect(fp1).toBe(fp2);

    const first = await service.createDraft(input);
    const second = await service.createDraft(input);
    expect(first.id).toBe(second.id);
    expect(http.post).toHaveBeenCalledTimes(2);
  });
});
