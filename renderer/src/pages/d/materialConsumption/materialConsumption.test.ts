import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  fetchMaterialConsumption,
  serializeQuery,
  InflightGuard,
  defaultQuery,
  formatDate,
  ErrorCodes,
  MATERIAL_CONSUMPTION_API,
  type HttpClient,
  type MaterialConsumptionQuery,
  type MaterialConsumptionResult,
  type ApiResponse,
} from './materialConsumption.js';

function makeQuery(over: Partial<MaterialConsumptionQuery> = {}): MaterialConsumptionQuery {
  return {
    startDate: '2024-01-01',
    endDate: '2024-01-31',
    page: 1,
    pageSize: 20,
    ...over,
  };
}

function makeResult(): MaterialConsumptionResult {
  return {
    rows: [
      {
        materialCode: 'M001',
        materialName: '钢板',
        unit: 'kg',
        consumedQty: 120,
        consumedAmount: 3600,
        workOrderCount: 3,
      },
    ],
    summary: { totalQty: 120, totalAmount: 3600, materialCount: 1 },
    total: 1,
    page: 1,
    pageSize: 20,
  };
}

function makeClient(
  impl: (path: string, query?: Record<string, string | number | undefined>) => Promise<ApiResponse<MaterialConsumptionResult>>,
): HttpClient {
  return { get: vi.fn(impl) as unknown as HttpClient['get'] };
}

describe('validateQuery', () => {
  it('正常路径：合法查询返回 null', () => {
    expect(validateQuery(makeQuery())).toBeNull();
    expect(validateQuery(makeQuery({ keyword: '钢板' }))).toBeNull();
  });

  it('参数非法：日期格式/范围/页码/页大小/关键字', () => {
    expect(validateQuery(makeQuery({ startDate: '2024/01/01' }))?.code).toBe(
      ErrorCodes.INVALID_DATE_RANGE,
    );
    expect(validateQuery(makeQuery({ startDate: '2024-02-01', endDate: '2024-01-01' }))?.code).toBe(
      ErrorCodes.INVALID_DATE_RANGE,
    );
    expect(validateQuery(makeQuery({ page: 0 }))?.code).toBe(ErrorCodes.INVALID_PAGE);
    expect(validateQuery(makeQuery({ pageSize: 0 }))?.code).toBe(ErrorCodes.INVALID_PAGE_SIZE);
    expect(validateQuery(makeQuery({ pageSize: 999 }))?.code).toBe(ErrorCodes.INVALID_PAGE_SIZE);
    expect(validateQuery(makeQuery({ keyword: 'x'.repeat(65) }))?.code).toBe(
      ErrorCodes.INVALID_KEYWORD,
    );
  });

  it('重复提交：相同查询序列化一致，可作幂等键', () => {
    const a = serializeQuery(makeQuery());
    const b = serializeQuery(makeQuery());
    expect(a).toBe(b);
    expect(serializeQuery(makeQuery({ page: 2 }))).not.toBe(a);
  });
});

describe('fetchMaterialConsumption', () => {
  it('正常路径：调用真 API 并返回数据', async () => {
    const result = makeResult();
    const client = makeClient(async () => ({ ok: true, data: result }));
    const res = await fetchMaterialConsumption(client, makeQuery());
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.rows[0]?.materialCode).toBe('M001');
    }
    expect(client.get).toHaveBeenCalledWith(MATERIAL_CONSUMPTION_API, {
      startDate: '2024-01-01',
      endDate: '2024-01-31',
      keyword: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：不发起请求，直接返回错误码', async () => {
    const client = makeClient(async () => ({ ok: true, data: makeResult() }));
    const res = await fetchMaterialConsumption(client, makeQuery({ page: -1 }));
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ErrorCodes.INVALID_PAGE);
    }
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询在飞行中只发起一次请求', async () => {
    let resolveFn: ((v: ApiResponse<MaterialConsumptionResult>) => void) | null = null;
    const client = makeClient(
      () =>
        new Promise<ApiResponse<MaterialConsumptionResult>>((resolve) => {
          resolveFn = resolve;
        }),
    );
    const guard = new InflightGuard();
    const q = makeQuery();
    const key = serializeQuery(q);
    const p1 = guard.run(key, () => fetchMaterialConsumption(client, q));
    const p2 = guard.run(key, () => fetchMaterialConsumption(client, q));
    expect(guard.size()).toBe(1);
    expect(resolveFn).not.toBeNull();
    resolveFn!({ ok: true, data: makeResult() });
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(guard.size()).toBe(0);
  });
});

describe('defaultQuery / formatDate', () => {
  it('正常路径：默认查询为最近 30 天', () => {
    const q = defaultQuery(new Date(2024, 0, 31));
    expect(q.endDate).toBe('2024-01-31');
    expect(q.startDate).toBe('2024-01-02');
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
  });

  it('参数非法：非法日期对象产生 NaN 字符串（防御性检查）', () => {
    const s = formatDate(new Date('invalid'));
    expect(s).toContain('NaN');
  });

  it('重复提交：默认查询两次结果一致', () => {
    const d = new Date(2024, 5, 15);
    expect(serializeQuery(defaultQuery(d))).toBe(serializeQuery(defaultQuery(d)));
  });
});
