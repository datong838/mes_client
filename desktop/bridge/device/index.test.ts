import { describe, expect, it } from 'vitest';
import {
  InMemoryDeviceRepo,
  createDeviceBridge,
  createDeviceRecord,
  validateCommandRequest,
  validateSyncRequest,
} from './index.js';

function makeBridge() {
  const repo = new InMemoryDeviceRepo([
    createDeviceRecord({ id: 'd1', name: 'Device 1', kind: 'sensor', online: false, lastSeenAt: 100 }),
    createDeviceRecord({ id: 'd2', name: 'Device 2', kind: 'actuator', online: true, lastSeenAt: 200 }),
  ]);
  let counter = 0;
  const bridge = createDeviceBridge({
    repo,
    clock: { now: () => 1000 },
    newId: () => `req-${++counter}`,
  });
  return { bridge, repo };
}

describe('validateCommandRequest', () => {
  it('accepts a valid command request', () => {
    const result = validateCommandRequest({ requestId: 'r1', command: 'device.list' });
    expect((result as { ok?: unknown }).ok).toBeUndefined();
    expect((result as { command: string }).command).toBe('device.list');
  });

  it('rejects non-object input', () => {
    const result = validateCommandRequest(null);
    expect(result).toMatchObject({ ok: false, error: { code: 'INVALID_REQUEST' } });
  });

  it('rejects unsupported command', () => {
    const result = validateCommandRequest({ requestId: 'r1', command: 'device.explode' });
    expect(result).toMatchObject({ ok: false, error: { code: 'UNSUPPORTED_COMMAND' } });
  });
});

describe('validateSyncRequest', () => {
  it('accepts a valid sync request', () => {
    const result = validateSyncRequest({ requestId: 's1', deviceIds: ['d1'], since: 50 });
    expect((result as { deviceIds: string[] }).deviceIds).toEqual(['d1']);
  });

  it('rejects missing deviceIds', () => {
    const result = validateSyncRequest({ requestId: 's1' });
    expect(result).toMatchObject({ ok: false, error: { code: 'INVALID_REQUEST' } });
  });

  it('rejects non-string deviceIds entries', () => {
    const result = validateSyncRequest({ requestId: 's1', deviceIds: [1] });
    expect(result).toMatchObject({ ok: false, error: { code: 'INVALID_REQUEST' } });
  });
});

describe('DeviceBridge.handleCommand', () => {
  it('lists devices on the happy path', async () => {
    const { bridge } = makeBridge();
    const res = await bridge.handleCommand({ requestId: 'r1', command: 'device.list' });
    expect(res.ok).toBe(true);
    const data = res.data as { ok: boolean; data: unknown[] };
    expect(data.ok).toBe(true);
    expect(data.data).toHaveLength(2);
  });

  it('returns INVALID_REQUEST for bad input', async () => {
    const { bridge } = makeBridge();
    const res = await bridge.handleCommand(42);
    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe('INVALID_REQUEST');
  });

  it('rejects duplicate requestId', async () => {
    const { bridge } = makeBridge();
    const first = await bridge.handleCommand({ requestId: 'dup', command: 'device.list' });
    expect(first.ok).toBe(true);
    const second = await bridge.handleCommand({ requestId: 'dup', command: 'device.list' });
    expect(second.ok).toBe(false);
    expect(second.error?.code).toBe('DUPLICATE_REQUEST');
  });

  it('returns DEVICE_NOT_FOUND for unknown device', async () => {
    const { bridge } = makeBridge();
    const res = await bridge.handleCommand({ requestId: 'r9', command: 'device.get', deviceId: 'nope' });
    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe('DEVICE_NOT_FOUND');
  });
});

describe('DeviceBridge.handleSync', () => {
  it('syncs known devices and skips unknown ones', async () => {
    const { bridge } = makeBridge();
    const res = await bridge.handleSync({ requestId: 's1', deviceIds: ['d1', 'missing'] });
    expect(res.ok).toBe(true);
    const data = res.data as { synced: unknown[]; skipped: string[] };
    expect(data.synced).toHaveLength(1);
    expect(data.skipped).toEqual(['missing']);
  });

  it('rejects invalid sync payload', async () => {
    const { bridge } = makeBridge();
    const res = await bridge.handleSync({ requestId: 's2', deviceIds: 'nope' });
    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe('INVALID_REQUEST');
  });

  it('rejects duplicate sync requestId', async () => {
    const { bridge } = makeBridge();
    const first = await bridge.handleSync({ requestId: 'sdup', deviceIds: ['d1'] });
    expect(first.ok).toBe(true);
    const second = await bridge.handleSync({ requestId: 'sdup', deviceIds: ['d1'] });
    expect(second.ok).toBe(false);
    expect(second.error?.code).toBe('DUPLICATE_REQUEST');
  });
});
