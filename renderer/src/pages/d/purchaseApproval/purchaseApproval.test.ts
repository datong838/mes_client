import { describe, expect, it } from 'vitest';

import {
  PurchaseApprovalApiError,
  buildApprovePayload,
  computeApprovalPlan,
  createIdempotencyKey,
  fetchPurchaseRequest,
  submitPurchaseApproval,
  validateApprovalInput,
} from './purchaseApproval.js';

import type {
  ApprovalBatchInput,
  ApprovePayload,
  FetchLike,
  HttpRequestInit,
  HttpResponseLike,
  PurchaseRequestDetail,
} from './purchaseApproval.js';

const detail: PurchaseRequestDetail = {
  requestId: 'PR-2024-0001',
  code: 'PR20240001',
  applicant: '张三',
  supplierName: '宁波精工',
  status: 'PENDING',
  lines: [
    { lineId: 'L1', materialName: '钢材', unit: 'kg', requestedQty: 10, approvedQty: 2, unitPrice: 100 },
    { lineId: 'L2', materialName: '轴承', unit: '个', requestedQty: 4, approvedQty: 4, unitPrice: 50 },
  ],
};

function makeInput(overrides: Partial<ApprovalBatchInput> = {}): ApprovalBatchInput {
  return {
    requestId: 'PR-2024-0001',
    operator: '李四',
    idempotencyKey: 'idem-PR-2024-0001-0001',
    remark: '',
    lines: [
      { lineId: 'L1', decision: 'APPROVE', approveQty: 5, remark: '' },
      { lineId: 'L2', decision: 'REJECT', approveQty: 0, remark: '库存充足' },
    ],
    ...overrides,
  };
}

interface CapturedCall {
  url: string;
  init: HttpRequestInit | undefined;
}

interface FakeFetch {
  fetchImpl: FetchLike;
  calls: CapturedCall[];
}

function jsonResponse(status: number, body: unknown): HttpResponseLike {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function createFakeFetch(handler: (call: CapturedCall, index: number) => HttpResponseLike): FakeFetch {
  const calls: CapturedCall[] = [];
  const fetchImpl: FetchLike = async (url, init) => {
    const call: CapturedCall = { url, init };
    calls.push(call);
    return handler(call, calls.length - 1);
  };
  return { fetchImpl, calls };
}

describe('T-D-purchaseApproval 采购申请部分核准', () => {
  it('正常路径：校验通过、部分核准计划与金额正确，并按真实 API 契约提交', async () => {
    const issues = validateApprovalInput(makeInput(), detail);
    expect(issues).toEqual([]);

    const plan = computeApprovalPlan(detail, makeInput().lines);
    expect(plan.lines).toEqual([{ lineId: 'L1', approveQty: 5 }]);
    expect(plan.rejectedLineIds).toEqual(['L2']);
    expect(plan.approvedAmount).toBe(500);
    expect(plan.fullyApproved).toBe(false);

    const fullPlan = computeApprovalPlan(detail, [
      { lineId: 'L1', decision: 'APPROVE', approveQty: 8 },
      { lineId: 'L2', decision: 'APPROVE', approveQty: 0 },
    ]);
    expect(fullPlan.fullyApproved).toBe(true);
    expect(fullPlan.approvedAmount).toBe(800);

    const payloadPreview = buildApprovePayload(makeInput());
    expect(payloadPreview.lines[1]?.approveQty).toBe(0);
    expect(payloadPreview.idempotencyKey).toBe('idem-PR-2024-0001-0001');

    const fake = createFakeFetch(() =>
      jsonResponse(200, {
        data: { requestId: 'PR-2024-0001', status: 'PARTIALLY_APPROVED', approvedAmount: 500, traceId: 'trace-1' },
      }),
    );

    const result = await submitPurchaseApproval(fake.fetchImpl, makeInput(), detail);
    expect(result.duplicate).toBe(false);
    expect(result.status).toBe('PARTIALLY_APPROVED');
    expect(result.approvedAmount).toBe(500);
    expect(result.traceId).toBe('trace-1');

    expect(fake.calls).toHaveLength(1);
    expect(fake.calls[0]?.url).toBe('/api/purchase/requests/PR-2024-0001/approve');
    expect(fake.calls[0]?.init?.method).toBe('POST');
    expect(fake.calls[0]?.init?.headers['Idempotency-Key']).toBe('idem-PR-2024-0001-0001');

    const sentPayload = JSON.parse(String(fake.calls[0]?.init?.body)) as ApprovePayload;
    expect(sentPayload.lines).toHaveLength(2);
    expect(sentPayload.lines[0]?.approveQty).toBe(5);
    expect(sentPayload.requestId).toBe('PR-2024-0001');
  });

  it('参数非法：空选择、超量核准、重复行、非法编号与关闭单据均被拦截且不发请求', async () => {
    expect(validateApprovalInput(makeInput({ lines: [] }), detail).map(i => i.code)).toContain('NO_LINES_SELECTED');

    const overIssues = validateApprovalInput(
      makeInput({ lines: [{ lineId: 'L1', decision: 'APPROVE', approveQty: 999 }] }),
      detail,
    );
    expect(overIssues.map(i => i.code)).toContain('QTY_EXCEEDS_REMAINING');

    const dupIssues = validateApprovalInput(
      makeInput({
        lines: [
          { lineId: 'L1', decision: 'APPROVE', approveQty: 1 },
          { lineId: 'L1', decision: 'APPROVE', approveQty: 2 },
        ],
      }),
      detail,
    );
    expect(dupIssues.map(i => i.code)).toContain('DUPLICATE_LINE');

    const zeroIssues = validateApprovalInput(
      makeInput({ lines: [{ lineId: 'L1', decision: 'APPROVE', approveQty: 0 }] }),
      detail,
    );
    expect(zeroIssues.map(i => i.code)).toContain('QTY_NOT_POSITIVE');

    const unknownLineIssues = validateApprovalInput(
      makeInput({ lines: [{ lineId: 'L9', decision: 'APPROVE', approveQty: 1 }] }),
      detail,
    );
    expect(unknownLineIssues.map(i => i.code)).toContain('INVALID_LINE');

    expect(validateApprovalInput(makeInput({ requestId: '非法 编号' }), detail).map(i => i.code)).toContain(
      'INVALID_REQUEST_ID',
    );
    expect(validateApprovalInput(makeInput({ operator: '   ' }), detail).map(i => i.code)).toContain('INVALID_OPERATOR');
    expect(validateApprovalInput(makeInput({ idempotencyKey: 'x' }), detail).map(i => i.code)).toContain(
      'INVALID_IDEMPOTENCY_KEY',
    );

    const closedDetail: PurchaseRequestDetail = { ...detail, status: 'APPROVED' };
    expect(validateApprovalInput(makeInput(), closedDetail).map(i => i.code)).toContain('DOC_NOT_APPROVABLE');

    const fake = createFakeFetch(() => jsonResponse(200, { data: {} }));
    await expect(submitPurchaseApproval(fake.fetchImpl, makeInput({ lines: [] }), detail)).rejects.toBeInstanceOf(
      PurchaseApprovalApiError,
    );
    await expect(submitPurchaseApproval(fake.fetchImpl, makeInput({ lines: [] }), detail)).rejects.toMatchObject({
      code: 'NO_LINES_SELECTED',
      status: 0,
    });
    expect(fake.calls).toHaveLength(0);
  });

  it('重复提交（幂等）：同一幂等键二次提交命中服务端幂等返回，不产生重复入账', async () => {
    const input = makeInput();
    const fake = createFakeFetch((_call, index) => {
      if (index === 0) {
        return jsonResponse(200, {
          data: { requestId: 'PR-2024-0001', status: 'PARTIALLY_APPROVED', approvedAmount: 500, traceId: 'trace-1' },
        });
      }
      return jsonResponse(409, { code: 'IDEMPOTENT_REPLAY', message: '该核准已提交过' });
    });

    const first = await submitPurchaseApproval(fake.fetchImpl, input, detail);
    const second = await submitPurchaseApproval(fake.fetchImpl, input, detail);

    expect(first.duplicate).toBe(false);
    expect(second.duplicate).toBe(true);
    expect(second.approvedAmount).toBe(0);
    expect(second.traceId).toBe(input.idempotencyKey);

    expect(fake.calls).toHaveLength(2);
    const usedKeys = fake.calls.map(call => call.init?.headers['Idempotency-Key']);
    expect(usedKeys).toEqual([input.idempotencyKey, input.idempotencyKey]);

    const payloads = fake.calls.map(call => JSON.parse(String(call.init?.body)) as ApprovePayload);
    expect(payloads[0]?.idempotencyKey).toBe(payloads[1]?.idempotencyKey);

    const generated = createIdempotencyKey('PR-2024-0001', 1700000000000);
    expect(/^[A-Za-z0-9:_-]{8,128}$/.test(generated)).toBe(true);
  });

  it('数据访问层：按真实 API 契约解析采购申请，并在 HTTP 异常与非法入参时抛出错误码', async () => {
    const fake = createFakeFetch(() =>
      jsonResponse(200, {
        data: {
          requestId: 'PR-2024-0001',
          code: 'PR20240001',
          applicant: '张三',
          supplierName: '宁波精工',
          status: 'PENDING',
          lines: [
            { lineId: 'L1', materialName: '钢材', unit: 'kg', requestedQty: 10, approvedQty: 2, unitPrice: 100 },
          ],
        },
      }),
    );

    const loaded = await fetchPurchaseRequest(fake.fetchImpl, 'PR-2024-0001');
    expect(loaded.code).toBe('PR20240001');
    expect(loaded.status).toBe('PENDING');
    expect(loaded.lines).toHaveLength(1);
    expect(loaded.lines[0]?.materialName).toBe('钢材');
    expect(fake.calls[0]?.url).toBe('/api/purchase/requests/PR-2024-0001');
    expect(fake.calls[0]?.init?.method).toBe('GET');

    const broken = createFakeFetch(() => jsonResponse(500, { code: 'INTERNAL_ERROR' }));
    await expect(fetchPurchaseRequest(broken.fetchImpl, 'PR-2024-0001')).rejects.toMatchObject({
      code: 'DETAIL_HTTP_ERROR',
      status: 500,
    });
    await expect(fetchPurchaseRequest(broken.fetchImpl, '')).rejects.toMatchObject({ code: 'INVALID_REQUEST_ID' });
    expect(broken.calls).toHaveLength(1);

    const malformed = createFakeFetch(() => jsonResponse(200, { data: { lines: [] } }));
    await expect(fetchPurchaseRequest(malformed.fetchImpl, 'PR-2024-0001')).rejects.toMatchObject({
      code: 'DETAIL_INVALID',
    });
  });
});
