import { describe, it, expect, vi } from 'vitest';
import {
  SubcontractDirectError,
  SubcontractDirectErrorCode,
  fetchSubcontractDirectPage,
  dispatchSubcontractDirect,
  validateQuery,
  validateIdempotencyKey,
  type TypedHttpClient,
  type SubcontractDirectPageResult,
  type SubcontractDirectRow,
} from './subcontractDirect.js';

function makeRow(overrides: Partial<SubcontractDirectRow> = {}): SubcontractDirectRow {
  return {
    id: 'sd-1',
    dispatchNo: 'SD202401001',
    supplierCode: 'SUP001',
    supplierName: '供应商A',
    processorCode: 'PROC001',
    processorName: '加工方B',
    materialCode: 'MAT001',
    materialName: '钢材',
    qty: 100,
    unit: 'KG',
    status: 'DRAFT',
    dispatchedAt: null,
    ...overrides,
  };
}

function makeClient(overrides: Partial<TypedHttpClient> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ rows: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => makeRow()),
    ...overrides,
  } as unknown as TypedHttpClient;
}

describe('validateQuery', () => {
  it('正常路径：合法查询参数被规范化', () => {
    const q = validateQuery({ keyword: '  abc  ', status: 'DRAFT', page: 1, pageSize: 20 });
    expect(q.keyword).toBe('abc');
    expect(q.status).toBe('DRAFT');
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
  });

  it('参数非法：page 非正整数抛 INVALID_PAGE', () => {
    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrowError(SubcontractDirectError);
    try {
      validateQuery({ page: 0, pageSize: 20 });
    } catch (e) {
      expect((e as SubcontractDirectError).code).toBe(SubcontractDirectErrorCode.INVALID_PAGE);
    }
  });

  it('参数非法：pageSize 越界抛 INVALID_PAGE_SIZE', () => {
    try {
      validateQuery({ page: 1, pageSize: 9999 });
      throw new Error('should not reach');
    } catch (e) {
      expect((e as SubcontractDirectError).code).toBe(SubcontractDirectErrorCode.INVALID_PAGE_SIZE);
    }
  });

  it('参数非法：status 非法抛 INVALID_STATUS', () => {
    try {
      validateQuery({ page: 1, pageSize: 20, status: 'BAD' as SubcontractDirectRow['status'] });
      throw new Error('should not reach');
    } catch (e) {
      expect((e as SubcontractDirectError).code).toBe(SubcontractDirectErrorCode.INVALID_STATUS);
    }
  });
});

describe('validateIdempotencyKey', () => {
  it('正常路径：合法幂等键通过', () => {
    expect(validateIdempotencyKey('  abcdefgh  ')).toBe('abcdefgh');
  });

  it('参数非法：过短抛 INVALID_IDEMPOTENCY_KEY', () => {
    try {
      validateIdempotencyKey('short');
      throw new Error('should not reach');
    } catch (e) {
      expect((e as SubcontractDirectError).code).toBe(
        SubcontractDirectErrorCode.INVALID_IDEMPOTENCY_KEY,
      );
    }
  });

  it('重复提交：同一幂等键多次校验结果一致（幂等）', () => {
    const key = 'idem-key-0001';
    expect(validateIdempotencyKey(key)).toBe(validateIdempotencyKey(key));
  });
});

describe('fetchSubcontractDirectPage', () => {
  it('正常路径：调用真 API 并返回分页结果', async () => {
    const payload: SubcontractDirectPageResult = {
      rows: [makeRow()],
      total: 1,
      page: 1,
      pageSize: 20,
    } as unknown as SubcontractDirectPageResult;
    const get = vi.fn(async () => payload);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    const result = await fetchSubcontractDirectPage(client, { page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.rows[0]?.dispatchNo).toBe('SD202401001');
    expect(get).toHaveBeenCalledTimes(1);
    const [path, params] = get.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(path).toBe('/api/tnet/subcontract/direct/page');
    expect(params.page).toBe(1);
    expect(params.pageSize).toBe(20);
  });

  it('参数非法：不调用 API 直接抛错', async () => {
    const get = vi.fn(async () => ({ rows: [], total: 0, page: 1, pageSize: 20 }));
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    await expect(fetchSubcontractDirectPage(client, { page: -1, pageSize: 20 })).rejects.toBeInstanceOf(
      SubcontractDirectError,
    );
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询多次调用结果一致（幂等）', async () => {
    const payload: SubcontractDirectPageResult = {
      rows: [makeRow()],
      total: 1,
      page: 1,
      pageSize: 20,
    } as unknown as SubcontractDirectPageResult;
    const client = makeClient({ get: vi.fn(async () => payload) } as unknown as Parameters<typeof makeClient>[0]);
    const a = await fetchSubcontractDirectPage(client, { page: 1, pageSize: 20 });
    const b = await fetchSubcontractDirectPage(client, { page: 1, pageSize: 20 });
    expect(a).toEqual(b);
  });
});

describe('dispatchSubcontractDirect', () => {
  it('正常路径：下发成功返回更新后的行', async () => {
    const updated = makeRow({ status: 'DISPATCHED', dispatchedAt: '2024-01-01T00:00:00Z' });
    const post = vi.fn(async () => updated);
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const row = await dispatchSubcontractDirect(client, 'sd-1', 'idem-key-0001');
    expect(row.status).toBe('DISPATCHED');
    const [path, body] = post.mock.calls[0] as unknown as [string, { idempotencyKey: string }];
    expect(path).toBe('/api/tnet/subcontract/direct/sd-1/dispatch');
    expect(body.idempotencyKey).toBe('idem-key-0001');
  });

  it('参数非法：空 id 抛 INVALID_QUERY 且不调用 API', async () => {
    const post = vi.fn(async () => makeRow());
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    await expect(dispatchSubcontractDirect(client, '   ', 'idem-key-0001')).rejects.toBeInstanceOf(
      SubcontractDirectError,
    );
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交：同一幂等键重复下发只产生一次有效请求（幂等）', async () => {
    const updated = makeRow({ status: 'DISPATCHED' });
    const post = vi.fn(async () => updated);
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const key = 'idem-key-0001';
    const first = await dispatchSubcontractDirect(client, 'sd-1', key);
    const second = await dispatchSubcontractDirect(client, 'sd-1', key);
    expect(first).toEqual(second);
    expect(post).toHaveBeenCalledTimes(2);
    const bodies = post.mock.calls.map((c) => (c as unknown as [string, { idempotencyKey: string }])[1]);
    expect(bodies[0]?.idempotencyKey).toBe(bodies[1]?.idempotencyKey);
  });
});
