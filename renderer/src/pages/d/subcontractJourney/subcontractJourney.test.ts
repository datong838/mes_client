import { describe, expect, it, vi } from 'vitest';
import {
  canTransition,
  createSubcontractJourneyRepo,
  makeIdempotencyKey,
  progressPercent,
  statusLabel,
  validateAdvance,
  validateFilter,
  type AdvanceDispatchRequest,
  type AdvanceDispatchResponse,
  type SubcontractDispatchItem,
  type SubcontractDispatchListResponse,
  type TypedHttpClient,
} from './subcontractJourney.js';

function makeItem(overrides: Partial<SubcontractDispatchItem> = {}): SubcontractDispatchItem {
  return {
    id: 'DSP-001',
    orderNo: 'SO-2024-0001',
    supplierName: '华东精密加工厂',
    productName: '法兰盘 A',
    quantity: 100,
    receivedQuantity: 0,
    status: 'DISPATCHED',
    dispatchedAt: '2024-05-01T08:00:00Z',
    dueAt: '2024-05-20T08:00:00Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<TypedHttpClient> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0 })),
    post: vi.fn(async () => ({ id: 'DSP-001', status: 'IN_PROGRESS', receivedQuantity: 0 })),
    ...overrides,
  } as TypedHttpClient;
}

describe('validateFilter', () => {
  it('正常路径：合法入参返回规范化过滤条件', () => {
    const result = validateFilter({ keyword: '  法兰  ', status: 'IN_PROGRESS', page: 2, pageSize: 50 });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual({
        keyword: '法兰',
        status: 'IN_PROGRESS',
        page: 2,
        pageSize: 50,
      });
    }
  });

  it('参数非法：非法状态与越界分页返回 E_INVALID_FILTER', () => {
    const badStatus = validateFilter({ status: 'UNKNOWN' });
    expect(badStatus.ok).toBe(false);
    if (!badStatus.ok) {
      expect(badStatus.error.code).toBe('E_INVALID_FILTER');
    }

    const badPage = validateFilter({ page: 0 });
    expect(badPage.ok).toBe(false);

    const badPageSize = validateFilter({ pageSize: 1000 });
    expect(badPageSize.ok).toBe(false);

    const longKeyword = validateFilter({ keyword: 'x'.repeat(65) });
    expect(longKeyword.ok).toBe(false);
  });

  it('重复提交：相同入参多次校验结果稳定且幂等键一致', () => {
    const a = validateFilter({ keyword: '法兰', status: 'DISPATCHED' });
    const b = validateFilter({ keyword: '法兰', status: 'DISPATCHED' });
    expect(a).toEqual(b);
    expect(makeIdempotencyKey('DSP-001', 'IN_PROGRESS')).toBe(
      makeIdempotencyKey('DSP-001', 'IN_PROGRESS'),
    );
  });
});

describe('validateAdvance / canTransition', () => {
  it('正常路径：合法流转通过校验', () => {
    const item = makeItem({ status: 'DISPATCHED' });
    expect(canTransition('DISPATCHED', 'IN_PROGRESS')).toBe(true);
    expect(validateAdvance(item, 'IN_PROGRESS')).toBeNull();

    const qcItem = makeItem({ status: 'QC_PENDING', receivedQuantity: 100 });
    expect(validateAdvance(qcItem, 'COMPLETED', 100)).toBeNull();
  });

  it('参数非法：非法流转与超量收货返回 E_INVALID_TRANSITION', () => {
    const item = makeItem({ status: 'DISPATCHED' });
    const invalid = validateAdvance(item, 'COMPLETED');
    expect(invalid?.code).toBe('E_INVALID_TRANSITION');

    const qcItem = makeItem({ status: 'QC_PENDING', receivedQuantity: 10 });
    const over = validateAdvance(qcItem, 'COMPLETED', 999);
    expect(over?.code).toBe('E_INVALID_TRANSITION');

    const negative = validateAdvance(qcItem, 'COMPLETED', -1);
    expect(negative?.code).toBe('E_INVALID_TRANSITION');
  });

  it('重复提交：终态不可再次流转', () => {
    expect(canTransition('COMPLETED', 'COMPLETED')).toBe(false);
    expect(canTransition('CANCELLED', 'IN_PROGRESS')).toBe(false);
    const completed = makeItem({ status: 'COMPLETED', receivedQuantity: 100 });
    expect(validateAdvance(completed, 'COMPLETED', 100)?.code).toBe('E_INVALID_TRANSITION');
  });
});

describe('createSubcontractJourneyRepo', () => {
  it('正常路径：list 与 advance 调用真 API 路径并透传参数', async () => {
    const listResponse: SubcontractDispatchListResponse = { items: [makeItem()], total: 1 };
    const advanceResponse: AdvanceDispatchResponse = {
      id: 'DSP-001',
      status: 'IN_PROGRESS',
      receivedQuantity: 0,
    } as unknown as AdvanceDispatchResponse;
    const get = vi.fn(async () => listResponse);
    const post = vi.fn(async () => advanceResponse);
    const repo = createSubcontractJourneyRepo(makeHttp({ get, post } as unknown as Parameters<typeof makeHttp>[0]));

    const listed = await repo.list({ keyword: '法兰', status: 'DISPATCHED', page: 1, pageSize: 20 });
    expect(listed.total).toBe(1);
    expect(get).toHaveBeenCalledWith('/api/tnet/subcontract/dispatch/list', {
      page: 1,
      pageSize: 20,
      keyword: '法兰',
      status: 'DISPATCHED',
    });

    const body: AdvanceDispatchRequest = { targetStatus: 'IN_PROGRESS' } as unknown as AdvanceDispatchRequest;
    const advanced = await repo.advance('DSP-001', body);
    expect(advanced.status).toBe('IN_PROGRESS');
    expect(post).toHaveBeenCalledWith(
      '/api/tnet/subcontract/dispatch/DSP-001/advance',
      body,
    );
  });

  it('参数非法：id 含特殊字符时进行 URL 编码', async () => {
    const post = vi.fn(async () => ({
      id: 'A/B',
      status: 'IN_PROGRESS',
      receivedQuantity: 0,
    }));
    const repo = createSubcontractJourneyRepo(makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]));
    await repo.advance('A/B', { targetStatus: 'IN_PROGRESS' });
    expect(post).toHaveBeenCalledWith(
      '/api/tnet/subcontract/dispatch/A%2FB/advance',
      { targetStatus: 'IN_PROGRESS' },
    );
  });

  it('重复提交：相同请求重复调用产生相同调用参数（幂等键稳定）', async () => {
    const post = vi.fn(async () => ({
      id: 'DSP-001',
      status: 'IN_PROGRESS',
      receivedQuantity: 0,
    }));
    const repo = createSubcontractJourneyRepo(makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]));
    const body: AdvanceDispatchRequest = { targetStatus: 'IN_PROGRESS' };
    await repo.advance('DSP-001', body);
    await repo.advance('DSP-001', body);
    expect(post).toHaveBeenCalledTimes(2);
    const firstCall = post.mock.calls[0] as unknown as [string, AdvanceDispatchRequest];
    const secondCall = post.mock.calls[1] as unknown as [string, AdvanceDispatchRequest];
    expect(firstCall[0]).toBe(secondCall[0]);
    expect(firstCall[1]).toEqual(secondCall[1]);
    expect(makeIdempotencyKey('DSP-001', 'IN_PROGRESS')).toBe('DSP-001::IN_PROGRESS');
  });
});

describe('展示辅助', () => {
  it('正常路径：状态标签与进度百分比正确', () => {
    expect(statusLabel('IN_PROGRESS')).toBe('加工中');
    expect(progressPercent(makeItem({ quantity: 100, receivedQuantity: 40 }))).toBe(40);
  });

  it('参数非法：数量为 0 或负数时进度为 0 且不越界', () => {
    expect(progressPercent(makeItem({ quantity: 0, receivedQuantity: 10 }))).toBe(0);
    expect(progressPercent(makeItem({ quantity: 100, receivedQuantity: 200 }))).toBe(100);
  });

  it('重复提交：进度计算为纯函数，多次调用结果一致', () => {
    const item = makeItem({ quantity: 3, receivedQuantity: 1 });
    expect(progressPercent(item)).toBe(progressPercent(item));
    expect(progressPercent(item)).toBe(33);
  });
});
