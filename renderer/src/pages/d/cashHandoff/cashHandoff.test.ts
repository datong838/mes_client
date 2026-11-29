import { describe, expect, it, vi } from 'vitest';
import {
  CashHandoffError,
  createCashHandoffHandler,
  createCashHandoffRepo,
  createCashHandoffService,
  makeRequestId,
  validateSubmitInput,
  type CashHandoffBatch,
  type CashHandoffSubmitInput,
  type CashHandoffSubmitResult,
  type HttpClient,
} from './cashHandoff.js';

function makeBatch(overrides: Partial<CashHandoffBatch> = {}): CashHandoffBatch {
  return {
    batchId: 'B-001',
    cashierId: 'U-100',
    cashierName: '张三',
    currency: 'CNY',
    expectedAmount: 1000,
    countedAmount: null,
    status: 'PENDING',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeBatch()] })),
    post: vi.fn(async () => ({
      batchId: 'B-001',
      status: 'CONFIRMED',
      difference: 0,
      idempotentReplay: false,
    })),
    ...overrides,
  } as unknown as HttpClient;
}

function buildHandler(http: HttpClient) {
  const repo = createCashHandoffRepo(http);
  const service = createCashHandoffService(repo);
  return createCashHandoffHandler(service);
}

describe('cashHandoff handler', () => {
  it('正常路径：列出待交接批次并提交核对', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);

    const list = await handler.list();
    expect(list).toHaveLength(1);
    expect(list[0]?.batchId).toBe('B-001');

    const input: CashHandoffSubmitInput = {
      batchId: 'B-001',
      countedAmount: 1000,
      requestId: makeRequestId('B-001', 1000),
    } as unknown as CashHandoffSubmitInput;
    const result = await handler.submit(input);
    expect(result.status).toBe('CONFIRMED');
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：countedAmount 为负数时抛 INVALID_AMOUNT', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);

    await expect(
      handler.submit({ batchId: 'B-001', countedAmount: -1, requestId: 'r1' }),
    ).rejects.toMatchObject({ code: 'INVALID_AMOUNT' });
    expect(http.post).not.toHaveBeenCalled();
  });

  it('参数非法：batchId 为空时抛 INVALID_BATCH_ID', () => {
    expect(() => validateSubmitInput({ batchId: '  ', countedAmount: 1, requestId: 'r1' })).toThrow(
      CashHandoffError,
    );
    try {
      validateSubmitInput({ batchId: '', countedAmount: 1, requestId: 'r1' });
    } catch (err) {
      expect((err as CashHandoffError).code).toBe('INVALID_BATCH_ID');
    }
  });

  it('重复提交（幂等）：同一 requestId 只生效一次，返回 idempotentReplay', async () => {
    const seen = new Set<string>();
    const post = vi.fn(async (_path: string, body: unknown): Promise<CashHandoffSubmitResult> => {
      const input = body as CashHandoffSubmitInput;
      const replay = seen.has(input.requestId);
      seen.add(input.requestId);
      return {
        batchId: input.batchId,
        status: 'CONFIRMED',
        difference: 0,
        idempotentReplay: replay,
      };
    });
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const handler = buildHandler(http);

    const input: CashHandoffSubmitInput = {
      batchId: 'B-001',
      countedAmount: 1000,
      requestId: makeRequestId('B-001', 1000),
    } as unknown as CashHandoffSubmitInput;
    const first = await handler.submit(input);
    const second = await handler.submit(input);

    expect(first.idempotentReplay).toBe(false);
    expect(second.idempotentReplay).toBe(true);
    expect(post).toHaveBeenCalledTimes(2);
  });
});

describe('cashHandoff service', () => {
  it('computeDifference 计算差额并保留两位小数', () => {
    const repo = createCashHandoffRepo(makeHttp());
    const service = createCashHandoffService(repo);
    expect(service.computeDifference(makeBatch({ expectedAmount: 1000 }), 998.5)).toBe(-1.5);
    expect(service.computeDifference(makeBatch({ expectedAmount: 1000 }), 1000.004)).toBe(0);
  });

  it('listPending 响应格式非法时抛 NETWORK_ERROR', async () => {
    const http = makeHttp({ get: vi.fn(async () => ({ bad: true })) } as unknown as Parameters<typeof makeHttp>[0]);
    const repo = createCashHandoffRepo(http);
    await expect(repo.listPending()).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('makeRequestId 对相同金额稳定、不同金额不同', () => {
    expect(makeRequestId('B-001', 1000)).toBe(makeRequestId('B-001', 1000));
    expect(makeRequestId('B-001', 1000)).not.toBe(makeRequestId('B-001', 1001));
  });
});
