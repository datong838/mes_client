import { describe, expect, it, vi } from 'vitest';
import {
  LoginFailure,
  performLogin,
  validateLoginInput,
  type LoginApi,
  type LoginResult,
} from './Login.js';
import { TokenStore, createMemoryStorage } from './TokenStore.js';

function makeStore() {
  return new TokenStore({
    storage: createMemoryStorage(),
    now: () => 1_000_000,
  });
}

function makeApi(result: LoginResult): LoginApi {
  return { login: vi.fn(async () => result) };
}

const validInput = {
  username: 'alice',
  password: 'secret123',
  tenantId: 'tenant-a',
};

describe('validateLoginInput', () => {
  it('正常路径：合法输入被裁剪并返回 ok', () => {
    const result = validateLoginInput({
      username: '  alice  ',
      password: 'secret123',
      tenantId: ' tenant-a ',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.username).toBe('alice');
      expect(result.value.tenantId).toBe('tenant-a');
    }
  });

  it('参数非法：用户名/密码/租户分别返回对应错误码', () => {
    const noUser = validateLoginInput({ ...validInput, username: '   ' });
    expect(noUser.ok).toBe(false);
    if (!noUser.ok) expect(noUser.error.code).toBe('INVALID_USERNAME');

    const badPwd = validateLoginInput({ ...validInput, password: '123' });
    expect(badPwd.ok).toBe(false);
    if (!badPwd.ok) expect(badPwd.error.code).toBe('INVALID_PASSWORD');

    const noTenant = validateLoginInput({ ...validInput, tenantId: '' });
    expect(noTenant.ok).toBe(false);
    if (!noTenant.ok) expect(noTenant.error.code).toBe('INVALID_TENANT');

    const notObject = validateLoginInput(null);
    expect(notObject.ok).toBe(false);
  });
});

describe('performLogin', () => {
  it('正常路径：登录成功并持久化会话（含租户）', async () => {
    const store = makeStore();
    const api = makeApi({
      token: 'tok-1',
      tenantId: 'tenant-a',
      tenantName: '租户A',
      username: 'alice',
      expiresAt: 2_000_000,
    });
    const session = await performLogin(api, store, validInput);
    expect(session.token).toBe('tok-1');
    expect(store.getTenantId()).toBe('tenant-a');
    expect(store.isAuthenticated()).toBe(true);
    expect(api.login).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不调用 API，抛 INVALID_PASSWORD', async () => {
    const store = makeStore();
    const api = makeApi({
      token: 'tok',
      tenantId: 't',
      username: 'u',
    });
    await expect(
      performLogin(api, store, { ...validInput, password: '1' }),
    ).rejects.toMatchObject({ code: 'INVALID_PASSWORD' });
    expect(api.login).not.toHaveBeenCalled();
    expect(store.load()).toBeNull();
  });

  it('重复提交（幂等）：连续两次登录只保留最后一次会话', async () => {
    const store = makeStore();
    const api: LoginApi = {
      login: vi
        .fn()
        .mockResolvedValueOnce({
          token: 'tok-1',
          tenantId: 'tenant-a',
          username: 'alice',
        })
        .mockResolvedValueOnce({
          token: 'tok-2',
          tenantId: 'tenant-b',
          username: 'alice',
        }),
    };
    await performLogin(api, store, validInput);
    const second = await performLogin(api, store, validInput);
    expect(second.token).toBe('tok-2');
    expect(store.getTenantId()).toBe('tenant-b');
    expect(store.load()?.token).toBe('tok-2');
  });

  it('网络异常映射为 NETWORK_ERROR，401 映射为 UNAUTHORIZED', async () => {
    const store = makeStore();
    const failing: LoginApi = {
      login: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(performLogin(failing, store, validInput)).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });

    const unauthorized: LoginApi = {
      login: vi.fn(async () => {
        throw new Error('401 Unauthorized');
      }),
    };
    await expect(
      performLogin(unauthorized, store, validInput),
    ).rejects.toBeInstanceOf(LoginFailure);
    await expect(
      performLogin(unauthorized, store, validInput),
    ).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });
});
