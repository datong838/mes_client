import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_FILTER,
  ImprovementJourneyError,
  buildIdempotencyKey,
  createImprovementJourneyService,
  validateFilter,
  validateFollowUpPayload,
  type ImprovementJourneyApiClient,
  type ImprovementJourneyItem,
  type ImprovementJourneyListResponse,
} from './improvementJourney.js';

function makeItem(overrides: Partial<ImprovementJourneyItem> = {}): ImprovementJourneyItem {
  return {
    id: 'ij-1',
    title: '库存周转率偏低',
    riskLevel: 'high',
    owner: '张三',
    status: 'open',
    dueDate: '2025-12-31',
    progress: 20,
    updatedAt: '2025-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeClient(overrides: Partial<Record<keyof ImprovementJourneyApiClient, unknown>> = {}): ImprovementJourneyApiClient {
  return {
    get: vi.fn(async () => ({ items: [makeItem()], total: 1 } as ImprovementJourneyListResponse)),
    post: vi.fn(async () => ({ ok: true as const, id: 'fu-1' })),
    ...overrides,
  } as unknown as ImprovementJourneyApiClient;
}

describe('validateFilter', () => {
  it('正常路径：合法过滤条件通过并 trim keyword', () => {
    const result = validateFilter({ keyword: '  库存 ', riskLevel: 'high', status: 'open' });
    expect(result).toEqual({ keyword: '库存', riskLevel: 'high', status: 'open' });
  });

  it('参数非法：riskLevel 非法抛 INVALID_FILTER', () => {
    expect(() => validateFilter({ riskLevel: 'critical' })).toThrowError(ImprovementJourneyError);
    try {
      validateFilter({ riskLevel: 'critical' });
    } catch (err) {
      expect((err as ImprovementJourneyError).code).toBe('INVALID_FILTER');
    }
  });

  it('参数非法：非对象输入抛 INVALID_FILTER', () => {
    expect(() => validateFilter(null)).toThrowError(ImprovementJourneyError);
    expect(() => validateFilter('x')).toThrowError(ImprovementJourneyError);
  });
});

describe('validateFollowUpPayload', () => {
  it('正常路径：合法载荷返回 trim 后结果', () => {
    expect(validateFollowUpPayload({ itemId: ' ij-1 ', note: ' 已安排复盘 ' })).toEqual({
      itemId: 'ij-1',
      note: '已安排复盘',
    });
  });

  it('参数非法：空 note 抛 INVALID_PAYLOAD', () => {
    try {
      validateFollowUpPayload({ itemId: 'ij-1', note: '   ' });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(ImprovementJourneyError);
      expect((err as ImprovementJourneyError).code).toBe('INVALID_PAYLOAD');
    }
  });

  it('参数非法：超长 note 抛 INVALID_PAYLOAD', () => {
    expect(() => validateFollowUpPayload({ itemId: 'ij-1', note: 'a'.repeat(501) })).toThrowError(
      ImprovementJourneyError,
    );
  });
});

describe('createImprovementJourneyService.list', () => {
  it('正常路径：调用真 API 并返回列表', async () => {
    const client = makeClient();
    const service = createImprovementJourneyService(client);
    const res = await service.list({ ...DEFAULT_FILTER, riskLevel: 'high' });
    expect(res.total).toBe(1);
    expect(res.items[0]?.id).toBe('ij-1');
    expect(client.get).toHaveBeenCalledWith('/api/tnet/page/improvement-journey', {
      query: { riskLevel: 'high' },
    });
  });

  it('参数非法：过滤条件非法时不发起请求', async () => {
    const client = makeClient();
    const service = createImprovementJourneyService(client);
    await expect(
      service.list({ keyword: '', riskLevel: 'bad' as never, status: 'all' }),
    ).rejects.toBeInstanceOf(ImprovementJourneyError);
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交/异常：接口返回结构非法抛 NETWORK_ERROR', async () => {
    const client = makeClient({
      get: vi.fn(async () => ({ items: null, total: 0 } as unknown as ImprovementJourneyListResponse)),
    });
    const service = createImprovementJourneyService(client);
    try {
      await service.list(DEFAULT_FILTER);
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(ImprovementJourneyError);
      expect((err as ImprovementJourneyError).code).toBe('NETWORK_ERROR');
    }
  });
});

describe('createImprovementJourneyService.submitFollowUp', () => {
  it('正常路径：提交跟进并携带幂等键', async () => {
    const client = makeClient();
    const service = createImprovementJourneyService(client);
    const res = await service.submitFollowUp({ itemId: 'ij-1', note: '已安排复盘' });
    expect(res.ok).toBe(true);
    expect(client.post).toHaveBeenCalledWith('/api/tnet/page/improvement-journey/follow-up', {
      itemId: 'ij-1',
      note: '已安排复盘',
      idempotencyKey: buildIdempotencyKey('ij-1', '已安排复盘'),
    });
  });

  it('参数非法：空 itemId 抛 INVALID_PAYLOAD 且不请求', async () => {
    const client = makeClient();
    const service = createImprovementJourneyService(client);
    await expect(service.submitFollowUp({ itemId: '', note: 'x' })).rejects.toBeInstanceOf(
      ImprovementJourneyError,
    );
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同 itemId+note 生成相同幂等键', () => {
    const k1 = buildIdempotencyKey('ij-1', '已安排复盘');
    const k2 = buildIdempotencyKey('ij-1', '已安排复盘');
    const k3 = buildIdempotencyKey('ij-1', '另一条');
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
  });
});
