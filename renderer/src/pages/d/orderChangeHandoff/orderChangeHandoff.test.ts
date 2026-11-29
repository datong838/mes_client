import { describe, expect, it, vi } from 'vitest';
import {
  CHANGE_TYPE_LABEL,
  OrderChangeHandoffError,
  STATUS_LABEL,
  createOrderChangeHandoffHandler,
  createOrderChangeHandoffRepo,
  createOrderChangeHandoffService,
  formatHandoffAt,
  type OrderChangeBatchItem,
  type OrderChangeHandoffPage,
  type TypedHttpClient,
} from './orderChangeHandoff.js';

function makeItem(overrides: Partial<OrderChangeBatchItem> = {}): OrderChangeBatchItem {
  return {
    batchId: 'B-001',
    orderNo: 'SO-1001',
    skuCode: 'SKU-1',
    skuName: '测试商品',
    quantity: 3,
    unit: '件',
    changeType: 'UPDATE',
    status: 'PENDING',
    handoffAt: null,
    operator: 'alice',
    ...overrides,
  };
}

function makePage(items: OrderChangeBatchItem[]): OrderChangeHandoffPage {
  return { items, total: items.length, page: 1, pageSize: 20 };
}

function makeHttp(overrides: Partial<TypedHttpClient> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => makePage([makeItem()])),
    post: vi.fn(async () => ({
      batchId: 'B-001',
      status: 'HANDED_OVER',
      handoffAt: '2024-05-01T10:00:00.000Z',
    })),
    ...overrides,
  } as unknown as TypedHttpClient;
}

function buildHandler(http: TypedHttpClient) {
  const repo = createOrderChangeHandoffRepo(http);
  const service = createOrderChangeHandoffService(repo);
  return createOrderChangeHandoffHandler(service);
}

describe('orderChangeHandoff handler - 正常路径', () => {
  it('加载批次明细分页并透传查询参数', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);

    const result = await handler.handleLoad({ orderNo: 'SO-1001', status: 'PENDING', page: 1, pageSize: 20 });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.batchId).toBe('B-001');
    expect(http.get).toHaveBeenCalledTimes(1);
    expect(http.get).toHaveBeenCalledWith('/api/order/applyApprovedChange/batches', {
      orderNo: 'SO-1001',
      status: 'PENDING',
      page: 1,
      pageSize: 20,
    });
  });

  it('提交交接并返回交接结果', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);

    const result = await handler.handleHandoff('B-001');

    expect(result.status).toBe('HANDED_OVER');
    expect(result.batchId).toBe('B-001');
    expect(http.post).toHaveBeenCalledWith('/api/order/applyApprovedChange/handoff', {
      batchId: 'B-001',
    });
  });
});

describe('orderChangeHandoff handler - 参数非法', () => {
  it('page 非法时抛出 INVALID_QUERY 且不发起请求', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);

    await expect(
      handler.handleLoad({ page: 0, pageSize: 20 }),
    ).rejects.toMatchObject({ code: 'INVALID_QUERY' });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('pageSize 超限时抛出 INVALID_QUERY', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);

    await expect(
      handler.handleLoad({ page: 1, pageSize: 999 }),
    ).rejects.toBeInstanceOf(OrderChangeHandoffError);
    expect(http.get).not.toHaveBeenCalled();
  });

  it('batchId 为空时抛出 INVALID_BATCH_ID 且不发起请求', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);

    await expect(handler.handleHandoff('   ')).rejects.toMatchObject({
      code: 'INVALID_BATCH_ID',
    });
    expect(http.post).not.toHaveBeenCalled();
  });
});

describe('orderChangeHandoff handler - 重复提交（幂等）', () => {
  it('同一批次重复提交交接时服务端返回已交接状态，结果保持一致', async () => {
    const post = vi.fn(async () => ({
      batchId: 'B-001',
      status: 'HANDED_OVER',
      handoffAt: '2024-05-01T10:00:00.000Z',
    }));
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const handler = buildHandler(http);

    const first = await handler.handleHandoff('B-001');
    const second = await handler.handleHandoff('B-001');

    expect(first.status).toBe('HANDED_OVER');
    expect(second.status).toBe('HANDED_OVER');
    expect(second.batchId).toBe(first.batchId);
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('重复提交时网络错误被规范化为 NETWORK_ERROR', async () => {
    const post = vi.fn(async () => {
      throw new Error('socket hang up');
    });
    const http = makeHttp({ post });
    const handler = buildHandler(http);

    await expect(handler.handleHandoff('B-001')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
    await expect(handler.handleHandoff('B-001')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
    expect(post).toHaveBeenCalledTimes(2);
  });
});

describe('orderChangeHandoff 展示辅助', () => {
  it('标签映射与时间格式化正确', () => {
    expect(CHANGE_TYPE_LABEL.ADD).toBe('新增');
    expect(STATUS_LABEL.PENDING).toBe('待交接');
    expect(formatHandoffAt(null)).toBe('-');
    expect(formatHandoffAt('not-a-date')).toBe('not-a-date');
    expect(formatHandoffAt('2024-05-01T10:00:00.000Z')).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('响应格式非法时抛出 INVALID_RESPONSE', async () => {
    const http = makeHttp({ get: vi.fn(async () => ({ items: 'bad' })) } as unknown as Parameters<typeof makeHttp>[0]);
    const handler = buildHandler(http);

    await expect(handler.handleLoad({ page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });
});
