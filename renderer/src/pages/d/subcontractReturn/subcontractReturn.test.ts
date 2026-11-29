import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  SubcontractReturnApiError,
  buildIdempotencyKey,
  createReturn,
  fetchReturnList,
  validateCreateInput,
  validateDispatchNo,
  validateReturnDate,
  validateReturnQty,
  type CreateSubcontractReturnInput,
  type HttpClientLike,
  type SubcontractReturnListResult,
  type SubcontractReturnRecord,
} from './subcontractReturn.js';

function makeHttp(overrides: Partial<HttpClientLike> = {}): HttpClientLike {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({
      id: 'r1',
      dispatchNo: 'DISP-0001',
      returnNo: 'RET-0001',
      returnQty: 10,
      returnDate: '2024-05-01',
      status: 'DRAFT',
      remark: '',
    })),
    ...overrides,
  } as unknown as HttpClientLike;
}

const validInput: CreateSubcontractReturnInput = {
  dispatchNo: 'DISP-0001',
  returnQty: 10,
  returnDate: '2024-05-01',
  remark: 'ok',
};

describe('subcontractReturn 校验', () => {
  it('正常路径：合法入参通过校验', () => {
    expect(validateDispatchNo('DISP-0001')).toBeNull();
    expect(validateReturnQty(10)).toBeNull();
    expect(validateReturnDate('2024-05-01')).toBeNull();
    expect(validateCreateInput(validInput)).toBeNull();
  });

  it('参数非法：空单号 / 非正数量 / 错误日期', () => {
    expect(validateDispatchNo('')).toBe(ERROR_CODES.INVALID_DISPATCH_NO);
    expect(validateDispatchNo('a b')).toBe(ERROR_CODES.INVALID_DISPATCH_NO);
    expect(validateReturnQty(0)).toBe(ERROR_CODES.INVALID_QTY);
    expect(validateReturnQty(Number.NaN)).toBe(ERROR_CODES.INVALID_QTY);
    expect(validateReturnDate('2024/05/01')).toBe(ERROR_CODES.INVALID_DATE);
    expect(validateCreateInput({ ...validInput, returnQty: -1 })).toBe(ERROR_CODES.INVALID_QTY);
  });

  it('重复提交：相同表单生成相同幂等键，不同表单不同', () => {
    const a = buildIdempotencyKey(validInput);
    const b = buildIdempotencyKey({ ...validInput });
    const c = buildIdempotencyKey({ ...validInput, returnQty: 11 });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
});

describe('subcontractReturn 数据访问', () => {
  it('正常路径：列表查询透传参数并返回结果', async () => {
    const result: SubcontractReturnListResult = {
      items: [
        {
          id: 'r1',
          dispatchNo: 'DISP-0001',
          returnNo: 'RET-0001',
          returnQty: 10,
          returnDate: '2024-05-01',
          status: 'DRAFT',
          remark: '',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    } as unknown as SubcontractReturnListResult;
    const get = vi.fn(async () => result);
    const http = makeHttp({ get } as unknown as Parameters<typeof makeHttp>[0]);
    const res = await fetchReturnList(http, { dispatchNo: ' DISP-0001 ', status: 'DRAFT', page: 1, pageSize: 20 });
    expect(res.total).toBe(1);
    expect(get).toHaveBeenCalledWith('/api/tnet/subcontract/return/list', {
      dispatchNo: 'DISP-0001',
      status: 'DRAFT',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：创建时入参不合法直接抛错且不发起请求', async () => {
    const post = vi.fn(async () => ({}) as SubcontractReturnRecord);
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    await expect(createReturn(http, { ...validInput, dispatchNo: '' })).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_DISPATCH_NO,
    });
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交：创建请求携带稳定幂等键', async () => {
    const post = vi.fn(async () => ({
      id: 'r1',
      dispatchNo: 'DISP-0001',
      returnNo: 'RET-0001',
      returnQty: 10,
      returnDate: '2024-05-01',
      status: 'DRAFT',
      remark: 'ok',
    }) as SubcontractReturnRecord);
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    await createReturn(http, validInput);
    await createReturn(http, { ...validInput });
    const firstCall = post.mock.calls[0] as unknown as [string, unknown, Record<string, string>];
    const secondCall = post.mock.calls[1] as unknown as [string, unknown, Record<string, string>];
    expect(firstCall[0]).toBe('/api/tnet/subcontract/return/create');
    expect(firstCall[2]['Idempotency-Key']).toBe(secondCall[2]['Idempotency-Key']);
  });

  it('错误映射：服务端错误码被包装为 SubcontractReturnApiError', async () => {
    const http = makeHttp({
      get: vi.fn(async () => {
        throw { code: 'E_FORBIDDEN', message: '无权限' };
      }),
    });
    await expect(fetchReturnList(http, { page: 1, pageSize: 20 })).rejects.toBeInstanceOf(
      SubcontractReturnApiError,
    );
  });
});
