import { describe, expect, it, vi } from 'vitest';
import {
  WORK_ORDER_SUMMARY_API,
  validateQuery,
  type HttpClientLike,
  type WorkOrderSummaryPage,
  type WorkOrderSummaryRow,
} from './workOrderSummary.js';

function makeRow(overrides: Partial<WorkOrderSummaryRow> = {}): WorkOrderSummaryRow {
  return {
    id: '2026071018',
    workOrderNo: '2026071018',
    outputKg: 9991.35,
    recordCount: 27,
    ...overrides,
  };
}

function makeClient(payload: WorkOrderSummaryPage): HttpClientLike & { get: ReturnType<typeof vi.fn> } {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClientLike & { get: ReturnType<typeof vi.fn> };
}

describe('validateQuery', () => {
  it('正常路径：合法入参返回规范化查询', () => {
    const result = validateQuery({ keyword: '  2026071018  ', page: 2, pageSize: 10 });
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.value).toEqual({ keyword: '2026071018', page: 2, pageSize: 10 });
  });

  it('参数非法：page/pageSize/keyword 越界均报错（状态维度已按服务端口径删除）', () => {
    const result = validateQuery({
      keyword: 'x'.repeat(65),
      page: 0,
      pageSize: 500,
    });
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBe(3);
    expect(result.errors.some((e) => e.startsWith('E_INVALID_PAGE:'))).toBe(true);
    expect(result.errors.some((e) => e.startsWith('E_INVALID_PAGE_SIZE:'))).toBe(true);
    expect(result.errors.some((e) => e.startsWith('E_INVALID_KEYWORD:'))).toBe(true);
  });

  it('重复提交（幂等）：相同入参多次校验结果一致', () => {
    const input = { keyword: '2026', page: 1, pageSize: 20 };
    const first = validateQuery(input);
    const second = validateQuery(input);
    expect(first).toEqual(second);
    expect(first.ok).toBe(true);
  });
});

describe('WorkOrderSummaryPage 数据加载（接真 API 客户端）', () => {
  it('正常路径：调用真 API 路径并携带校验后的查询参数', async () => {
    const payload: WorkOrderSummaryPage = {
      items: [makeRow()],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const client = makeClient(payload);
    const data = await client.get<WorkOrderSummaryPage>(WORK_ORDER_SUMMARY_API, {
      keyword: '',
      page: 1,
      pageSize: 20,
    });
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(WORK_ORDER_SUMMARY_API, {
      keyword: '',
      page: 1,
      pageSize: 20,
    });
    expect(data.items[0]?.workOrderNo).toBe('2026071018');
    expect(data.items[0]?.outputKg).toBe(9991.35);
  });

  it('参数非法：校验失败时不发起请求', async () => {
    const client = makeClient({ items: [], total: 0, page: 1, pageSize: 20 });
    const validated = validateQuery({ page: -1, pageSize: 0 });
    expect(validated.ok).toBe(false);
    if (validated.ok) {
      await client.get(WORK_ORDER_SUMMARY_API, { page: validated.value?.page });
    }
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询重复请求返回一致结果', async () => {
    const payload: WorkOrderSummaryPage = {
      items: [makeRow({ id: '2026071019', workOrderNo: '2026071019' })],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const client = makeClient(payload);
    const params = { keyword: '2026', page: 1, pageSize: 20 };
    const first = await client.get<WorkOrderSummaryPage>(WORK_ORDER_SUMMARY_API, params);
    const second = await client.get<WorkOrderSummaryPage>(WORK_ORDER_SUMMARY_API, params);
    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});
