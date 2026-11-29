import { describe, expect, it, beforeEach } from 'vitest';
import {
  QuotationError,
  __setApiClientForTest,
  buildIdempotencyKey,
  calcTotal,
  fetchQuotationList,
  submitQuotation,
  validateListQuery,
  validateSubmitInput,
  type HttpClient,
  type QuotationListResult,
  type SubmitQuotationInput,
  type SubmitQuotationResult,
} from './quotation.js';

interface Call {
  method: 'get' | 'post';
  path: string;
  body?: unknown;
  headers?: Record<string, string>;
  query?: Record<string, unknown>;
}

function makeClient(handlers: {
  get?: (path: string, init?: { query?: Record<string, unknown> }) => Promise<unknown>;
  post?: (path: string, body: unknown, init?: { headers?: Record<string, string> }) => Promise<unknown>;
}): { client: HttpClient; calls: Call[] } {
  const calls: Call[] = [];
  const client: HttpClient = {
    async get<T>(path: string, init?: { query?: Record<string, unknown> }): Promise<T> {
      calls.push({ method: 'get', path, query: init?.query });
      if (!handlers.get) throw new Error('no get handler');
      return (await handlers.get(path, init)) as T;
    },
    async post<T>(path: string, body: unknown, init?: { headers?: Record<string, string> }): Promise<T> {
      calls.push({ method: 'post', path, body, headers: init?.headers });
      if (!handlers.post) throw new Error('no post handler');
      return (await handlers.post(path, body, init)) as T;
    },
  };
  return { client, calls };
}

const sampleList: QuotationListResult = {
  items: [
    {
      id: 'q1',
      code: 'QT-001',
      customer: 'ACME',
      currency: 'CNY',
      status: 'draft',
      totalAmount: 100,
      lines: [{ sku: 'S1', name: 'Item', qty: 2, unitPrice: 50 }],
      updatedAt: '2024-01-01T00:00:00Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

const validInput: SubmitQuotationInput = {
  customer: 'ACME',
  currency: 'cny',
  lines: [{ sku: 'S1', name: 'Item', qty: 2, unitPrice: 50 }],
};

beforeEach(() => {
  __setApiClientForTest(null);
});

describe('validateListQuery', () => {
  it('正常路径：补默认值并 trim 关键字', () => {
    const q = validateListQuery({ keyword: '  QT  ' });
    expect(q).toEqual({ keyword: 'QT', status: 'all', page: 1, pageSize: 20 });
  });

  it('参数非法：page/pageSize/status 越界抛 INVALID_ARGUMENT', () => {
    expect(() => validateListQuery({ page: 0 })).toThrowError(QuotationError);
    expect(() => validateListQuery({ pageSize: 999 })).toThrowError(/pageSize/);
    expect(() => validateListQuery({ status: 'bogus' as never })).toThrowError(/status/);
    try {
      validateListQuery({ page: -1 });
    } catch (e) {
      expect((e as QuotationError).code).toBe('INVALID_ARGUMENT');
    }
  });

  it('重复提交：相同查询参数生成稳定结果（幂等读取）', () => {
    const a = validateListQuery({ keyword: 'X', status: 'draft', page: 2, pageSize: 10 });
    const b = validateListQuery({ keyword: 'X', status: 'draft', page: 2, pageSize: 10 });
    expect(a).toEqual(b);
  });
});

describe('validateSubmitInput', () => {
  it('正常路径：规范化币种与明细', () => {
    const out = validateSubmitInput(validInput);
    expect(out.currency).toBe('CNY');
    expect(out.lines).toHaveLength(1);
    expect(out.lines[0].qty).toBe(2);
  });

  it('参数非法：空客户 / 非法币种 / 空明细 / 负数量', () => {
    expect(() => validateSubmitInput({ ...validInput, customer: '  ' })).toThrowError(/客户/);
    expect(() => validateSubmitInput({ ...validInput, currency: 'RMB1' })).toThrowError(/币种/);
    expect(() => validateSubmitInput({ ...validInput, lines: [] })).toThrowError(/明细/);
    expect(() =>
      validateSubmitInput({ ...validInput, lines: [{ sku: 'S', name: '', qty: -1, unitPrice: 1 }] }),
    ).toThrowError(/数量/);
  });

  it('重复提交：同一输入幂等键稳定，内容变化则键变化', () => {
    const k1 = buildIdempotencyKey(validateSubmitInput(validInput));
    const k2 = buildIdempotencyKey(validateSubmitInput({ ...validInput }));
    const k3 = buildIdempotencyKey(
      validateSubmitInput({ ...validInput, lines: [{ sku: 'S1', name: 'Item', qty: 3, unitPrice: 50 }] }),
    );
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
  });
});

describe('fetchQuotationList (repo)', () => {
  it('正常路径：调用真 API 路径并返回列表', async () => {
    const { client, calls } = makeClient({ get: async () => sampleList });
    __setApiClientForTest(client);
    const res = await fetchQuotationList({ keyword: 'QT', status: 'all', page: 1, pageSize: 20 });
    expect(res.total).toBe(1);
    expect(calls[0].method).toBe('get');
    expect(calls[0].path).toBe('/api/tnet/quotation');
    expect(calls[0].query).toMatchObject({ keyword: 'QT', status: 'all', page: 1, pageSize: 20 });
  });

  it('参数非法：响应格式非法抛 SERVER_ERROR', async () => {
    const { client } = makeClient({ get: async () => ({ items: null }) });
    __setApiClientForTest(client);
    await expect(fetchQuotationList({})).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });

  it('重复提交：4xx 映射为 INVALID_ARGUMENT，5xx 映射为 SERVER_ERROR', async () => {
    const bad = makeClient({
      get: async () => {
        throw Object.assign(new Error('bad request'), { status: 400 });
      },
    });
    __setApiClientForTest(bad.client);
    await expect(fetchQuotationList({})).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });

    const down = makeClient({
      get: async () => {
        throw Object.assign(new Error('boom'), { status: 503 });
      },
    });
    __setApiClientForTest(down.client);
    await expect(fetchQuotationList({})).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });
});

describe('submitQuotation (repo)', () => {
  it('正常路径：携带 Idempotency-Key 提交', async () => {
    const result: SubmitQuotationResult = { id: 'q2', code: 'QT-002', status: 'submitted' };
    const { client, calls } = makeClient({ post: async () => result });
    __setApiClientForTest(client);
    const input = validateSubmitInput(validInput);
    const key = buildIdempotencyKey(input);
    const res = await submitQuotation(input, key);
    expect(res.code).toBe('QT-002');
    expect(calls[0].path).toBe('/api/tnet/quotation/submit');
    expect(calls[0].headers?.['Idempotency-Key']).toBe(key);
  });

  it('参数非法：409 映射为 DUPLICATE_SUBMIT', async () => {
    const { client } = makeClient({
      post: async () => {
        throw Object.assign(new Error('duplicate'), { status: 409 });
      },
    });
    __setApiClientForTest(client);
    const input = validateSubmitInput(validInput);
    await expect(submitQuotation(input, buildIdempotencyKey(input))).rejects.toMatchObject({
      code: 'DUPLICATE_SUBMIT',
    });
  });

  it('重复提交：同一输入两次提交使用同一幂等键', async () => {
    const result: SubmitQuotationResult = { id: 'q2', code: 'QT-002', status: 'submitted' };
    const { client, calls } = makeClient({ post: async () => result });
    __setApiClientForTest(client);
    const input = validateSubmitInput(validInput);
    const key = buildIdempotencyKey(input);
    await submitQuotation(input, key);
    await submitQuotation(input, key);
    expect(calls).toHaveLength(2);
    expect(calls[0].headers?.['Idempotency-Key']).toBe(calls[1].headers?.['Idempotency-Key']);
  });
});

describe('calcTotal', () => {
  it('正常路径：合计金额', () => {
    expect(calcTotal([{ sku: 'A', name: '', qty: 2, unitPrice: 3.5 }])).toBe(7);
  });

  it('参数非法：空明细合计为 0', () => {
    expect(calcTotal([])).toBe(0);
  });

  it('重复提交：多次计算稳定', () => {
    const lines = [
      { sku: 'A', name: '', qty: 1, unitPrice: 1 },
      { sku: 'B', name: '', qty: 2, unitPrice: 2 },
    ];
    expect(calcTotal(lines)).toBe(calcTotal(lines));
  });
});
