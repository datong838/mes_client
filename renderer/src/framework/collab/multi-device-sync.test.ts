import { describe, expect, it } from 'vitest';
import {
  computeBackoffDelay,
  createHttpSyncTransport,
  ensureDeviceId,
  generateUuidV4,
  mergeReadSeq,
  MultiDeviceSyncClient,
  SyncTransportError,
  type KeyValueStorage,
  type MultiDeviceSyncTransport,
  type SyncResumeResponse,
} from './multi-device-sync.js';

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { dump: () => Record<string, string> } {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    dump: () => Object.fromEntries(data),
  };
}

const UUID = '11111111-1111-4111-8111-111111111111';

function fakeTransport(overrides: Partial<MultiDeviceSyncTransport> = {}): MultiDeviceSyncTransport & {
  calls: Array<{ method: string; input: unknown }>;
} {
  const calls: Array<{ method: string; input: unknown }> = [];
  return {
    calls,
    register: async (input) => {
      calls.push({ method: 'register', input });
      return { accountId: input.accountId, deviceId: input.deviceId, registeredAt: 1000, deviceCount: 1 };
    },
    resume: async (input) => {
      calls.push({ method: 'resume', input });
      return {
        conversationId: input.conversationId,
        since: input.since,
        messages: [],
        events: [],
        readSeq: 0,
        lastSeq: input.since,
        hasMore: false,
        resyncRequired: false,
      };
    },
    markRead: async (input) => {
      calls.push({ method: 'markRead', input });
      return {
        conversationId: input.conversationId,
        accountId: input.accountId,
        readSeq: input.readSeq,
        previousReadSeq: 0,
        advanced: true,
      };
    },
    ...overrides,
  };
}

describe('deviceId 生成与持久化', () => {
  it('首次生成 UUID v4 并持久化，后续读取同一值', () => {
    const storage = memoryStorage();
    const first = ensureDeviceId(storage, () => UUID);
    expect(first).toBe(UUID);
    expect(storage.dump()['mes.desktop.im.deviceId']).toBe(UUID);
    let called = false;
    const second = ensureDeviceId(storage, () => {
      called = true;
      return 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    });
    expect(second).toBe(UUID);
    expect(called).toBe(false);
  });

  it('已存值不是合法 UUID v4 时重新生成', () => {
    const storage = memoryStorage({ 'mes.desktop.im.deviceId': 'not-a-uuid' });
    const id = ensureDeviceId(storage, () => UUID);
    expect(id).toBe(UUID);
    expect(storage.dump()['mes.desktop.im.deviceId']).toBe(UUID);
  });

  it('generateUuidV4 生成合法 v4 格式且不重复', () => {
    const re = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const a = generateUuidV4();
    const b = generateUuidV4();
    expect(a).toMatch(re);
    expect(b).toMatch(re);
    expect(a).not.toBe(b);
  });

  it('存储抛异常时仍返回可用 deviceId', () => {
    const broken: KeyValueStorage = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    expect(ensureDeviceId(broken, () => UUID)).toBe(UUID);
  });
});

describe('已读位点合并与退避策略', () => {
  it('mergeReadSeq 取 max，脏值按 0 处理', () => {
    expect(mergeReadSeq(0, 5)).toBe(5);
    expect(mergeReadSeq(8, 5)).toBe(8);
    expect(mergeReadSeq(-1, 3)).toBe(3);
    expect(mergeReadSeq(Number.NaN, 4)).toBe(4);
  });

  it('computeBackoffDelay：500ms 起、2 倍、封顶 30s，jitter 落在 [0.5,1] 倍', () => {
    const noJitter = { jitter: false };
    expect(computeBackoffDelay(0, noJitter)).toBe(500);
    expect(computeBackoffDelay(1, noJitter)).toBe(1000);
    expect(computeBackoffDelay(2, noJitter)).toBe(2000);
    expect(computeBackoffDelay(10, noJitter)).toBe(30_000);

    expect(computeBackoffDelay(0, {}, () => 0)).toBe(250);
    expect(computeBackoffDelay(0, {}, () => 1)).toBe(500);
    expect(computeBackoffDelay(1, {}, () => 0)).toBe(500);
    expect(computeBackoffDelay(1, {}, () => 1)).toBe(1000);
    expect(computeBackoffDelay(100, {}, () => 1)).toBe(30_000);
    expect(computeBackoffDelay(-5, noJitter)).toBe(500);
  });
});

describe('MultiDeviceSyncClient：设备登记与增量 resume', () => {
  it('register 携带持久化的 deviceId（多实例同设备标识稳定）', async () => {
    const storage = memoryStorage();
    const transport = fakeTransport();
    const clientA = new MultiDeviceSyncClient({
      accountId: 'u1',
      transport,
      storage,
      generateDeviceId: () => UUID,
    });
    const result = await clientA.register();
    expect(result.deviceCount).toBe(1);
    expect(transport.calls[0]).toEqual({
      method: 'register',
      input: { accountId: 'u1', deviceId: UUID },
    });

    const clientB = new MultiDeviceSyncClient({
      accountId: 'u1',
      transport,
      storage,
      generateDeviceId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    });
    expect(clientB.getDeviceId()).toBe(UUID);
  });

  it('resume 用本地游标做 since，成功后推进并持久化 lastSeq', async () => {
    const storage = memoryStorage();
    const transport = fakeTransport({
      resume: async (input) => {
        transport.calls.push({ method: 'resume', input });
        return {
          conversationId: input.conversationId,
          since: input.since,
          messages: [
            {
              conversationId: input.conversationId,
              seq: 3,
              msgId: 'm_3',
              senderId: 'm_1001',
              msgType: 'text',
              text: 't3',
              eventTime: 3000,
            },
          ],
          events: [],
          readSeq: 2,
          lastSeq: 3,
          hasMore: false,
          resyncRequired: false,
        } satisfies SyncResumeResponse;
      },
    });
    const client = new MultiDeviceSyncClient({
      accountId: 'u1',
      transport,
      storage,
      generateDeviceId: () => UUID,
    });

    const first = await client.resume('g-1');
    expect(transport.calls[0]).toEqual({
      method: 'resume',
      input: { accountId: 'u1', deviceId: UUID, conversationId: 'g-1', since: 0 },
    });
    expect(first.messages.map((m) => m.seq)).toEqual([3]);
    expect(client.getCursor('g-1')).toBe(3);
    expect(client.getReadSeq('g-1')).toBe(2);
    expect(JSON.parse(storage.dump()['mes.desktop.im.sync.cursors']!)).toEqual({ 'g-1': 3 });

    // 新实例（重启后）从持久化游标继续
    const restarted = new MultiDeviceSyncClient({
      accountId: 'u1',
      transport,
      storage,
      generateDeviceId: () => UUID,
    });
    expect(restarted.getCursor('g-1')).toBe(3);
    await restarted.resume('g-1');
    expect(transport.calls[1]).toEqual({
      method: 'resume',
      input: { accountId: 'u1', deviceId: UUID, conversationId: 'g-1', since: 3 },
    });
  });

  it('resyncRequired=true 时清空本地游标并触发回调', async () => {
    const storage = memoryStorage({ 'mes.desktop.im.sync.cursors': JSON.stringify({ 'g-1': 7 }) });
    const resynced: string[] = [];
    const transport = fakeTransport({
      resume: async (input) => ({
        conversationId: input.conversationId,
        since: input.since,
        messages: [],
        events: [],
        readSeq: 0,
        lastSeq: 50,
        hasMore: false,
        resyncRequired: true,
      }),
    });
    const client = new MultiDeviceSyncClient({
      accountId: 'u1',
      transport,
      storage,
      generateDeviceId: () => UUID,
      onResyncRequired: (c) => resynced.push(c),
    });
    const res = await client.resume('g-1');
    expect(res.resyncRequired).toBe(true);
    expect(client.getCursor('g-1')).toBe(0);
    expect(JSON.parse(storage.dump()['mes.desktop.im.sync.cursors']!)).toEqual({ 'g-1': 0 });
    expect(resynced).toEqual(['g-1']);
  });

  it('nextReconnectDelay 使用配置的退避参数', () => {
    const client = new MultiDeviceSyncClient({
      accountId: 'u1',
      transport: fakeTransport(),
      storage: memoryStorage(),
      generateDeviceId: () => UUID,
      reconnect: { jitter: false, initialDelayMs: 200 },
    });
    expect(client.nextReconnectDelay(0)).toBe(200);
    expect(client.nextReconnectDelay(1)).toBe(400);
  });
});

describe('MultiDeviceSyncClient：已读位点多端一致性', () => {
  it('markRead 单调 max 合并：服务端返回更小不回退，更大则采纳', async () => {
    const transport = fakeTransport({
      markRead: async (input) => ({
        conversationId: input.conversationId,
        accountId: input.accountId,
        readSeq: input.readSeq >= 8 ? 9 : 5,
        previousReadSeq: 5,
        advanced: true,
      }),
    });
    const client = new MultiDeviceSyncClient({
      accountId: 'u1',
      transport,
      storage: memoryStorage(),
      generateDeviceId: () => UUID,
    });
    expect(await client.markRead('g-1', 5)).toBe(5);
    // 服务端返回 9（其他设备推进过）→ 本地采纳更大
    expect(await client.markRead('g-1', 8)).toBe(9);
    // 再次上报更小 → 本地保持 9
    expect(await client.markRead('g-1', 3)).toBe(9);
    expect(client.getReadSeq('g-1')).toBe(9);
  });

  it('applyReadEvent 合并其他设备的 sync:read 广播，忽略其他账号', () => {
    const client = new MultiDeviceSyncClient({
      accountId: 'u1',
      transport: fakeTransport(),
      storage: memoryStorage(),
      generateDeviceId: () => UUID,
    });
    expect(client.applyReadEvent({ conversationId: 'g-1', accountId: 'u1', readSeq: 6 })).toBe(6);
    expect(client.applyReadEvent({ conversationId: 'g-1', accountId: 'u1', readSeq: 4 })).toBe(6);
    expect(client.applyReadEvent({ conversationId: 'g-1', accountId: 'u1', readSeq: 11 })).toBe(11);
    expect(client.applyReadEvent({ conversationId: 'g-1', accountId: 'u2', readSeq: 99 })).toBe(11);
  });

  it('markRead 非法 readSeq 抛错', async () => {
    const client = new MultiDeviceSyncClient({
      accountId: 'u1',
      transport: fakeTransport(),
      storage: memoryStorage(),
      generateDeviceId: () => UUID,
    });
    await expect(client.markRead('g-1', -1)).rejects.toThrow('readSeq must be a non-negative integer');
    await expect(client.markRead('g-1', 1.5)).rejects.toThrow('readSeq must be a non-negative integer');
  });
});

describe('MultiDeviceSyncClient：群成员事件幂等去重', () => {
  it('同 eventId 只应用一次，不同 eventId 正常应用', () => {
    const client = new MultiDeviceSyncClient({
      accountId: 'u1',
      transport: fakeTransport(),
      storage: memoryStorage(),
      generateDeviceId: () => UUID,
    });
    const event = {
      eventId: 'evt-1',
      type: 'group.member.added' as const,
      groupId: 'g-1',
      seq: 3,
      memberAccount: 'm_1002',
      timestamp: 1700000003000,
    };
    expect(client.applyGroupEvent(event)).toEqual({ applied: true, deduped: false });
    expect(client.applyGroupEvent(event)).toEqual({ applied: false, deduped: true });
    expect(client.applyGroupEvent({ ...event, eventId: 'evt-2', seq: 4 })).toEqual({
      applied: true,
      deduped: false,
    });
  });
});

describe('createHttpSyncTransport', () => {
  it('POST 到 /api/im/sync/* 并返回 data', async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init?.body ?? '{}')) });
      return new Response(
        JSON.stringify({ ok: true, data: { accountId: 'u1', deviceId: 'd1', registeredAt: 1, deviceCount: 1 } }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }) as unknown as typeof fetch;

    const transport = createHttpSyncTransport({ fetchImpl });
    const r = await transport.register({ accountId: 'u1', deviceId: 'd1' });
    expect(r.deviceCount).toBe(1);
    expect(calls[0]).toEqual({
      url: '/api/im/sync/register',
      body: { accountId: 'u1', deviceId: 'd1' },
    });
  });

  it('服务端业务错误抛出带 code/status 的 SyncTransportError', async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ ok: false, code: 'IM_DEVICE_CONFLICT', message: '占用' }), {
        status: 409,
        headers: { 'content-type': 'application/json' },
      })) as unknown as typeof fetch;
    const transport = createHttpSyncTransport({ fetchImpl });
    await expect(transport.register({ accountId: 'u2', deviceId: 'd1' })).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof SyncTransportError &&
        err.code === 'IM_DEVICE_CONFLICT' &&
        err.status === 409,
    );
  });
});
