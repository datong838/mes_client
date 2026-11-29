import { describe, it, expect, vi } from 'vitest';
import {
  validateListQuery,
  validateAction,
  fetchApprovals,
  submitApproval,
  buildIdempotencyKey,
  MobileApprovalsError,
  type ApiClient,
  type ApprovalListResult,
  type ApprovalActionResponse,
} from './mobileApprovals.js';

function makeClient(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({
      items: [
        {
          id: 'a1',
          title: '报销单',
          applicant: '张三',
          submittedAt: '2024-01-01',
          status: 'pending',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    } as ApprovalListResult)),
    post: vi.fn(async () => ({
      id: 'a1',
      status: 'approved',
      idempotencyKey: 'a1:approve:',
    } as ApprovalActionResponse)),
    ...overrides,
  } as unknown as ApiClient;
}

describe('validateListQuery', () => {
  it('正常路径：补全默认分页参数', () => {
    expect(validateListQuery({})).toEqual({ status: undefined, page: 1, pageSize: 20 });
    expect(validateListQuery({ status: 'pending', page: 2, pageSize: 10 })).toEqual({
      status: 'pending',
      page: 2,
      pageSize: 10,
    });
  });

  it('参数非法：page/pageSize/status 越界', () => {
    expect(() => validateListQuery({ page: 0 })).toThrow(MobileApprovalsError);
    expect(() => validateListQuery({ pageSize: 101 })).toThrow(MobileApprovalsError);
    expect(() =>
      validateListQuery({ status: 'unknown' as unknown as 'pending' }),
    ).toThrow(MobileApprovalsError);
  });

  it('重复提交：相同查询参数校验结果稳定（幂等）', () => {
    const a = validateListQuery({ status: 'pending', page: 1, pageSize: 20 });
    const b = validateListQuery({ status: 'pending', page: 1, pageSize: 20 });
    expect(a).toEqual(b);
  });
});

describe('fetchApprovals', () => {
  it('正常路径：调用真 API 并返回列表', async () => {
    const client = makeClient();
    const res = await fetchApprovals(client, { status: 'pending' });
    expect(res.items).toHaveLength(1);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/mobile/approvals', {
      status: 'pending',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：pageSize 超限抛 INVALID_QUERY', async () => {
    const client = makeClient();
    await expect(fetchApprovals(client, { pageSize: 999 })).rejects.toMatchObject({
      code: 'INVALID_QUERY',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询两次请求结果一致（幂等）', async () => {
    const client = makeClient();
    const r1 = await fetchApprovals(client, { page: 1, pageSize: 20 });
    const r2 = await fetchApprovals(client, { page: 1, pageSize: 20 });
    expect(r1).toEqual(r2);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});

describe('validateAction', () => {
  it('正常路径：合法动作通过校验', () => {
    expect(validateAction({ id: ' a1 ', action: 'approve' })).toEqual({
      id: 'a1',
      action: 'approve',
      comment: undefined,
    });
  });

  it('参数非法：id 为空或 action 非法', () => {
    expect(() => validateAction({ id: '', action: 'approve' })).toThrow(
      MobileApprovalsError,
    );
    expect(() =>
      validateAction({ id: 'a1', action: 'bad' as unknown as 'approve' }),
    ).toThrow(MobileApprovalsError);
  });

  it('重复提交：相同入参生成相同幂等键', () => {
    const p = { id: 'a1', action: 'approve' as const, comment: 'ok' };
    expect(buildIdempotencyKey(p)).toBe(buildIdempotencyKey({ ...p }));
  });
});

describe('submitApproval', () => {
  it('正常路径：提交审批动作并返回新状态', async () => {
    const client = makeClient();
    const keys = new Set<string>();
    const res = await submitApproval(client, { id: 'a1', action: 'approve' }, keys);
    expect(res.status).toBe('approved');
    expect(client.post).toHaveBeenCalledWith(
      '/api/tnet/mobile/approvals/action',
      { id: 'a1', action: 'approve', comment: undefined },
      { 'Idempotency-Key': 'a1:approve:' },
    );
  });

  it('参数非法：action 非法抛 INVALID_ACTION', async () => {
    const client = makeClient();
    const keys = new Set<string>();
    await expect(
      submitApproval(
        client,
        { id: 'a1', action: 'bad' as unknown as 'approve' },
        keys,
      ),
    ).rejects.toMatchObject({ code: 'INVALID_ACTION' });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：第二次相同动作抛 DUPLICATE_SUBMIT', async () => {
    const client = makeClient();
    const keys = new Set<string>();
    await submitApproval(client, { id: 'a1', action: 'approve' }, keys);
    await expect(
      submitApproval(client, { id: 'a1', action: 'approve' }, keys),
    ).rejects.toMatchObject({ code: 'DUPLICATE_SUBMIT' });
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});
