import { describe, expect, it } from 'vitest';
import {
  IMPORT_PREVIEW_ENDPOINT,
  ImportPreviewApiError,
  ImportPreviewClient,
  buildIdempotencyKey,
  computeSummary,
  parseImportPreviewResponse,
  validateImportPreviewParams,
} from './importPreview.js';
import type { FetchLike, ImportPreviewRow } from './importPreview.js';

const SAMPLE_ROWS: ImportPreviewRow[] = [
  {
    rowNo: 1,
    materialCode: 'M-001',
    materialName: '六角螺栓',
    spec: 'M8x20',
    unit: '个',
    quantity: 100,
    status: 'ok',
    message: '',
  },
  {
    rowNo: 2,
    materialCode: 'M-002',
    materialName: '六角螺母',
    spec: 'M8',
    unit: '个',
    quantity: 100,
    status: 'warning',
    message: '单位为空，已按默认单位处理',
  },
  {
    rowNo: 3,
    materialCode: 'M-003',
    materialName: '平垫片',
    spec: 'M8',
    unit: '个',
    quantity: 0,
    status: 'error',
    message: '数量必须大于 0',
  },
];

const OK_BODY = {
  data: {
    batchId: 'BATCH-20240101-001',
    fileName: 'material-import.xlsx',
    total: 3,
    generatedAt: '2024-01-01T08:00:00.000Z',
    rows: SAMPLE_ROWS,
  },
};

interface StubReply {
  ok: boolean;
  status: number;
  body: unknown;
}

function createFetchStub(reply: StubReply): {
  fetchImpl: FetchLike;
  calls: Parameters<FetchLike>[];
} {
  const calls: Parameters<FetchLike>[] = [];
  const fetchImpl: FetchLike = async (url, init) => {
    calls.push([url, init]);
    return {
      ok: reply.ok,
      status: reply.status,
      json: async () => reply.body,
    };
  };
  return { fetchImpl, calls };
}

describe('W.page.importPreview', () => {
  it('正常路径：调用真实接口地址并汇总导入预览状态', async () => {
    const stub = createFetchStub({ ok: true, status: 200, body: OK_BODY });
    const client = new ImportPreviewClient({
      fetchImpl: stub.fetchImpl,
      baseUrl: 'https://mes.example.com/',
    });

    const result = await client.preview({
      source: 'excel',
      batchId: 'BATCH-20240101-001',
      page: 1,
      pageSize: 20,
    });

    expect(result.batchId).toBe('BATCH-20240101-001');
    expect(result.fileName).toBe('material-import.xlsx');
    expect(result.rows).toHaveLength(3);
    expect(result.summary).toEqual({ total: 3, okCount: 1, warningCount: 1, errorCount: 1 });
    expect(stub.calls).toHaveLength(1);
    expect(stub.calls[0]?.[0]).toBe(`https://mes.example.com${IMPORT_PREVIEW_ENDPOINT}`);
    expect(stub.calls[0]?.[1]?.method).toBe('POST');
    expect(JSON.parse(String(stub.calls[0]?.[1]?.body))).toMatchObject({
      source: 'excel',
      batchId: 'BATCH-20240101-001',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：缺少定位字段或分页越界时直接拦截且不发请求', async () => {
    const stub = createFetchStub({ ok: true, status: 200, body: OK_BODY });
    const client = new ImportPreviewClient({ fetchImpl: stub.fetchImpl, baseUrl: '' });

    await expect(client.preview({ source: 'excel' })).rejects.toMatchObject({
      name: 'ImportPreviewApiError',
      code: 'INVALID_PARAMS',
    });
    await expect(client.preview({ source: 'ftp', batchId: 'B1' })).rejects.toBeInstanceOf(
      ImportPreviewApiError,
    );
    expect(() =>
      validateImportPreviewParams({ source: 'excel', materialCode: 'M-001', pageSize: 0 }),
    ).toThrowError(/pageSize/);
    expect(() => validateImportPreviewParams('not-an-object')).toThrowError(/参数必须是对象/);
    expect(stub.calls).toHaveLength(0);
  });

  it('重复提交：相同参数的并发请求只发起一次网络调用且幂等键保持一致', async () => {
    const stub = createFetchStub({ ok: true, status: 200, body: OK_BODY });
    const client = new ImportPreviewClient({ fetchImpl: stub.fetchImpl, baseUrl: '' });
    const params = { source: 'csv' as const, materialCode: 'M-001', page: 1, pageSize: 20 };

    const [first, second] = await Promise.all([
      client.preview(params),
      client.preview({ ...params }),
    ]);

    expect(stub.calls).toHaveLength(1);
    expect(first.batchId).toBe(second.batchId);

    const expectedKey = buildIdempotencyKey(validateImportPreviewParams(params));
    expect(stub.calls[0]?.[1]?.headers?.['x-idempotency-key']).toBe(expectedKey);

    await client.preview(params);
    expect(stub.calls).toHaveLength(2);
    expect(stub.calls[1]?.[1]?.headers?.['x-idempotency-key']).toBe(expectedKey);
  });

  it('异常分支：HTTP 失败与响应结构非法都返回明确错误码', async () => {
    const httpStub = createFetchStub({ ok: false, status: 503, body: null });
    const httpClient = new ImportPreviewClient({ fetchImpl: httpStub.fetchImpl, baseUrl: '' });
    await expect(httpClient.preview({ source: 'manual', batchId: 'B1' })).rejects.toMatchObject({
      code: 'HTTP',
      status: 503,
    });

    const badStub = createFetchStub({ ok: true, status: 200, body: { data: { rows: [] } } });
    const badClient = new ImportPreviewClient({ fetchImpl: badStub.fetchImpl, baseUrl: '' });
    await expect(badClient.preview({ source: 'manual', batchId: 'B1' })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });

    expect(computeSummary(SAMPLE_ROWS.slice(2))).toEqual({
      total: 1,
      okCount: 0,
      warningCount: 0,
      errorCount: 1,
    });
    expect(computeSummary([])).toEqual({ total: 0, okCount: 0, warningCount: 0, errorCount: 0 });
    expect(parseImportPreviewResponse({ batchId: 'B1', rows: [] }).summary.total).toBe(0);
  });
});
