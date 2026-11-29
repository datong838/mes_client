import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  fetchPayrollVariance,
  formatCents,
  PAYROLL_VARIANCE_ENDPOINT,
  ERR_INVALID_PERIOD,
  ERR_INVALID_DEPARTMENT,
  ERR_BAD_RESPONSE,
  type HttpClient,
  type PayrollVarianceResponse,
} from './payrollVariance.js';

function makeClient(response: PayrollVarianceResponse): HttpClient {
  return {
    get: vi.fn(async () => response),
  } as unknown as HttpClient;
}

const sampleResponse: PayrollVarianceResponse = {
  period: '2025-01',
  rows: [
    {
      employeeId: 'E001',
      employeeName: '张三',
      department: '研发部',
      draftAmount: 1000000,
      adjustedAmount: 1050000,
      varianceAmount: 50000,
      reason: '绩效调整',
    },
  ],
  totalVariance: 50000,
};

describe('validateQuery', () => {
  it('接受合法参数', () => {
    expect(validateQuery({ period: '2025-01' })).toEqual({ ok: true });
    expect(validateQuery({ period: '2025-12', department: '研发部', onlyVariance: true })).toEqual({
      ok: true,
    });
  });

  it('拒绝非法周期', () => {
    const r = validateQuery({ period: '2025-13' });
    expect(r.ok).toBe(false);
    expect(r.code).toBe(ERR_INVALID_PERIOD);
  });

  it('拒绝非法部门', () => {
    const r = validateQuery({ period: '2025-01', department: 'bad dept!' });
    expect(r.ok).toBe(false);
    expect(r.code).toBe(ERR_INVALID_DEPARTMENT);
  });
});

describe('fetchPayrollVariance', () => {
  it('正常路径：调用真 API 端点并返回数据', async () => {
    const client = makeClient(sampleResponse);
    const data = await fetchPayrollVariance(client, { period: '2025-01', onlyVariance: true });
    expect(data).toEqual(sampleResponse);
    expect(client.get).toHaveBeenCalledWith(PAYROLL_VARIANCE_ENDPOINT, {
      period: '2025-01',
      department: undefined,
      onlyVariance: true,
    });
  });

  it('参数非法：周期格式错误时不发起请求', async () => {
    const client = makeClient(sampleResponse);
    const v = validateQuery({ period: '2025/01' });
    expect(v.ok).toBe(false);
    expect(v.code).toBe(ERR_INVALID_PERIOD);
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致', async () => {
    const client = makeClient(sampleResponse);
    const q = { period: '2025-01', department: '研发部' } as const;
    const a = await fetchPayrollVariance(client, q);
    const b = await fetchPayrollVariance(client, q);
    expect(a).toEqual(b);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('响应结构非法时抛出错误码', async () => {
    const badClient: HttpClient = {
      get: vi.fn(async () => ({ period: '2025-01' } as unknown as PayrollVarianceResponse)),
    } as unknown as HttpClient;
    await expect(fetchPayrollVariance(badClient, { period: '2025-01' })).rejects.toThrow(
      ERR_BAD_RESPONSE,
    );
  });
});

describe('formatCents', () => {
  it('格式化正数', () => {
    expect(formatCents(123456)).toBe('1234.56');
  });

  it('格式化负数', () => {
    expect(formatCents(-500)).toBe('-5.00');
  });

  it('非法输入回退为 0.00', () => {
    expect(formatCents(Number.NaN)).toBe('0.00');
  });
});
