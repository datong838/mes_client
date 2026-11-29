import { describe, it, expect, vi } from 'vitest';
import {
  API_BASE,
  ERROR_CODES,
  HandoffError,
  buildIdempotencyKey,
  fetchHandoffs,
  submitHandoffAction,
  validateAction,
  validateHandoffId,
  validateStation,
  type HandoffListResponse,
  type HttpClient,
} from './incomingHandoffRoute.js';

function makeClient(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0 })),
    post: vi.fn(async () => ({ id: 'h-1', status: 'ACCEPTED' as const })),
    ...overrides,
  } as unknown as HttpClient;
}

const sampleList: HandoffListResponse = {
  items: [
    {
      id: 'h-1',
      materialCode: 'M-001',
      materialName: '钢板',
      quantity: 10,
      unit: 'kg',
      fromStation: 'S1',
      toStation: 'S2',
      fromOperator: '张三',
      toOperator: '李四',
      status: 'PENDING',
      createdAt: '2024-01-01T00:00:00Z',
    },
  ],
  total: 1,
} as unknown as HandoffListResponse;

describe('incomingHandoffRoute - 正常路径', () => {
  it('拉取待交接列表并透传 station 过滤', async () => {
    const get = vi.fn(async () => sampleList);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    const res = await fetchHandoffs(client, ' S2 ');
    expect(res.total).toBe(1);
    expect(res.items[0]?.id).toBe('h-1');
    expect(get).toHaveBeenCalledWith(API_BASE, { station: 'S2', status: 'PENDING' });
  });

  it('提交接收动作成功并返回新状态', async () => {
    const post = vi.fn(async () => ({ id: 'h-1', status: 'ACCEPTED' as const }));
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const submitted = new Set<string>();
    const res = await submitHandoffAction(client, 'h-1', 'accept', submitted);
    expect(res.status).toBe('ACCEPTED');
    expect(post).toHaveBeenCalledWith(`${API_BASE}/h-1/accept`, {
      idempotencyKey: buildIdempotencyKey('h-1', 'accept'),
    });
    expect(submitted.has('h-1:accept')).toBe(true);
  });
});

describe('incomingHandoffRoute - 参数非法', () => {
  it('station 为空字符串时抛出 INVALID_STATION', () => {
    expect(() => validateStation('   ')).toThrowError(HandoffError);
    try {
      validateStation('   ');
    } catch (err) {
      expect((err as HandoffError).code).toBe(ERROR_CODES.INVALID_STATION);
    }
  });

  it('交接单 id 非法时抛出 INVALID_ID', () => {
    expect(() => validateHandoffId('')).toThrowError(HandoffError);
    expect(() => validateHandoffId('bad id!')).toThrowError(HandoffError);
    try {
      validateHandoffId('bad id!');
    } catch (err) {
      expect((err as HandoffError).code).toBe(ERROR_CODES.INVALID_ID);
    }
  });

  it('不支持的动作抛出 INVALID_ACTION', () => {
    expect(() => validateAction('cancel')).toThrowError(HandoffError);
    try {
      validateAction('cancel');
    } catch (err) {
      expect((err as HandoffError).code).toBe(ERROR_CODES.INVALID_ACTION);
    }
  });

  it('接口异常时包装为 REQUEST_FAILED', async () => {
    const client = makeClient({
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    });
    await expect(fetchHandoffs(client)).rejects.toMatchObject({
      code: ERROR_CODES.REQUEST_FAILED,
    });
  });
});

describe('incomingHandoffRoute - 重复提交（幂等）', () => {
  it('同一交接单同一动作第二次提交被拒绝', async () => {
    const post = vi.fn(async () => ({ id: 'h-1', status: 'ACCEPTED' as const }));
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const submitted = new Set<string>();
    await submitHandoffAction(client, 'h-1', 'accept', submitted);
    await expect(submitHandoffAction(client, 'h-1', 'accept', submitted)).rejects.toMatchObject({
      code: ERROR_CODES.DUPLICATE_SUBMIT,
    });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('提交失败后释放幂等键，允许重试', async () => {
    const post = vi
      .fn<Parameters<HttpClient['post']>, ReturnType<HttpClient['post']>>()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce({ id: 'h-1', status: 'REJECTED' as const });
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const submitted = new Set<string>();
    await expect(submitHandoffAction(client, 'h-1', 'reject', submitted)).rejects.toMatchObject({
      code: ERROR_CODES.REQUEST_FAILED,
    });
    expect(submitted.has('h-1:reject')).toBe(false);
    const res = await submitHandoffAction(client, 'h-1', 'reject', submitted);
    expect(res.status).toBe('REJECTED');
    expect(post).toHaveBeenCalledTimes(2);
  });
});
