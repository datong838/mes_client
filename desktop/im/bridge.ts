export interface BridgeResultOk<T> {
  ok: true;
  data: T;
}

export interface BridgeResultErr {
  ok: false;
  error: { code: string; message: string };
}

export type BridgeResult<T> = BridgeResultOk<T> | BridgeResultErr;

export interface BridgeDeps {
  appId: string;
  userId: string;
  transport?: (payload: BridgePayload) => Promise<void>;
  newId?: () => string;
}

export interface BridgePayload {
  appId: string;
  userId: string;
  kind: 'connect' | 'disconnect' | 'send';
  body: Record<string, string>;
}

export interface ConnectInput {
  userId: string;
  sig: string;
}

export interface SendInput {
  messageId: string;
  to: string;
  text: string;
}

export interface Bridge {
  connect(input: ConnectInput): Promise<BridgeResult<{ userId: string }>>;
  disconnect(): Promise<BridgeResult<{ userId: string }>>;
  send(input: SendInput): Promise<BridgeResult<{ messageId: string }>>;
  isConnected(): boolean;
}

export interface BridgeError {
  code: 'INVALID_INPUT' | 'NOT_CONNECTED' | 'ALREADY_CONNECTED' | 'TRANSPORT_FAILED';
  message: string;
}

export function isBridgeError<T>(v: T | BridgeError): v is BridgeError {
  if (v == null || typeof v !== 'object') {
    return false;
  }
  const candidate = v as { code?: unknown; message?: unknown };
  return typeof candidate.code === 'string' && typeof candidate.message === 'string';
}

function defaultTransport(payload: BridgePayload): Promise<void> {
  // 真实环境下由 electron ipcRenderer 注入；此处保持可运行的空传输。
  void payload;
  return Promise.resolve();
}

function validateDeps(deps: BridgeDeps): BridgeError | null {
  if (deps == null || typeof deps !== 'object') {
    return { code: 'INVALID_INPUT', message: 'deps is required' };
  }
  if (typeof deps.appId !== 'string' || deps.appId.trim().length === 0) {
    return { code: 'INVALID_INPUT', message: 'appId must be a non-empty string' };
  }
  if (typeof deps.userId !== 'string' || deps.userId.trim().length === 0) {
    return { code: 'INVALID_INPUT', message: 'userId must be a non-empty string' };
  }
  if (deps.transport != null && typeof deps.transport !== 'function') {
    return { code: 'INVALID_INPUT', message: 'transport must be a function' };
  }
  if (deps.newId != null && typeof deps.newId !== 'function') {
    return { code: 'INVALID_INPUT', message: 'newId must be a function' };
  }
  return null;
}

export function createBridge(deps: BridgeDeps): Bridge {
  const invalid = validateDeps(deps);
  if (invalid != null) {
    throw new Error(`${invalid.code}: ${invalid.message}`);
  }

  const transport = deps.transport ?? defaultTransport;
  let connected = false;

  async function dispatch(payload: BridgePayload): Promise<BridgeError | null> {
    try {
      await transport(payload);
      return null;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { code: 'TRANSPORT_FAILED', message };
    }
  }

  return {
    isConnected() {
      return connected;
    },
    async connect(input: ConnectInput) {
      if (input == null || typeof input !== 'object') {
        return { ok: false, error: { code: 'INVALID_INPUT', message: 'input is required' } };
      }
      if (typeof input.userId !== 'string' || input.userId.trim().length === 0) {
        return { ok: false, error: { code: 'INVALID_INPUT', message: 'userId must be a non-empty string' } };
      }
      if (typeof input.sig !== 'string' || input.sig.length === 0) {
        return { ok: false, error: { code: 'INVALID_INPUT', message: 'sig must be a non-empty string' } };
      }
      if (connected) {
        return { ok: false, error: { code: 'ALREADY_CONNECTED', message: 'bridge already connected' } };
      }
      const failure = await dispatch({
        appId: deps.appId,
        userId: deps.userId,
        kind: 'connect',
        body: { userId: input.userId, sig: input.sig },
      });
      if (failure != null) {
        return { ok: false, error: failure };
      }
      connected = true;
      return { ok: true, data: { userId: input.userId } };
    },
    async disconnect() {
      if (!connected) {
        return { ok: false, error: { code: 'NOT_CONNECTED', message: 'bridge not connected' } };
      }
      const failure = await dispatch({
        appId: deps.appId,
        userId: deps.userId,
        kind: 'disconnect',
        body: {},
      });
      if (failure != null) {
        return { ok: false, error: failure };
      }
      connected = false;
      return { ok: true, data: { userId: deps.userId } };
    },
    async send(input: SendInput) {
      if (input == null || typeof input !== 'object') {
        return { ok: false, error: { code: 'INVALID_INPUT', message: 'input is required' } };
      }
      if (typeof input.messageId !== 'string' || input.messageId.length === 0) {
        return { ok: false, error: { code: 'INVALID_INPUT', message: 'messageId must be a non-empty string' } };
      }
      if (typeof input.to !== 'string' || input.to.trim().length === 0) {
        return { ok: false, error: { code: 'INVALID_INPUT', message: 'to must be a non-empty string' } };
      }
      if (typeof input.text !== 'string' || input.text.length === 0) {
        return { ok: false, error: { code: 'INVALID_INPUT', message: 'text must be a non-empty string' } };
      }
      if (!connected) {
        return { ok: false, error: { code: 'NOT_CONNECTED', message: 'bridge not connected' } };
      }
      const failure = await dispatch({
        appId: deps.appId,
        userId: deps.userId,
        kind: 'send',
        body: { messageId: input.messageId, to: input.to, text: input.text },
      });
      if (failure != null) {
        return { ok: false, error: failure };
      }
      return { ok: true, data: { messageId: input.messageId } };
    },
  };
}

export default createBridge;
