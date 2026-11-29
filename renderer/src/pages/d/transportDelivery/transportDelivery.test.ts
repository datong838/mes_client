import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  validatePostShipment,
  validateSign,
  type ConsignmentRecord,
  type PostShipmentPayload,
  type SignPayload,
  type TransportDeliveryApi,
} from './transportDelivery.js';

function makeRecord(overrides: Partial<ConsignmentRecord> = {}): ConsignmentRecord {
  return {
    consignmentId: 'C-001',
    consignmentNo: 'TNET-20240101-0001',
    customerId: 'CU-01',
    customerName: '华东客户',
    origin: '上海',
    destination: '杭州',
    status: 'REGISTERED',
    plannedDeliveryAt: '2024-01-02T10:00:00.000Z',
    ...overrides,
  };
}

function makeApi(overrides: Partial<TransportDeliveryApi> = {}): TransportDeliveryApi {
  return {
    listConsignments: vi.fn(async () => [makeRecord()]),
    postShipment: vi.fn(async () => ({ shipmentId: 'S-001' })),
    signShipment: vi.fn(async () => ({ consignmentId: 'C-001', status: 'SIGNED' as const })),
    ...overrides,
  };
}

describe('validatePostShipment', () => {
  it('正常路径：合法发运入参通过校验', () => {
    const payload: PostShipmentPayload = {
      consignmentId: 'C-001',
      vehicleNo: '沪A12345',
      driverName: '张三',
      driverPhone: '13800138000',
      departedAt: '2024-01-02T08:00:00.000Z',
    };
    const result = validatePostShipment(payload);
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('参数非法：缺字段与格式错误返回错误码', () => {
    const result = validatePostShipment({ consignmentId: '', vehicleNo: 'X', driverName: '张', driverPhone: '123', departedAt: 'bad' });
    expect(result.ok).toBe(false);
    expect(result.errors.consignmentId).toContain('E_CONSIGNMENT_REQUIRED');
    expect(result.errors.vehicleNo).toContain('E_VEHICLE_INVALID');
    expect(result.errors.driverName).toContain('E_DRIVER_NAME_INVALID');
    expect(result.errors.driverPhone).toContain('E_DRIVER_PHONE_INVALID');
    expect(result.errors.departedAt).toContain('E_DEPARTED_AT_INVALID');
  });

  it('重复提交：相同入参生成稳定幂等键', () => {
    const a = buildIdempotencyKey('postShipment', ['C-001', '沪A12345']);
    const b = buildIdempotencyKey('postShipment', ['C-001', '沪A12345']);
    expect(a).toBe(b);
    expect(a).toBe('postShipment:C-001|沪A12345');
  });
});

describe('validateSign', () => {
  it('正常路径：合法签收入参通过校验', () => {
    const payload: SignPayload = {
      shipmentId: 'S-001',
      signedBy: '李四',
      signedAt: '2024-01-03T09:00:00.000Z',
    };
    expect(validateSign(payload).ok).toBe(true);
  });

  it('参数非法：缺发运单号与签收人过短', () => {
    const result = validateSign({ shipmentId: '', signedBy: '李', signedAt: 'nope' });
    expect(result.ok).toBe(false);
    expect(result.errors.shipmentId).toContain('E_SHIPMENT_REQUIRED');
    expect(result.errors.signedBy).toContain('E_SIGNED_BY_INVALID');
    expect(result.errors.signedAt).toContain('E_SIGNED_AT_INVALID');
  });

  it('重复提交：签收幂等键对同一发运单稳定', () => {
    const k1 = buildIdempotencyKey('sign', ['S-001', '李四']);
    const k2 = buildIdempotencyKey('sign', ['S-001', '李四']);
    expect(k1).toBe(k2);
  });
});

describe('TransportDeliveryApi 契约', () => {
  it('正常路径：列表返回托运单', async () => {
    const api = makeApi();
    const list = await api.listConsignments({ status: 'REGISTERED' });
    expect(list).toHaveLength(1);
    expect(list[0]?.consignmentNo).toBe('TNET-20240101-0001');
  });

  it('参数非法：发运接口抛错时携带错误码', async () => {
    const api = makeApi({
      postShipment: vi.fn(async () => {
        throw Object.assign(new Error('车牌号格式不正确'), { code: 'E_VEHICLE_INVALID' });
      }),
    });
    await expect(
      api.postShipment({
        consignmentId: 'C-001',
        vehicleNo: 'X',
        driverName: '张三',
        driverPhone: '13800138000',
        departedAt: '2024-01-02T08:00:00.000Z',
      }),
    ).rejects.toMatchObject({ code: 'E_VEHICLE_INVALID' });
  });

  it('重复提交：签收接口被重复调用时返回一致状态', async () => {
    const signShipment = vi.fn(async () => ({ consignmentId: 'C-001', status: 'SIGNED' as const }));
    const api = makeApi({ signShipment });
    const payload: SignPayload = { shipmentId: 'S-001', signedBy: '李四', signedAt: '2024-01-03T09:00:00.000Z' };
    const first = await api.signShipment(payload);
    const second = await api.signShipment(payload);
    expect(first).toEqual(second);
    expect(signShipment).toHaveBeenCalledTimes(2);
  });
});
