import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  buildIdempotencySeed,
  createEmptyForm,
  createIdempotencyKey,
  submitPurchaseOrderDraft,
  validateForm,
  type HttpClient,
  type PurchaseOrderDraftForm,
  type QuoteCreateDraftRequest,
  type QuoteCreateDraftResponse,
  type AdoptSupplierQuotationRequest,
  type AdoptSupplierQuotationResponse,
  type ApplyApprovedChangeRequest,
  type ApplyApprovedChangeResponse,
} from './purchaseOrderDraft.js';

function validForm(): PurchaseOrderDraftForm {
  return {
    title: '2024Q1 铝棒采购',
    supplierCode: 'SUP-001',
    alloyGrade: '6061',
    diameterMm: 100,
    lengthMm: 3000,
    quantity: 50,
    unitPrice: 88.5,
    expectedDeliveryDate: '2024-03-31',
    remark: '首批试单',
  };
}

interface RecordedCall {
  path: string;
  body: unknown;
}

function createFakeClient(): { client: HttpClient; calls: RecordedCall[] } {
  const calls: RecordedCall[] = [];
  const client: HttpClient = {
    async post<TReq, TRes>(path: string, body: TReq): Promise<TRes> {
      calls.push({ path, body });
      if (path === '/api/quote/createDraft') {
        const req = body as QuoteCreateDraftRequest;
        const res: QuoteCreateDraftResponse = {
          quoteId: `Q-${req.idempotencyKey}`,
          draftId: `D-${req.idempotencyKey}`,
          status: 'DRAFT',
        };
        return res as unknown as TRes;
      }
      if (path === '/api/purchase/adoptSupplierQuotation') {
        const req = body as AdoptSupplierQuotationRequest;
        const res: AdoptSupplierQuotationResponse = {
          purchaseOrderId: `PO-${req.quoteId}`,
          adopted: true,
        };
        return res as unknown as TRes;
      }
      if (path === '/api/order/applyApprovedChange') {
        const req = body as ApplyApprovedChangeRequest;
        const res: ApplyApprovedChangeResponse = {
          purchaseOrderId: req.purchaseOrderId,
          applied: true,
        };
        return res as unknown as TRes;
      }
      throw new ApiError(404, { code: 'NOT_FOUND', message: `未知路径 ${path}` });
    },
  };
  return { client, calls };
}

describe('purchaseOrderDraft 表单校验', () => {
  it('正常路径：合法表单无校验问题', () => {
    const issues = validateForm(validForm());
    expect(issues).toEqual([]);
  });

  it('参数非法：空标题、非法供应商编码、非法数量与交期', () => {
    const form = createEmptyForm();
    form.supplierCode = '非法 编码!';
    form.quantity = 0;
    form.unitPrice = -1;
    form.expectedDeliveryDate = '2024/03/31';
    const issues = validateForm(form);
    const fields = issues.map((i) => i.field);
    expect(fields).toContain('title');
    expect(fields).toContain('supplierCode');
    expect(fields).toContain('quantity');
    expect(fields).toContain('unitPrice');
    expect(fields).toContain('expectedDeliveryDate');
  });

  it('重复提交：相同表单内容生成相同幂等键', () => {
    const a = validForm();
    const b = validForm();
    expect(createIdempotencyKey(buildIdempotencySeed(a))).toBe(createIdempotencyKey(buildIdempotencySeed(b)));
    const c = validForm();
    c.quantity = 51;
    expect(createIdempotencyKey(buildIdempotencySeed(a))).not.toBe(createIdempotencyKey(buildIdempotencySeed(c)));
  });
});

describe('submitPurchaseOrderDraft 编排', () => {
  it('正常路径：创建草稿 -> 采纳报价 -> 应用变更', async () => {
    const { client, calls } = createFakeClient();
    const result = await submitPurchaseOrderDraft(validForm(), {
      client,
      changeRequestId: 'CR-001',
    });

    expect(calls.map((c) => c.path)).toEqual([
      '/api/quote/createDraft',
      '/api/purchase/adoptSupplierQuotation',
      '/api/order/applyApprovedChange',
    ]);
    expect(result.adopted).toBe(true);
    expect(result.changeApplied).toBe(true);
    expect(result.quoteId.startsWith('Q-')).toBe(true);
    expect(result.purchaseOrderId.startsWith('PO-')).toBe(true);
  });

  it('参数非法：校验失败时抛出 VALIDATION_FAILED 且不发起请求', async () => {
    const { client, calls } = createFakeClient();
    const form = validForm();
    form.title = '';
    await expect(submitPurchaseOrderDraft(form, { client })).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
    });
    expect(calls).toHaveLength(0);
  });

  it('重复提交：相同表单两次提交使用相同幂等键', async () => {
    const { client, calls } = createFakeClient();
    const form = validForm();
    await submitPurchaseOrderDraft(form, { client });
    await submitPurchaseOrderDraft(form, { client });

    const createCalls = calls.filter((c) => c.path === '/api/quote/createDraft');
    expect(createCalls).toHaveLength(2);
    const key1 = (createCalls[0]?.body as QuoteCreateDraftRequest).idempotencyKey;
    const key2 = (createCalls[1]?.body as QuoteCreateDraftRequest).idempotencyKey;
    expect(key1).toBe(key2);
  });

  it('上游错误：采纳报价失败时向上抛出 ApiError', async () => {
    const client: HttpClient = {
      post: vi.fn(async (path: string) => {
        if (path === '/api/quote/createDraft') {
          return { quoteId: 'Q-1', draftId: 'D-1', status: 'DRAFT' };
        }
        throw new ApiError(409, { code: 'SUPPLIER_QUOTATION_EXPIRED', message: '供应商报价已过期' });
      }) as HttpClient['post'],
    };
    await expect(submitPurchaseOrderDraft(validForm(), { client })).rejects.toMatchObject({
      code: 'SUPPLIER_QUOTATION_EXPIRED',
    });
  });
});
