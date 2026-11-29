import { describe, expect, it, vi } from 'vitest';
import {
  ReworkError,
  ReworkErrorCode,
  createRequestId,
  createReworkService,
  validateFollowUp,
  validateListQuery,
  type FollowUpPayload,
  type FollowUpResponse,
  type HttpClient,
  type ReworkListResponse,
} from './subcontractRework.js';

function makeHttp(overrides?: Partial<Record<keyof HttpClient, unknown>>): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0 } as ReworkListResponse)),
    post: vi.fn(async () => ({
      id: 'r-1',
      status: 'IN_PROGRESS',
      updatedAt: '2024-01-01T00:00:00Z',
      idempotent: false,
    } as FollowUpResponse)),
    ...overrides,
  } as unknown as HttpClient;
}

const validPayload: FollowUpPayload = {
  requestId: 'rework-abcdef12',
  remark: '已安排返工',
  targetStatus: 'IN_PROGRESS',
} as unknown as FollowUpPayload;

describe('validateListQuery', () => {
  it('正常路径：合法状态与关键字通过校验', () => {
    const out = validateListQuery({ status: 'PENDING', keyword: '  MAT-01  ' });
    expect(out).toEqual({ status: 'PENDING', keyword: 'MAT-01' });
  });

  it('参数非法：非法状态抛 INVALID_STATUS', () => {
    expect(() => validateListQuery({ status: 'UNKNOWN' })).toThrowError(ReworkError);
    try {
      validateListQuery({ status: 'UNKNOWN' });
    } catch (err) {
      expect((err as ReworkError).code).toBe(ReworkErrorCode.INVALID_STATUS);
    }
  });

  it('参数非法：关键字超长抛 INVALID_KEYWORD', () => {
    expect(() => validateListQuery({ keyword: 'x'.repeat(65) })).toThrowError(ReworkError);
  });
});

describe('validateFollowUp', () => {
  it('正常路径：合法 payload 被 trim 后返回', () => {
    const out = validateFollowUp('r-1', { ...validPayload, remark: '  备注  ' });
    expect(out.remark).toBe('备注');
    expect(out.requestId).toBe('rework-abcdef12');
  });

  it('参数非法：空 id 抛 INVALID_ID', () => {
    try {
      validateFollowUp('   ', validPayload);
      throw new Error('should throw');
    } catch (err) {
      expect(err).toBeInstanceOf(ReworkError);
      expect((err as ReworkError).code).toBe(ReworkErrorCode.INVALID_ID);
    }
  });

  it('参数非法：requestId 过短抛 INVALID_REQUEST_ID', () => {
    try {
      validateFollowUp('r-1', { ...validPayload, requestId: 'short' });
      throw new Error('should throw');
    } catch (err) {
      expect((err as ReworkError).code).toBe(ReworkErrorCode.INVALID_REQUEST_ID);
    }
  });
});

describe('createReworkService', () => {
  it('正常路径：list 调用真实 API 并返回数据', async () => {
    const http = makeHttp({
      get: vi.fn(async () => ({
        items: [
          {
            id: 'r-1',
            dispatchNo: 'D-001',
            recycleBatchNo: 'B-001',
            materialCode: 'MAT-01',
            materialName: '螺丝',
            quantity: 10,
            reason: '外观不良',
            status: 'PENDING',
            updatedAt: '2024-01-01T00:00:00Z',
          },
        ],
        total: 1,
      } as ReworkListResponse)),
    });
    const service = createReworkService(http);
    const res = await service.list({ status: 'PENDING', keyword: 'MAT' });
    expect(res.total).toBe(1);
    expect(res.items[0]?.id).toBe('r-1');
    expect(http.get).toHaveBeenCalledWith('/api/tnet/subcontract/rework', {
      status: 'PENDING',
      keyword: 'MAT',
    });
  });

  it('参数非法：list 传入非法状态时抛错且不发起请求', async () => {
    const http = makeHttp();
    const service = createReworkService(http);
    await expect(service.list({ status: 'BAD' })).rejects.toBeInstanceOf(ReworkError);
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 requestId 第二次返回 idempotent=true', async () => {
    const seen = new Set<string>();
    const http = makeHttp({
      post: vi.fn(async (_path: string, body: unknown) => {
        const payload = body as FollowUpPayload;
        const idempotent = seen.has(payload.requestId);
        seen.add(payload.requestId);
        return {
          id: 'r-1',
          status: payload.targetStatus,
          updatedAt: '2024-01-01T00:00:00Z',
          idempotent,
        } as FollowUpResponse;
      }),
    });
    const service = createReworkService(http);
    const first = await service.followUp('r-1', validPayload);
    const second = await service.followUp('r-1', validPayload);
    expect(first.idempotent).toBe(false);
    expect(second.idempotent).toBe(true);
    expect(http.post).toHaveBeenCalledTimes(2);
  });
});

describe('createRequestId', () => {
  it('正常路径：生成带前缀的 requestId', () => {
    expect(createRequestId('seed')).toBe('rework-seed');
  });

  it('参数非法：无 seed 时仍生成非空唯一 id', () => {
    const a = createRequestId();
    const b = createRequestId();
    expect(a.startsWith('rework-')).toBe(true);
    expect(a).not.toBe(b);
  });

  it('重复提交（幂等）：相同 seed 生成相同 requestId', () => {
    expect(createRequestId('same')).toBe(createRequestId('same'));
  });
});
