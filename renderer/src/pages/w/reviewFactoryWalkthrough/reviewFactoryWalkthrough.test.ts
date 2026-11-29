import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  createWalkthroughRepo,
  summarize,
  validateQuery,
  validateReviewInput,
  WalkthroughApiError,
  type TypedHttpClient,
  type WalkthroughItem,
  type WalkthroughReviewResult,
} from './reviewFactoryWalkthrough.js';

function makeItem(overrides: Partial<WalkthroughItem> = {}): WalkthroughItem {
  return {
    id: 'item-1',
    stage: 'incoming',
    title: '来料检验记录完整',
    status: 'pending',
    owner: 'qa-01',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<Record<keyof TypedHttpClient, unknown>> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeItem()] })),
    post: vi.fn(async () => ({
      item: makeItem({ status: 'passed' }),
      idempotentReplay: false,
    })),
    ...overrides,
  } as TypedHttpClient;
}

describe('validateQuery', () => {
  it('正常路径：合法查询参数通过校验', () => {
    const q = validateQuery({ factoryId: 'f-001', stage: 'on_site' });
    expect(q).toEqual({ factoryId: 'f-001', stage: 'on_site' });
  });

  it('参数非法：factoryId 为空抛 E_INVALID_FACTORY_ID', () => {
    expect(() => validateQuery({ factoryId: '  ' })).toThrowError(WalkthroughApiError);
    try {
      validateQuery({ factoryId: '' });
    } catch (err) {
      expect((err as WalkthroughApiError).code).toBe('E_INVALID_FACTORY_ID');
    }
  });

  it('参数非法：stage 非法抛 E_INVALID_STAGE', () => {
    try {
      validateQuery({ factoryId: 'f-001', stage: 'unknown' });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as WalkthroughApiError).code).toBe('E_INVALID_STAGE');
    }
  });
});

describe('validateReviewInput', () => {
  it('正常路径：合法评审参数通过校验', () => {
    const input = validateReviewInput({
      factoryId: 'f-001',
      itemId: 'item-1',
      status: 'passed',
      note: 'ok',
      idempotencyKey: 'wt-abc',
    });
    expect(input.status).toBe('passed');
    expect(input.idempotencyKey).toBe('wt-abc');
  });

  it('参数非法：status 为 pending 被拒绝', () => {
    try {
      validateReviewInput({
        factoryId: 'f-001',
        itemId: 'item-1',
        status: 'pending',
        idempotencyKey: 'wt-abc',
      });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as WalkthroughApiError).code).toBe('E_INVALID_STATUS');
    }
  });

  it('参数非法：缺少 idempotencyKey 抛 E_INVALID_IDEMPOTENCY_KEY', () => {
    try {
      validateReviewInput({ factoryId: 'f-001', itemId: 'item-1', status: 'failed' });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as WalkthroughApiError).code).toBe('E_INVALID_IDEMPOTENCY_KEY');
    }
  });
});

describe('summarize', () => {
  it('正常路径：统计各状态数量与通过率', () => {
    const items: WalkthroughItem[] = [
      makeItem({ id: 'a', status: 'passed' }),
      makeItem({ id: 'b', status: 'passed' }),
      makeItem({ id: 'c', status: 'failed' }),
      makeItem({ id: 'd', status: 'blocked' }),
      makeItem({ id: 'e', status: 'pending' }),
    ];
    const s = summarize(items);
    expect(s.total).toBe(5);
    expect(s.passed).toBe(2);
    expect(s.failed).toBe(1);
    expect(s.blocked).toBe(1);
    expect(s.pending).toBe(1);
    expect(s.passRate).toBe(50);
  });

  it('参数非法：空数组通过率为 0 且不抛错', () => {
    const s = summarize([]);
    expect(s.total).toBe(0);
    expect(s.passRate).toBe(0);
  });

  it('重复提交：同一批数据重复统计结果稳定', () => {
    const items = [makeItem({ id: 'a', status: 'passed' })];
    expect(summarize(items)).toEqual(summarize(items));
  });
});

describe('buildIdempotencyKey', () => {
  it('正常路径：相同入参生成相同键', () => {
    const k1 = buildIdempotencyKey('f-001', 'item-1', 'passed', 'ok');
    const k2 = buildIdempotencyKey('f-001', 'item-1', 'passed', 'ok');
    expect(k1).toBe(k2);
    expect(k1.startsWith('wt-')).toBe(true);
  });

  it('参数非法：不同状态生成不同键', () => {
    const k1 = buildIdempotencyKey('f-001', 'item-1', 'passed', '');
    const k2 = buildIdempotencyKey('f-001', 'item-1', 'failed', '');
    expect(k1).not.toBe(k2);
  });

  it('重复提交：重复调用不产生新键（幂等）', () => {
    const keys = new Set<string>();
    for (let i = 0; i < 5; i += 1) {
      keys.add(buildIdempotencyKey('f-001', 'item-1', 'blocked', 'wait'));
    }
    expect(keys.size).toBe(1);
  });
});

describe('createWalkthroughRepo', () => {
  it('正常路径：list 调用真 API 并返回条目', async () => {
    const http = makeHttp();
    const repo = createWalkthroughRepo(http);
    const items = await repo.list({ factoryId: 'f-001', stage: 'incoming' });
    expect(items).toHaveLength(1);
    expect(http.get).toHaveBeenCalledWith('/api/tnet/walkthrough/items', {
      factoryId: 'f-001',
      stage: 'incoming',
    });
  });

  it('参数非法：服务端返回格式非法抛 E_BAD_RESPONSE', async () => {
    const http = makeHttp({ get: vi.fn(async () => ({ bad: true })) as TypedHttpClient['get'] });
    const repo = createWalkthroughRepo(http);
    await expect(repo.list({ factoryId: 'f-001' })).rejects.toMatchObject({
      code: 'E_BAD_RESPONSE',
    });
  });

  it('重复提交：review 携带 Idempotency-Key 且重复调用结果一致', async () => {
    const result: WalkthroughReviewResult = {
      item: makeItem({ status: 'passed' }),
      idempotentReplay: true,
    };
    const post = vi.fn(async () => result);
    const http = makeHttp({ post: post as TypedHttpClient['post'] });
    const repo = createWalkthroughRepo(http);
    const input = validateReviewInput({
      factoryId: 'f-001',
      itemId: 'item-1',
      status: 'passed',
      idempotencyKey: buildIdempotencyKey('f-001', 'item-1', 'passed', ''),
    });
    const r1 = await repo.review(input);
    const r2 = await repo.review(input);
    expect(r1.idempotentReplay).toBe(true);
    expect(r2.item.id).toBe(r1.item.id);
    expect(post).toHaveBeenCalledTimes(2);
    const headers = (post.mock.calls as unknown[][])[0]?.[2] as Record<string, string> | undefined;
    expect(headers?.['Idempotency-Key']).toBe(input.idempotencyKey);
  });
});
