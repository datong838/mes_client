import { describe, expect, it, vi } from 'vitest';
import {
  classifyStatus,
  ERROR_CODES,
  sortByExpiry,
  validateSessionId,
  type SessionExpiryApi,
  type SessionExpiryItem,
} from './sessionExpiry.js';

function makeItem(overrides: Partial<SessionExpiryItem> = {}): SessionExpiryItem {
  return {
    id: 'row-1',
    sessionId: 'sess-1',
    userId: 'u-1',
    userName: 'Alice',
    expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    status: 'active',
    lastActiveAt: new Date().toISOString(),
    ...overrides,
  };
}

function makeApi(items: SessionExpiryItem[]): SessionExpiryApi {
  return {
    list: vi.fn(async () => items),
    extend: vi.fn(async (sessionId: string) => {
      const found = items.find((it) => it.sessionId === sessionId);
      if (!found) throw new Error('not found');
      return { ...found, expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString() };
    }),
  };
}

describe('sessionExpiry 正常路径', () => {
  it('validateSessionId 接受合法 id', () => {
    expect(validateSessionId('  sess-1  ')).toEqual({ ok: true, value: 'sess-1' });
  });

  it('classifyStatus 按剩余时间分类', () => {
    const now = Date.parse('2024-01-01T00:00:00.000Z');
    expect(classifyStatus('2024-01-01T01:00:00.000Z', now)).toBe('active');
    expect(classifyStatus('2024-01-01T00:03:00.000Z', now)).toBe('expiring');
    expect(classifyStatus('2023-12-31T23:00:00.000Z', now)).toBe('expired');
  });

  it('sortByExpiry 按过期时间升序且不改原数组', () => {
    const a = makeItem({ id: 'a', sessionId: 'a', expiresAt: '2024-01-02T00:00:00.000Z' });
    const b = makeItem({ id: 'b', sessionId: 'b', expiresAt: '2024-01-01T00:00:00.000Z' });
    const input = [a, b];
    const sorted = sortByExpiry(input);
    expect(sorted.map((x) => x.sessionId)).toEqual(['b', 'a']);
    expect(input.map((x) => x.sessionId)).toEqual(['a', 'b']);
  });

  it('api.list 返回真实数据并可续期', async () => {
    const api = makeApi([makeItem()]);
    const items = await api.list();
    expect(items).toHaveLength(1);
    const updated = await api.extend('sess-1');
    expect(Date.parse(updated.expiresAt)).toBeGreaterThan(Date.parse(items[0]!.expiresAt));
  });
});

describe('sessionExpiry 参数非法', () => {
  it('空字符串被拒绝', () => {
    const r = validateSessionId('   ');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe(ERROR_CODES.INVALID_SESSION_ID);
  });

  it('非字符串被拒绝', () => {
    const r = validateSessionId(123 as unknown);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe(ERROR_CODES.INVALID_SESSION_ID);
  });

  it('非法日期视为已过期', () => {
    expect(classifyStatus('not-a-date', Date.now())).toBe('expired');
  });
});

describe('sessionExpiry 重复提交幂等', () => {
  it('同一 sessionId 重复续期结果一致', async () => {
    const api = makeApi([makeItem()]);
    const first = await api.extend('sess-1');
    const second = await api.extend('sess-1');
    expect(second.sessionId).toBe(first.sessionId);
    expect(second.id).toBe(first.id);
  });

  it('重复校验同一 id 结果稳定', () => {
    const a = validateSessionId('sess-1');
    const b = validateSessionId('sess-1');
    expect(a).toEqual(b);
  });

  it('未知 sessionId 抛错而非静默', async () => {
    const api = makeApi([makeItem()]);
    await expect(api.extend('missing')).rejects.toThrow('not found');
  });
});
