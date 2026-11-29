import { describe, expect, it, vi } from 'vitest';
import {
  createWarehouseHandler,
  createWarehouseRepo,
  createWarehouseService,
  nextRequestId,
  WarehouseSelectorError,
  type HttpClient,
  type ReviewSubmitPayload,
  type ReviewSubmitResult,
  type WarehouseOption,
} from './warehouseSelectorReview.js';

const OPTIONS: WarehouseOption[] = [
  { id: 'w1', code: 'WH-01', name: '一号仓', kind: 'warehouse', enabled: true },
  { id: 'w2', code: 'WH-02', name: '二号仓', kind: 'warehouse', enabled: false },
  { id: 'i1', code: 'IN-01', name: '待检区A', kind: 'inspection', enabled: true },
];

function makeHttp(overrides?: Partial<Record<keyof HttpClient, unknown>>): HttpClient {
  return {
    get: vi.fn(async <T,>(path: string, query?: Record<string, string>): Promise<T> => {
      if (path === '/api/tnet/warehouse/options') {
        const kind = query?.kind;
        return OPTIONS.filter((o) => o.kind === kind) as unknown as T;
      }
      throw new Error(`unexpected GET ${path}`);
    }),
    post: vi.fn(async <T,>(path: string, body: unknown): Promise<T> => {
      if (path === '/api/tnet/warehouse/review') {
        const p = body as ReviewSubmitPayload;
        const res: ReviewSubmitResult = {
          reviewId: `rv-${p.requestId}`,
          kind: p.kind,
          targetId: p.targetId,
          status: 'accepted',
        } as unknown as ReviewSubmitResult;
        return res as unknown as T;
      }
      throw new Error(`unexpected POST ${path}`);
    }),
    ...overrides,
  } as unknown as HttpClient;
}

function makeHandler(http: HttpClient = makeHttp()) {
  const repo = createWarehouseRepo(http);
  const service = createWarehouseService(repo);
  return createWarehouseHandler(service);
}

describe('warehouseSelectorReview handler', () => {
  it('正常路径：加载仓库选项并提交复核', async () => {
    const handler = makeHandler();
    const options = await handler.handleLoadOptions('warehouse');
    expect(options.map((o) => o.id)).toEqual(['w1', 'w2']);

    const result = await handler.handleSubmitReview({
      kind: 'warehouse',
      targetId: 'w1',
      operator: 'alice',
      requestId: 'req-1',
    });
    expect(result.reviewId).toBe('rv-req-1');
    expect(result.status).toBe('accepted');
  });

  it('参数非法：kind 非法 / targetId 为空 / operator 为空 / requestId 为空', async () => {
    const handler = makeHandler();

    await expect(handler.handleLoadOptions('bad')).rejects.toMatchObject({
      code: 'INVALID_KIND',
    });

    await expect(
      handler.handleSubmitReview({ kind: 'warehouse', targetId: '', operator: 'alice', requestId: 'r' }),
    ).rejects.toMatchObject({ code: 'INVALID_TARGET' });

    await expect(
      handler.handleSubmitReview({ kind: 'warehouse', targetId: 'w1', operator: '  ', requestId: 'r' }),
    ).rejects.toMatchObject({ code: 'INVALID_OPERATOR' });

    await expect(
      handler.handleSubmitReview({ kind: 'warehouse', targetId: 'w1', operator: 'alice', requestId: '' }),
    ).rejects.toMatchObject({ code: 'INVALID_REQUEST_ID' });
  });

  it('重复提交（幂等）：同一 requestId 重复提交返回一致结果', async () => {
    const seen = new Map<string, ReviewSubmitResult>();
    const http = makeHttp({
      post: vi.fn(async <T,>(path: string, body: unknown): Promise<T> => {
        expect(path).toBe('/api/tnet/warehouse/review');
        const p = body as ReviewSubmitPayload;
        const existing = seen.get(p.requestId);
        if (existing) {
          return { ...existing, status: 'duplicated' } as unknown as T;
        }
        const created: ReviewSubmitResult = {
          reviewId: `rv-${p.requestId}`,
          kind: p.kind,
          targetId: p.targetId,
          status: 'accepted',
        };
        seen.set(p.requestId, created);
        return created as unknown as T;
      }),
    });
    const handler = makeHandler(http);

    const requestId = nextRequestId('idem');
    const first = await handler.handleSubmitReview({
      kind: 'warehouse',
      targetId: 'w1',
      operator: 'alice',
      requestId,
    });
    const second = await handler.handleSubmitReview({
      kind: 'warehouse',
      targetId: 'w1',
      operator: 'alice',
      requestId,
    });

    expect(first.reviewId).toBe(second.reviewId);
    expect(first.status).toBe('accepted');
    expect(second.status).toBe('duplicated');
    expect(http.post).toHaveBeenCalledTimes(2);
  });

  it('目标停用：返回 TARGET_DISABLED', async () => {
    const handler = makeHandler();
    await expect(
      handler.handleSubmitReview({ kind: 'warehouse', targetId: 'w2', operator: 'alice', requestId: 'r2' }),
    ).rejects.toBeInstanceOf(WarehouseSelectorError);
    await expect(
      handler.handleSubmitReview({ kind: 'warehouse', targetId: 'w2', operator: 'alice', requestId: 'r2' }),
    ).rejects.toMatchObject({ code: 'TARGET_DISABLED' });
  });
});
