import { describe, it, expect, vi } from 'vitest';
import {
  ErrorCode,
  validateDraftInput,
  buildIdempotencyKey,
  buildDraftPayload,
  submitDraft,
  DRAFT_API_PATH,
  type CustomerDemandDraftInput,
  type CustomerDemandDraftRecord,
  type HttpClient,
  type ApiEnvelope,
} from './customerDemandDraft.js';

const validInput: CustomerDemandDraftInput = {
  customerId: 'CUST-0001',
  customerName: '华东制造集团',
  demandTitle: '定制化排产看板',
  demandContent: '需要支持多车间排产与实时进度看板，含导出功能。',
  expectedDeliveryDate: '2025-12-31',
  priority: 'HIGH',
};

function makeRecord(input: CustomerDemandDraftInput): CustomerDemandDraftRecord {
  return {
    ...buildDraftPayload(input),
    draftId: 'DRAFT-0001',
    status: 'DRAFT',
    createdAt: '2025-01-01T00:00:00.000Z',
  };
}

function makeClient(
  handler: (path: string, body: unknown, headers?: Record<string, string>) => ApiEnvelope<unknown>,
): HttpClient {
  return {
    async post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<ApiEnvelope<T>> {
      return handler(path, body, headers) as ApiEnvelope<T>;
    },
    async get<T>(): Promise<ApiEnvelope<T>> {
      return { code: ErrorCode.OK, message: 'ok', data: null as unknown as T };
    },
  };
}

// ---------------------------------------------------------------------------
// 正常路径
// ---------------------------------------------------------------------------

describe('customerDemandDraft 正常路径', () => {
  it('合法入参通过校验', () => {
    const r = validateDraftInput(validInput);
    expect(r.ok).toBe(true);
    expect(r.code).toBe(ErrorCode.OK);
  });

  it('提交草稿调用真 API 并返回记录', async () => {
    const post = vi.fn((path: string, body: unknown, headers?: Record<string, string>) => {
      expect(path).toBe(DRAFT_API_PATH);
      expect(headers?.['Idempotency-Key']).toBe(buildIdempotencyKey(validInput));
      return { code: ErrorCode.OK, message: 'created', data: makeRecord(body as CustomerDemandDraftInput) };
    });
    const client = makeClient(post);
    const result = await submitDraft(client, validInput);
    expect(result.ok).toBe(true);
    expect(result.record?.draftId).toBe('DRAFT-0001');
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('payload 会去除首尾空白', () => {
    const payload = buildDraftPayload({ ...validInput, customerId: '  CUST-0001  ' });
    expect(payload.customerId).toBe('CUST-0001');
  });
});

// ---------------------------------------------------------------------------
// 参数非法
// ---------------------------------------------------------------------------

describe('customerDemandDraft 参数非法', () => {
  it('客户ID为空返回错误码', () => {
    const r = validateDraftInput({ ...validInput, customerId: '   ' });
    expect(r.ok).toBe(false);
    expect(r.code).toBe(ErrorCode.INVALID_CUSTOMER_ID);
  });

  it('日期格式非法返回错误码', () => {
    const r = validateDraftInput({ ...validInput, expectedDeliveryDate: '2025/12/31' });
    expect(r.ok).toBe(false);
    expect(r.code).toBe(ErrorCode.INVALID_DELIVERY_DATE);
  });

  it('非法入参不会发起网络请求', async () => {
    const post = vi.fn();
    const client = makeClient(post);
    const result = await submitDraft(client, { ...validInput, demandTitle: 'x' });
    expect(result.ok).toBe(false);
    expect(result.code).toBe(ErrorCode.INVALID_DEMAND_TITLE);
    expect(post).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// 重复提交（幂等）
// ---------------------------------------------------------------------------

describe('customerDemandDraft 重复提交幂等', () => {
  it('相同入参生成相同幂等键', () => {
    const k1 = buildIdempotencyKey(validInput);
    const k2 = buildIdempotencyKey({ ...validInput });
    expect(k1).toBe(k2);
  });

  it('服务端返回重复提交错误码时透传', async () => {
    const client = makeClient(() => ({
      code: ErrorCode.DUPLICATE_SUBMIT,
      message: '重复提交',
      data: null,
    }));
    const result = await submitDraft(client, validInput);
    expect(result.ok).toBe(false);
    expect(result.code).toBe(ErrorCode.DUPLICATE_SUBMIT);
  });

  it('两次提交携带相同 Idempotency-Key', async () => {
    const keys: string[] = [];
    const client = makeClient((_path, body, headers) => {
      keys.push(headers?.['Idempotency-Key'] ?? '');
      return { code: ErrorCode.OK, message: 'ok', data: makeRecord(body as CustomerDemandDraftInput) };
    });
    await submitDraft(client, validInput);
    await submitDraft(client, validInput);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
  });
});
