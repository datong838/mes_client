import { describe, expect, it, vi } from 'vitest';
import {
  StocktakeHandler,
  approveFingerprint,
  computeDiffs,
  hasAnyDiff,
  type HttpClient,
  type StocktakeLine,
  type StocktakeOrder,
} from './stocktake.js';

function makeOrder(id: string, lines: StocktakeLine[]): StocktakeOrder {
  return {
    id,
    warehouse: 'WH-01',
    status: 'counting',
    lines,
    createdAt: '2024-01-01T00:00:00.000Z',
  };
}

function makeHttp(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => [makeOrder('ST-1', [{ sku: 'SKU-1', bookQty: 10, countedQty: 10 }])]),
    post: vi.fn(async () => makeOrder('ST-2', [{ sku: 'SKU-1', bookQty: 10, countedQty: 10 }])),
    ...overrides,
  } as unknown as HttpClient;
}

describe('computeDiffs / hasAnyDiff', () => {
  it('正常路径：计算差额', () => {
    const diffs = computeDiffs([
      { sku: 'A', bookQty: 10, countedQty: 8 },
      { sku: 'B', bookQty: 5, countedQty: 5 },
    ]);
    expect(diffs).toEqual([
      { sku: 'A', bookQty: 10, countedQty: 8, diffQty: -2 },
      { sku: 'B', bookQty: 5, countedQty: 5, diffQty: 0 },
    ]);
    expect(hasAnyDiff(diffs)).toBe(true);
    expect(hasAnyDiff([{ sku: 'B', bookQty: 5, countedQty: 5, diffQty: 0 }])).toBe(false);
  });

  it('参数非法：空明细返回空数组', () => {
    expect(computeDiffs([])).toEqual([]);
    expect(hasAnyDiff([])).toBe(false);
  });

  it('重复提交：指纹对明细顺序不敏感', () => {
    const a: StocktakeLine[] = [
      { sku: 'A', bookQty: 1, countedQty: 2 },
      { sku: 'B', bookQty: 3, countedQty: 4 },
    ];
    const b: StocktakeLine[] = [a[1]!, a[0]!];
    expect(approveFingerprint('ST-1', a)).toBe(approveFingerprint('ST-1', b));
    expect(approveFingerprint('ST-1', a)).not.toBe(approveFingerprint('ST-2', a));
  });
});

describe('StocktakeHandler.list', () => {
  it('正常路径：返回盘点单列表', async () => {
    const http = makeHttp();
    const handler = new StocktakeHandler(http);
    const r = await handler.list();
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data).toHaveLength(1);
      expect(r.data[0]!.id).toBe('ST-1');
    }
    expect(http.get).toHaveBeenCalledWith('/stocktake');
  });

  it('参数非法：返回数据非数组时报 SERVER_ERROR', async () => {
    const http = makeHttp({ get: vi.fn(async () => ({ bad: true })) } as unknown as Parameters<typeof makeHttp>[0]);
    const handler = new StocktakeHandler(http);
    const r = await handler.list();
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('SERVER_ERROR');
  });

  it('重复提交：网络异常映射为 NETWORK_ERROR', async () => {
    const http = makeHttp({
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    const handler = new StocktakeHandler(http);
    const r = await handler.list();
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('NETWORK_ERROR');
  });
});

describe('StocktakeHandler.create', () => {
  it('正常路径：创建盘点单', async () => {
    const http = makeHttp();
    const handler = new StocktakeHandler(http);
    const r = await handler.create({ warehouse: 'WH-01', skus: ['SKU-1'] });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.id).toBe('ST-2');
    expect(http.post).toHaveBeenCalledWith('/stocktake', { warehouse: 'WH-01', skus: ['SKU-1'] });
  });

  it('参数非法：仓库为空 / SKU 为空 / SKU 重复', async () => {
    const http = makeHttp();
    const handler = new StocktakeHandler(http);
    const r1 = await handler.create({ warehouse: '  ', skus: ['SKU-1'] });
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.code).toBe('INVALID_ARGUMENT');

    const r2 = await handler.create({ warehouse: 'WH-01', skus: [] });
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.code).toBe('INVALID_ARGUMENT');

    const r3 = await handler.create({ warehouse: 'WH-01', skus: ['A', 'A'] });
    expect(r3.ok).toBe(false);
    if (!r3.ok) expect(r3.code).toBe('INVALID_ARGUMENT');

    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：服务端 409 映射为 DUPLICATE_SUBMIT', async () => {
    const http = makeHttp({
      post: vi.fn(async () => {
        const e = new Error('conflict') as Error & { status?: number };
        e.status = 409;
        throw e;
      }),
    });
    const handler = new StocktakeHandler(http);
    const r = await handler.create({ warehouse: 'WH-01', skus: ['SKU-1'] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('DUPLICATE_SUBMIT');
  });
});

describe('StocktakeHandler.approve', () => {
  const lines: StocktakeLine[] = [{ sku: 'SKU-1', bookQty: 10, countedQty: 8 }];

  it('正常路径：提交差额处理', async () => {
    const http = makeHttp({
      post: vi.fn(async () => [{ sku: 'SKU-1', bookQty: 10, countedQty: 8, diffQty: -2 }]),
    });
    const handler = new StocktakeHandler(http);
    const r = await handler.approve({ id: 'ST-1', lines });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data[0]!.diffQty).toBe(-2);
    expect(http.post).toHaveBeenCalledWith('/stocktake/ST-1/approve', { lines });
  });

  it('参数非法：ID 为空 / 明细为空 / 数量为负', async () => {
    const http = makeHttp();
    const handler = new StocktakeHandler(http);
    const r1 = await handler.approve({ id: '', lines });
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.code).toBe('INVALID_ARGUMENT');

    const r2 = await handler.approve({ id: 'ST-1', lines: [] });
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.code).toBe('INVALID_ARGUMENT');

    const r3 = await handler.approve({
      id: 'ST-1',
      lines: [{ sku: 'SKU-1', bookQty: 10, countedQty: -1 }],
    });
    expect(r3.ok).toBe(false);
    if (!r3.ok) expect(r3.code).toBe('INVALID_ARGUMENT');

    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：同一盘点结果二次提交返回 DUPLICATE_SUBMIT', async () => {
    const http = makeHttp({
      post: vi.fn(async () => [{ sku: 'SKU-1', bookQty: 10, countedQty: 8, diffQty: -2 }]),
    });
    const handler = new StocktakeHandler(http);
    const first = await handler.approve({ id: 'ST-1', lines });
    expect(first.ok).toBe(true);
    const second = await handler.approve({ id: 'ST-1', lines });
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.code).toBe('DUPLICATE_SUBMIT');
    expect(http.post).toHaveBeenCalledTimes(1);
  });
});
