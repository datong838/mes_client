import { describe, it, expect, vi } from 'vitest';
import {
  DIFF_ERROR,
  DIFFERENCE_ENDPOINT,
  SubcontractDifferenceError,
  fetchSubcontractDifference,
  formatQty,
  formatRate,
  rowStatusClass,
  basisLabel,
  validateQuery,
  type ApiClient,
  type SubcontractDifferenceRow,
} from './subcontractDifference.js';

function makeClient(payload: unknown): ApiClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as ApiClient;
}

/** 服务端 /api/tnet/subcontract/difference 的真实行（按重量口径） */
const sampleRow = {
  dispatchNo: 'WW-001',
  supplierName: '供应商A',
  materialCode: 'M-100',
  materialName: '螺丝',
  issuedWeightKg: 100,
  receivedWeightKg: 90,
  differenceWeightKg: -10,
  differenceRate: -10,
  unit: 'kg',
  abnormal: true,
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
    expect(res.rows[0]?.differenceWeightKg).toBe(-10);
    expect(res.rows[0]?.differenceRate).toBe(-10);
    expect(res.rows[0]?.abnormal).toBe(true);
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

  it('响应非法：重量字段非数字抛 INVALID_RESPONSE', async () => {
    const client = makeClient({ rows: [{ ...sampleRow, issuedWeightKg: 'abc' }], total: 1 });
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
      issuedWeightKg: 100,
      receivedWeightKg: 100,
      differenceWeightKg: 0,
      differenceRate: 0,
      unit: 'kg',
      abnormal: false,
      basis: 'weight',
      updatedAt: '',
    };
    expect(rowStatusClass(base)).toBe('diff-ok');
    expect(rowStatusClass({ ...base, differenceWeightKg: 5 })).toBe('diff-short');
    expect(rowStatusClass({ ...base, differenceWeightKg: -5 })).toBe('diff-over');
    // 服务端判异常的（回厂远大于发出）也要标出来，即使差值为负
    expect(rowStatusClass({ ...base, differenceWeightKg: -5, abnormal: true })).toBe('diff-short');
    // 一侧无重量 → 不可比，不给差异方向
    expect(rowStatusClass({ ...base, basis: 'insufficient' })).toBe('diff-na');
    // 差异率超 100% 说明两侧重量口径不同（单支重 vs 总重），单列「口径异常」
    expect(rowStatusClass({ ...base, differenceRate: -694133.33 })).toBe('diff-basis');
  });

  it('basisLabel 说明口径', () => {
    const base: SubcontractDifferenceRow = {
      dispatchNo: 'D',
      supplierName: 'S',
      materialCode: '',
      materialName: '',
      issuedWeightKg: 10,
      receivedWeightKg: 10,
      differenceWeightKg: 0,
      differenceRate: 0,
      unit: 'kg',
      abnormal: false,
      basis: 'weight',
      updatedAt: '',
    };
    expect(basisLabel(base)).toBe('可比');
    expect(basisLabel({ ...base, basis: 'insufficient' })).toContain('不可比');
    expect(basisLabel({ ...base, differenceRate: -694133.33 })).toContain('口径异常');
  });

  it('重复调用展示辅助函数结果幂等', () => {
    expect(formatRate(12.345)).toBe(formatRate(12.345));
  });
});
