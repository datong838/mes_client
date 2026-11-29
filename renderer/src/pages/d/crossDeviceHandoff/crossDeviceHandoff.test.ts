import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  HandoffValidationError,
  buildIdempotencyKey,
  fetchHandoffSession,
  statusLabel,
  submitReview,
  validateSessionId,
  validateSubmitReviewInput,
  type HandoffSession,
  type HttpClient,
} from './crossDeviceHandoff.js';

function makeSession(): HandoffSession {
  return {
    sessionId: 'sess_001',
    sourceDevice: 'phone',
    targetDevice: 'desktop',
    createdAt: '2024-01-01T00:00:00.000Z',
    items: [
      { id: 'item_1', label: '订单号', value: 'SO-1001', status: 'pending' },
      { id: 'item_2', label: '物料编码', value: 'MAT-9', status: 'pending' },
    ],
  };
}

function makeClient(overrides?: Partial<HttpClient>): HttpClient {
  return {
    get: vi.fn(async () => makeSession()),
    post: vi.fn(async () => ({
      sessionId: 'sess_001',
      itemId: 'item_1',
      status: 'confirmed' as const,
      idempotent: false,
    })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('crossDeviceHandoff 入参校验', () => {
  it('正常路径：合法 sessionId 通过校验', () => {
    expect(validateSessionId('sess_001')).toBe('sess_001');
  });

  it('参数非法：空 sessionId 抛 E_INVALID_SESSION_ID', () => {
    expect(() => validateSessionId('')).toThrowError(HandoffValidationError);
    try {
      validateSessionId('');
    } catch (err) {
      expect((err as HandoffValidationError).code).toBe(ERROR_CODES.INVALID_SESSION_ID);
    }
  });

  it('参数非法：action 非 confirm/reject 抛 E_INVALID_ACTION', () => {
    try {
      validateSubmitReviewInput({ sessionId: 'sess_001', itemId: 'item_1', action: 'delete' });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as HandoffValidationError).code).toBe(ERROR_CODES.INVALID_ACTION);
    }
  });
});

describe('crossDeviceHandoff 拉取会话', () => {
  it('正常路径：调用真 API 并返回会话', async () => {
    const client = makeClient();
    const session = await fetchHandoffSession(client, 'sess_001');
    expect(session.sessionId).toBe('sess_001');
    expect(client.get).toHaveBeenCalledWith('/api/tnet/page/crossDeviceHandoff?sessionId=sess_001');
  });

  it('参数非法：sessionId 非法时不发起请求', async () => {
    const client = makeClient();
    await expect(fetchHandoffSession(client, 'bad id!')).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_SESSION_ID,
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：同一会话重复拉取保持幂等（无副作用）', async () => {
    const client = makeClient();
    const a = await fetchHandoffSession(client, 'sess_001');
    const b = await fetchHandoffSession(client, 'sess_001');
    expect(a.sessionId).toBe(b.sessionId);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});

describe('crossDeviceHandoff 提交核对', () => {
  it('正常路径：提交 confirm 返回已确认状态', async () => {
    const client = makeClient();
    const keys = new Set<string>();
    const result = await submitReview(
      client,
      { sessionId: 'sess_001', itemId: 'item_1', action: 'confirm' },
      keys,
    );
    expect(result.status).toBe('confirmed');
    expect(client.post).toHaveBeenCalledWith('/api/tnet/page/crossDeviceHandoff/review', {
      sessionId: 'sess_001',
      itemId: 'item_1',
      action: 'confirm',
      idempotencyKey: buildIdempotencyKey('sess_001', 'item_1'),
    });
  });

  it('参数非法：itemId 非法抛 E_INVALID_ITEM_ID 且不请求', async () => {
    const client = makeClient();
    const keys = new Set<string>();
    await expect(
      submitReview(client, { sessionId: 'sess_001', itemId: '', action: 'confirm' }, keys),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_ITEM_ID });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：同一来料项二次提交抛 E_DUPLICATE_SUBMIT', async () => {
    const client = makeClient();
    const keys = new Set<string>();
    await submitReview(client, { sessionId: 'sess_001', itemId: 'item_1', action: 'confirm' }, keys);
    await expect(
      submitReview(client, { sessionId: 'sess_001', itemId: 'item_1', action: 'reject' }, keys),
    ).rejects.toMatchObject({ code: ERROR_CODES.DUPLICATE_SUBMIT });
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});

describe('crossDeviceHandoff 展示辅助', () => {
  it('正常路径：状态文案映射正确', () => {
    expect(statusLabel('pending')).toBe('待核对');
    expect(statusLabel('confirmed')).toBe('已确认');
    expect(statusLabel('rejected')).toBe('已驳回');
  });

  it('参数非法：网络异常包装为 E_NETWORK', async () => {
    const client = makeClient({
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    await expect(fetchHandoffSession(client, 'sess_001')).rejects.toMatchObject({
      code: ERROR_CODES.NETWORK,
    });
  });

  it('重复提交：幂等键稳定可复现', () => {
    expect(buildIdempotencyKey('sess_001', 'item_1')).toBe(
      buildIdempotencyKey('sess_001', 'item_1'),
    );
    expect(buildIdempotencyKey('sess_001', 'item_1')).not.toBe(
      buildIdempotencyKey('sess_001', 'item_2'),
    );
  });
});
