import { describe, expect, it } from 'vitest';
import {
  HandoffError,
  createHandoffRepo,
  createHandoffService,
  validateCreateInput,
  validateListQuery,
  type HandoffBatch,
  type HandoffCreateInput,
  type HandoffCreateResult,
  type HandoffListQuery,
  type HandoffListResult,
  type HttpClient,
} from './orderHandoff.js';

function makeBatch(overrides: Partial<HandoffBatch> = {}): HandoffBatch {
  return {
    batchId: 'b-1',
    orderId: 'ORD-0001',
    batchNo: 1,
    quantity: 10,
    status: 'PENDING',
    fromPost: 'PICK',
    toPost: 'PACK',
    operatorId: 'u-1',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeInput(overrides: Partial<HandoffCreateInput> = {}): HandoffCreateInput {
  return {
    orderId: 'ORD-0001',
    batchNo: 1,
    quantity: 10,
    fromPost: 'PICK',
    toPost: 'PACK',
    operatorId: 'u-1',
    requestId: 'req-12345678',
    ...overrides,
  };
}

class FakeHttp implements HttpClient {
  public readonly calls: Array<{ method: 'GET' | 'POST'; path: string; payload: unknown }> = [];
  private readonly seenRequestIds = new Set<string>();

  async get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
    this.calls.push({ method: 'GET', path, payload: query });
    const result: HandoffListResult = {
      items: [makeBatch()],
      total: 1,
      page: Number(query?.page ?? 1),
      pageSize: Number(query?.pageSize ?? 20),
    };
    return result as unknown as T;
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    this.calls.push({ method: 'POST', path, payload: body });
    const input = body as HandoffCreateInput;
    if (this.seenRequestIds.has(input.requestId)) {
      throw new Error('DUPLICATE_REQUEST');
    }
    this.seenRequestIds.add(input.requestId);
    const result: HandoffCreateResult = {
      batch: makeBatch({ batchNo: input.batchNo, quantity: input.quantity }),
      idempotent: false,
    };
    return result as unknown as T;
  }
}

describe('validateListQuery', () => {
  it('正常路径：合法查询参数通过校验并补默认分页', () => {
    const query = validateListQuery({ orderId: 'ORD-0001' });
    expect(query).toEqual({ orderId: 'ORD-0001', page: 1, pageSize: 20 });
  });

  it('参数非法：orderId 为空或格式错误抛 E_INVALID_ORDER_ID', () => {
    expect(() => validateListQuery({ orderId: '' })).toThrowError(HandoffError);
    try {
      validateListQuery({ orderId: '!' });
    } catch (err) {
      expect((err as HandoffError).code).toBe('E_INVALID_ORDER_ID');
    }
  });

  it('参数非法：pageSize 超限抛 E_INVALID_PAGE', () => {
    try {
      validateListQuery({ orderId: 'ORD-0001', pageSize: 500 });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as HandoffError).code).toBe('E_INVALID_PAGE');
    }
  });
});

describe('validateCreateInput', () => {
  it('正常路径：合法提交参数通过校验', () => {
    const input = validateCreateInput(makeInput());
    expect(input.orderId).toBe('ORD-0001');
    expect(input.batchNo).toBe(1);
  });

  it('参数非法：数量非正整数抛 E_INVALID_QUANTITY', () => {
    try {
      validateCreateInput(makeInput({ quantity: 0 }));
      throw new Error('should not reach');
    } catch (err) {
      expect((err as HandoffError).code).toBe('E_INVALID_QUANTITY');
    }
  });

  it('参数非法：交接前后岗位相同抛 E_INVALID_POST', () => {
    try {
      validateCreateInput(makeInput({ fromPost: 'PACK', toPost: 'PACK' }));
      throw new Error('should not reach');
    } catch (err) {
      expect((err as HandoffError).code).toBe('E_INVALID_POST');
    }
  });
});

describe('createHandoffService', () => {
  it('正常路径：查询与提交均走真 API 客户端', async () => {
    const http = new FakeHttp();
    const service = createHandoffService(createHandoffRepo(http));

    const list = await service.loadBatches({ orderId: 'ORD-0001' });
    expect(list.total).toBe(1);
    expect(http.calls[0]?.method).toBe('GET');

    const created = await service.submitHandoff(makeInput());
    expect(created.batch.batchNo).toBe(1);
    expect(http.calls[1]?.method).toBe('POST');
  });

  it('参数非法：提交时 orderId 非法抛 E_INVALID_ORDER_ID', async () => {
    const http = new FakeHttp();
    const service = createHandoffService(createHandoffRepo(http));
    await expect(service.submitHandoff(makeInput({ orderId: '' }))).rejects.toMatchObject({
      code: 'E_INVALID_ORDER_ID',
    });
    expect(http.calls.length).toBe(0);
  });

  it('重复提交：相同 requestId 第二次抛 E_DUPLICATE_REQUEST', async () => {
    const http = new FakeHttp();
    const service = createHandoffService(createHandoffRepo(http));
    const input = makeInput({ requestId: 'req-abcdefgh' });

    await service.submitHandoff(input);
    await expect(service.submitHandoff(input)).rejects.toMatchObject({
      code: 'E_DUPLICATE_REQUEST',
    });
  });
});

describe('createHandoffRepo', () => {
  it('正常路径：list 透传查询参数到 HTTP 客户端', async () => {
    const http = new FakeHttp();
    const repo = createHandoffRepo(http);
    const query: HandoffListQuery = { orderId: 'ORD-0001', page: 2, pageSize: 10 };
    const result = await repo.list(query);
    expect(result.page).toBe(2);
    expect(http.calls[0]?.payload).toEqual({ orderId: 'ORD-0001', page: 2, pageSize: 10 });
  });

  it('参数非法：HTTP 层报错包装为 E_NETWORK', async () => {
    const failing: HttpClient = {
      async get<T>(): Promise<T> {
        throw new Error('boom');
      },
      async post<T>(): Promise<T> {
        throw new Error('boom');
      },
    };
    const repo = createHandoffRepo(failing);
    await expect(repo.list({ orderId: 'ORD-0001' })).rejects.toMatchObject({ code: 'E_NETWORK' });
  });

  it('重复提交：HTTP 返回 DUPLICATE 映射为 E_DUPLICATE_REQUEST', async () => {
    const dup: HttpClient = {
      async get<T>(): Promise<T> {
        throw new Error('unused');
      },
      async post<T>(): Promise<T> {
        throw new Error('DUPLICATE_REQUEST');
      },
    };
    const repo = createHandoffRepo(dup);
    await expect(repo.create(makeInput())).rejects.toMatchObject({
      code: 'E_DUPLICATE_REQUEST',
    });
  });
});
