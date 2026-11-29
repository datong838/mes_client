import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  fetchPayrollSources,
  PayrollSourcesError,
  PAYROLL_SOURCES_ENDPOINT,
  sourceTypeLabel,
  statusLabel,
  formatAmount,
  currentPeriod,
  type ApiClient,
  type PayrollSourcesPage,
  type PayrollSourcesQuery,
} from './payrollSources.js';

function makeClient(result: PayrollSourcesPage): ApiClient & { get: ReturnType<typeof vi.fn> } {
  const get = vi.fn(async () => result);
  return { get } as unknown as ApiClient & { get: ReturnType<typeof vi.fn> };
}

const samplePage: PayrollSourcesPage = {
  items: [
    {
      id: 's1',
      employeeId: 'E001',
      employeeName: '张三',
      period: '2024-06',
      sourceType: 'attendance',
      amount: 1234.5,
      currency: 'CNY',
      status: 'draft',
      updatedAt: '2024-06-30T10:00:00Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('validateQuery', () => {
  it('接受合法查询', () => {
    const q: PayrollSourcesQuery = { period: '2024-06', page: 1, pageSize: 20 };
    expect(validateQuery(q)).toEqual({ ok: true });
  });

  it('拒绝非法期间', () => {
    const r = validateQuery({ period: '2024-13', page: 1, pageSize: 20 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('E_PERIOD_INVALID');
  });

  it('拒绝非法分页参数', () => {
    const r = validateQuery({ period: '2024-06', page: 0, pageSize: 500 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('E_PAGE_INVALID');
  });
});

describe('fetchPayrollSources', () => {
  it('正常路径：调用真实 API 端点并返回数据', async () => {
    const client = makeClient(samplePage);
    const data = await fetchPayrollSources(client, { period: '2024-06', page: 1, pageSize: 20 });
    expect(data.total).toBe(1);
    expect(client.get).toHaveBeenCalledTimes(1);
    const [path, params] = client.get.mock.calls[0] as [string, Record<string, unknown>];
    expect(path).toBe(PAYROLL_SOURCES_ENDPOINT);
    expect(params.period).toBe('2024-06');
    expect(params.page).toBe(1);
  });

  it('参数非法：不发起请求并抛出错误码', async () => {
    const client = makeClient(samplePage);
    await expect(
      fetchPayrollSources(client, { period: 'bad', page: 1, pageSize: 20 }),
    ).rejects.toBeInstanceOf(PayrollSourcesError);
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致', async () => {
    const client = makeClient(samplePage);
    const q: PayrollSourcesQuery = { period: '2024-06', page: 1, pageSize: 20 };
    const a = await fetchPayrollSources(client, q);
    const b = await fetchPayrollSources(client, q);
    expect(a).toEqual(b);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('服务端返回结构非法时抛出 E_BAD_RESPONSE', async () => {
    const client = { get: vi.fn(async () => ({}) as unknown as PayrollSourcesPage) } as unknown as ApiClient;
    await expect(
      fetchPayrollSources(client, { period: '2024-06', page: 1, pageSize: 20 }),
    ).rejects.toMatchObject({ code: 'E_BAD_RESPONSE' });
  });
});

describe('展示辅助函数', () => {
  it('来源类型与状态标签', () => {
    expect(sourceTypeLabel('attendance')).toBe('考勤');
    expect(sourceTypeLabel('deduction')).toBe('扣款');
    expect(statusLabel('draft')).toBe('草稿');
    expect(statusLabel('confirmed')).toBe('已确认');
  });

  it('金额格式化', () => {
    expect(formatAmount(1234.5, 'CNY')).toBe('CNY 1234.50');
    expect(formatAmount(Number.NaN, 'CNY')).toBe('CNY 0.00');
  });

  it('当前期间格式为 YYYY-MM', () => {
    expect(currentPeriod(new Date('2024-06-15T00:00:00Z'))).toMatch(/^\d{4}-\d{2}$/);
  });
});
