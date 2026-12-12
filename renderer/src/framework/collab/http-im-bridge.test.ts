import { describe, expect, it } from 'vitest';
import { createHttpImBridge, type FetchLike, type GroupMapping } from './http-im-bridge.js';
import { createImClient } from './im-client.js';

const GROUPS: readonly GroupMapping[] = [
  { key: 'finance', groupId: '@TGS#FIN', name: '财务科' },
  { key: 'quality', groupId: '@TGS#QUA', name: '品质科' },
];

interface Call {
  url: string;
  method?: string;
  body?: string;
}

function mockFetch(handler: (call: Call) => unknown): { impl: FetchLike; calls: Call[] } {
  const calls: Call[] = [];
  const impl: FetchLike = async (url, init) => {
    calls.push({ url, method: init?.method, body: init?.body });
    const value = handler({ url, method: init?.method, body: init?.body });
    return {
      ok: true,
      status: 200,
      json: async () => value,
    } as Awaited<ReturnType<FetchLike>>;
  };
  return { impl, calls };
}

function msg(seq: number, senderId: string, text: string) {
  return { msgId: `m-${seq}`, seq, senderId, msgType: 'text', text, eventTime: 1700000000000 + seq };
}

describe('HttpImBridge.send', () => {
  it('把群 key 映射成真实 groupID，并 POST 文本', async () => {
    const { impl, calls } = mockFetch((call) => {
      if (call.url.includes('/group-message/send')) return { ok: true, data: { msgSeq: 3, msgId: 'sent-3' } };
      return {};
    });
    const client = createImClient({ bridge: createHttpImBridge({ fetchImpl: impl, groups: GROUPS }) });
    const result = await client.sendMessage({
      conversationId: 'finance',
      senderId: 'm_1001',
      kind: 'text',
      body: '请核对成本',
      clientMsgId: 'c1',
    });
    expect(result.conversationId).toBe('finance');
    const send = calls.find((c) => c.url.includes('/group-message/send'));
    expect(send?.method).toBe('POST');
    expect(JSON.parse(send!.body!)).toMatchObject({ groupId: '@TGS#FIN', text: '请核对成本', fromAccount: 'm_1001' });
  });

  it('未映射的群 key 发送失败', async () => {
    const { impl } = mockFetch(() => ({}));
    const bridge = createHttpImBridge({ fetchImpl: impl, groups: GROUPS });
    await expect(
      bridge.send({ conversationId: 'unknown', senderId: 'm_1001', kind: 'text', body: 'x', clientMsgId: 'c2' }),
    ).rejects.toThrow(/not mapped/);
  });

  it('ImClient 幂等：同 clientMsgId 不重复走 bridge', async () => {
    const { impl, calls } = mockFetch(() => ({ ok: true, data: { msgSeq: 1 } }));
    const client = createImClient({ bridge: createHttpImBridge({ fetchImpl: impl, groups: GROUPS }) });
    const input = { conversationId: 'finance', senderId: 'm_1001', kind: 'text' as const, body: 'hi', clientMsgId: 'same' };
    await client.sendMessage(input);
    await client.sendMessage(input);
    expect(calls.filter((c) => c.url.includes('/send'))).toHaveLength(1);
    expect(client.hasSent('same')).toBe(true);
  });
});

describe('HttpImBridge.onMessage 轮询', () => {
  it('首轮显示最近历史；次轮只 emit 新 SEQ（不再按 senderId 过滤）', async () => {
    let round = 0;
    // 只映射 finance 单群，避免 quality 群同样返回消息干扰断言
    const onlyFinance: readonly GroupMapping[] = [{ key: 'finance', groupId: '@TGS#FIN' }];
    const { impl } = mockFetch(() => {
      round += 1;
      const messages = round === 1
        ? [msg(1, 'm_1002', '历史消息')]
        : [msg(1, 'm_1002', '历史消息'), msg(2, 'm_1002', '新消息'), msg(3, 'm_1001', '同工号他机发的')];
      return { ok: true, data: { messages, lastSeq: 3, hasMore: false } };
    });
    const bridge = createHttpImBridge({
      fetchImpl: impl,
      groups: onlyFinance,
      selfIdentifier: 'm_1001', // 与消息 3 的 senderId 相同
      pollIntervalMs: 100000,
      schedule: () => () => {}, // 手动驱动 pollOnce，不起真实定时器
      pollImmediately: false,
    });
    const seen: string[] = [];
    bridge.onMessage((m) => seen.push(`${m.conversationId}:${m.body}`));
    await bridge.pollOnce(); // 首轮：显示最近的真实历史
    expect(seen).toEqual(['finance:历史消息']);
    await bridge.pollOnce(); // 次轮：同工号他机发的也照常显示（判据是按实例 SEQ，不是按人）
    expect(seen).toEqual(['finance:历史消息', 'finance:新消息', 'finance:同工号他机发的']);
    bridge.dispose();
  });

  it('多群各自维护游标，互不串扰', async () => {
    const seqByGroup: Record<string, number> = { '@TGS#FIN': 0, '@TGS#QUA': 0 };
    const { impl } = mockFetch((call) => {
      const groupId = new URL(call.url, 'http://x').searchParams.get('groupId') ?? '';
      seqByGroup[groupId] += 1;
      const seq = seqByGroup[groupId];
      return { ok: true, data: { messages: [msg(seq, 'm_1002', `${groupId}#${seq}`)], lastSeq: seq, hasMore: false } };
    });
    const bridge = createHttpImBridge({
      fetchImpl: impl,
      groups: GROUPS,
      pollIntervalMs: 100000,
      schedule: () => () => {},
      pollImmediately: false,
    });
    const seen: string[] = [];
    bridge.onMessage((m) => seen.push(`${m.conversationId}:${m.body}`));
    await bridge.pollOnce(); // 首轮：各群 seq1 历史也显示
    await bridge.pollOnce(); // 次轮：各群 seq2
    expect(seen.length).toBe(4);
    expect(seen).toContain('finance:@TGS#FIN#2');
    expect(seen).toContain('quality:@TGS#QUA#2');
    bridge.dispose();
  });

  it('本机 send 后拉回同一 SEQ 不重复显示（实例过滤）', async () => {
    const onlyFinance: readonly GroupMapping[] = [{ key: 'finance', groupId: '@TGS#FIN' }];
    let sent = false;
    const { impl } = mockFetch((call) => {
      if (call.url.includes('/group-message/send')) {
        sent = true;
        return { ok: true, data: { msgSeq: 7, msgId: 'sent-7' } };
      }
      // 拉回的消息里，seq=7 正是本机刚发的那条；seq=8 是别人发的
      const messages = sent
        ? [msg(7, 'm_1001', '本机发的'), msg(8, 'm_1002', '别人发的')]
        : [];
      return { ok: true, data: { messages, lastSeq: 8, hasMore: false } };
    });
    const bridge = createHttpImBridge({
      fetchImpl: impl,
      groups: onlyFinance,
      selfIdentifier: 'm_1001',
      pollIntervalMs: 100000,
      schedule: () => () => {},
      pollImmediately: false,
    });
    await bridge.send({ conversationId: 'finance', senderId: 'm_1001', kind: 'text', body: '本机发的', clientMsgId: 'c1' });
    const seen: string[] = [];
    bridge.onMessage((m) => seen.push(m.body));
    await bridge.pollOnce();
    expect(seen).toEqual(['别人发的']); // 本机那条按实例 SEQ 挡掉，别人那条显示
    bridge.dispose();
  });

  it('同一工号两机互发互见：A 机发的消息 B 机（同工号）能收到', async () => {
    const onlyFinance: readonly GroupMapping[] = [{ key: 'finance', groupId: '@TGS#FIN' }];
    // 模拟两台机器：各自独立的 bridge 实例，但都是 m_1001（同一人两机登录）
    const sentByA: Array<{ seq: number; text: string }> = [];
    const makeImpl = (role: 'A' | 'B'): FetchLike => {
      const { impl } = mockFetch((call) => {
        if (call.url.includes('/group-message/send')) {
          const seq = role === 'A' ? 11 : 12;
          if (role === 'A') sentByA.push({ seq, text: JSON.parse(call.body!).text });
          return { ok: true, data: { msgSeq: seq, msgId: `${role}-${seq}` } };
        }
        // 群里能看到 A 发的 seq=11 和 B 发的 seq=12，两者 senderId 都是 m_1001
        const messages = [
          msg(11, 'm_1001', 'A机发的'),
          msg(12, 'm_1001', 'B机发的'),
        ];
        return { ok: true, data: { messages, lastSeq: 12, hasMore: false } };
      });
      return impl;
    };
    const bridgeA = createHttpImBridge({
      fetchImpl: makeImpl('A'), groups: onlyFinance, selfIdentifier: 'm_1001',
      pollIntervalMs: 100000, schedule: () => () => {}, pollImmediately: false,
    });
    const bridgeB = createHttpImBridge({
      fetchImpl: makeImpl('B'), groups: onlyFinance, selfIdentifier: 'm_1001',
      pollIntervalMs: 100000, schedule: () => () => {}, pollImmediately: false,
    });
    await bridgeA.send({ conversationId: 'finance', senderId: 'm_1001', kind: 'text', body: 'A机发的', clientMsgId: 'a1' });
    await bridgeB.send({ conversationId: 'finance', senderId: 'm_1001', kind: 'text', body: 'B机发的', clientMsgId: 'b1' });

    const seenA: string[] = [];
    const seenB: string[] = [];
    bridgeA.onMessage((m) => seenA.push(m.body));
    bridgeB.onMessage((m) => seenB.push(m.body));
    await bridgeA.pollOnce();
    await bridgeB.pollOnce();
    // A 机：自己发的 seq=11 挡掉，B 机发的 seq=12 显示（即使同工号）
    expect(seenA).toContain('B机发的');
    expect(seenA).not.toContain('A机发的');
    // B 机：自己发的 seq=12 挡掉，A 机发的 seq=11 显示（即使同工号）
    expect(seenB).toContain('A机发的');
    expect(seenB).not.toContain('B机发的');
    expect(sentByA).toHaveLength(1);
    bridgeA.dispose();
    bridgeB.dispose();
  });

  it('取消订阅后停止 emit', async () => {
    let round = 0;
    // 单群，每轮一条：首轮 seq1(对齐不 emit)、次轮 seq2(emit m2)、取消后 seq3(不 emit)
    const { impl } = mockFetch(() => {
      round += 1;
      return { ok: true, data: { messages: [msg(round, 'm_1002', `m${round}`)], lastSeq: round, hasMore: false } };
    });
    const bridge = createHttpImBridge({
      fetchImpl: impl,
      groups: [{ key: 'finance', groupId: '@TGS#FIN' }],
      schedule: () => () => {},
      pollImmediately: false,
    });
    const seen: string[] = [];
    const off = bridge.onMessage((m) => seen.push(m.body));
    await bridge.pollOnce(); // seq1 emit（首轮显示历史）
    await bridge.pollOnce(); // seq2 emit
    expect(seen).toEqual(['m1', 'm2']);
    off();
    await bridge.pollOnce(); // seq3 取消后不 emit
    expect(seen).toEqual(['m1', 'm2']);
  });
});
