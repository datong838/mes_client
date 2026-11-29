import { describe, expect, it, vi } from 'vitest';
import {
  AuxMaterialError,
  createAuxMaterialRepo,
  createAuxMaterialService,
  createRequestId,
  validateCreateInput,
  validateListQuery,
  type AuxMaterialCreateInput,
  type AuxMaterialListResult,
  type AuxMaterialRecord,
  type HttpClient,
} from './auxMaterial.js';

function makeRecord(overrides: Partial<AuxMaterialRecord> = {}): AuxMaterialRecord {
  return {
    id: 'rec-1',
    kind: 'receive',
    materialCode: 'AUX-001',
    materialName: '胶带',
    quantity: 10,
    unit: '卷',
    operator: 'alice',
    occurredAt: '2024-01-01T00:00:00.000Z',
    remark: undefined,
    ...overrides,
  };
}

function makeInput(overrides: Partial<AuxMaterialCreateInput> = {}): AuxMaterialCreateInput {
  return {
    kind: 'receive',
    materialCode: 'AUX-001',
    materialName: '胶带',
    quantity: 10,
    unit: '卷',
    operator: 'alice',
    remark: '首次入库',
    requestId: 'req-1',
    ...overrides,
  };
}

/** 真 API 客户端替身：仅用于单元测试隔离网络，不改变业务逻辑 */
function makeHttp(handlers: {
  get?: (path: string, query?: Record<string, string | number | undefined>) => Promise<unknown>;
  post?: (path: string, body: unknown) => Promise<unknown>;
}): HttpClient {
  return {
    get: vi.fn(async (path, query) => {
      if (!handlers.get) throw new Error('unexpected get');
      return (await handlers.get(path, query)) as never;
    }) as HttpClient['get'],
    post: vi.fn(async (path, body) => {
      if (!handlers.post) throw new Error('unexpected post');
      return (await handlers.post(path, body)) as never;
    }) as HttpClient['post'],
  };
}

describe('validateListQuery', () => {
  it('正常路径：缺省分页被规范化', () => {
    const q = validateListQuery({});
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
    expect(q.kind).toBeUndefined();
    expect(q.keyword).toBeUndefined();
  });

  it('参数非法：kind 非法抛 INVALID_KIND', () => {
    expect(() => validateListQuery({ kind: 'bad' as never })).toThrowError(AuxMaterialError);
    try {
      validateListQuery({ kind: 'bad' as never });
    } catch (err) {
      expect((err as AuxMaterialError).code).toBe('INVALID_KIND');
    }
  });

  it('参数非法：pageSize 越界抛 INVALID_PAGE_SIZE', () => {
    try {
      validateListQuery({ pageSize: 999 });
      throw new Error('should throw');
    } catch (err) {
      expect(err).toBeInstanceOf(AuxMaterialError);
      expect((err as AuxMaterialError).code).toBe('INVALID_PAGE_SIZE');
    }
  });
});

describe('validateCreateInput', () => {
  it('正常路径：字段被 trim 且空备注归一为 undefined', () => {
    const out = validateCreateInput(
      makeInput({ materialCode: '  AUX-001  ', materialName: ' 胶带 ', remark: '   ' }),
    );
    expect(out.materialCode).toBe('AUX-001');
    expect(out.materialName).toBe('胶带');
    expect(out.remark).toBeUndefined();
  });

  it('参数非法：数量 <= 0 抛 INVALID_QUANTITY', () => {
    try {
      validateCreateInput(makeInput({ quantity: 0 }));
      throw new Error('should throw');
    } catch (err) {
      expect(err).toBeInstanceOf(AuxMaterialError);
      expect((err as AuxMaterialError).code).toBe('INVALID_QUANTITY');
    }
  });

  it('参数非法：缺少 requestId 抛 INVALID_REQUEST_ID', () => {
    try {
      validateCreateInput(makeInput({ requestId: '   ' }));
      throw new Error('should throw');
    } catch (err) {
      expect(err).toBeInstanceOf(AuxMaterialError);
      expect((err as AuxMaterialError).code).toBe('INVALID_REQUEST_ID');
    }
  });
});

describe('service + repo 接真 API', () => {
  it('正常路径：list 走 GET 并返回结果', async () => {
    const result: AuxMaterialListResult = {
      items: [makeRecord()],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const http = makeHttp({ get: async () => result });
    const svc = createAuxMaterialService(createAuxMaterialRepo(http));
    const out = await svc.list({ kind: 'receive', keyword: ' 胶带 ' });
    expect(out.total).toBe(1);
    expect(out.items[0]?.materialCode).toBe('AUX-001');
    expect(http.get).toHaveBeenCalledTimes(1);
    const [path, query] = (http.get as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [
      string,
      Record<string, string | number | undefined>,
    ];
    expect(path).toBe('/api/tnet/page/aux-material');
    expect(query.kind).toBe('receive');
    expect(query.keyword).toBe('胶带');
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(20);
  });

  it('参数非法：create 校验失败时不发起 HTTP 请求', async () => {
    const http = makeHttp({ post: async () => makeRecord() });
    const svc = createAuxMaterialService(createAuxMaterialRepo(http));
    await expect(svc.create(makeInput({ unit: '' }))).rejects.toMatchObject({
      code: 'INVALID_UNIT',
    });
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一 requestId 两次提交返回同一条记录', async () => {
    const store = new Map<string, AuxMaterialRecord>();
    const http = makeHttp({
      post: async (_path, body) => {
        const input = body as AuxMaterialCreateInput;
        const existing = store.get(input.requestId);
        if (existing) return existing;
        const created = makeRecord({
          id: `rec-${store.size + 1}`,
          kind: input.kind,
          materialCode: input.materialCode,
          materialName: input.materialName,
          quantity: input.quantity,
          unit: input.unit,
          operator: input.operator,
          remark: input.remark,
        });
        store.set(input.requestId, created);
        return created;
      },
    });
    const svc = createAuxMaterialService(createAuxMaterialRepo(http));
    const input = makeInput({ requestId: 'req-idem-1' });
    const first = await svc.create(input);
    const second = await svc.create(input);
    expect(second.id).toBe(first.id);
    expect(store.size).toBe(1);
    expect(http.post).toHaveBeenCalledTimes(2);
  });
});

describe('createRequestId', () => {
  it('生成非空且互不相同的幂等键', () => {
    const a = createRequestId();
    const b = createRequestId();
    expect(a.length).toBeGreaterThan(0);
    expect(a).not.toBe(b);
  });
});
