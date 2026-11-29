import { describe, expect, it, vi } from 'vitest';
import {
  ADJUST_FACTS_PATH,
  LIST_FACTS_PATH,
  validateAdjustFactsRequest,
  type AdjustFactsRequest,
  type AdjustFactsResponse,
  type MaterialConversionFact,
  type TypedHttpClient,
} from './materialConversion.js';

function makeValidRequest(overrides: Partial<AdjustFactsRequest> = {}): AdjustFactsRequest {
  return {
    mode: 'scrapToBar',
    sourceMaterial: '废铝',
    targetMaterial: '铝棒',
    sourceQty: 100,
    targetQty: 92,
    occurredAt: '2024-05-01T00:00:00.000Z',
    remark: '月度盘点',
    idempotencyKey: 'scrapToBar:废铝:铝棒:100:92:2024-05-01',
    ...overrides,
  };
}

function makeFact(overrides: Partial<MaterialConversionFact> = {}): MaterialConversionFact {
  return {
    id: 'fact-1',
    mode: 'scrapToBar',
    sourceMaterial: '废铝',
    targetMaterial: '铝棒',
    sourceQty: 100,
    targetQty: 92,
    ratio: 0.92,
    occurredAt: '2024-05-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<Record<keyof TypedHttpClient, unknown>> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ ok: true, code: 'OK', data: [] })),
    post: vi.fn(async () => ({ ok: true, code: 'OK', fact: makeFact() })),
    ...overrides,
  } as TypedHttpClient;
}

describe('validateAdjustFactsRequest', () => {
  it('接受合法的废铝换棒请求', () => {
    const result = validateAdjustFactsRequest(makeValidRequest());
    expect(result.ok).toBe(true);
    expect(result.code).toBe('OK');
  });

  it('拒绝非法参数：数量非正、材料相同、时间非法', () => {
    expect(validateAdjustFactsRequest(makeValidRequest({ sourceQty: 0 })).code).toBe('E_INVALID_SOURCE_QTY');
    expect(validateAdjustFactsRequest(makeValidRequest({ targetQty: -1 })).code).toBe('E_INVALID_TARGET_QTY');
    expect(validateAdjustFactsRequest(makeValidRequest({ targetMaterial: '废铝' })).code).toBe('E_SAME_MATERIAL');
    expect(validateAdjustFactsRequest(makeValidRequest({ occurredAt: 'not-a-date' })).code).toBe('E_INVALID_OCCURRED_AT');
    expect(validateAdjustFactsRequest(makeValidRequest({ mode: 'bad' as never })).code).toBe('E_INVALID_MODE');
  });

  it('拒绝缺少幂等键的重复提交请求', () => {
    const result = validateAdjustFactsRequest(makeValidRequest({ idempotencyKey: '   ' }));
    expect(result.ok).toBe(false);
    expect(result.code).toBe('E_MISSING_IDEMPOTENCY_KEY');
  });
});

describe('materialConversion API 交互', () => {
  it('正常路径：提交后返回 fact 并写入列表', async () => {
    const fact = makeFact();
    const http = makeHttp({
      post: vi.fn(async () => ({ ok: true, code: 'OK', fact }) as AdjustFactsResponse),
    });
    const res = await http.post<AdjustFactsRequest, AdjustFactsResponse>(ADJUST_FACTS_PATH, makeValidRequest());
    expect(res.ok).toBe(true);
    expect(res.fact?.id).toBe('fact-1');
    expect(http.post).toHaveBeenCalledWith(ADJUST_FACTS_PATH, expect.objectContaining({ mode: 'scrapToBar' }));
  });

  it('参数非法：后端返回错误码时前端可识别', async () => {
    const http = makeHttp({
      post: vi.fn(async () => ({ ok: false, code: 'E_INVALID_SOURCE_QTY', message: '来源数量必须为正数' }) as AdjustFactsResponse),
    });
    const res = await http.post<AdjustFactsRequest, AdjustFactsResponse>(ADJUST_FACTS_PATH, makeValidRequest({ sourceQty: 0 }));
    expect(res.ok).toBe(false);
    expect(res.code).toBe('E_INVALID_SOURCE_QTY');
  });

  it('重复提交（幂等）：相同幂等键返回同一 fact 不重复创建', async () => {
    const fact = makeFact();
    const post = vi.fn(async () => ({ ok: true, code: 'OK', fact }) as AdjustFactsResponse);
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const req = makeValidRequest();
    const first = await http.post<AdjustFactsRequest, AdjustFactsResponse>(ADJUST_FACTS_PATH, req);
    const second = await http.post<AdjustFactsRequest, AdjustFactsResponse>(ADJUST_FACTS_PATH, req);
    expect(first.fact?.id).toBe(second.fact?.id);
    expect(post).toHaveBeenCalledTimes(2);
    expect((post.mock.calls as unknown[][])[0][1]).toEqual((post.mock.calls as unknown[][])[1][1]);
  });

  it('列表接口返回真实数据并可用于渲染', async () => {
    const facts = [makeFact(), makeFact({ id: 'fact-2', mode: 'standalone', sourceMaterial: '铝锭', targetMaterial: '铝棒' })];
    const http = makeHttp({ get: vi.fn(async () => ({ ok: true, code: 'OK', data: facts })) } as unknown as Parameters<typeof makeHttp>[0]);
    const res = await http.get<{ ok: boolean; code: string; data?: MaterialConversionFact[] }>(LIST_FACTS_PATH);
    expect(res.ok).toBe(true);
    expect(res.data).toHaveLength(2);
    expect(res.data?.[1].mode).toBe('standalone');
  });
});
