import { randomUUID } from 'node:crypto';
import { createBridge, type BridgeDeps, type BridgeResult } from './bridge.js';

export interface UserSigProvider {
  sign(uid: string, ttlSeconds: number): Promise<string>;
  revoke(uid: string): Promise<void>;
}

export interface ElectronSdkOptions {
  appId: string;
  userId: string;
  sigTtlSeconds?: number;
  sigProvider: UserSigProvider;
  bridgeDeps?: Partial<BridgeDeps>;
}

export interface ElectronSdk {
  readonly appId: string;
  readonly userId: string;
  login(): Promise<BridgeResult<{ userId: string; sig: string; expiresAt: number }>>;
  logout(): Promise<BridgeResult<{ userId: string }>>;
  sendMessage(to: string, text: string): Promise<BridgeResult<{ messageId: string; to: string; text: string; sentAt: number }>>;
  dispose(): Promise<void>;
}

export interface ElectronSdkError {
  code: 'INVALID_OPTIONS' | 'NOT_LOGGED_IN' | 'ALREADY_LOGGED_IN' | 'SIG_FAILED' | 'SEND_FAILED';
  message: string;
}

export function isElectronSdkError<T>(v: T | ElectronSdkError): v is ElectronSdkError {
  if (v == null || typeof v !== 'object') {
    return false;
  }
  const candidate = v as { code?: unknown; message?: unknown };
  return typeof candidate.code === 'string' && typeof candidate.message === 'string';
}

const DEFAULT_TTL_SECONDS = 300;

function validateOptions(options: ElectronSdkOptions): ElectronSdkError | null {
  if (options == null || typeof options !== 'object') {
    return { code: 'INVALID_OPTIONS', message: 'options is required' };
  }
  if (typeof options.appId !== 'string' || options.appId.trim().length === 0) {
    return { code: 'INVALID_OPTIONS', message: 'appId must be a non-empty string' };
  }
  if (typeof options.userId !== 'string' || options.userId.trim().length === 0) {
    return { code: 'INVALID_OPTIONS', message: 'userId must be a non-empty string' };
  }
  if (options.sigProvider == null || typeof options.sigProvider !== 'object') {
    return { code: 'INVALID_OPTIONS', message: 'sigProvider is required' };
  }
  if (typeof options.sigProvider.sign !== 'function' || typeof options.sigProvider.revoke !== 'function') {
    return { code: 'INVALID_OPTIONS', message: 'sigProvider must implement sign/revoke' };
  }
  if (options.sigTtlSeconds != null) {
    if (typeof options.sigTtlSeconds !== 'number' || !Number.isFinite(options.sigTtlSeconds) || options.sigTtlSeconds <= 0) {
      return { code: 'INVALID_OPTIONS', message: 'sigTtlSeconds must be a positive number' };
    }
  }
  return null;
}

export function createElectronSdk(options: ElectronSdkOptions): ElectronSdk {
  const invalid = validateOptions(options);
  if (invalid != null) {
    throw new Error(`${invalid.code}: ${invalid.message}`);
  }

  const ttl = options.sigTtlSeconds ?? DEFAULT_TTL_SECONDS;
  const bridge = createBridge({
    appId: options.appId,
    userId: options.userId,
    ...options.bridgeDeps,
  });

  let loggedIn = false;
  let currentSig: string | null = null;

  return {
    appId: options.appId,
    userId: options.userId,
    async login() {
      if (loggedIn) {
        return { ok: false, error: { code: 'ALREADY_LOGGED_IN', message: `user ${options.userId} already logged in` } };
      }
      let sig: string;
      try {
        sig = await options.sigProvider.sign(options.userId, ttl);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return { ok: false, error: { code: 'SIG_FAILED', message } };
      }
      if (typeof sig !== 'string' || sig.length === 0) {
        return { ok: false, error: { code: 'SIG_FAILED', message: 'sigProvider returned empty signature' } };
      }
      const connectResult = await bridge.connect({ userId: options.userId, sig });
      if (!connectResult.ok) {
        return connectResult;
      }
      loggedIn = true;
      currentSig = sig;
      return {
        ok: true,
        data: { userId: options.userId, sig, expiresAt: Date.now() + ttl * 1000 },
      };
    },
    async logout() {
      if (!loggedIn) {
        return { ok: false, error: { code: 'NOT_LOGGED_IN', message: 'not logged in' } };
      }
      await bridge.disconnect();
      try {
        await options.sigProvider.revoke(options.userId);
      } catch {
        // revoke 失败不阻断本地登出
      }
      loggedIn = false;
      currentSig = null;
      return { ok: true, data: { userId: options.userId } };
    },
    async sendMessage(to: string, text: string) {
      if (!loggedIn || currentSig == null) {
        return { ok: false, error: { code: 'NOT_LOGGED_IN', message: 'not logged in' } };
      }
      if (typeof to !== 'string' || to.trim().length === 0) {
        return { ok: false, error: { code: 'SEND_FAILED', message: 'to must be a non-empty string' } };
      }
      if (typeof text !== 'string' || text.length === 0) {
        return { ok: false, error: { code: 'SEND_FAILED', message: 'text must be a non-empty string' } };
      }
      const messageId = randomUUID();
      const sendResult = await bridge.send({ messageId, to, text });
      if (!sendResult.ok) {
        return sendResult;
      }
      return { ok: true, data: { messageId, to, text, sentAt: Date.now() } };
    },
    async dispose() {
      if (loggedIn) {
        await bridge.disconnect();
        loggedIn = false;
        currentSig = null;
      }
    },
  };
}

export default createElectronSdk;
