import { describe, expect, it } from 'vitest';
import {
  createOfflineBridge,
  type OfflineBridge,
  type QueuedRequest,
  type ReplayExecutor,
} from './index.js';

function makeBridge(overrides: Partial<Parameters<typeof createOfflineBridge>[0]> = {}): OfflineBridge {
  let seq = 0;
  return createOfflineBridge({
    whitelist: ['file.read', 'file.write'],
    newId: () => `id-${++seq}`,
    now: () => 1000 + seq,
    ...overrides,
  });
}

describe('offline bridge - normal path', () => {
  it('queues whitelisted requests while offline and replays them', async () => {
    const executed: QueuedRequest[] = [];
    const executor: ReplayExecutor = (req) => {
      executed.push(req);
      return { ok: true, value: { echoed: req.channel } };
    };
    const bridge = makeBridge({ executor });
    bridge.setOffline(true);

    const first = await bridge.submit({ channel: 'file.read', payload: { path: '/a' } });
    expect(first.ok).toBe(true);
    const second = await bridge.submit({ channel: 'file.write', payload: { path: '/b' } });
    expect(second.ok).toBe(true);
    expect(bridge.size()).toBe(2);
    expect(executed.length).toBe(0);

    const report = await bridge.replay();
    expect(report.ok).toBe(true);
    if (report.ok) {
      expect(report.value.total).toBe(2);
      expect(report.value.replayed).toBe(2);
      expect(report.value.failed).toBe(0);
      expect(report.value.remaining.length).toBe(0);
    }
    expect(executed.length).toBe(2);
    expect(bridge.size()).toBe(0);
  });

  it('executes directly when online', async () => {
    const executor: ReplayExecutor = (req) => ({ ok: true, value: req.requestId });
    const bridge = makeBridge({ executor });
    const res = await bridge.submit({ channel: 'file.read' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value).toBe('id-1');
    }
    expect(bridge.size()).toBe(0);
  });

  it('keeps failed replays in the queue', async () => {
    const executor: ReplayExecutor = (req) => {
      if (req.channel === 'file.write') {
        return { ok: false, error: { code: 'REPLAY_FAILED', message: 'boom' } };
      }
      return { ok: true, value: 'done' };
    };
    const bridge = makeBridge({ executor });
    bridge.setOffline(true);
    await bridge.submit({ channel: 'file.read' });
    await bridge.submit({ channel: 'file.write' });

    const report = await bridge.replay();
    expect(report.ok).toBe(true);
    if (report.ok) {
      expect(report.value.replayed).toBe(1);
      expect(report.value.failed).toBe(1);
      expect(report.value.remaining.length).toBe(1);
      expect(report.value.remaining[0]?.channel).toBe('file.write');
    }
    expect(bridge.size()).toBe(1);
  });
});

describe('offline bridge - invalid input', () => {
  it('rejects non-whitelisted channels', async () => {
    const bridge = makeBridge();
    bridge.setOffline(true);
    const res = await bridge.submit({ channel: 'shell.exec' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('NOT_WHITELISTED');
    }
    expect(bridge.size()).toBe(0);
  });

  it('rejects malformed requests', async () => {
    const bridge = makeBridge();
    const bad = { channel: '' } as unknown as { channel: string };
    const res = await bridge.submit(bad);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_REQUEST');
    }
    const enq = bridge.enqueue({ channel: 42 } as unknown as { channel: string });
    expect(enq.ok).toBe(false);
    if (!enq.ok) {
      expect(enq.error.code).toBe('INVALID_REQUEST');
    }
  });

  it('reports EXECUTOR_MISSING when replaying without executor', async () => {
    const bridge = makeBridge();
    bridge.setOffline(true);
    await bridge.submit({ channel: 'file.read' });
    const report = await bridge.replay();
    expect(report.ok).toBe(false);
    if (!report.ok) {
      expect(report.error.code).toBe('EXECUTOR_MISSING');
    }
    expect(bridge.size()).toBe(1);
  });

  it('enforces queue capacity', () => {
    const bridge = makeBridge({ maxQueueSize: 1 });
    const first = bridge.enqueue({ channel: 'file.read' });
    expect(first.ok).toBe(true);
    const second = bridge.enqueue({ channel: 'file.read' });
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error.code).toBe('QUEUE_FULL');
    }
  });
});

describe('offline bridge - idempotency', () => {
  it('rejects duplicate requestId on enqueue', () => {
    const bridge = makeBridge();
    const first = bridge.enqueue({ channel: 'file.read', requestId: 'dup-1' });
    expect(first.ok).toBe(true);
    const second = bridge.enqueue({ channel: 'file.read', requestId: 'dup-1' });
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error.code).toBe('DUPLICATE_REQUEST');
    }
    expect(bridge.size()).toBe(1);
  });

  it('rejects duplicate requestId on online submit', async () => {
    const executor: ReplayExecutor = () => ({ ok: true, value: 'ok' });
    const bridge = makeBridge({ executor });
    const first = await bridge.submit({ channel: 'file.read', requestId: 'dup-2' });
    expect(first.ok).toBe(true);
    const second = await bridge.submit({ channel: 'file.read', requestId: 'dup-2' });
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error.code).toBe('DUPLICATE_REQUEST');
    }
  });

  it('does not re-execute already replayed requests', async () => {
    let calls = 0;
    const executor: ReplayExecutor = () => {
      calls += 1;
      return { ok: true, value: calls };
    };
    const bridge = makeBridge({ executor });
    bridge.setOffline(true);
    await bridge.submit({ channel: 'file.read', requestId: 'once' });
    const firstReport = await bridge.replay();
    expect(firstReport.ok).toBe(true);
    expect(calls).toBe(1);
    const secondReport = await bridge.replay();
    expect(secondReport.ok).toBe(true);
    if (secondReport.ok) {
      expect(secondReport.value.total).toBe(0);
    }
    expect(calls).toBe(1);
  });
});
