import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  computeTotal,
  submitQuoteDraft,
  validateQuoteDraft,
  type ApiClient,
  type QuoteDraftPayload,
  type QuoteDraftResult,
} from './quoteEntry.js';

function makePayload(overrides: Partial<QuoteDraftPayload> = {}): QuoteDraftPayload {
  return {
    customerName: '上海某某科技有限公司',
    contact: '张三',
    lines: [{ productName: 'MES 标准版', spec: 'V1.0', quantity: 2, unitPrice: 1000 }],
    ...overrides,
  };
}

function makeApiClient(result: QuoteDraftResult): ApiClient {
  return {
    post: vi.fn(async () => result),
  } as unknown as ApiClient;
}

describe('quoteEntry 页面逻辑', () => {
  it('正常路径：合法入参提交成功并返回草稿', async () => {
    const payload = makePayload();
    expect(validateQuoteDraft(payload)).toBeNull();
    expect(computeTotal(payload.lines)).toBe(2000);

    const apiClient = makeApiClient({ draftId: 'D-001', status: 'DRAFT', totalAmount: 2000 });
    const outcome = await submitQuoteDraft(apiClient, payload);

    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.data.draftId).toBe('D-001');
      expect(outcome.data.totalAmount).toBe(2000);
    }
    expect(apiClient.post).toHaveBeenCalledTimes(1);
    expect(apiClient.post).toHaveBeenCalledWith('/quote/createDraft', payload);
  });

  it('参数非法：客户名称为空 / 明细为空 / 数量非正数均返回错误码', async () => {
    expect(validateQuoteDraft(makePayload({ customerName: '   ' }))).toEqual({
      code: 'E_CUSTOMER_REQUIRED',
      message: '客户名称必填',
    });
    expect(validateQuoteDraft(makePayload({ contact: '' }))).toEqual({
      code: 'E_CONTACT_REQUIRED',
      message: '联系人必填',
    });
    expect(validateQuoteDraft(makePayload({ lines: [] }))).toEqual({
      code: 'E_LINES_EMPTY',
      message: '至少填写一条报价明细',
    });
    expect(
      validateQuoteDraft(
        makePayload({ lines: [{ productName: 'A', spec: '', quantity: 0, unitPrice: 10 }] }),
      ),
    ).toEqual({ code: 'E_LINE_INVALID', message: '第 1 行：数量必须为正数' });

    const apiClient = makeApiClient({ draftId: 'X', status: 'DRAFT', totalAmount: 0 });
    const outcome = await submitQuoteDraft(apiClient, makePayload({ customerName: '' }));
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.error.code).toBe('E_CUSTOMER_REQUIRED');
    }
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同内容生成相同幂等键，重复提交返回同一草稿', async () => {
    const payload = makePayload();
    const key1 = buildIdempotencyKey(payload);
    const key2 = buildIdempotencyKey(makePayload());
    expect(key1).toBe(key2);

    const apiClient = makeApiClient({ draftId: 'D-002', status: 'DRAFT', totalAmount: 2000 });
    const first = await submitQuoteDraft(apiClient, payload);
    const second = await submitQuoteDraft(apiClient, payload);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.data.draftId).toBe(second.data.draftId);
    }
    expect(apiClient.post).toHaveBeenCalledTimes(2);
  });

  it('API 失败：客户端抛错时返回 E_API_FAILED', async () => {
    const apiClient: ApiClient = {
      post: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    const outcome = await submitQuoteDraft(apiClient, makePayload());
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.error).toEqual({ code: 'E_API_FAILED', message: 'network down' });
    }
  });
});
