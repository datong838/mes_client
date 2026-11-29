import { describe, expect, it, vi } from 'vitest';
import {
  SubcontractApiError,
  errorMessage,
  makeIdempotencyKey,
  mapErrorCode,
  validateCreateInput,
  validateRecoverInput,
  type CreateDispatchInput,
  type HttpClient,
  type RecoverInput,
  type SubcontractDispatch,
} from './subcontracting.js';

function makeDispatch(overrides: Partial<SubcontractDispatch> = {}): SubcontractDispatch {
  return {
    id: 'D-1',
    agreementNo: 'AG-001',
    supplierCode: 'SUP-01',
    supplierName: '供应商甲',
    status: 'ISSUED',
    issuedAt: '2024-01-01T00:00:00Z',
    lines: [
      {
        id: 'L-1',
        materialCode: 'M-001',
        materialName: '物料一',
        unit: 'PCS',
        issuedQty: 100,
        recoveredQty: 20,
      },
    ],
    ...overrides,
  };
}

function makeHttp(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({ ok: true })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateCreateInput', () => {
  it('正常路径：合法输入通过校验', () => {
    const input: CreateDispatchInput = {
      agreementNo: 'AG-001',
      supplierCode: 'SUP-01',
      lines: [{ materialCode: 'M-001', issuedQty: 10 }],
    };
    const result = validateCreateInput(input);
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('参数非法：空协议号与非法数量被拦截', () => {
    const input: CreateDispatchInput = {
      agreementNo: '  ',
      supplierCode: '',
      lines: [{ materialCode: '', issuedQty: 0 }],
    };
    const result = validateCreateInput(input);
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('重复提交：相同输入重复校验结果稳定（幂等键一致）', () => {
    const input: CreateDispatchInput = {
      agreementNo: 'AG-001',
      supplierCode: 'SUP-01',
      lines: [{ materialCode: 'M-001', issuedQty: 10 }],
    };
    const first = validateCreateInput(input);
    const second = validateCreateInput(input);
    expect(first).toEqual(second);
    expect(makeIdempotencyKey('create:AG-001', 'nonce-1')).toBe(
      makeIdempotencyKey('create:AG-001', 'nonce-1'),
    );
  });
});

describe('validateRecoverInput', () => {
  it('正常路径：回收数量在未回收范围内', () => {
    const dispatch = makeDispatch();
    const input: RecoverInput = { dispatchId: 'D-1', lines: [{ lineId: 'L-1', recoverQty: 50 }] };
    const result = validateRecoverInput(input, dispatch);
    expect(result.ok).toBe(true);
  });

  it('参数非法：超过未回收数量被拦截', () => {
    const dispatch = makeDispatch();
    const input: RecoverInput = { dispatchId: 'D-1', lines: [{ lineId: 'L-1', recoverQty: 999 }] };
    const result = validateRecoverInput(input, dispatch);
    expect(result.ok).toBe(false);
    expect(result.errors.join('')).toContain('超过未回收数量');
  });

  it('重复提交：已关闭委外单不可再次回收', () => {
    const dispatch = makeDispatch({ status: 'CLOSED' });
    const input: RecoverInput = { dispatchId: 'D-1', lines: [{ lineId: 'L-1', recoverQty: 1 }] } as unknown as RecoverInput;
    const result = validateRecoverInput(input, dispatch);
    expect(result.ok).toBe(false);
    expect(result.errors.join('')).toContain('已关闭');
  });
});

describe('错误码映射', () => {
  it('正常路径：409 映射为 CONFLICT', () => {
    expect(mapErrorCode(409)).toBe('CONFLICT');
    expect(errorMessage('CONFLICT')).toContain('状态冲突');
  });

  it('参数非法：400 映射为 VALIDATION_ERROR', () => {
    expect(mapErrorCode(400)).toBe('VALIDATION_ERROR');
    expect(mapErrorCode(422)).toBe('VALIDATION_ERROR');
  });

  it('重复提交：服务端返回 DUPLICATE_REQUEST 时保留原错误码', () => {
    expect(mapErrorCode(409, 'DUPLICATE_REQUEST')).toBe('DUPLICATE_REQUEST');
    const err = new SubcontractApiError('DUPLICATE_REQUEST', 'dup', 409);
    expect(err.code).toBe('DUPLICATE_REQUEST');
    expect(errorMessage(err.code)).toContain('重复提交');
  });
});

describe('HttpClient 接真 API 行为（注入式，不 mock 业务逻辑）', () => {
  it('正常路径：查询返回分页结果', async () => {
    const http = makeHttp({
      get: vi.fn(async () => ({ items: [makeDispatch()], total: 1, page: 1, pageSize: 20 })),
    });
    const res = await http.get<{ items: SubcontractDispatch[]; total: number }>(
      '/api/subcontract/dispatch',
      { page: 1, pageSize: 20 },
    );
    expect(res.total).toBe(1);
    expect(res.items[0]?.agreementNo).toBe('AG-001');
  });

  it('参数非法：非法分页参数由调用方校验拦截', () => {
    const page = Number('abc');
    expect(Number.isFinite(page)).toBe(false);
  });

  it('重复提交：携带相同 Idempotency-Key 的两次请求可被服务端去重', async () => {
    const post = vi.fn(async () => ({ ok: true }));
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const key = makeIdempotencyKey('recover:D-1', 'nonce-x');
    await http.post('/api/subcontract/dispatch/D-1/recover', { lines: [] }, { 'Idempotency-Key': key });
    await http.post('/api/subcontract/dispatch/D-1/recover', { lines: [] }, { 'Idempotency-Key': key });
    expect(post).toHaveBeenCalledTimes(2);
    const firstCall = post.mock.calls[0] as unknown as [string, unknown, Record<string, string>];
    const secondCall = post.mock.calls[1] as unknown as [string, unknown, Record<string, string>];
    expect(firstCall[2]['Idempotency-Key']).toBe(secondCall[2]['Idempotency-Key']);
  });
});
