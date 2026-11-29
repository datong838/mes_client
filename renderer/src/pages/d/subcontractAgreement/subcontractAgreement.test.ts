import { describe, expect, it, vi } from 'vitest';
import {
  IdempotentSubmitter,
  toPageError,
  validateDraft,
  type ApiClientLike,
  type SubcontractAgreementDraft,
  type SubcontractAgreementResult,
} from './subcontractAgreement.js';

const validDraft: SubcontractAgreementDraft = {
  draftId: 'draft-001',
  agreementNo: 'SC-2024-0001',
  supplierCode: 'SUP-01',
  supplierName: '华东精密加工厂',
  materialCode: 'MAT-1001',
  quantity: 100,
  unitPrice: 12.5,
  currency: 'CNY',
  deliveryDate: '2024-12-31',
  remark: '首批委外加工',
};

function makeClient(result: SubcontractAgreementResult): ApiClientLike & { post: ReturnType<typeof vi.fn> } {
  return {
    post: vi.fn(async () => result),
    get: vi.fn(async () => ({})),
  } as unknown as ApiClientLike & { post: ReturnType<typeof vi.fn> };
}

describe('validateDraft', () => {
  it('正常路径：合法草稿通过校验并规范化', () => {
    const res = validateDraft({ ...validDraft, agreementNo: ' sc-2024-0001 ', currency: 'cny' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.agreementNo).toBe('SC-2024-0001');
      expect(res.value.currency).toBe('CNY');
      expect(res.value.quantity).toBe(100);
    }
  });

  it('参数非法：数量为0返回 E_INVALID_QUANTITY', () => {
    const res = validateDraft({ ...validDraft, quantity: 0 });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('E_INVALID_QUANTITY');
      expect(res.error.field).toBe('quantity');
    }
  });

  it('参数非法：交期格式错误返回 E_INVALID_DELIVERY_DATE', () => {
    const res = validateDraft({ ...validDraft, deliveryDate: '2024/12/31' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('E_INVALID_DELIVERY_DATE');
    }
  });

  it('参数非法：草稿ID为空返回 E_INVALID_DRAFT_ID', () => {
    const res = validateDraft({ ...validDraft, draftId: '   ' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('E_INVALID_DRAFT_ID');
    }
  });
});

describe('IdempotentSubmitter', () => {
  const apiResult: SubcontractAgreementResult = {
    draftId: 'draft-001',
    agreementNo: 'SC-2024-0001',
    status: 'DRAFT',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };

  it('正常路径：提交成功并返回结果', async () => {
    const client = makeClient(apiResult);
    const submitter = new IdempotentSubmitter(client);
    const res = await submitter.submit(validDraft);
    expect(res).toEqual(apiResult);
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(client.post).toHaveBeenCalledWith('/tnet/subcontract/agreement/draft', validDraft);
  });

  it('重复提交：同一 draftId 只发一次请求', async () => {
    const client = makeClient(apiResult);
    const submitter = new IdempotentSubmitter(client);
    const [a, b] = await Promise.all([submitter.submit(validDraft), submitter.submit(validDraft)]);
    expect(a).toEqual(apiResult);
    expect(b).toEqual(apiResult);
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(submitter.hasSubmitted('draft-001')).toBe(true);
  });

  it('参数非法：接口异常映射为 E_API_FAILED', async () => {
    const client: ApiClientLike = {
      post: vi.fn(async () => {
        throw Object.assign(new Error('server down'), { code: 'E_UPSTREAM' });
      }),
      get: vi.fn(async () => ({})),
    } as unknown as ApiClientLike;
    const submitter = new IdempotentSubmitter(client);
    await expect(submitter.submit(validDraft)).rejects.toBeTruthy();
    const err = toPageError(Object.assign(new Error('server down'), { code: 'E_UPSTREAM' }));
    expect(err.code).toBe('E_API_FAILED');
    expect(err.message).toContain('E_UPSTREAM');
  });
});
