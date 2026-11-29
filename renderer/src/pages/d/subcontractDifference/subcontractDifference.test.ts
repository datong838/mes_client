import { describe, it, expect, vi } from 'vitest';
import {
  DIFF_ERROR,
  DIFFERENCE_ENDPOINT,
  SubcontractDifferenceError,
  fetchSubcontractDifference,
  formatQty,
  formatRate,
  rowStatusClass,
  validateQuery,
  type ApiClient,
  type SubcontractDifferenceRow,
} from './subcontractDifference.js';

function makeClient(payload: unknown): ApiClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as ApiClient;
}

const sampleRow = {
  dispatchNo: 'WW-001',
  supplierName: '供应商A',
  materialCode: 'M-100',
  materialName: '螺丝',
  issuedQty: 100,
  receivedQty: 90,
  unit: '个',
  updatedAt: '2024-05-01T10:00:00Z',
};

describe('validateQuery', () => {
  it('正常路径：合法查询被规范化', () => {
    const q = validateQuery({ page: 1, pageSize: 20, keyword: '  WW-001  ' });
    expect(q).toEqual({ page: 1, pageSize: 20, keyword: 'WW-001' });
  });

  it('参数非法：page/pageSize 越界抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrowError(SubcontractDifferenceError);
    try {
      validateQuery({ page: 1, pageSize: 0 });
    } catch (e) {
      expect((e as SubcontractDifferenceError).code).toBe(DIFF_ERROR.INVALID_QUERY);
    }
  });

  it('重复提交：相同查询多次校验结果幂等', () => {
    const a = validateQuery({ page: 2, pageSize: 10, keyword: 'abc' });
    const b = validateQuery({ page: 2, pageSize: 10, keyword: 'abc' });
    expect(a).toEqual(b);
  });
});

describe('fetchSubcontractDifference', () => {
  it('正常路径：解析真实 API 响应并计算差异', async () => {
    const client = makeClient({ rows: [sampleRow], total: 1, page: 1, pageSize: 20 });
    const res = await fetchSubcontractDifference(client, { page: 1, pageSize: 20 });
    expect(client.get).toHaveBeenCalledWith(DIFFERENCE_ENDPOINT, {
      page: 1,
      pageSize: 20,
      keyword: undefined,
    });
    expect(res.total).toBe(1);
    expect(res.rows).toHaveLength(1);
    expect(res.rows[0]?.differenceQty).toBe(10);
    expect(res.rows[0]?.differenceRate).toBe(10);
  });

  it('参数非法：非法查询不会发起请求', async () => {
    const client = makeClient({ rows: [], total: 0 });
    await expect(fetchSubcontractDifference(client, { page: -1, pageSize: 20 })).rejects.toMatchObject({
      code: DIFF_ERROR.INVALID_QUERY,
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询两次结果一致（幂等）', async () => {
    const client = makeClient({ rows: [sampleRow], total: 1, page: 1, pageSize: 20 });
    const q = { page: 1, pageSize: 20, keyword: 'WW' };
    const r1 = await fetchSubcontractDifference(client, q);
    const r2 = await fetchSubcontractDifference(client, q);
    expect(r1).toEqual(r2);
  });

  it('响应非法：数量字段非数字抛 INVALID_RESPONSE', async () => {
    const client = makeClient({ rows: [{ ...sampleRow, issuedQty: 'abc' }], total: 1 });
    await expect(fetchSubcontractDifference(client, { page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: DIFF_ERROR.INVALID_RESPONSE,
    });
  });

  it('请求失败：客户端抛错包装为 FETCH_FAILED', async () => {
    const client: ApiClient = {
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(fetchSubcontractDifference(client, { page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: DIFF_ERROR.FETCH_FAILED,
    });
  });
});

describe('展示辅助', () => {
  it('formatQty / formatRate 正常格式化', () => {
    expect(formatQty(10)).toBe('10');
    expect(formatQty(10.5)).toBe('10.50');
    expect(formatRate(10)).toBe('10.00%');
  });

  it('rowStatusClass 依据差异方向返回样式类', () => {
    const base: SubcontractDifferenceRow = {
      dispatchNo: 'WW-001',
      supplierName: 'A',
      materialCode: 'M',
      materialName: 'N',
      issuedQty: 100,
      receivedQty: 100,
      differenceQty: 0,
      differenceRate: 0,
      unit: '个',
      updatedAt: '',
    };
    expect(rowStatusClass(base)).toBe('diff-ok');
    expect(rowStatusClass({ ...base, differenceQty: 5 })).toBe('diff-short');
    expect(rowStatusClass({ ...base, differenceQty: -5 })).toBe('diff-over');
  });

  it('重复调用展示辅助函数结果幂等', () => {
    expect(formatRate(12.345)).toBe(formatRate(12.345));
  });
});
