import { describe, expect, it } from 'vitest';
import {
  SCAN_CHANNELS,
  ScanError,
  createIpcRegistry,
  createScanBridge,
  createScanService,
  isScanError,
} from './index.js';
import type { ScanSubmitPayload } from './index.js';

function fixedDeps() {
  let counter = 0;
  return {
    newId: () => `id-${++counter}`,
    now: () => new Date('2024-01-01T00:00:00.000Z'),
  };
}

describe('ScanService', () => {
  it('正常路径：提交读数并查询状态', async () => {
    const service = createScanService(fixedDeps());
    const payload: ScanSubmitPayload = {
      deviceId: 'dev-1',
      kind: 'scale',
      value: '12.5kg',
      weightGram: 12500,
    };
    const submitted = await service.submit(payload);
    expect(submitted.accepted).toBe(true);
    expect(submitted.duplicate).toBe(false);
    expect(submitted.reading.readingId).toBe('id-1');
    expect(submitted.reading.weightGram).toBe(12500);

    const status = await service.status('dev-1');
    expect(status.totalReadings).toBe(1);
    expect(status.online).toBe(true);
    expect(status.lastReadingAt).toBe('2024-01-01T00:00:00.000Z');
  });

  it('参数非法：空 deviceId 抛 INVALID_PAYLOAD', async () => {
    const service = createScanService(fixedDeps());
    await expect(
      service.submit({ deviceId: '', kind: 'barcode', value: 'x' }),
    ).rejects.toMatchObject({ code: 'INVALID_PAYLOAD' });
    await expect(
      service.submit({ deviceId: 'd', kind: 'barcode', value: '' }),
    ).rejects.toMatchObject({ code: 'INVALID_PAYLOAD' });
    await expect(service.status('')).rejects.toMatchObject({ code: 'INVALID_PAYLOAD' });
  });

  it('重复提交：同一 requestId 幂等返回同一读数', async () => {
    const service = createScanService(fixedDeps());
    const payload: ScanSubmitPayload = {
      deviceId: 'dev-2',
      kind: 'qrcode',
      value: 'QR-1',
      requestId: 'req-1',
    };
    const first = await service.submit(payload);
    const second = await service.submit(payload);
    expect(second.duplicate).toBe(true);
    expect(second.reading.readingId).toBe(first.reading.readingId);
    const status = await service.status('dev-2');
    expect(status.totalReadings).toBe(1);
  });

  it('复位清空读数', async () => {
    const service = createScanService(fixedDeps());
    await service.submit({ deviceId: 'dev-3', kind: 'rfid', value: 'TAG-1' });
    const reset = await service.reset('dev-3');
    expect(reset.cleared).toBe(1);
    const status = await service.status('dev-3');
    expect(status.totalReadings).toBe(0);
    expect(status.lastReadingAt).toBeNull();
  });
});

describe('ScanBridge', () => {
  it('正常路径：注册通道并调用', async () => {
    const bridge = createScanBridge(fixedDeps());
    expect(bridge.registry.has(SCAN_CHANNELS.submit)).toBe(true);
    expect(bridge.registry.has(SCAN_CHANNELS.status)).toBe(true);
    expect(bridge.registry.has(SCAN_CHANNELS.reset)).toBe(true);
    expect(bridge.registry.has(SCAN_CHANNELS.list)).toBe(true);

    const res = await bridge.submit({ deviceId: 'dev-9', kind: 'barcode', value: 'BC-1' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.reading.value).toBe('BC-1');
    }

    const list = await bridge.list();
    expect(list.ok).toBe(true);
    if (list.ok) {
      expect(list.data).toHaveLength(1);
    }
  });

  it('参数非法：返回 ok=false 且错误码正确', async () => {
    const bridge = createScanBridge(fixedDeps());
    const bad = await bridge.submit({ deviceId: 'd', kind: 'barcode', value: '' });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.error.code).toBe('INVALID_PAYLOAD');
      expect(isScanError(bad.error)).toBe(true);
    }

    const missing = await bridge.status('nope');
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.error.code).toBe('DEVICE_NOT_FOUND');
    }
  });

  it('重复提交：通过 IPC 通道幂等', async () => {
    const bridge = createScanBridge(fixedDeps());
    const payload: ScanSubmitPayload = {
      deviceId: 'dev-ipc',
      kind: 'scale',
      value: '3kg',
      requestId: 'req-ipc',
    };
    const first = await bridge.registry.invoke<ScanSubmitPayload, { duplicate: boolean }>(
      SCAN_CHANNELS.submit,
      payload,
    );
    const second = await bridge.registry.invoke<ScanSubmitPayload, { duplicate: boolean }>(
      SCAN_CHANNELS.submit,
      payload,
    );
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.data.duplicate).toBe(false);
      expect(second.data.duplicate).toBe(true);
    }
  });

  it('未注册通道返回 DEVICE_NOT_FOUND', async () => {
    const registry = createIpcRegistry();
    const res = await registry.invoke('tnet:scan:submit', {});
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toBeInstanceOf(ScanError);
      expect(res.error.code).toBe('DEVICE_NOT_FOUND');
    }
  });
});
