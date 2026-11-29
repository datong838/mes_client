import { describe, expect, it, vi } from 'vitest';
import {
  createScanFallbackService,
  validateWaybillNo,
  type HttpClient,
  type WaybillInfo,
} from './scanFallback.js';

function makeClient(impl: HttpClient['get']): HttpClient {
  return { get: impl };
}

const sample: WaybillInfo = {
  waybillNo: 'WB123456',
  status: 'IN_TRANSIT',
  origin: 'SHA',
  destination: 'PEK',
  updatedAt: '2024-05-01T10:00:00Z',
} as unknown as WaybillInfo;

describe('validateWaybillNo', () => {
  it('接受合法单号并去除首尾空白', () => {
    const r = validateWaybillNo('  WB123456  ');
    expect(r).toEqual({ valid: true, value: 'WB123456' });
  });

  it('空单号返回 E_EMPTY_WAYBILL_NO', () => {
    const r = validateWaybillNo('   ');
    expect(r.valid).toBe(false);
    if (!r.valid) expect(r.error.code).toBe('E_EMPTY_WAYBILL_NO');
  });

  it('非法字符返回 E_INVALID_WAYBILL_NO', () => {
    const r = validateWaybillNo('WB 12#45');
    expect(r.valid).toBe(false);
    if (!r.valid) expect(r.error.code).toBe('E_INVALID_WAYBILL_NO');
  });
});

describe('createScanFallbackService', () => {
  it('正常路径：调用真 API 客户端并返回运单信息', async () => {
    const get = vi.fn(async () => sample);
    const service = createScanFallbackService(makeClient(get as unknown as Parameters<typeof makeClient>[0]));
    const res = await service.query({ waybillNo: 'WB123456' });
    expect(res).toEqual({ ok: true, data: sample });
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/WB123456');
  });

  it('参数非法：不发起请求，直接返回校验错误', async () => {
    const get = vi.fn(async () => sample);
    const service = createScanFallbackService(makeClient(get as unknown as Parameters<typeof makeClient>[0]));
    const res = await service.query({ waybillNo: '' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe('E_EMPTY_WAYBILL_NO');
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一单号并发只发起一次请求', async () => {
    let resolveFn: ((v: WaybillInfo) => void) | undefined;
    const get = vi.fn(
      () =>
        new Promise<WaybillInfo>((resolve) => {
          resolveFn = resolve;
        }),
    );
    const service = createScanFallbackService(makeClient(get as unknown as Parameters<typeof makeClient>[0]));
    const p1 = service.query({ waybillNo: 'WB123456' });
    const p2 = service.query({ waybillNo: 'wb123456' });
    expect(get).toHaveBeenCalledTimes(1);
    resolveFn?.(sample);
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toEqual({ ok: true, data: sample });
    expect(r2).toEqual({ ok: true, data: sample });
  });

  it('上游错误被转换为结构化错误码', async () => {
    const get = vi.fn(async () => {
      throw Object.assign(new Error('not found'), { code: 'E_NOT_FOUND' });
    });
    const service = createScanFallbackService(makeClient(get as unknown as Parameters<typeof makeClient>[0]));
    const res = await service.query({ waybillNo: 'WB999999' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('E_NOT_FOUND');
      expect(res.error.message).toBe('not found');
    }
  });
});
