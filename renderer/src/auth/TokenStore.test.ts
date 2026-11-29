import { describe, expect, it } from 'vitest';
import {
  SESSION_STORAGE_KEY,
  TokenStore,
  TokenStoreError,
  createMemoryStorage,
  isValidSession,
  normalizeSession,
} from './TokenStore.js';

function makeStore(now: () => number = () => 1_000_000) {
  const storage = createMemoryStorage();
  return { storage, store: new TokenStore({ storage, now }) };
}

describe('TokenStore', () => {
  it('正常路径：保存后可读取并保持租户与会话', () => {
    const { store } = makeStore();
    const saved = store.save({
      token: 'tok-1',
      tenantId: 'tenant-a',
      tenantName: '租户A',
      username: 'alice',
      expiresAt: 2_000_000,
    });
    expect(saved.token).toBe('tok-1');
    const loaded = store.load();
    expect(loaded).not.toBeNull();
    expect(loaded?.tenantId).toBe('tenant-a');
    expect(loaded?.username).toBe('alice');
    expect(store.getTenantId()).toBe('tenant-a');
    expect(store.isAuthenticated()).toBe(true);
  });

  it('参数非法：空 token / 空租户抛 INVALID_SESSION', () => {
    const { store } = makeStore();
    expect(() =>
      store.save({ token: '  ', tenantId: 't', username: 'u' }),
    ).toThrowError(TokenStoreError);
    try {
      store.save({ token: 'tok', tenantId: '', username: 'u' });
      throw new Error('should not reach');
    } catch (error) {
      expect(error).toBeInstanceOf(TokenStoreError);
      expect((error as TokenStoreError).code).toBe('INVALID_SESSION');
    }
    expect(isValidSession({ token: 'x' })).toBe(false);
    expect(() => normalizeSession({ token: '', tenantId: 't', username: 'u' })).toThrowError(
      TokenStoreError,
    );
  });

  it('重复提交（幂等）：重复保存覆盖同一键，不产生多份会话', () => {
    const { storage, store } = makeStore();
    store.save({ token: 'tok-1', tenantId: 't1', username: 'alice' });
    store.save({ token: 'tok-2', tenantId: 't2', username: 'alice' });
    const raw = storage.getItem(SESSION_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw as string) as { token: string; tenantId: string };
    expect(parsed.token).toBe('tok-2');
    expect(parsed.tenantId).toBe('t2');
    expect(store.load()?.token).toBe('tok-2');
  });

  it('过期会话视为未认证，损坏数据被清理', () => {
    let now = 1_000_000;
    const { storage, store } = makeStore(() => now);
    store.save({
      token: 'tok',
      tenantId: 't',
      username: 'u',
      expiresAt: now + 1000,
    });
    expect(store.isAuthenticated()).toBe(true);
    now += 2000;
    expect(store.isAuthenticated()).toBe(false);

    storage.setItem(SESSION_STORAGE_KEY, '{not-json');
    expect(store.load()).toBeNull();
    expect(storage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('无存储环境：load 返回 null，save 抛 STORAGE_UNAVAILABLE', () => {
    const store = new TokenStore({ storage: null });
    expect(store.load()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    try {
      store.save({ token: 'tok', tenantId: 't', username: 'u' });
      throw new Error('should not reach');
    } catch (error) {
      expect((error as TokenStoreError).code).toBe('STORAGE_UNAVAILABLE');
    }
    expect(() => store.clear()).not.toThrow();
  });
});
