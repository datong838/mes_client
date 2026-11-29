import { describe, it, expect, vi } from 'vitest';
import {
  RuleReviewService,
  RuleReviewError,
  RuleReviewErrorCode,
  validateQuery,
  filterItems,
  summarize,
  type HttpClient,
  type RuleReviewResponse,
  type RuleReviewItem,
} from './ruleReview.js';

function makeItem(overrides: Partial<RuleReviewItem> = {}): RuleReviewItem {
  return {
    ruleId: 'r-1',
    ruleName: '默认规则',
    domain: 'TNET',
    threshold: 10,
    actual: 12,
    unit: '次',
    hit: true,
    status: 'enabled',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeResponse(items: RuleReviewItem[]): RuleReviewResponse {
  return {
    version: 'v1',
    items,
    generatedAt: '2024-01-01T00:00:00.000Z',
  };
}

function makeClient(resp: RuleReviewResponse): HttpClient & {
  get: ReturnType<typeof vi.fn>;
} {
  const get = vi.fn(async () => resp);
  return { get } as unknown as HttpClient & { get: ReturnType<typeof vi.fn> };
}

describe('validateQuery', () => {
  it('正常路径：合法参数通过校验', () => {
    const q = validateQuery({ domain: ' TNET ', onlyHit: true });
    expect(q.domain).toBe('TNET');
    expect(q.onlyHit).toBe(true);
  });

  it('参数非法：domain 为空字符串抛 INVALID_PARAM', () => {
    expect(() => validateQuery({ domain: '   ' })).toThrowError(RuleReviewError);
    try {
      validateQuery({ domain: '' });
    } catch (err) {
      expect((err as RuleReviewError).code).toBe(
        RuleReviewErrorCode.INVALID_PARAM,
      );
    }
  });

  it('参数非法：onlyHit 非布尔抛 INVALID_PARAM', () => {
    expect(() => validateQuery({ domain: 'TNET', onlyHit: 'yes' })).toThrowError(
      RuleReviewError,
    );
  });
});

describe('RuleReviewService', () => {
  it('正常路径：调用真 API 并返回数据', async () => {
    const resp = makeResponse([makeItem()]);
    const client = makeClient(resp);
    const service = new RuleReviewService({ client });
    const result = await service.fetchRules({ domain: 'TNET' });
    expect(result.items).toHaveLength(1);
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith('/api/d/page/ruleReview', {
      domain: 'TNET',
      onlyHit: false,
    });
  });

  it('参数非法：domain 缺失时抛 INVALID_PARAM 且不发起请求', async () => {
    const client = makeClient(makeResponse([]));
    const service = new RuleReviewService({ client });
    await expect(service.fetchRules({})).rejects.toMatchObject({
      code: RuleReviewErrorCode.INVALID_PARAM,
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同参数复用缓存，仅请求一次', async () => {
    const resp = makeResponse([makeItem()]);
    const client = makeClient(resp);
    const service = new RuleReviewService({ client });
    const [a, b] = await Promise.all([
      service.fetchRules({ domain: 'TNET' }),
      service.fetchRules({ domain: 'TNET' }),
    ]);
    expect(a).toBe(b);
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('失败后清除缓存，允许重试', async () => {
    let calls = 0;
    const client: HttpClient = {
      async get<T>(): Promise<T> {
        calls += 1;
        if (calls === 1) {
          throw new Error('boom');
        }
        return makeResponse([makeItem()]) as unknown as T;
      },
    };
    const service = new RuleReviewService({ client });
    await expect(service.fetchRules({ domain: 'TNET' })).rejects.toMatchObject({
      code: RuleReviewErrorCode.SERVER,
    });
    const ok = await service.fetchRules({ domain: 'TNET' });
    expect(ok.items).toHaveLength(1);
    expect(calls).toBe(2);
  });
});

describe('filterItems / summarize', () => {
  it('正常路径：onlyHit 过滤命中项', () => {
    const items = [
      makeItem({ ruleId: 'a', hit: true }),
      makeItem({ ruleId: 'b', hit: false }),
    ];
    expect(filterItems(items, true)).toHaveLength(1);
    expect(filterItems(items, false)).toHaveLength(2);
  });

  it('参数非法：空数组返回零统计', () => {
    expect(summarize([])).toEqual({ total: 0, hitCount: 0, enabledCount: 0 });
  });

  it('重复提交（幂等）：相同输入多次统计结果一致', () => {
    const items = [makeItem({ ruleId: 'a' }), makeItem({ ruleId: 'b', hit: false })];
    const s1 = summarize(items);
    const s2 = summarize(items);
    expect(s1).toEqual(s2);
    expect(s1).toEqual({ total: 2, hitCount: 1, enabledCount: 2 });
  });
});
