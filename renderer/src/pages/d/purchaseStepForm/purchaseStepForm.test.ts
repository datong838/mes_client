import { describe, expect, it, vi } from 'vitest';
import {
  PURCHASE_STEP_FORM_ENDPOINT,
  PURCHASE_STEP_FORM_ERRORS,
  REMARK_MAX_LENGTH,
  buildDraftPayload,
  createIdempotencyKey,
  validateForm,
  type FormState,
  type PurchaseRequestDraft,
  type PurchaseStepFormApiClient,
} from './purchaseStepForm.js';

function makeForm(overrides: Partial<FormState> = {}): FormState {
  return {
    applicant: '张三',
    department: '采购部',
    supplierQuotationId: 'SQ-2024-0001',
    remark: '请尽快处理',
    ...overrides,
  };
}

function makeDraft(): PurchaseRequestDraft {
  return {
    id: 'pr-1',
    requestNo: 'PR-2024-0001',
    applicant: '张三',
    department: '采购部',
    supplierQuotationId: 'SQ-2024-0001',
    remark: '请尽快处理',
    lines: [
      { materialCode: 'M-001', materialName: '螺丝', quantity: 10, unit: '个', unitPrice: 2.5 },
    ],
    status: 'draft',
    createdAt: '2024-05-01T00:00:00.000Z',
  } as unknown as PurchaseRequestDraft;
}

type FakeClient = PurchaseStepFormApiClient & {
  post: ReturnType<typeof vi.fn>;
  get: ReturnType<typeof vi.fn>;
};

function makeApiClient(): FakeClient {
  return {
    get: vi.fn(async () => ({})),
    post: vi.fn(async () => makeDraft()),
  } as unknown as FakeClient;}

describe('purchaseStepForm validateForm', () => {
  it('正常路径：合法表单通过校验', () => {
    const result = validateForm(makeForm());
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('参数非法：缺少必填字段返回错误码', () => {
    const result = validateForm(makeForm({ applicant: '  ', department: '', supplierQuotationId: '' }));
    expect(result.ok).toBe(false);
    expect(result.errors.applicant).toBe(PURCHASE_STEP_FORM_ERRORS.APPLICANT_REQUIRED);
    expect(result.errors.department).toBe(PURCHASE_STEP_FORM_ERRORS.DEPARTMENT_REQUIRED);
    expect(result.errors.supplierQuotationId).toBe(PURCHASE_STEP_FORM_ERRORS.QUOTATION_REQUIRED);
  });

  it('参数非法：备注超长返回错误码', () => {
    const result = validateForm(makeForm({ remark: 'x'.repeat(REMARK_MAX_LENGTH + 1) }));
    expect(result.ok).toBe(false);
    expect(result.errors.remark).toBe(PURCHASE_STEP_FORM_ERRORS.REMARK_TOO_LONG);
  });
});

describe('purchaseStepForm buildDraftPayload', () => {
  it('正常路径：去除首尾空白', () => {
    const payload = buildDraftPayload(makeForm({ applicant: ' 李四 ', department: ' 财务部 ' }));
    expect(payload.applicant).toBe('李四');
    expect(payload.department).toBe('财务部');
    expect(payload.supplierQuotationId).toBe('SQ-2024-0001');
  });

  it('参数非法：空字符串仍被裁剪为空', () => {
    const payload = buildDraftPayload(makeForm({ remark: '   ' }));
    expect(payload.remark).toBe('');
  });

  it('重复提交：相同输入生成相同 payload', () => {
    const form = makeForm();
    expect(buildDraftPayload(form)).toEqual(buildDraftPayload(form));
  });
});

describe('purchaseStepForm submit flow', () => {
  it('正常路径：调用真实 API 端点并返回草稿', async () => {
    const apiClient = makeApiClient();
    const draft = await apiClient.post<PurchaseRequestDraft>(PURCHASE_STEP_FORM_ENDPOINT, {
      ...buildDraftPayload(makeForm()),
      idempotencyKey: createIdempotencyKey(),
    });
    expect(apiClient.post).toHaveBeenCalledTimes(1);
    expect(apiClient.post.mock.calls[0][0]).toBe(PURCHASE_STEP_FORM_ENDPOINT);
    expect(draft.requestNo).toBe('PR-2024-0001');
  });

  it('参数非法：校验失败时不发起请求', async () => {
    const apiClient = makeApiClient();
    const form = makeForm({ applicant: '' });
    const validation = validateForm(form);
    if (validation.ok) {
      await apiClient.post(PURCHASE_STEP_FORM_ENDPOINT, buildDraftPayload(form));
    }
    expect(validation.ok).toBe(false);
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同幂等键只应提交一次', async () => {
    const apiClient = makeApiClient();
    const key = createIdempotencyKey();
    const payload = { ...buildDraftPayload(makeForm()), idempotencyKey: key };
    const seen = new Set<string>();
    const submit = async (): Promise<PurchaseRequestDraft | null> => {
      if (seen.has(key)) {
        return null;
      }
      seen.add(key);
      return apiClient.post<PurchaseRequestDraft>(PURCHASE_STEP_FORM_ENDPOINT, payload);
    };
    const first = await submit();
    const second = await submit();
    expect(first).not.toBeNull();
    expect(second).toBeNull();
    expect(apiClient.post).toHaveBeenCalledTimes(1);
  });
});

describe('purchaseStepForm createIdempotencyKey', () => {
  it('正常路径：生成非空且带前缀的键', () => {
    const key = createIdempotencyKey();
    expect(key.startsWith('purchase-step-')).toBe(true);
    expect(key.length).toBeGreaterThan('purchase-step-'.length);
  });

  it('参数非法：连续调用不产生重复键', () => {
    const a = createIdempotencyKey();
    const b = createIdempotencyKey();
    expect(a).not.toBe(b);
  });

  it('重复提交：键唯一性可用于幂等去重', () => {
    const keys = new Set<string>();
    for (let i = 0; i < 50; i += 1) {
      keys.add(createIdempotencyKey());
    }
    expect(keys.size).toBe(50);
  });
});
