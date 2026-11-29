import { describe, it, expect, vi } from 'vitest';
import {
  createPurchaseRevisionService,
  validateQuery,
  PurchaseRevisionError,
  PurchaseRevisionErrorCode,
  formatAmount,
  diffAmount,
  DEFAULT_PAGE_SIZE,
  type HttpClient,
  type PurchaseRevisionItem,
  type PurchaseRevisionPage,
} from './purchaseRevision.js';

function makeItem(overrides: Partial<PurchaseRevisionItem> = {}): PurchaseRevisionItem {
  return {
    id: 'rev-1',
    purchaseOrderNo: 'PO-2024-0001',
    supplierName: '华东供应商',
    materialCode: 'M-001',
    materialName: '钢板',
    originalPrice: 100,
    revisedPrice: 120,
    currency: 'CNY',
    reason: '原材料涨价',
    status: 'PENDING',
    createdAt: '2024-05-01T00:00:00Z',
    updatedAt: '2024-05-02T00:00:00Z',
    ...overrides,
  };
}

function makeHttp(payload: PurchaseRevisionPage): HttpClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClient;
}

describe('purchaseRevision service', () => {
  it('正常路径：返回分页数据并透传查询参数', async () => {
    const payload: PurchaseRevisionPage = {
      items: [makeItem()],
      total: 1,
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
    };
    const http = makeHttp(payload);
    const service = createPurchaseRevisionService(http);

    const result = await service.list({ keyword: 'PO-2024', status: 'PENDING', page: 1 });

    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(http.get).toHaveBeenCalledTimes(1);
    const [url, params] = (http.get as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [
      string,
      Record<string, string | number | undefined>,
    ];
    expect(url).toBe('/api/tnet/purchase/revision');
    expect(params.keyword).toBe('PO-2024');
    expect(params.status).toBe('PENDING');
    expect(params.page).toBe(1);
    expect(params.pageSize).toBe(DEFAULT_PAGE_SIZE);
  });

  it('参数非法：page/pageSize/status 校验抛 INVALID_QUERY', async () => {
    const http = makeHttp({ items: [], total: 0, page: 1, pageSize: DEFAULT_PAGE_SIZE });
    const service = createPurchaseRevisionService(http);

    await expect(service.list({ page: 0 })).rejects.toMatchObject({
      code: PurchaseRevisionErrorCode.INVALID_QUERY,
    });
    await expect(service.list({ pageSize: 0 })).rejects.toMatchObject({
      code: PurchaseRevisionErrorCode.INVALID_QUERY,
    });
    await expect(service.list({ pageSize: 999 })).rejects.toMatchObject({
      code: PurchaseRevisionErrorCode.INVALID_QUERY,
    });
    await expect(
      service.list({ status: 'UNKNOWN' as unknown as 'PENDING' }),
    ).rejects.toMatchObject({ code: PurchaseRevisionErrorCode.INVALID_QUERY });

    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且不产生副作用', async () => {
    const payload: PurchaseRevisionPage = {
      items: [makeItem()],
      total: 1,
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
    };
    const http = makeHttp(payload);
    const service = createPurchaseRevisionService(http);

    const first = await service.list({ keyword: 'PO', page: 1 });
    const second = await service.list({ keyword: 'PO', page: 1 });

    expect(second).toEqual(first);
    expect(http.get).toHaveBeenCalledTimes(2);
    const calls = (http.get as unknown as ReturnType<typeof vi.fn>).mock.calls;
    expect(calls[0]).toEqual(calls[1]);
  });

  it('接口异常：包装为 FETCH_FAILED 错误码', async () => {
    const http: HttpClient = {
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    const service = createPurchaseRevisionService(http);

    await expect(service.list({ page: 1 })).rejects.toBeInstanceOf(PurchaseRevisionError);
    await expect(service.list({ page: 1 })).rejects.toMatchObject({
      code: PurchaseRevisionErrorCode.FETCH_FAILED,
    });
  });
});

describe('purchaseRevision helpers', () => {
  it('validateQuery 归一化默认值与 trim', () => {
    const q = validateQuery({ keyword: '  PO-1  ' });
    expect(q.keyword).toBe('PO-1');
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(DEFAULT_PAGE_SIZE);
    expect(q.status).toBe('');
  });

  it('validateQuery 拒绝超长 keyword', () => {
    expect(() => validateQuery({ keyword: 'x'.repeat(129) })).toThrowError(
      PurchaseRevisionError,
    );
  });

  it('formatAmount / diffAmount 计算正确', () => {
    const item = makeItem({ originalPrice: 100, revisedPrice: 87.5 });
    expect(formatAmount(100, 'CNY')).toBe('CNY 100.00');
    expect(diffAmount(item)).toBe(-12.5);
    expect(formatAmount(Number.NaN, 'CNY')).toBe('-');
  });
});
