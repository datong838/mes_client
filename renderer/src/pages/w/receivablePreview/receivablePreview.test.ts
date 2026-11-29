import { describe, expect, it, vi } from 'vitest';
import {
  ERR_INVALID_QUERY,
  RECEIVABLE_API_PATH,
  ReceivableError,
  fetchReceivablePage,
  formatMoney,
  validateQuery,
  type ApiClient,
  type ReceivablePage,
} from './receivablePreview.js';

function makePage(): ReceivablePage {
  return {
    rows: [
      {
        id: 'r1',
        customerName: '华东客户',
        billNo: 'AR-0001',
        receivableAmount: 1000,
        receivedAmount: 400,
        outstandingAmount: 600,
        dueDate: '2024-06-30',
        status: 'partial',
        followUpNote: '已电话催收',
      },
    ],
    total: 1,
    summary: {
      totalReceivable: 1000,
      totalReceived: 400,
      totalOutstanding: 600,
      overdueCount: 0,
    },
  };
}

describe('validateQuery', () => {
  it('正常路径：合法入参被规范化', () => {
    const q = validateQuery({
      customerName: '  华东客户  ',
      status: 'partial',
      dueFrom: '2024-01-01',
      dueTo: '2024-12-31',
      page: 2,
      pageSize: 50,
    });
    expect(q.customerName).toBe('华东客户');
    expect(q.status).toBe('partial');
    expect(q.page).toBe(2);
    expect(q.pageSize).toBe(50);
  });

  it('参数非法：page/pageSize/status/日期区间均被拒绝', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(ReceivableError);
    expect(() => validateQuery({ pageSize: 0 })).toThrowError(ReceivableError);
    expect(() => validateQuery({ pageSize: 500 })).toThrowError(ReceivableError);
    expect(() => validateQuery({ status: 'unknown' as never })).toThrowError(ReceivableError);
    expect(() => validateQuery({ dueFrom: '2024/01/01' })).toThrowError(ReceivableError);
    expect(() => validateQuery({ dueFrom: '2024-12-31', dueTo: '2024-01-01' })).toThrowError(ReceivableError);
    try {
      validateQuery({ page: -1 });
    } catch (err) {
      expect((err as ReceivableError).code).toBe(ERR_INVALID_QUERY);
    }
  });

  it('重复提交（幂等）：相同入参多次校验结果一致', () => {
    const input = { customerName: 'A', status: 'open' as const, page: 1, pageSize: 20 };
    const a = validateQuery(input);
    const b = validateQuery(input);
    const c = validateQuery(input);
    expect(a).toEqual(b);
    expect(b).toEqual(c);
  });
});

describe('fetchReceivablePage', () => {
  it('正常路径：调用真 API 路径并返回分页数据', async () => {
    const page = makePage();
    const get = vi.fn().mockResolvedValue(page);
    const api: ApiClient = { get };
    const q = validateQuery({ customerName: '华东客户', status: 'partial', page: 1, pageSize: 20 });

    const result = await fetchReceivablePage(api, q);

    expect(result).toEqual(page);
    expect(get).toHaveBeenCalledTimes(1);
    const [path, params] = get.mock.calls[0] as [string, Record<string, string | number | undefined>];
    expect(path).toBe(RECEIVABLE_API_PATH);
    expect(params.page).toBe(1);
    expect(params.pageSize).toBe(20);
    expect(params.customerName).toBe('华东客户');
    expect(params.status).toBe('partial');
  });

  it('参数非法：接口返回结构非法时抛出 E_FETCH_FAILED', async () => {
    const api: ApiClient = { get: vi.fn().mockResolvedValue({ rows: null }) };
    const q = validateQuery({ page: 1, pageSize: 20 });
    await expect(fetchReceivablePage(api, q)).rejects.toMatchObject({ code: 'E_FETCH_FAILED' });
  });

  it('重复提交（幂等）：相同查询多次请求结果一致且不产生副作用', async () => {
    const page = makePage();
    const get = vi.fn().mockResolvedValue(page);
    const api: ApiClient = { get };
    const q = validateQuery({ page: 1, pageSize: 20 });

    const r1 = await fetchReceivablePage(api, q);
    const r2 = await fetchReceivablePage(api, q);

    expect(r1).toEqual(r2);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[0]).toEqual(get.mock.calls[1]);
  });
});

describe('formatMoney', () => {
  it('正常路径：保留两位小数', () => {
    expect(formatMoney(1234.5)).toBe('1234.50');
  });

  it('参数非法：非有限数回落为 0.00', () => {
    expect(formatMoney(Number.NaN)).toBe('0.00');
    expect(formatMoney(Number.POSITIVE_INFINITY)).toBe('0.00');
  });

  it('重复提交（幂等）：同一输入多次格式化结果一致', () => {
    expect(formatMoney(99.999)).toBe(formatMoney(99.999));
  });
});
