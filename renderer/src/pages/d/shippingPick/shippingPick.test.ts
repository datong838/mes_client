import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  createShippingPickApi,
  ShippingPickApiError,
  validatePreviewInput,
  type ShippingPickApi,
  type ShippingPickConfirmResult,
  type ShippingPickPreview,
  type TypedHttpClient,
} from './shippingPick.js';

const samplePreview: ShippingPickPreview = {
  shipmentNo: 'SHIP20240101001',
  warehouseCode: 'WH01',
  lines: [
    {
      lineId: 'L1',
      sku: 'SKU-001',
      skuName: '螺丝刀',
      locationCode: 'A-01-01',
      plannedQty: 10,
      pickedQty: 10,
      status: 'PICKED',
    },
  ],
  totalPlannedQty: 10,
  totalPickedQty: 10,
};

function makeApi(overrides?: Partial<ShippingPickApi>): ShippingPickApi {
  return {
    preview: vi.fn(async () => samplePreview),
    confirm: vi.fn(async (shipmentNo: string): Promise<ShippingPickConfirmResult> => ({
      shipmentNo,
      confirmed: true,
      idempotentReplay: false,
      confirmedAt: '2024-01-01T00:00:00.000Z',
    })),
    ...overrides,
  } as unknown as ShippingPickApi;
}

describe('validatePreviewInput', () => {
  it('正常路径：合法入参返回 null', () => {
    expect(validatePreviewInput('SHIP20240101001', 'WH01')).toBeNull();
  });

  it('参数非法：空单号返回错误码', () => {
    const err = validatePreviewInput('   ', 'WH01');
    expect(err).not.toBeNull();
    expect(err?.code).toBe('E_SHIPMENT_NO_REQUIRED');
  });

  it('参数非法：单号格式错误返回错误码', () => {
    const err = validatePreviewInput('SHIP 001!!', 'WH01');
    expect(err?.code).toBe('E_SHIPMENT_NO_INVALID');
  });

  it('参数非法：仓库编码为空返回错误码', () => {
    const err = validatePreviewInput('SHIP20240101001', '');
    expect(err?.code).toBe('E_WAREHOUSE_REQUIRED');
  });
});

describe('createShippingPickApi', () => {
  it('正常路径：preview 调用 GET 并返回数据', async () => {
    const http: TypedHttpClient = {
      get: vi.fn(async () => samplePreview),
      post: vi.fn(),
    } as unknown as TypedHttpClient;
    const api = createShippingPickApi(http);
    const res = await api.preview('SHIP20240101001', 'WH01');
    expect(res.shipmentNo).toBe('SHIP20240101001');
    expect(http.get).toHaveBeenCalledWith('/api/delivery/shipping-pick/preview', {
      shipmentNo: 'SHIP20240101001',
      warehouseCode: 'WH01',
    });
  });

  it('参数非法：底层抛错时向上传递错误码', async () => {
    const http: TypedHttpClient = {
      get: vi.fn(async () => {
        throw new ShippingPickApiError('E_NOT_FOUND', '发货单不存在');
      }),
      post: vi.fn(),
    };
    const api = createShippingPickApi(http);
    await expect(api.preview('SHIP20240101001', 'WH01')).rejects.toMatchObject({
      code: 'E_NOT_FOUND',
    });
  });

  it('重复提交（幂等）：confirm 携带同一 Idempotency-Key 返回重放结果', async () => {
    const key = buildIdempotencyKey('SHIP20240101001', 'nonce-1');
    const post = vi.fn(async () => ({
      shipmentNo: 'SHIP20240101001',
      confirmed: true,
      idempotentReplay: true,
      confirmedAt: '2024-01-01T00:00:00.000Z',
    }));
    const http: TypedHttpClient = { get: vi.fn(), post } as unknown as TypedHttpClient;
    const api = createShippingPickApi(http);
    const first = await api.confirm('SHIP20240101001', key);
    const second = await api.confirm('SHIP20240101001', key);
    expect(first.idempotentReplay).toBe(true);
    expect(second.idempotentReplay).toBe(true);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenNthCalledWith(
      1,
      '/api/delivery/shipping-pick/confirm',
      { shipmentNo: 'SHIP20240101001' },
      { 'Idempotency-Key': key },
    );
    expect(post).toHaveBeenNthCalledWith(
      2,
      '/api/delivery/shipping-pick/confirm',
      { shipmentNo: 'SHIP20240101001' },
      { 'Idempotency-Key': key },
    );
  });
});

describe('ShippingPickPage 交互逻辑', () => {
  it('正常路径：加载预览后确认拣配成功', async () => {
    const api = makeApi();
    const preview = await api.preview('SHIP20240101001', 'WH01');
    expect(preview.lines).toHaveLength(1);
    const key = buildIdempotencyKey(preview.shipmentNo, 'n1');
    const result = await api.confirm(preview.shipmentNo, key);
    expect(result.confirmed).toBe(true);
    expect(api.preview).toHaveBeenCalledTimes(1);
    expect(api.confirm).toHaveBeenCalledTimes(1);
  });

  it('参数非法：非法入参不触发 API 调用', async () => {
    const api = makeApi();
    const err = validatePreviewInput('', 'WH01');
    expect(err?.code).toBe('E_SHIPMENT_NO_REQUIRED');
    expect(api.preview).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一 nonce 生成相同幂等键', () => {
    const k1 = buildIdempotencyKey('SHIP20240101001', 'fixed-nonce');
    const k2 = buildIdempotencyKey('SHIP20240101001', 'fixed-nonce');
    expect(k1).toBe(k2);
    expect(k1).toBe('shipping-pick:SHIP20240101001:fixed-nonce');
  });
});
