import { describe, expect, it, vi } from 'vitest';
import {
  PRODUCTION_REMAINDER_ENDPOINT,
  fetchProductionRemainder,
  normalizePage,
  validateQuery,
  type ApiClient,
  type ProductionRemainderPage,
} from './productionRemainder.js';

function createClient(response: unknown) {  // 返回类型交给推断（显式 ReturnType<typeof vi.fn> 比真实 mock 更宽）
  const get = vi.fn(async <T,>(_path: string, _params?: Record<string, unknown>): Promise<T> => {
    return response as T;
  });
  const client = { get } as unknown as ApiClient;
  return { client, get };
}

describe('validateQuery', () => {
  it('正常路径：补全默认分页并裁剪关键字', () => {
    const result = validateQuery({ keyword: '  PO-001  ', status: 'PENDING' });
    expect(result.ok).toBe(true);
    expect(result.value).toBeDefined();
    expect(result.value?.page).toBe(1);
    expect(result.value?.pageSize).toBe(20);
    expect(result.value?.keyword).toBe('PO-001');
    expect(result.value?.status).toBe('PENDING');
  });

  it('参数非法：page 非正整数返回错误码', () => {
    const result = validateQuery({ page: 0 });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_PAGE');
    expect(result.value).toBeUndefined();
  });

  it('参数非法：pageSize 超上限返回错误码', () => {
    const result = validateQuery({ pageSize: 1000 });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('PAGE_SIZE_TOO_LARGE');
  });
});

describe('normalizePage', () => {
  it('正常路径：规范化行数据与分页字段', () => {
    const page = normalizePage({
      rows: [
        {
          productionOrderNo: 'PO-001',
          productCode: 'P-001',
          productName: '螺丝',
          plannedQty: '100',
          finishedQty: 40,
          remainderQty: 60,
          unit: '个',
          status: 'IN_PROGRESS',
          updatedAt: '2024-01-01T00:00:00Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    });
    expect(page.rows).toHaveLength(1);
    expect(page.rows[0]?.plannedQty).toBe(100);
    expect(page.rows[0]?.finishedQty).toBe(40);
    expect(page.rows[0]?.remainderQty).toBe(60);
    expect(page.total).toBe(1);
  });

  it('参数非法：非对象输入返回空页', () => {
    const page = normalizePage(null);
    expect(page.rows).toEqual([]);
    expect(page.total).toBe(0);
    expect(page.page).toBe(1);
    expect(page.pageSize).toBe(20);
  });

  it('参数非法：rows 非数组时降级为空数组', () => {
    const page = normalizePage({ rows: 'oops', total: 5, page: 2, pageSize: 10 });
    expect(page.rows).toEqual([]);
    expect(page.total).toBe(5);
    expect(page.page).toBe(2);
    expect(page.pageSize).toBe(10);
  });
});

describe('fetchProductionRemainder', () => {
  it('正常路径：调用真实 API 端点并返回规范化结果', async () => {
    const { client, get } = createClient({
      rows: [
        {
          productionOrderNo: 'PO-002',
          productCode: 'P-002',
          productName: '螺母',
          plannedQty: 200,
          finishedQty: 150,
          remainderQty: 50,
          unit: '个',
          status: 'IN_PROGRESS',
          updatedAt: '2024-02-01T00:00:00Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    });

    const result: ProductionRemainderPage = await fetchProductionRemainder(client, {
      keyword: 'PO-002',
      page: 1,
      pageSize: 20,
    });

    expect(get).toHaveBeenCalledTimes(1);
    expect(get.mock.calls[0]?.[0]).toBe(PRODUCTION_REMAINDER_ENDPOINT);
    expect(get.mock.calls[0]?.[1]).toEqual({ page: 1, pageSize: 20, keyword: 'PO-002' });
    expect(result.rows[0]?.productionOrderNo).toBe('PO-002');
    expect(result.rows[0]?.remainderQty).toBe(50);
  });

  it('参数非法：page 非法时抛错且不发起请求', async () => {
    const { client, get } = createClient({ rows: [], total: 0, page: 1, pageSize: 20 });
    await expect(fetchProductionRemainder(client, { page: -1 })).rejects.toThrow('page 必须是正整数');
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致', async () => {
    const payload = {
      rows: [
        {
          productionOrderNo: 'PO-003',
          productCode: 'P-003',
          productName: '垫片',
          plannedQty: 10,
          finishedQty: 4,
          remainderQty: 6,
          unit: '个',
          status: 'PENDING',
          updatedAt: '2024-03-01T00:00:00Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const { client, get } = createClient(payload);
    const query = { status: 'PENDING', page: 1, pageSize: 20 };

    const first = await fetchProductionRemainder(client, query);
    const second = await fetchProductionRemainder(client, query);

    expect(get).toHaveBeenCalledTimes(2);
    expect(first).toEqual(second);
    expect(first.rows[0]?.remainderQty).toBe(6);
  });
});
