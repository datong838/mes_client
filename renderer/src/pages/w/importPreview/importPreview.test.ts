import { describe, expect, it, vi } from 'vitest';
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

/**
 * 2026-12-05：整组用例随页面重写。旧断言把「POST 一个批次号、返回 ok/warning/error」
 * 这套后端不存在的模型写成了契约；真实接口是 GET + 暂存区 items（status 全 staged）。
 */

const SAMPLE_ROWS: ImportPreviewRow[] = [
  {
    rowNo: 1,
    materialCode: 'XD-27-0009',
    materialName: 'Alpha边条',
    spec: '',
    unit: 'kg',
    quantity: 932,
    status: 'staged',
    message: '',
  },
  {
    rowNo: 2,
    materialCode: 'XD-27-0010',
    materialName: 'Beta侧板',
    spec: '1200x600',
    unit: '',
    quantity: 0,
    status: 'staged',
    message: '',
  },
];

const OK_BODY = {
  items: SAMPLE_ROWS,
  total: 1051,
  page: 1,
  pageSize: 20,
  source: 'legacy.full.temp_store',
};

function makeFetch(reply: { ok: boolean; status: number; body: unknown }): { fetchImpl: FetchLike; calls: string[] } {
  const calls: string[] = [];
  const fetchImpl = vi.fn(async (url: string) => {
    calls.push(url);
    return {
      ok: reply.ok,
      status: reply.status,
      json: async () => reply.body,
    };
  }) as unknown as FetchLike;
  return { fetchImpl, calls };
}

describe('W.page.importPreview（2026-12-05 重写）', () => {
  it('正常路径：GET 调用真实接口并归一暂存区 items', async () => {
    const { fetchImpl, calls } = makeFetch({ ok: true, status: 200, body: OK_BODY });
    const client = new ImportPreviewClient({ fetchImpl });
    const result = await client.preview({ source: 'store', page: 1, pageSize: 20 });

    expect(result.rows).toHaveLength(2);
    expect(result.total).toBe(1051);
    expect(result.rows[0]?.status).toBe('staged');
    expect(result.summary.missingSpec).toBe(1);
    expect(result.summary.missingUnit).toBe(1);

    expect(calls[0]).toContain(IMPORT_PREVIEW_ENDPOINT);
    expect(calls[0]).toContain('source=store');
    expect(calls[0]).toContain('page=1');
    expect(calls[0]).toContain('pageSize=20');
  });

  it('参数非法：来源非法或分页越界直接拦，不发请求', async () => {
    const { fetchImpl, calls } = makeFetch({ ok: true, status: 200, body: OK_BODY });
    const client = new ImportPreviewClient({ fetchImpl });

    await expect(client.preview({ source: 'excel', page: 1, pageSize: 20 })).rejects.toBeInstanceOf(
      ImportPreviewApiError,
    );
    await expect(client.preview({ source: 'store', page: 0, pageSize: 20 })).rejects.toBeInstanceOf(
      ImportPreviewApiError,
    );
    await expect(client.preview({ source: 'store', page: 1, pageSize: 999 })).rejects.toBeInstanceOf(
      ImportPreviewApiError,
    );
    expect(calls).toHaveLength(0);
  });

  it('并发同参只发一次请求（幂等）', async () => {
    const { fetchImpl, calls } = makeFetch({ ok: true, status: 200, body: OK_BODY });
    const client = new ImportPreviewClient({ fetchImpl });
    const params = { source: 'store' as const, page: 1, pageSize: 20 };
    await Promise.all([client.preview(params), client.preview(params)]);
    expect(calls).toHaveLength(1);
    expect(buildIdempotencyKey(validateImportPreviewParams(params))).toBe(
      buildIdempotencyKey(validateImportPreviewParams(params)),
    );
  });

  it('异常分支：HTTP 失败与结构非法都给出明确错误码', async () => {
    const http500 = makeFetch({ ok: false, status: 500, body: {} });
    const c1 = new ImportPreviewClient({ fetchImpl: http500.fetchImpl });
    await expect(c1.preview({ source: 'store', page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: 'HTTP',
      status: 500,
    });

    const badShape = makeFetch({ ok: true, status: 200, body: { nothing: true } });
    const c2 = new ImportPreviewClient({ fetchImpl: badShape.fetchImpl });
    await expect(c2.preview({ source: 'store', page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('汇总：总行数取后端 total，本页缺规格/缺单位按真实空串统计', () => {
    const summary = computeSummary(SAMPLE_ROWS, 1051);
    expect(summary).toEqual({ total: 1051, pageRows: 2, missingSpec: 1, missingUnit: 1 });
  });

  it('解析：兼容 {items} 与旧 {data:{rows}} 两种形状', () => {
    const a = parseImportPreviewResponse(OK_BODY, 'store');
    expect(a.rows).toHaveLength(2);
    expect(a.total).toBe(1051);

    const b = parseImportPreviewResponse({ data: { rows: SAMPLE_ROWS, total: 2 } }, 'order');
    expect(b.rows).toHaveLength(2);
    expect(b.source).toBe('order');
    expect(b.total).toBe(2);
  });
});
