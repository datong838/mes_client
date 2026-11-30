import { describe, expect, it } from 'vitest';
import {
  createNotifyIpcExtension,
  createNotifyService,
  validateNotifyPayload,
  type NotifyPayload,
  type NotifyResponse,
} from './index.js';

describe('validateNotifyPayload', () => {
  it('normalizes a valid payload', () => {
    const result = validateNotifyPayload({ title: '  hello  ', body: 'world', level: 'warning' });
    expect('ok' in result).toBe(false);
    const payload = result as NotifyPayload;
    expect(payload.title).toBe('hello');
    expect(payload.body).toBe('world');
    expect(payload.level).toBe('warning');
    expect(payload.timeoutMs).toBe(5000);
    expect(payload.silent).toBe(false);
  });

  it('rejects invalid payloads', () => {
    const missingTitle = validateNotifyPayload({ body: 'x' });
    expect((missingTitle as { ok?: unknown }).ok).toBe(false);

    const badLevel = validateNotifyPayload({ title: 't', level: 'fatal' });
    expect((badLevel as { ok?: unknown }).ok).toBe(false);

    const notObject = validateNotifyPayload('nope');
    expect((notObject as { ok?: unknown }).ok).toBe(false);
  });

  it('is idempotent for repeated identical payloads', async () => {
    const service = createNotifyService({ newId: () => 'fixed-id', now: () => 1000 });
    const first = await service.notify({ title: 'a' });
    const second = await service.notify({ title: 'a' });
    expect(first.id).toBe('fixed-id');
    expect(second.id).toBe('fixed-id');
    expect(second.duplicate).toBe(true);
    expect(service.listDelivered()).toHaveLength(1);
  });
});

describe('createNotifyService', () => {
  it('delivers notification and updates tray', async () => {
    const shown: string[] = [];
    const service = createNotifyService({
      newId: () => 'id-1',
      now: () => 42,
      showNotification: (p) => {
        shown.push(p.title);
        return true;
      },
    });
    const res = await service.notify({ title: 'Build', body: 'done', level: 'success' });
    expect(res.id).toBe('id-1');
    expect(res.deliveredAt).toBe(42);
    expect(shown).toEqual(['Build']);
    const tray = service.getTray();
    expect(tray).not.toBeNull();
    expect(tray?.level).toBe('success');
  });

  it('throws NOTIFY_FAILED when delivery rejected', async () => {
    const service = createNotifyService({ showNotification: () => false });
    await expect(service.notify({ title: 'x' })).rejects.toMatchObject({ code: 'NOTIFY_FAILED' });
  });

  it('returns duplicate result on repeated id', async () => {
    const service = createNotifyService({ now: () => 7 });
    const first = await service.notify({ id: 'same', title: 'x' });
    const second = await service.notify({ id: 'same', title: 'x' });
    expect(first.duplicate).toBe(false);
    expect(second.duplicate).toBe(true);
    expect(second.deliveredAt).toBe(first.deliveredAt);
  });
});

describe('createNotifyIpcExtension', () => {
  it('handles show channel', async () => {
    const ext = createNotifyIpcExtension({ newId: () => 'ipc-1', now: () => 5 });
    const res = await ext.handle({ channel: 'D4.notify.show', payload: { title: 'Hi' } });
    expect(res.ok).toBe(true);
    const data = res.data as NotifyResponse;
    expect(data.id).toBe('ipc-1');
    expect(ext.channels).toContain('D4.notify.show');
  });

  it('rejects invalid payload and unknown channel', async () => {
    const ext = createNotifyIpcExtension();
    const bad = await ext.handle({ channel: 'D4.notify.show', payload: { body: 'no title' } });
    expect(bad.ok).toBe(false);
    expect(bad.error?.code).toBe('INVALID_PAYLOAD');

    const unknown = await ext.handle({ channel: 'D4.notify.nope' });
    expect(unknown.ok).toBe(false);
    expect(unknown.error?.code).toBe('INVALID_PAYLOAD');
  });

  it('is idempotent across repeated show requests', async () => {
    const ext = createNotifyIpcExtension({ newId: () => 'dup-1', now: () => 9 });
    const first = await ext.handle({ channel: 'D4.notify.show', payload: { title: 'A' } });
    const second = await ext.handle({ channel: 'D4.notify.show', payload: { title: 'A' } });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    const firstData = first.data as NotifyResponse;
    const secondData = second.data as NotifyResponse;
    expect(firstData.duplicate).toBe(false);
    expect(secondData.duplicate).toBe(true);
    const list = await ext.handle({ channel: 'D4.notify.list' });
    expect((list.data as NotifyResponse[]).length).toBe(1);
  });
});
