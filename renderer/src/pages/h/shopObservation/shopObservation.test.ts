import { describe, expect, it, vi } from 'vitest';
import {
  ObservationError,
  buildIdempotencyKey,
  createObservationHandler,
  createObservationRepo,
  createObservationService,
  statusLabel,
  validateCreateInput,
  type CreateObservationInput,
  type HttpClient,
  type ListObservationResult,
  type ShopObservation,
} from './shopObservation.js';

function makeObservation(overrides: Partial<ShopObservation> = {}): ShopObservation {
  return {
    id: 'obs-1',
    shopId: 'shop-1',
    title: '货架陈列不规范',
    detail: '端架商品未按陈列图摆放',
    status: 'open',
    observer: '张三',
    observedAt: '2024-05-01T08:00:00.000Z',
    createdAt: '2024-05-01T08:00:00.000Z',
    updatedAt: '2024-05-01T08:00:00.000Z',
    ...overrides,
  };
}

function makeInput(overrides: Partial<CreateObservationInput> = {}): CreateObservationInput {
  return {
    shopId: 'shop-1',
    title: '货架陈列不规范',
    detail: '端架商品未按陈列图摆放',
    observer: '张三',
    observedAt: '2024-05-01T08:00:00.000Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeObservation()], total: 1, page: 1, pageSize: 20 })),
    post: vi.fn(async () => makeObservation()),
    patch: vi.fn(async () => makeObservation({ status: 'in_progress' })),
    ...overrides,
  } as unknown as HttpClient;
}

function makeHandler(http: HttpClient = makeHttp()) {
  return createObservationHandler(createObservationService(createObservationRepo(http)));
}

describe('shopObservation 正常路径', () => {
  it('列表查询返回真实 API 数据', async () => {
    const http = makeHttp();
    const handler = makeHandler(http);
    const result: ListObservationResult = await handler.handleList({ shopId: 'shop-1', page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.title).toBe('货架陈列不规范');
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('提交观察事项成功并调用 POST', async () => {
    const http = makeHttp();
    const handler = makeHandler(http);
    const created = await handler.handleSubmit(makeInput());
    expect(created.id).toBe('obs-1');
    expect(http.post).toHaveBeenCalledTimes(1);
    expect(http.post).toHaveBeenCalledWith(
      '/api/tnet/shop-observations',
      expect.objectContaining({ shopId: 'shop-1', title: '货架陈列不规范' }),
    );
  });

  it('状态流转调用 PATCH 并返回新状态', async () => {
    const http = makeHttp();
    const handler = makeHandler(http);
    const updated = await handler.handleChangeStatus('obs-1', 'in_progress');
    expect(updated.status).toBe('in_progress');
    expect(http.patch).toHaveBeenCalledWith('/api/tnet/shop-observations/obs-1', { status: 'in_progress' });
  });

  it('状态标签映射正确', () => {
    expect(statusLabel('open')).toBe('待处理');
    expect(statusLabel('in_progress')).toBe('处理中');
    expect(statusLabel('closed')).toBe('已关闭');
  });
});

describe('shopObservation 参数非法', () => {
  it('标题过短抛出 INVALID_ARGUMENT', async () => {
    const handler = makeHandler();
    await expect(handler.handleSubmit(makeInput({ title: 'a' }))).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
  });

  it('观察时间非法抛出 INVALID_ARGUMENT', () => {
    expect(() => validateCreateInput(makeInput({ observedAt: 'not-a-date' }))).toThrow(ObservationError);
    try {
      validateCreateInput(makeInput({ observedAt: 'not-a-date' }));
    } catch (err) {
      expect((err as ObservationError).code).toBe('INVALID_ARGUMENT');
    }
  });

  it('分页参数非法抛出 INVALID_ARGUMENT', async () => {
    const handler = makeHandler();
    await expect(handler.handleList({ page: 0, pageSize: 20 })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
    await expect(handler.handleList({ page: 1, pageSize: 999 })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
  });

  it('非法状态值抛出 INVALID_ARGUMENT', async () => {
    const handler = makeHandler();
    await expect(
      handler.handleChangeStatus('obs-1', 'unknown' as unknown as 'open'),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
  });
});

describe('shopObservation 重复提交（幂等）', () => {
  it('相同幂等键第二次提交抛出 DUPLICATE_SUBMISSION', async () => {
    const http = makeHttp();
    const handler = makeHandler(http);
    const input = makeInput();
    await handler.handleSubmit(input);
    await expect(handler.handleSubmit(input)).rejects.toMatchObject({
      code: 'DUPLICATE_SUBMISSION',
    });
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('幂等键由门店/标题/观察时间构成', () => {
    const key = buildIdempotencyKey(makeInput());
    expect(key).toBe('shop-1|货架陈列不规范|2024-05-01T08:00:00.000Z');
  });

  it('不同观察时间视为不同提交', async () => {
    const http = makeHttp();
    const handler = makeHandler(http);
    await handler.handleSubmit(makeInput());
    await handler.handleSubmit(makeInput({ observedAt: '2024-05-02T08:00:00.000Z' }));
    expect(http.post).toHaveBeenCalledTimes(2);
  });
});
