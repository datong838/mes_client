import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  ERR,
  FUTURES_BOOK_API,
  createFuturesBookEntry,
  fetchFuturesBook,
  formatMoney,
  makeIdempotencyKey,
  validateCreateInput,
  type ApiClient,
  type CreateFuturesBookInput,
  type FuturesBookEntry,
  type FuturesBookListResult,
} from './futuresBook.js';

function makeEntry(overrides: Partial<FuturesBookEntry> = {}): FuturesBookEntry {
  return {
    id: 'e-1',
    tradeNo: 'T20240101-0001',
    contract: 'RB2410',
    direction: 'LONG',
    offset: 'OPEN',
    lots: 2,
    price: 3800,
    fee: 12.5,
    realizedPnl: 0,
    status: 'CONFIRMED',
    tradedAt: '2024-01-01T09:00:00Z',
    ...overrides,
  };
}

function makeInput(overrides: Partial<CreateFuturesBookInput> = {}): CreateFuturesBookInput {
  return {
    contract: 'RB2410',
    direction: 'LONG',
    offset: 'OPEN',
    lots: 2,
    price: 3800,
    fee: 12.5,
    idempotencyKey: 'fb-key-00000001',
    ...overrides,
  };
}

function makeClient(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(),
    post: vi.fn(),
    ...overrides,
  } as ApiClient;
}

describe('futuresBook 页面数据层', () => {
  it('正常路径：拉取台账列表并透传查询参数', async () => {
    const result: FuturesBookListResult = {
      items: [makeEntry()],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const get = vi.fn().mockResolvedValue(result);
    const client = makeClient({ get });

    const data = await fetchFuturesBook(client, { keyword: ' RB ', page: 1, pageSize: 20 });

    expect(data).toEqual(result);
    expect(get).toHaveBeenCalledWith(FUTURES_BOOK_API.list, {
      keyword: 'RB',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：合约格式错误时校验失败并返回错误码', () => {
    const validation = validateCreateInput(makeInput({ contract: 'rb-2410' }));
    expect(validation.ok).toBe(false);
    expect(validation.errors.map((e) => e.code)).toContain(ERR.INVALID_CONTRACT);

    const badLots = validateCreateInput(makeInput({ lots: 0 }));
    expect(badLots.ok).toBe(false);
    expect(badLots.errors.map((e) => e.code)).toContain(ERR.INVALID_LOTS);

    const badKey = validateCreateInput(makeInput({ idempotencyKey: 'short' }));
    expect(badKey.ok).toBe(false);
    expect(badKey.errors.map((e) => e.code)).toContain(ERR.MISSING_IDEMPOTENCY_KEY);
  });

  it('重复提交（幂等）：同一幂等键服务端返回冲突时抛出 DUPLICATE_SUBMIT', async () => {
    const post = vi.fn().mockRejectedValue({ code: 'CONFLICT', message: 'duplicate' });
    const client = makeClient({ post });

    await expect(createFuturesBookEntry(client, makeInput())).rejects.toMatchObject({
      code: ERR.DUPLICATE_SUBMIT,
    });
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      FUTURES_BOOK_API.create,
      {
        contract: 'RB2410',
        direction: 'LONG',
        offset: 'OPEN',
        lots: 2,
        price: 3800,
        fee: 12.5,
      },
      { 'Idempotency-Key': 'fb-key-00000001' },
    );
  });

  it('正常路径：创建台账成功返回实体', async () => {
    const entry = makeEntry();
    const post = vi.fn().mockResolvedValue(entry);
    const client = makeClient({ post });

    const created = await createFuturesBookEntry(client, makeInput({ contract: ' rb2410 ' }));

    expect(created).toEqual(entry);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：创建前校验失败不发起请求', async () => {
    const post = vi.fn();
    const client = makeClient({ post });

    await expect(createFuturesBookEntry(client, makeInput({ price: -1 }))).rejects.toBeInstanceOf(ApiError);
    expect(post).not.toHaveBeenCalled();
  });

  it('加载失败时包装为 LOAD_FAILED 错误码', async () => {
    const get = vi.fn().mockRejectedValue(new Error('network down'));
    const client = makeClient({ get });

    await expect(fetchFuturesBook(client, { page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: ERR.LOAD_FAILED,
      message: 'network down',
    });
  });

  it('工具函数：幂等键稳定且金额格式化正确', () => {
    const key1 = makeIdempotencyKey('RB2410|LONG|OPEN|2|3800', 1700000000000);
    const key2 = makeIdempotencyKey('RB2410|LONG|OPEN|2|3800', 1700000000000);
    expect(key1).toBe(key2);
    expect(key1.length).toBeGreaterThanOrEqual(8);
    expect(formatMoney(1234.5)).toBe('1,234.50');
    expect(formatMoney(Number.NaN)).toBe('-');
  });
});
