import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  confirmCustomerDoc,
  fetchCustomerDocs,
  makeRequestId,
  validateConfirm,
  validateQuery,
  type CustomerProjectDoc,
  type PageResult,
  type TypedHttpClient,
} from './customerConfirm.js';

function makeDoc(overrides: Partial<CustomerProjectDoc> = {}): CustomerProjectDoc {
  return {
    id: 'doc-1',
    customerCode: 'C001',
    customerName: '示例客户',
    projectCode: 'P001',
    projectName: '示例工程',
    docType: '施工方案',
    docNo: 'DOC-0001',
    version: 'V1.0',
    status: 'DRAFT',
    confirmedBy: null,
    confirmedAt: null,
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeClient(): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeDoc()], total: 1, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({
      docId: 'doc-1',
      status: 'CONFIRMED' as const,
      confirmedAt: '2024-01-02T00:00:00Z',
      idempotent: false,
    })),
  } as unknown as TypedHttpClient;
}

describe('validateQuery', () => {
  it('正常路径：补齐默认分页并裁剪空白', () => {
    const q = validateQuery({ customerCode: '  C001  ' });
    expect(q.customerCode).toBe('C001');
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
    expect(q.status).toBe('');
  });

  it('参数非法：page/pageSize/status 越界抛错误码', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(ApiError);
    expect(() => validateQuery({ pageSize: 999 })).toThrowError(/pageSize/);
    expect(() => validateQuery({ status: 'BAD' as never })).toThrowError(/status/);
  });

  it('重复提交：相同查询条件幂等返回相同结构', () => {
    const a = validateQuery({ customerCode: 'C001', page: 2, pageSize: 10 });
    const b = validateQuery({ customerCode: 'C001', page: 2, pageSize: 10 });
    expect(a).toEqual(b);
  });
});

describe('validateConfirm', () => {
  it('正常路径：返回裁剪后的请求体', () => {
    const r = validateConfirm({ docId: ' doc-1 ', requestId: ' req-1 ', remark: ' ok ' });
    expect(r).toEqual({ docId: 'doc-1', requestId: 'req-1', remark: 'ok' });
  });

  it('参数非法：缺少 docId / requestId 抛错误码', () => {
    expect(() => validateConfirm({ requestId: 'r1' })).toThrowError(/docId/);
    expect(() => validateConfirm({ docId: 'd1' })).toThrowError(/requestId/);
    expect(() => validateConfirm({ docId: 'd1', requestId: 'r1', remark: 'x'.repeat(501) })).toThrowError(
      /remark/,
    );
  });

  it('重复提交：同一 requestId 校验结果一致（幂等键稳定）', () => {
    const rid = makeRequestId('doc-1', 1);
    const a = validateConfirm({ docId: 'doc-1', requestId: rid });
    const b = validateConfirm({ docId: 'doc-1', requestId: rid });
    expect(a).toEqual(b);
    expect(a.requestId).toBe('cc-doc-1-1');
  });
});

describe('fetchCustomerDocs', () => {
  it('正常路径：调用真 API 并返回分页结果', async () => {
    const client = makeClient();
    const res: PageResult<CustomerProjectDoc> = await fetchCustomerDocs(client, { customerCode: 'C001' });
    expect(res.total).toBe(1);
    expect(res.items[0]?.id).toBe('doc-1');
    expect(client.get).toHaveBeenCalledWith('/api/tnet/page/customerConfirm/list', {
      customerCode: 'C001',
      projectCode: undefined,
      docType: undefined,
      status: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：不发起请求直接抛错', async () => {
    const client = makeClient();
    await expect(fetchCustomerDocs(client, { page: -1 })).rejects.toThrowError(ApiError);
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询两次调用参数一致', async () => {
    const client = makeClient();
    await fetchCustomerDocs(client, { projectCode: 'P001', page: 1, pageSize: 20 });
    await fetchCustomerDocs(client, { projectCode: 'P001', page: 1, pageSize: 20 });
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls.length).toBe(2);
    expect(calls[0]).toEqual(calls[1]);
  });
});

describe('confirmCustomerDoc', () => {
  it('正常路径：提交确认并返回状态', async () => {
    const client = makeClient();
    const res = await confirmCustomerDoc(client, { docId: 'doc-1', requestId: 'req-1' });
    expect(res.status).toBe('CONFIRMED');
    expect(client.post).toHaveBeenCalledWith('/api/tnet/page/customerConfirm/confirm', {
      docId: 'doc-1',
      requestId: 'req-1',
      remark: undefined,
    });
  });

  it('参数非法：缺少幂等键不发起请求', async () => {
    const client = makeClient();
    await expect(confirmCustomerDoc(client, { docId: 'doc-1' })).rejects.toThrowError(/requestId/);
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：同一 requestId 二次提交命中幂等', async () => {
    const client: TypedHttpClient = {
      get: vi.fn(),
      post: vi
        .fn()
        .mockResolvedValueOnce({
          docId: 'doc-1',
          status: 'CONFIRMED',
          confirmedAt: '2024-01-02T00:00:00Z',
          idempotent: false,
        })
        .mockResolvedValueOnce({
          docId: 'doc-1',
          status: 'CONFIRMED',
          confirmedAt: '2024-01-02T00:00:00Z',
          idempotent: true,
        }),
    };
    const req = { docId: 'doc-1', requestId: 'req-dup' };
    const first = await confirmCustomerDoc(client, req);
    const second = await confirmCustomerDoc(client, req);
    expect(first.idempotent).toBe(false);
    expect(second.idempotent).toBe(true);
    expect(client.post).toHaveBeenCalledTimes(2);
  });
});
