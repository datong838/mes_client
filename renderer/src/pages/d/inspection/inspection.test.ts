import { describe, it, expect, vi } from 'vitest';
import {
  ApiClientError,
  buildIdempotencyKey,
  createHttpClient,
  createInspectionService,
  validateOrderNo,
  validateSubmitPayload,
  type HttpClient,
  type InspectionMaterial,
  type PendingInspectionResponse,
  type SubmitResultPayload,
  type SubmitResultResponse,
} from './inspection.js';

function makeMaterial(overrides: Partial<InspectionMaterial> = {}): InspectionMaterial {
  return {
    materialCode: 'M-001',
    materialName: '钢板',
    batchNo: 'B-2024-01',
    quantity: 100,
    unit: 'KG',
    supplierCode: 'S-01',
    supplierName: '供应商甲',
    inspectionStatus: 'PENDING',
    ...overrides,
  };
}

function makePayload(overrides: Partial<SubmitResultPayload> = {}): SubmitResultPayload {
  return {
    orderNo: 'PO-1001',
    materialCode: 'M-001',
    batchNo: 'B-2024-01',
    result: 'PASSED',
    ...overrides,
  };
}

function makeClient(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ orderNo: 'PO-1001', materials: [makeMaterial()] })),
    post: vi.fn(async () => ({ success: true, code: 'OK', message: 'ok', data: { recordId: 'R-1' } })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateOrderNo', () => {
  it('正常路径：合法单号通过校验', () => {
    expect(validateOrderNo('PO-1001').ok).toBe(true);
  });

  it('参数非法：空单号与非法字符被拒绝', () => {
    expect(validateOrderNo('   ').code).toBe('E_ORDER_NO_REQUIRED');
    expect(validateOrderNo('PO 1001!').code).toBe('E_ORDER_NO_INVALID');
  });

  it('重复提交：同一单号多次校验结果稳定（幂等）', () => {
    const a = validateOrderNo('PO-1001');
    const b = validateOrderNo('PO-1001');
    expect(a).toEqual(b);
  });
});

describe('validateSubmitPayload', () => {
  it('正常路径：合法载荷通过', () => {
    expect(validateSubmitPayload(makePayload()).ok).toBe(true);
  });

  it('参数非法：缺少物料编码/批次号/结果非法', () => {
    expect(validateSubmitPayload(makePayload({ materialCode: '' })).code).toBe('E_MATERIAL_CODE_REQUIRED');
    expect(validateSubmitPayload(makePayload({ batchNo: '' })).code).toBe('E_BATCH_NO_REQUIRED');
    expect(
      validateSubmitPayload(makePayload({ result: 'UNKNOWN' as unknown as 'PASSED' })).code,
    ).toBe('E_RESULT_INVALID');
  });

  it('重复提交：相同载荷生成相同幂等键', () => {
    const k1 = buildIdempotencyKey(makePayload());
    const k2 = buildIdempotencyKey(makePayload());
    expect(k1).toBe(k2);
    expect(k1).toBe('PO-1001::M-001::B-2024-01');
  });
});

describe('createInspectionService', () => {
  it('正常路径：加载待检资料并提交结果', async () => {
    const client = makeClient();
    const service = createInspectionService(client);

    const pending: PendingInspectionResponse = await service.loadPending('PO-1001');
    expect(pending.materials).toHaveLength(1);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/inspection/pending', { orderNo: 'PO-1001' });

    const res: SubmitResultResponse = await service.submitResult(makePayload());
    expect(res.success).toBe(true);
    expect(client.post).toHaveBeenCalledWith(
      // 2026-12-05：后端 handler 挂在 /api/tnet 下（/api/inspection/* 只到契约层，没有实现）
      '/api/tnet/inspection/submitResult',
      expect.objectContaining({
        orderNo: 'PO-1001',
        materialCode: 'M-001',
        batchNo: 'B-2024-01',
        result: 'PASSED',
        idempotencyKey: 'PO-1001::M-001::B-2024-01',
      }),
    );
  });

  it('参数非法：非法单号与非法载荷在调用前被拦截', async () => {
    const client = makeClient();
    const service = createInspectionService(client);

    await expect(service.loadPending('')).rejects.toBeInstanceOf(ApiClientError);
    await expect(service.submitResult(makePayload({ result: 'X' as unknown as 'PASSED' }))).rejects.toBeInstanceOf(
      ApiClientError,
    );
    expect(client.get).not.toHaveBeenCalled();
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同载荷携带相同幂等键，服务端可据此去重', async () => {
    const client = makeClient();
    const service = createInspectionService(client);

    await service.submitResult(makePayload());
    await service.submitResult(makePayload());

    const calls = (client.post as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls).toHaveLength(2);
    const body1 = calls[0][1] as { idempotencyKey: string };
    const body2 = calls[1][1] as { idempotencyKey: string };
    expect(body1.idempotencyKey).toBe(body2.idempotencyKey);
  });
});

describe('createHttpClient', () => {
  it('正常路径：GET 拼接查询参数并解析 JSON', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ orderNo: 'PO-1001', materials: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const client = createHttpClient('http://localhost:3000', fetchImpl);
    const res = await client.get<PendingInspectionResponse>('/api/tnet/inspection/pending', {
      orderNo: 'PO-1001',
    });
    expect(res.orderNo).toBe('PO-1001');
    const url = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][0] as string;
    expect(url).toContain('orderNo=PO-1001');
  });

  it('参数非法：非 2xx 响应抛出带错误码的 ApiClientError', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ code: 'E_NOT_FOUND', message: '单号不存在' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const client = createHttpClient('http://localhost:3000', fetchImpl);
    await expect(client.get('/api/tnet/inspection/pending', { orderNo: 'PO-404' })).rejects.toMatchObject({
      code: 'E_NOT_FOUND',
      status: 404,
    });
  });

  it('重复提交：POST 请求体序列化稳定（幂等重放一致）', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ success: true, code: 'OK', message: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const client = createHttpClient('http://localhost:3000', fetchImpl);
    const payload = { orderNo: 'PO-1001', idempotencyKey: 'PO-1001::M-001::B-2024-01' };
    await client.post('/api/inspection/submitResult', payload);
    await client.post('/api/inspection/submitResult', payload);
    const calls = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0][1]).toEqual(calls[1][1]);
  });
});
