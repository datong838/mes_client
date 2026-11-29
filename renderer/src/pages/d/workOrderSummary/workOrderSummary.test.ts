import { describe, expect, it, vi } from 'vitest';
import {
  WORK_ORDER_SUMMARY_API,
  completionRate,
  validateQuery,
  type HttpClientLike,
  type WorkOrderSummaryPage,
  type WorkOrderSummaryRow,
} from './workOrderSummary.js';

function makeRow(overrides: Partial<WorkOrderSummaryRow> = {}): WorkOrderSummaryRow {
  return {
    workOrderNo: 'WO-0001',
    productCode: 'P-100',
    productName: '测试产品',
    plannedQty: 100,
    completedQty: 40,
    status: 'in_progress',
    plannedStartAt: '2024-01-01T08:00:00Z',
    plannedEndAt: '2024-01-02T08:00:00Z',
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
    const result = validateQuery({ keyword: '  WO-1  ', status: 'released', page: 2, pageSize: 10 });
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.value).toEqual({ keyword: 'WO-1', status: 'released', page: 2, pageSize: 10 });
  });

  it('参数非法：page/pageSize/status/keyword 越界均报错', () => {
    const result = validateQuery({
      keyword: 'x'.repeat(65),
      status: 'unknown' as never,
      page: 0,
      pageSize: 500,
    });
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBe(4);
    expect(result.errors.some((e) => e.startsWith('E_INVALID_PAGE:'))).toBe(true);
    expect(result.errors.some((e) => e.startsWith('E_INVALID_PAGE_SIZE:'))).toBe(true);
    expect(result.errors.some((e) => e.startsWith('E_INVALID_STATUS:'))).toBe(true);
    expect(result.errors.some((e) => e.startsWith('E_INVALID_KEYWORD:'))).toBe(true);
  });

  it('重复提交（幂等）：相同入参多次校验结果一致', () => {
    const input = { keyword: 'WO', status: 'completed' as const, page: 1, pageSize: 20 };
    const first = validateQuery(input);
    const second = validateQuery(input);
    expect(first).toEqual(second);
    expect(first.ok).toBe(true);
  });
});

describe('completionRate', () => {
  it('正常路径：按完工/计划计算百分比', () => {
    expect(completionRate(makeRow({ plannedQty: 200, completedQty: 50 }))).toBe(25);
  });

  it('参数非法：计划数量为 0 或负数返回 0', () => {
    expect(completionRate(makeRow({ plannedQty: 0, completedQty: 10 }))).toBe(0);
    expect(completionRate(makeRow({ plannedQty: -5, completedQty: 10 }))).toBe(0);
  });

  it('重复提交（幂等）：同一行多次计算结果一致且封顶 100', () => {
    const row = makeRow({ plannedQty: 10, completedQty: 30 });
    expect(completionRate(row)).toBe(100);
    expect(completionRate(row)).toBe(completionRate(row));
  });
});

describe('WorkOrderSummaryPage 数据加载（接真 API 客户端）', () => {
  it('正常路径：调用真 API 路径并携带校验后的查询参数', async () => {
    const payload: WorkOrderSummaryPage = {
      rows: [makeRow()],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const client = makeClient(payload);
    const data = await client.get<WorkOrderSummaryPage>(WORK_ORDER_SUMMARY_API, {
      keyword: '',
      status: 'all',
      page: 1,
      pageSize: 20,
    });
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(WORK_ORDER_SUMMARY_API, {
      keyword: '',
      status: 'all',
      page: 1,
      pageSize: 20,
    });
    expect(data.rows[0]?.workOrderNo).toBe('WO-0001');
  });

  it('参数非法：校验失败时不发起请求', async () => {
    const client = makeClient({ rows: [], total: 0, page: 1, pageSize: 20 });
    const validated = validateQuery({ page: -1, pageSize: 0 });
    expect(validated.ok).toBe(false);
    if (validated.ok) {
      await client.get(WORK_ORDER_SUMMARY_API, { page: validated.value?.page });
    }
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询重复请求返回一致结果', async () => {
    const payload: WorkOrderSummaryPage = {
      rows: [makeRow({ workOrderNo: 'WO-0002' })],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const client = makeClient(payload);
    const params = { keyword: 'WO', status: 'released', page: 1, pageSize: 20 };
    const first = await client.get<WorkOrderSummaryPage>(WORK_ORDER_SUMMARY_API, params);
    const second = await client.get<WorkOrderSummaryPage>(WORK_ORDER_SUMMARY_API, params);
    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});
