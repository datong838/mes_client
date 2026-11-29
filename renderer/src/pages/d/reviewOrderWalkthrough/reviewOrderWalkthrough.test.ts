import { describe, expect, it, vi } from 'vitest';
import {
  ErrorCodes,
  computeProgress,
  createWalkthroughRepo,
  loadWalkthrough,
  markStepVisited,
  mergeVisitedStep,
  sortSteps,
  validateOrderId,
  validateStepId,
  type ApiResult,
  type TypedHttpClient,
  type WalkthroughRoute,
  type WalkthroughStep,
} from './reviewOrderWalkthrough.js';

function makeStep(overrides: Partial<WalkthroughStep> = {}): WalkthroughStep {
  return {
    id: 'step-1',
    orderId: 'order-1',
    seq: 1,
    title: '确认订单',
    description: '确认订单信息',
    status: 'pending',
    visitedAt: null,
    ...overrides,
  };
}

function makeRoute(steps: WalkthroughStep[]): WalkthroughRoute {
  return {
    orderId: 'order-1',
    orderNo: 'SO-2024-0001',
    customerName: '示例客户',
    steps,
  };
}

function makeHttp(overrides: Partial<Record<keyof TypedHttpClient, unknown>> = {}): TypedHttpClient {
  return {
    get: vi.fn(async <T,>(): Promise<ApiResult<T>> => {
      throw new Error('get not stubbed');
    }),
    post: vi.fn(async <T,>(): Promise<ApiResult<T>> => {
      throw new Error('post not stubbed');
    }),
    ...overrides,
  } as unknown as TypedHttpClient;
}

// ---------------------------------------------------------------------------
// 正常路径
// ---------------------------------------------------------------------------

describe('reviewOrderWalkthrough 正常路径', () => {
  it('loadWalkthrough 通过真 API 客户端拉取并按 seq 排序', async () => {
    const route = makeRoute([
      makeStep({ id: 'step-2', seq: 2, title: '交付' }),
      makeStep({ id: 'step-1', seq: 1, title: '确认订单' }),
    ]);
    const http = makeHttp({
      get: vi.fn(async <T,>(): Promise<ApiResult<T>> => ({ ok: true, data: route as unknown as T })),
    });
    const repo = createWalkthroughRepo(http);

    const res = await loadWalkthrough({ repo }, 'order-1');

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.steps.map((s) => s.id)).toEqual(['step-1', 'step-2']);
    }
    expect(http.get).toHaveBeenCalledWith('/api/tnet/orders/order-1/walkthrough');
  });

  it('markStepVisited 调用真 API 并返回更新后的步骤', async () => {
    const updated = makeStep({ status: 'done', visitedAt: '2024-05-01T10:00:00.000Z' });
    const http = makeHttp({
      post: vi.fn(async <T,>(): Promise<ApiResult<T>> => ({ ok: true, data: updated as unknown as T })),
    });
    const repo = createWalkthroughRepo(http);

    const res = await markStepVisited({ repo }, 'order-1', 'step-1');

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.status).toBe('done');
    }
    expect(http.post).toHaveBeenCalledWith(
      '/api/tnet/orders/order-1/walkthrough/steps/step-1/visit',
      {},
    );
  });

  it('computeProgress 与 sortSteps 计算正确', () => {
    const steps = [
      makeStep({ id: 'a', seq: 2, status: 'done', visitedAt: '2024-05-01T00:00:00.000Z' }),
      makeStep({ id: 'b', seq: 1 }),
    ];
    expect(sortSteps(steps).map((s) => s.id)).toEqual(['b', 'a']);
    expect(computeProgress(steps)).toEqual({ total: 2, visited: 1, percent: 50 });
  });
});

// ---------------------------------------------------------------------------
// 参数非法
// ---------------------------------------------------------------------------

describe('reviewOrderWalkthrough 参数非法', () => {
  it('validateOrderId 拒绝非法 orderId', () => {
    const res = validateOrderId('bad id!');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ErrorCodes.INVALID_ORDER_ID);
    }
  });

  it('validateStepId 拒绝空 stepId', () => {
    const res = validateStepId('');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ErrorCodes.INVALID_STEP_ID);
    }
  });

  it('loadWalkthrough 在 orderId 非法时不发起请求', async () => {
    const http = makeHttp();
    const repo = createWalkthroughRepo(http);

    const res = await loadWalkthrough({ repo }, 123 as unknown as string);

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ErrorCodes.INVALID_ORDER_ID);
    }
    expect(http.get).not.toHaveBeenCalled();
  });

  it('markStepVisited 在 stepId 非法时不发起请求', async () => {
    const http = makeHttp();
    const repo = createWalkthroughRepo(http);

    const res = await markStepVisited({ repo }, 'order-1', 'bad step!');

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ErrorCodes.INVALID_STEP_ID);
    }
    expect(http.post).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// 重复提交（幂等）
// ---------------------------------------------------------------------------

describe('reviewOrderWalkthrough 重复提交幂等', () => {
  it('mergeVisitedStep 对同一 step 重复合并不产生重复项', () => {
    const base = [makeStep({ id: 'step-1', seq: 1 })];
    const updated = makeStep({
      id: 'step-1',
      seq: 1,
      status: 'done',
      visitedAt: '2024-05-01T10:00:00.000Z',
    });

    const once = mergeVisitedStep(base, updated);
    const twice = mergeVisitedStep(once, updated);

    expect(once).toHaveLength(1);
    expect(twice).toHaveLength(1);
    expect(twice[0]?.status).toBe('done');
  });

  it('重复标记同一 step 时服务端返回相同结果，状态保持一致', async () => {
    const updated = makeStep({
      id: 'step-1',
      status: 'done',
      visitedAt: '2024-05-01T10:00:00.000Z',
    });
    const post = vi.fn(async <T,>(): Promise<ApiResult<T>> => ({
      ok: true,
      data: updated as unknown as T,
    }));
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const repo = createWalkthroughRepo(http);

    const first = await markStepVisited({ repo }, 'order-1', 'step-1');
    const second = await markStepVisited({ repo }, 'order-1', 'step-1');

    expect(first.ok && second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.data.visitedAt).toBe(second.data.visitedAt);
    }
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('repo 在网络异常时返回 NETWORK 错误码', async () => {
    const http = makeHttp({
      get: vi.fn(async <T,>(): Promise<ApiResult<T>> => {
        throw new Error('boom');
      }),
    });
    const repo = createWalkthroughRepo(http);

    const res = await repo.fetchRoute('order-1');

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ErrorCodes.NETWORK);
    }
  });
});
