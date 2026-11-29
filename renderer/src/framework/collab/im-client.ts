/**
 * IM client bridge for the renderer process.
 *
 * Talks to the Electron main process over IPC (exposed by T-Q2-electron-sdk
 * via `window.imBridge`). Provides a typed, validated, idempotent facade for
 * sending messages and subscribing to inbound events.
 */

export type ImMessageKind = 'text' | 'image' | 'file';

export interface ImMessage {
  readonly id: string;
  readonly conversationId: string;
  readonly senderId: string;
  readonly kind: ImMessageKind;
  readonly body: string;
  readonly createdAt: number;
}

export interface SendMessageInput {
  readonly conversationId: string;
  readonly senderId: string;
  readonly kind: ImMessageKind;
  readonly body: string;
  /** Client-generated idempotency key. Re-sending the same key is a no-op. */
  readonly clientMsgId: string;
}

export type ImErrorCode =
  | 'INVALID_ARGUMENT'
  | 'BRIDGE_UNAVAILABLE'
  | 'SEND_FAILED';

export class ImError extends Error {
  public readonly code: ImErrorCode;

  constructor(code: ImErrorCode, message: string) {
    super(message);
    this.name = 'ImError';
    this.code = code;
  }
}

/** Shape of the IPC bridge exposed on `window.imBridge` by the main process. */
export interface ImBridge {
  send(payload: SendMessageInput): Promise<ImMessage>;
  onMessage(listener: (message: ImMessage) => void): () => void;
}

export interface ImClientOptions {
  /** Injectable bridge, defaults to `window.imBridge` when available. */
  readonly bridge?: ImBridge;
  /** Clock injection for deterministic tests. */
  readonly now?: () => number;
}

const MESSAGE_KINDS: readonly ImMessageKind[] = ['text', 'image', 'file'];

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateSendInput(input: unknown): SendMessageInput {
  if (typeof input !== 'object' || input === null) {
    throw new ImError('INVALID_ARGUMENT', 'send input must be an object');
  }
  const candidate = input as Record<string, unknown>;
  if (!isNonEmptyString(candidate['conversationId'])) {
    throw new ImError('INVALID_ARGUMENT', 'conversationId is required');
  }
  if (!isNonEmptyString(candidate['senderId'])) {
    throw new ImError('INVALID_ARGUMENT', 'senderId is required');
  }
  if (!isNonEmptyString(candidate['clientMsgId'])) {
    throw new ImError('INVALID_ARGUMENT', 'clientMsgId is required');
  }
  const kind = candidate['kind'];
  if (typeof kind !== 'string' || !MESSAGE_KINDS.includes(kind as ImMessageKind)) {
    throw new ImError('INVALID_ARGUMENT', `kind must be one of ${MESSAGE_KINDS.join(', ')}`);
  }
  if (typeof candidate['body'] !== 'string' || candidate['body'].length === 0) {
    throw new ImError('INVALID_ARGUMENT', 'body must be a non-empty string');
  }
  return {
    conversationId: candidate['conversationId'],
    senderId: candidate['senderId'],
    clientMsgId: candidate['clientMsgId'],
    kind: kind as ImMessageKind,
    body: candidate['body'],
  };
}

function resolveDefaultBridge(): ImBridge | undefined {
  const globalScope = globalThis as unknown as { imBridge?: ImBridge };
  return globalScope.imBridge;
}

export class ImClient {
  private readonly bridge: ImBridge | undefined;
  private readonly now: () => number;
  /** clientMsgId -> resolved message, used for idempotent re-sends. */
  private readonly sent = new Map<string, ImMessage>();
  private readonly listeners = new Set<(message: ImMessage) => void>();
  private unsubscribeBridge: (() => void) | undefined;

  constructor(options: ImClientOptions = {}) {
    this.bridge = options.bridge ?? resolveDefaultBridge();
    this.now = options.now ?? (() => Date.now());
    if (this.bridge) {
      this.unsubscribeBridge = this.bridge.onMessage((message) => {
        this.emit(message);
      });
    }
  }

  /**
   * Send a message. Idempotent on `clientMsgId`: repeated calls with the same
   * key return the previously resolved message without hitting the bridge.
   */
  async sendMessage(input: SendMessageInput): Promise<ImMessage> {
    const validated = validateSendInput(input);
    const existing = this.sent.get(validated.clientMsgId);
    if (existing) {
      return existing;
    }
    if (!this.bridge) {
      throw new ImError('BRIDGE_UNAVAILABLE', 'IM bridge is not available');
    }
    let message: ImMessage;
    try {
      message = await this.bridge.send(validated);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new ImError('SEND_FAILED', `failed to send message: ${reason}`);
    }
    this.sent.set(validated.clientMsgId, message);
    return message;
  }

  /** Subscribe to inbound messages. Returns an unsubscribe function. */
  onMessage(listener: (message: ImMessage) => void): () => void {
    if (typeof listener !== 'function') {
      throw new ImError('INVALID_ARGUMENT', 'listener must be a function');
    }
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Whether a clientMsgId has already been successfully sent. */
  hasSent(clientMsgId: string): boolean {
    return this.sent.has(clientMsgId);
  }

  /** Detach from the bridge and drop all listeners. */
  dispose(): void {
    if (this.unsubscribeBridge) {
      this.unsubscribeBridge();
      this.unsubscribeBridge = undefined;
    }
    this.listeners.clear();
  }

  private emit(message: ImMessage): void {
    for (const listener of this.listeners) {
      listener(message);
    }
  }
}

export function createImClient(options: ImClientOptions = {}): ImClient {
  return new ImClient(options);
}
