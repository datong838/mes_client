/**
 * Login — D2.login（模块 TNET，域 desktop）
 *
 * 分层说明（单文件内实现）：
 * - handler：validateLoginInput 负责入参校验并返回错误码；
 * - service：performLogin 负责编排登录请求 + 会话落盘；
 * - repo：LoginApi 抽象网络访问，由调用方注入（默认走 T-D1-shell 暴露的 IPC 桥）。
 */

import * as React from 'react';
import {
  TokenStore,
  TokenStoreError,
  type Session,
} from './TokenStore.js';

export type LoginErrorCode =
  | 'INVALID_USERNAME'
  | 'INVALID_PASSWORD'
  | 'INVALID_TENANT'
  | 'NETWORK_ERROR'
  | 'UNAUTHORIZED'
  | 'SESSION_PERSIST_FAILED';

export interface LoginInput {
  username: string;
  password: string;
  tenantId: string;
}

export interface LoginResult {
  token: string;
  refreshToken?: string;
  tenantId: string;
  tenantName?: string;
  username: string;
  /** 过期时间戳（毫秒），可选；缺省由 TokenStore 补默认 TTL */
  expiresAt?: number;
}

/** repo 层契约：由 T-D1-shell 的 preload 桥或测试桩实现。 */
export interface LoginApi {
  login(input: LoginInput): Promise<LoginResult>;
}

export interface LoginError {
  code: LoginErrorCode;
  message: string;
}

export type ValidationResult =
  | { ok: true; value: LoginInput }
  | { ok: false; error: LoginError };

const USERNAME_MAX = 64;
const PASSWORD_MIN = 6;
const PASSWORD_MAX = 128;
const TENANT_MAX = 64;

/** handler 层：入参校验，返回明确错误码。 */
export function validateLoginInput(raw: unknown): ValidationResult {
  if (typeof raw !== 'object' || raw === null) {
    return {
      ok: false,
      error: { code: 'INVALID_USERNAME', message: '登录参数缺失' },
    };
  }
  const input = raw as Record<string, unknown>;
  const username =
    typeof input['username'] === 'string' ? input['username'].trim() : '';
  const password =
    typeof input['password'] === 'string' ? input['password'] : '';
  const tenantId =
    typeof input['tenantId'] === 'string' ? input['tenantId'].trim() : '';

  if (username.length === 0 || username.length > USERNAME_MAX) {
    return {
      ok: false,
      error: {
        code: 'INVALID_USERNAME',
        message: `用户名不能为空且不超过 ${USERNAME_MAX} 个字符`,
      },
    };
  }
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    return {
      ok: false,
      error: {
        code: 'INVALID_PASSWORD',
        message: `密码长度需在 ${PASSWORD_MIN}-${PASSWORD_MAX} 之间`,
      },
    };
  }
  if (tenantId.length === 0 || tenantId.length > TENANT_MAX) {
    return {
      ok: false,
      error: {
        code: 'INVALID_TENANT',
        message: `租户不能为空且不超过 ${TENANT_MAX} 个字符`,
      },
    };
  }
  return { ok: true, value: { username, password, tenantId } };
}

/** service 层：调用 repo 并持久化会话。 */
export async function performLogin(
  api: LoginApi,
  store: TokenStore,
  raw: unknown,
): Promise<Session> {
  const validated = validateLoginInput(raw);
  if (!validated.ok) {
    throw new LoginFailure(validated.error.code, validated.error.message);
  }
  let result: LoginResult;
  try {
    result = await api.login(validated.value);
  } catch (error) {
    const message = (error as Error)?.message ?? '登录请求失败';
    const code: LoginErrorCode = /401|unauthor/i.test(message)
      ? 'UNAUTHORIZED'
      : 'NETWORK_ERROR';
    throw new LoginFailure(code, message);
  }
  if (!result || typeof result.token !== 'string' || result.token === '') {
    throw new LoginFailure('UNAUTHORIZED', '服务端未返回有效令牌');
  }
  try {
    return store.save({
      token: result.token,
      refreshToken: result.refreshToken,
      tenantId: result.tenantId || validated.value.tenantId,
      tenantName: result.tenantName,
      username: result.username || validated.value.username,
      expiresAt: result.expiresAt,
    });
  } catch (error) {
    const detail =
      error instanceof TokenStoreError ? error.message : '会话保存失败';
    throw new LoginFailure('SESSION_PERSIST_FAILED', detail);
  }
}

export class LoginFailure extends Error {
  readonly code: LoginErrorCode;

  constructor(code: LoginErrorCode, message: string) {
    super(message);
    this.name = 'LoginFailure';
    this.code = code;
  }
}

export interface LoginProps {
  /** repo 层实现；默认从 window.tnet.login 读取（T-D1-shell 契约）。 */
  api?: LoginApi;
  /** 会话存储；默认使用浏览器 localStorage。 */
  store?: TokenStore;
  /** 登录成功回调。 */
  onSuccess?: (session: Session) => void;
  /** 初始租户（用于会话保持回填）。 */
  initialTenantId?: string;
}

interface ShellBridge {
  login?: (input: LoginInput) => Promise<LoginResult>;
}

function resolveDefaultApi(): LoginApi {
  return {
    async login(input: LoginInput): Promise<LoginResult> {
      const bridge = (globalThis as { tnet?: ShellBridge }).tnet;
      if (!bridge || typeof bridge.login !== 'function') {
        throw new Error('T-D1-shell IPC 桥不可用');
      }
      return bridge.login(input);
    },
  };
}

const defaultStore = new TokenStore();

export function Login(props: LoginProps): React.ReactElement {
  const api = props.api ?? resolveDefaultApi();
  const store = props.store ?? defaultStore;

  const [username, setUsername] = React.useState<string>('');
  const [password, setPassword] = React.useState<string>('');
  const [tenantId, setTenantId] = React.useState<string>(
    props.initialTenantId ?? store.getTenantId() ?? '',
  );
  const [error, setError] = React.useState<LoginError | null>(null);
  const [submitting, setSubmitting] = React.useState<boolean>(false);
  const inFlight = React.useRef<boolean>(false);

  const onSubmit = React.useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      if (inFlight.current) {
        return;
      }
      inFlight.current = true;
      setSubmitting(true);
      setError(null);
      try {
        const session = await performLogin(api, store, {
          username,
          password,
          tenantId,
        });
        setPassword('');
        props.onSuccess?.(session);
      } catch (err) {
        if (err instanceof LoginFailure) {
          setError({ code: err.code, message: err.message });
        } else {
          setError({
            code: 'NETWORK_ERROR',
            message: (err as Error)?.message ?? '未知错误',
          });
        }
      } finally {
        inFlight.current = false;
        setSubmitting(false);
      }
    },
    [api, store, username, password, tenantId, props],
  );

  return (
    <form className="tnet-login" onSubmit={onSubmit} noValidate>
      <h1 className="tnet-login__title">登录 TNET</h1>
      <label className="tnet-login__field">
        <span>租户</span>
        <input
          name="tenantId"
          type="text"
          value={tenantId}
          autoComplete="organization"
          onChange={(e) => setTenantId(e.target.value)}
          disabled={submitting}
        />
      </label>
      <label className="tnet-login__field">
        <span>用户名</span>
        <input
          name="username"
          type="text"
          value={username}
          autoComplete="username"
          onChange={(e) => setUsername(e.target.value)}
          disabled={submitting}
        />
      </label>
      <label className="tnet-login__field">
        <span>密码</span>
        <input
          name="password"
          type="password"
          value={password}
          autoComplete="current-password"
          onChange={(e) => setPassword(e.target.value)}
          disabled={submitting}
        />
      </label>
      {error ? (
        <p className="tnet-login__error" role="alert" data-code={error.code}>
          {error.message}
        </p>
      ) : null}
      <button type="submit" disabled={submitting}>
        {submitting ? '登录中…' : '登录'}
      </button>
    </form>
  );
}

export default Login;
