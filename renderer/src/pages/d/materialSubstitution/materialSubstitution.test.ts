import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  fetchMaterialSubstitutions,
  createRequestGuard,
  MATERIAL_SUBSTITUTION_ENDPOINT,
  DEFAULT_PAGE_SIZE,
  type TypedHttpClient,
  type MaterialSubstitutionPage,
  type ApiResult,
} from './materialSubstitution.js';

function makeClient(
  impl: (path: string, query?: Record<string, string | number | undefined>) => Promise<ApiResult<MaterialSubstitutionPage>>,
): TypedHttpClient {
  return { get: vi.fn(impl) } as unknown as TypedHttpClient;}

const samplePage: MaterialSubstitutionPage = {
  items: [
    {
      id: 'r1',
      originalMaterialCode: 'M-001',
      originalMaterialName: '钢材',
      substituteMaterialCode: 'M-002',
      substituteMaterialName: '合金钢',
      ratio: 0.8,
      unit: 'kg',
      status: 'active',
      remark: '等价替代',
      updatedAt: '2024-01-01T00:00:00Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
};

describe('validateQuery', () => {
  it('正常路径：合法参数通过校验并填充默认值', () => {
    const result = validateQuery({ keyword: '  钢材  ' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.keyword).toBe('钢材');
      expect(result.data.page).toBe(1);
      expect(result.data.pageSize).toBe(DEFAULT_PAGE_SIZE);
      expect(result.data.status).toBe('all');
    }
  });

  it('参数非法：page/pageSize/status/keyword 均返回 INVALID_PARAM', () => {
    const badPage = validateQuery({ page: 0 });
    expect(badPage.ok).toBe(false);
    if (!badPage.ok) expect(badPage.error.code).toBe('INVALID_PARAM');

    const badSize = validateQuery({ pageSize: 999 });
    expect(badSize.ok).toBe(false);
    if (!badSize.ok) expect(badSize.error.code).toBe('INVALID_PARAM');

    const badStatus = validateQuery({ status: 'x' as unknown as 'all' });
    expect(badStatus.ok).toBe(false);
    if (!badStatus.ok) expect(badStatus.error.code).toBe('INVALID_PARAM');

    const badKeyword = validateQuery({ keyword: 'a'.repeat(65) });
    expect(badKeyword.ok).toBe(false);
    if (!badKeyword.ok) expect(badKeyword.error.code).toBe('INVALID_PARAM');
  });

  it('重复提交：相同输入多次校验结果稳定（幂等）', () => {
    const a = validateQuery({ keyword: '钢材', status: 'active', page: 2, pageSize: 10 });
    const b = validateQuery({ keyword: '钢材', status: 'active', page: 2, pageSize: 10 });
    expect(a).toEqual(b);
  });
});

describe('fetchMaterialSubstitutions', () => {
  it('正常路径：调用真实 API 端点并返回数据', async () => {
    const client = makeClient(async () => ({ ok: true, data: samplePage }));
    const result = await fetchMaterialSubstitutions(client, {
      keyword: '钢材',
      status: 'active',
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.total).toBe(1);
      expect(result.data.items[0]?.originalMaterialCode).toBe('M-001');
    }
    expect(client.get).toHaveBeenCalledTimes(1);
    const call = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    expect(call?.[0]).toBe(MATERIAL_SUBSTITUTION_ENDPOINT);
    expect(call?.[1]).toMatchObject({ keyword: '钢材', status: 'active', page: 1 });
  });

  it('参数非法：不发起请求并返回 INVALID_PARAM', async () => {
    const client = makeClient(async () => ({ ok: true, data: samplePage }));
    const result = await fetchMaterialSubstitutions(client, {
      page: -1,
      pageSize: DEFAULT_PAGE_SIZE,
      status: 'all',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INVALID_PARAM');
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：请求守卫拦截并发相同查询，仅执行一次', async () => {
    let resolveTask: (v: ApiResult<MaterialSubstitutionPage>) => void = () => undefined;
    const client = makeClient(
      () =>
        new Promise<ApiResult<MaterialSubstitutionPage>>((resolve) => {
          resolveTask = resolve;
        }),
    );
    const guard = createRequestGuard();
    const query = { keyword: '', status: 'all' as const, page: 1, pageSize: DEFAULT_PAGE_SIZE };
    const key = JSON.stringify(query);

    const first = guard.run(key, () => fetchMaterialSubstitutions(client, query));
    const second = guard.run(key, () => fetchMaterialSubstitutions(client, query));

    expect(guard.isPending(key)).toBe(true);
    const secondResult = await second;
    expect(secondResult).toBeUndefined();

    resolveTask({ ok: true, data: samplePage });
    const firstResult = await first;
    expect(firstResult?.ok).toBe(true);
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(guard.isPending(key)).toBe(false);
  });
});
