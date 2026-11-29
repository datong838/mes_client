import { describe, expect, it, vi } from 'vitest';
import {
  ApprovalError,
  ApprovalErrorCode,
  createApprovalRepo,
  createApprovalService,
  validateDecision,
  validateQuery,
  type ApiClient,
  type ApprovalDecisionResult,
  type ApprovalPageResult,
} from './approvalCenter.js';

function makeApiClient(overrides?: Partial<ApiClient>): ApiClient {
  const pageResult: ApprovalPageResult = {
    items: [
      {
        id: 'A-1',
        title: '采购申请',
        applicant: '张三',
        submittedAt: '2024-05-01T10:00:00Z',
        amount: 1200,
        status: 'pending',
      },
    ],
    total: 1,
    page: 1,
    pageSize: 20,
  };
  const decisionResult: ApprovalDecisionResult = {
    id: 'A-1',
    status: 'approved',
    decidedAt: '2024-05-02T10:00:00Z',
  };
  return {
    get: vi.fn(async () => pageResult),
    post: vi.fn(async () => decisionResult),
    ...overrides,
  } as unknown as ApiClient;
}

describe('validateQuery', () => {
  it('正常路径：合法参数返回规范化结果', () => {
    expect(validateQuery({ page: 1, pageSize: 20, keyword: '  采购  ' })).toEqual({
      page: 1,
      pageSize: 20,
      keyword: '采购',
    });
    expect(validateQuery({ page: 2, pageSize: 10 })).toEqual({ page: 2, pageSize: 10 });
  });

  it('参数非法：page/pageSize 越界或类型错误抛 E_INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrowError(ApprovalError);
    try {
      validateQuery({ page: 1, pageSize: 0 });
    } catch (err) {
      expect((err as ApprovalError).code).toBe(ApprovalErrorCode.INVALID_QUERY);
    }
    expect(() => validateQuery(null)).toThrowError(ApprovalError);
    expect(() => validateQuery({ page: 1, pageSize: 20, keyword: 123 })).toThrowError(ApprovalError);
  });

  it('重复提交：相同查询参数多次校验结果稳定（幂等）', () => {
    const input = { page: 3, pageSize: 50, keyword: '报销' };
    const first = validateQuery(input);
    const second = validateQuery(input);
    expect(second).toEqual(first);
  });
});

describe('validateDecision', () => {
  it('正常路径：合法审批参数通过校验', () => {
    expect(validateDecision({ id: 'A-1', action: 'approve', comment: ' 同意 ' })).toEqual({
      id: 'A-1',
      action: 'approve',
      comment: '同意',
    });
  });

  it('参数非法：action 非法或 id 为空抛 E_INVALID_DECISION', () => {
    try {
      validateDecision({ id: 'A-1', action: 'unknown' });
    } catch (err) {
      expect((err as ApprovalError).code).toBe(ApprovalErrorCode.INVALID_DECISION);
    }
    expect(() => validateDecision({ id: '', action: 'approve' })).toThrowError(ApprovalError);
    expect(() => validateDecision({ id: 'A-1', action: 'approve', comment: 'x'.repeat(501) })).toThrowError(
      ApprovalError,
    );
  });

  it('重复提交：同一审批参数重复校验结果一致（幂等）', () => {
    const input = { id: 'A-2', action: 'reject' as const };
    expect(validateDecision(input)).toEqual(validateDecision(input));
  });
});

describe('createApprovalService', () => {
  it('正常路径：加载待审阅列表并提交审批', async () => {
    const api = makeApiClient();
    const service = createApprovalService(createApprovalRepo(api));

    const page = await service.loadPendingApprovals({ page: 1, pageSize: 20 });
    expect(page.total).toBe(1);
    expect(page.items[0]?.id).toBe('A-1');
    expect(api.get).toHaveBeenCalledTimes(1);

    const result = await service.decide({ id: 'A-1', action: 'approve' });
    expect(result.status).toBe('approved');
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：加载与审批均抛对应错误码', async () => {
    const service = createApprovalService(createApprovalRepo(makeApiClient()));

    await expect(service.loadPendingApprovals({ page: -1, pageSize: 20 })).rejects.toMatchObject({
      code: ApprovalErrorCode.INVALID_QUERY,
    });
    await expect(service.decide({ id: 'A-1', action: 'bad' })).rejects.toMatchObject({
      code: ApprovalErrorCode.INVALID_DECISION,
    });
  });

  it('重复提交：同一单据同一动作第二次提交抛 E_DUPLICATE_DECISION', async () => {
    const api = makeApiClient();
    const service = createApprovalService(createApprovalRepo(api));

    await service.decide({ id: 'A-1', action: 'approve' });
    await expect(service.decide({ id: 'A-1', action: 'approve' })).rejects.toMatchObject({
      code: ApprovalErrorCode.DUPLICATE_DECISION,
    });
    expect(api.post).toHaveBeenCalledTimes(1);
  });
});
