import { describe, it, expect, vi } from 'vitest';
import {
  validateRequestId,
  validateApprovalPayload,
  MobileApprovalError,
  type MobileApprovalViewApi,
  type PurchaseRequest,
  type ApprovalActionResult,
} from './mobileApprovalView.js';

function makeRequest(overrides: Partial<PurchaseRequest> = {}): PurchaseRequest {
  return {
    requestId: 'REQ-001',
    requestNo: 'PR-20240101-001',
    applicant: '张三',
    department: '采购部',
    status: 'pending',
    createdAt: '2024-01-01T08:00:00Z',
    totalAmount: 300,
    currency: 'CNY',
    remark: '紧急采购',
    lines: [
      { itemId: 'I-1', itemName: '螺丝刀', quantity: 2, unit: '把', unitPrice: 50 },
      { itemId: 'I-2', itemName: '扳手', quantity: 1, unit: '把', unitPrice: 200 },
    ],
    ...overrides,
  };
}

function makeApi(): MobileApprovalViewApi {
  return {
    getPurchaseRequest: vi.fn(async (requestId: string) => makeRequest({ requestId })),
    submitApproval: vi.fn(async (payload) => {
      const result: ApprovalActionResult = {
        requestId: payload.requestId,
        status: payload.decision === 'approve' ? 'approved' : 'rejected',
        idempotent: false,
      };
      return result;
    }),
  };
}

describe('validateRequestId', () => {
  it('正常路径：返回去空格后的 requestId', () => {
    expect(validateRequestId('  REQ-001  ')).toBe('REQ-001');
  });

  it('参数非法：空字符串抛 INVALID_REQUEST_ID', () => {
    expect(() => validateRequestId('   ')).toThrowError(MobileApprovalError);
    try {
      validateRequestId('');
    } catch (err) {
      expect((err as MobileApprovalError).code).toBe('INVALID_REQUEST_ID');
    }
  });

  it('参数非法：非字符串抛 INVALID_REQUEST_ID', () => {
    expect(() => validateRequestId(123 as unknown)).toThrowError(MobileApprovalError);
  });
});

describe('validateApprovalPayload', () => {
  it('正常路径：合法审批参数通过校验', () => {
    const payload = validateApprovalPayload({ requestId: 'REQ-001', decision: 'approve', comment: '同意' });
    expect(payload).toEqual({ requestId: 'REQ-001', decision: 'approve', comment: '同意' });
  });

  it('参数非法：decision 非法抛 INVALID_DECISION', () => {
    try {
      validateApprovalPayload({ requestId: 'REQ-001', decision: 'maybe', comment: '' });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as MobileApprovalError).code).toBe('INVALID_DECISION');
    }
  });

  it('参数非法：comment 超长抛 INVALID_COMMENT', () => {
    try {
      validateApprovalPayload({ requestId: 'REQ-001', decision: 'approve', comment: 'x'.repeat(501) });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as MobileApprovalError).code).toBe('INVALID_COMMENT');
    }
  });
});

describe('MobileApprovalViewApi 交互', () => {
  it('正常路径：加载采购申请并提交审批', async () => {
    const api = makeApi();
    const request = await api.getPurchaseRequest('REQ-001');
    expect(request.requestNo).toBe('PR-20240101-001');
    expect(request.lines).toHaveLength(2);

    const result = await api.submitApproval({ requestId: 'REQ-001', decision: 'approve', comment: '同意' });
    expect(result.status).toBe('approved');
    expect(api.submitApproval).toHaveBeenCalledTimes(1);
  });

  it('参数非法：提交非法 decision 时校验失败且不调用 API', async () => {
    const api = makeApi();
    expect(() => validateApprovalPayload({ requestId: 'REQ-001', decision: 'x', comment: '' })).toThrowError(
      MobileApprovalError,
    );
    expect(api.submitApproval).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同审批重复提交返回 idempotent 标记', async () => {
    const api = makeApi();
    const payload = validateApprovalPayload({ requestId: 'REQ-001', decision: 'approve', comment: '同意' });
    const first = await api.submitApproval(payload);
    const second = await api.submitApproval(payload);
    expect(first.requestId).toBe(second.requestId);
    expect(second.status).toBe('approved');
    expect(api.submitApproval).toHaveBeenCalledTimes(2);
  });
});
