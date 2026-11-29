import { describe, expect, it, vi } from 'vitest';
import {
  BIND_ACCEPTANCE_PROVENANCE_PATH,
  SalesSettlementError,
  SalesSettlementErrorCode,
  buildIdempotencyKey,
  computePriceTax,
  createSalesSettlementHandler,
  createSalesSettlementRepo,
  validateSettlementSource,
  type BindAcceptanceProvenanceRequest,
  type BindAcceptanceProvenanceResponse,
  type SettlementSource,
  type TypedHttpClient,
} from './salesSettlement.js';

function makeSource(overrides: Partial<SettlementSource> = {}): SettlementSource {
  return {
    sourceType: 'ACCEPTANCE',
    sourceNo: 'AC-2024-0001',
    amount: 113,
    taxRate: 0.13,
    ...overrides,
  };
}

function makeHttp(
  impl?: (req: BindAcceptanceProvenanceRequest) => Promise<BindAcceptanceProvenanceResponse>,
): TypedHttpClient & { post: ReturnType<typeof vi.fn>; get: ReturnType<typeof vi.fn> } {
  // 真实 repo 的调用签名是 post(path, body, options)，不是 post(body)。
  // 原 mock 只声明一个参数，结果 req 拿到的是**路径字符串**，于是 settlementId
  // 变成 "ST-undefined" —— 这是测试替身签名与实际调用不一致造成的。
  const invoke = impl
    ? (req: BindAcceptanceProvenanceRequest) => impl(req)
    : async (req: BindAcceptanceProvenanceRequest): Promise<BindAcceptanceProvenanceResponse> => ({
        settlementId: `ST-${req.sourceNo}`,
        sourceNo: req.sourceNo,
        status: 'BOUND',
        confirmedAt: '2024-01-01T00:00:00.000Z',
      });
  const post = vi.fn(async (_path: string, req: BindAcceptanceProvenanceRequest) => invoke(req));
  const get = vi.fn(async () => [makeSource()]);
  return { post, get } as unknown as TypedHttpClient & {
    post: ReturnType<typeof vi.fn>;
    get: ReturnType<typeof vi.fn>;
  };
}

describe('salesSettlement 价税计算', () => {
  it('正常路径：含税金额正确分离为不含税金额与税额', () => {
    const result = computePriceTax(makeSource({ amount: 113, taxRate: 0.13 }));
    expect(result.amountIncludingTax).toBe(113);
    expect(result.amountExcludingTax).toBe(100);
    expect(result.taxAmount).toBe(13);
    expect(result.idempotencyKey).toBe(buildIdempotencyKey(makeSource({ amount: 113, taxRate: 0.13 })));
  });

  it('参数非法：税率越界抛 INVALID_TAX_RATE', () => {
    expect(() => validateSettlementSource(makeSource({ taxRate: 1.5 }))).toThrowError(
      SalesSettlementError,
    );
    try {
      validateSettlementSource(makeSource({ taxRate: 1.5 }));
    } catch (err) {
      expect((err as SalesSettlementError).code).toBe(SalesSettlementErrorCode.INVALID_TAX_RATE);
    }
  });

  it('参数非法：金额为负抛 INVALID_AMOUNT', () => {
    try {
      computePriceTax(makeSource({ amount: -1 }));
      throw new Error('should not reach');
    } catch (err) {
      expect((err as SalesSettlementError).code).toBe(SalesSettlementErrorCode.INVALID_AMOUNT);
    }
  });

  it('重复提交：相同来源生成相同幂等键', () => {
    const a = buildIdempotencyKey(makeSource());
    const b = buildIdempotencyKey(makeSource());
    expect(a).toBe(b);
  });
});

describe('salesSettlement handler 编排', () => {
  it('正常路径：调用真实 API 路径并返回绑定结果', async () => {
    const http = makeHttp();
    const handler = createSalesSettlementHandler(createSalesSettlementRepo(http));
    const res = await handler.confirmPriceTax({ source: makeSource() });
    expect(res.settlementId).toBe('ST-AC-2024-0001');
    expect(res.status).toBe('BOUND');
    expect(http.post).toHaveBeenCalledTimes(1);
    const [path, body, options] = http.post.mock.calls[0] as [
      string,
      BindAcceptanceProvenanceRequest,
      { idempotencyKey?: string },
    ];
    expect(path).toBe(BIND_ACCEPTANCE_PROVENANCE_PATH);
    expect(body.amountExcludingTax).toBe(100);
    expect(body.taxAmount).toBe(13);
    expect(options.idempotencyKey).toBe(body.idempotencyKey);
  });

  it('参数非法：来源单号为空抛 INVALID_SOURCE_NO 且不调用 API', async () => {
    const http = makeHttp();
    const handler = createSalesSettlementHandler(createSalesSettlementRepo(http));
    await expect(
      handler.confirmPriceTax({ source: makeSource({ sourceNo: '   ' }) }),
    ).rejects.toMatchObject({ code: SalesSettlementErrorCode.INVALID_SOURCE_NO });
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同来源两次提交使用同一幂等键', async () => {
    const http = makeHttp();
    const handler = createSalesSettlementHandler(createSalesSettlementRepo(http));
    await handler.confirmPriceTax({ source: makeSource() });
    await handler.confirmPriceTax({ source: makeSource() });
    expect(http.post).toHaveBeenCalledTimes(2);
    const first = http.post.mock.calls[0][1] as BindAcceptanceProvenanceRequest;
    const second = http.post.mock.calls[1][1] as BindAcceptanceProvenanceRequest;
    expect(first.idempotencyKey).toBe(second.idempotencyKey);
  });

  it('API 失败：包装为 E_API_FAILURE', async () => {
    const http = makeHttp(async () => {
      throw new Error('network down');
    });
    const handler = createSalesSettlementHandler(createSalesSettlementRepo(http));
    await expect(handler.confirmPriceTax({ source: makeSource() })).rejects.toMatchObject({
      code: SalesSettlementErrorCode.API_FAILURE,
    });
  });
});
