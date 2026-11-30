import { randomUUID } from 'node:crypto';

/** 时钟抽象，便于测试注入 */
export interface Clock {
  now(): number;
}

/** 系统时钟实现 */
export const systemClock: Clock = {
  now(): number {
    return Date.now();
  },
};

/** 生成请求 ID 的默认实现 */
export function newRequestId(): string {
  return randomUUID();
}

/** 设备命令名（受支持集合） */
export const SUPPORTED_COMMANDS = [
  'device.list',
  'device.get',
  'device.connect',
  'device.disconnect',
  'device.reboot',
  'device.sync',
] as const;

export type DeviceCommandName = (typeof SUPPORTED_COMMANDS)[number];

/** 设备记录 */
export interface DeviceRecord {
  id: string;
  name: string;
  kind: string;
  online: boolean;
  lastSeenAt: number;
  metadata: Record<string, string>;
}

/** 设备命令请求 */
export interface DeviceCommandRequest {
  requestId: string;
  command: DeviceCommandName;
  deviceId?: string;
  payload?: Record<string, unknown>;
}

/** 设备命令结果 */
export interface DeviceCommandResult {
  requestId: string;
  command: DeviceCommandName;
  ok: boolean;
  data?: unknown;
  error?: DeviceError;
  completedAt: number;
}

/** 设备同步请求 */
export interface DeviceSyncRequest {
  requestId: string;
  deviceIds: string[];
  since?: number;
}

/** 设备同步结果 */
export interface DeviceSyncResult {
  requestId: string;
  synced: DeviceRecord[];
  skipped: string[];
  syncedAt: number;
}

/** 错误码 */
export type DeviceErrorCode =
  | 'INVALID_REQUEST'
  | 'UNSUPPORTED_COMMAND'
  | 'DEVICE_NOT_FOUND'
  | 'DUPLICATE_REQUEST'
  | 'INTERNAL_ERROR';

/** 设备错误 */
export interface DeviceError {
  code: DeviceErrorCode;
  message: string;
  details?: unknown;
}

/** IPC 响应包装 */
export interface IpcResponse<T> {
  ok: boolean;
  data?: T;
  error?: DeviceError;
}

/** 数据访问层 */
export interface DeviceRepo {
  list(): Promise<DeviceRecord[]>;
  get(id: string): Promise<DeviceRecord | undefined>;
  save(record: DeviceRecord): Promise<DeviceRecord>;
  markOnline(id: string, online: boolean, at: number): Promise<DeviceRecord | undefined>;
  findSeenSince(since: number): Promise<DeviceRecord[]>;
}

/** 内存实现 */
export class InMemoryDeviceRepo implements DeviceRepo {
  private readonly store = new Map<string, DeviceRecord>();

  constructor(seed: DeviceRecord[] = []) {
    for (const record of seed) {
      this.store.set(record.id, { ...record, metadata: { ...record.metadata } });
    }
  }

  async list(): Promise<DeviceRecord[]> {
    return Array.from(this.store.values()).map((r) => ({ ...r, metadata: { ...r.metadata } }));
  }

  async get(id: string): Promise<DeviceRecord | undefined> {
    const found = this.store.get(id);
    return found ? { ...found, metadata: { ...found.metadata } } : undefined;
  }

  async save(record: DeviceRecord): Promise<DeviceRecord> {
    const copy: DeviceRecord = { ...record, metadata: { ...record.metadata } };
    this.store.set(copy.id, copy);
    return { ...copy, metadata: { ...copy.metadata } };
  }

  async markOnline(id: string, online: boolean, at: number): Promise<DeviceRecord | undefined> {
    const found = this.store.get(id);
    if (!found) {
      return undefined;
    }
    const updated: DeviceRecord = { ...found, online, lastSeenAt: at, metadata: { ...found.metadata } };
    this.store.set(id, updated);
    return { ...updated, metadata: { ...updated.metadata } };
  }

  async findSeenSince(since: number): Promise<DeviceRecord[]> {
    return Array.from(this.store.values())
      .filter((r) => r.lastSeenAt >= since)
      .map((r) => ({ ...r, metadata: { ...r.metadata } }));
  }
}

/** 创建一条设备记录 */
export function createDeviceRecord(input: {
  id: string;
  name: string;
  kind: string;
  online?: boolean;
  lastSeenAt?: number;
  metadata?: Record<string, string>;
}): DeviceRecord {
  return {
    id: input.id,
    name: input.name,
    kind: input.kind,
    online: input.online ?? false,
    lastSeenAt: input.lastSeenAt ?? 0,
    metadata: { ...(input.metadata ?? {}) },
  };
}

/** 校验结果：成功返回请求本身，失败返回 IpcResponse 包装 */
export function validateCommandRequest(
  input: unknown,
): DeviceCommandRequest | IpcResponse<never> {
  if (input == null || typeof input !== 'object') {
    return { ok: false, error: { code: 'INVALID_REQUEST', message: 'request must be an object' } };
  }
  const raw = input as Record<string, unknown>;
  const requestId = raw.requestId;
  if (typeof requestId !== 'string' || requestId.trim().length === 0) {
    return { ok: false, error: { code: 'INVALID_REQUEST', message: 'requestId is required' } };
  }
  const command = raw.command;
  if (typeof command !== 'string') {
    return { ok: false, error: { code: 'INVALID_REQUEST', message: 'command is required' } };
  }
  if (!(SUPPORTED_COMMANDS as readonly string[]).includes(command)) {
    return {
      ok: false,
      error: { code: 'UNSUPPORTED_COMMAND', message: `unsupported command: ${command}` },
    };
  }
  const deviceId = raw.deviceId;
  if (deviceId !== undefined && typeof deviceId !== 'string') {
    return { ok: false, error: { code: 'INVALID_REQUEST', message: 'deviceId must be a string' } };
  }
  const payload = raw.payload;
  if (payload !== undefined && (payload === null || typeof payload !== 'object')) {
    return { ok: false, error: { code: 'INVALID_REQUEST', message: 'payload must be an object' } };
  }
  const result: DeviceCommandRequest = {
    requestId,
    command: command as DeviceCommandName,
  };
  if (typeof deviceId === 'string') {
    result.deviceId = deviceId;
  }
  if (payload !== undefined) {
    result.payload = payload as Record<string, unknown>;
  }
  return result;
}

/** 校验同步请求 */
export function validateSyncRequest(input: unknown): DeviceSyncRequest | IpcResponse<never> {
  if (input == null || typeof input !== 'object') {
    return { ok: false, error: { code: 'INVALID_REQUEST', message: 'request must be an object' } };
  }
  const raw = input as Record<string, unknown>;
  const requestId = raw.requestId;
  if (typeof requestId !== 'string' || requestId.trim().length === 0) {
    return { ok: false, error: { code: 'INVALID_REQUEST', message: 'requestId is required' } };
  }
  const deviceIds = raw.deviceIds;
  if (!Array.isArray(deviceIds) || deviceIds.some((id) => typeof id !== 'string')) {
    return {
      ok: false,
      error: { code: 'INVALID_REQUEST', message: 'deviceIds must be a string array' },
    };
  }
  const since = raw.since;
  if (since !== undefined && (typeof since !== 'number' || !Number.isFinite(since))) {
    return { ok: false, error: { code: 'INVALID_REQUEST', message: 'since must be a number' } };
  }
  const result: DeviceSyncRequest = {
    requestId,
    deviceIds: deviceIds as string[],
  };
  if (typeof since === 'number') {
    result.since = since;
  }
  return result;
}

/** 业务层 */
export class DeviceService {
  constructor(
    private readonly repo: DeviceRepo,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(request: DeviceCommandRequest): Promise<DeviceCommandResult> {
    const completedAt = this.clock.now();
    try {
      switch (request.command) {
        case 'device.list': {
          const devices = await this.repo.list();
          return { requestId: request.requestId, command: request.command, ok: true, data: devices, completedAt };
        }
        case 'device.get': {
          if (!request.deviceId) {
            return this.fail(request, completedAt, 'INVALID_REQUEST', 'deviceId is required');
          }
          const device = await this.repo.get(request.deviceId);
          if (!device) {
            return this.fail(request, completedAt, 'DEVICE_NOT_FOUND', `device not found: ${request.deviceId}`);
          }
          return { requestId: request.requestId, command: request.command, ok: true, data: device, completedAt };
        }
        case 'device.connect':
        case 'device.disconnect': {
          if (!request.deviceId) {
            return this.fail(request, completedAt, 'INVALID_REQUEST', 'deviceId is required');
          }
          const online = request.command === 'device.connect';
          const updated = await this.repo.markOnline(request.deviceId, online, completedAt);
          if (!updated) {
            return this.fail(request, completedAt, 'DEVICE_NOT_FOUND', `device not found: ${request.deviceId}`);
          }
          return { requestId: request.requestId, command: request.command, ok: true, data: updated, completedAt };
        }
        case 'device.reboot': {
          if (!request.deviceId) {
            return this.fail(request, completedAt, 'INVALID_REQUEST', 'deviceId is required');
          }
          const device = await this.repo.get(request.deviceId);
          if (!device) {
            return this.fail(request, completedAt, 'DEVICE_NOT_FOUND', `device not found: ${request.deviceId}`);
          }
          const updated = await this.repo.markOnline(request.deviceId, false, completedAt);
          return {
            requestId: request.requestId,
            command: request.command,
            ok: true,
            data: updated ?? device,
            completedAt,
          };
        }
        case 'device.sync': {
          const devices = await this.repo.list();
          return { requestId: request.requestId, command: request.command, ok: true, data: devices, completedAt };
        }
        default: {
          return this.fail(request, completedAt, 'UNSUPPORTED_COMMAND', 'unsupported command');
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'unknown error';
      return this.fail(request, completedAt, 'INTERNAL_ERROR', message);
    }
  }

  async sync(request: DeviceSyncRequest): Promise<DeviceSyncResult> {
    const syncedAt = this.clock.now();
    const synced: DeviceRecord[] = [];
    const skipped: string[] = [];
    for (const id of request.deviceIds) {
      const device = await this.repo.get(id);
      if (!device) {
        skipped.push(id);
        continue;
      }
      if (request.since !== undefined && device.lastSeenAt < request.since) {
        skipped.push(id);
        continue;
      }
      synced.push(device);
    }
    return { requestId: request.requestId, synced, skipped, syncedAt };
  }

  private fail(
    request: DeviceCommandRequest,
    completedAt: number,
    code: DeviceErrorCode,
    message: string,
  ): DeviceCommandResult {
    return {
      requestId: request.requestId,
      command: request.command,
      ok: false,
      error: { code, message },
      completedAt,
    };
  }
}

/** 桥接层选项 */
export interface DeviceBridgeOptions {
  repo?: DeviceRepo;
  clock?: Clock;
  newId?: () => string;
}

/** 桥接层 */
export interface DeviceBridge {
  handleCommand(input: unknown): Promise<IpcResponse<DeviceCommandResult>>;
  handleSync(input: unknown): Promise<IpcResponse<DeviceSyncResult>>;
  listDevices(): Promise<DeviceRecord[]>;
}

/** 创建桥接层 */
export function createDeviceBridge(options: DeviceBridgeOptions = {}): DeviceBridge {
  const repo: DeviceRepo = options.repo ?? new InMemoryDeviceRepo();
  const clock: Clock = options.clock ?? systemClock;
  const newId: () => string = options.newId ?? newRequestId;
  const service = new DeviceService(repo, clock);
  const seen = new Set<string>();

  return {
    async handleCommand(input: unknown): Promise<IpcResponse<DeviceCommandResult>> {
      const validated = validateCommandRequest(input);
      if ((validated as { ok?: unknown }).ok === false) {
        return validated as IpcResponse<DeviceCommandResult>;
      }
      const request = validated as DeviceCommandRequest;
      if (seen.has(request.requestId)) {
        return {
          ok: false,
          error: { code: 'DUPLICATE_REQUEST', message: `duplicate requestId: ${request.requestId}` },
        };
      }
      seen.add(request.requestId);
      const result = await service.execute(request);
      if (!result.ok) {
        return { ok: false, error: result.error, data: result };
      }
      return { ok: true, data: result };
    },

    async handleSync(input: unknown): Promise<IpcResponse<DeviceSyncResult>> {
      const validated = validateSyncRequest(input);
      if ((validated as { ok?: unknown }).ok === false) {
        return validated as IpcResponse<DeviceSyncResult>;
      }
      const request = validated as DeviceSyncRequest;
      if (seen.has(request.requestId)) {
        return {
          ok: false,
          error: { code: 'DUPLICATE_REQUEST', message: `duplicate requestId: ${request.requestId}` },
        };
      }
      seen.add(request.requestId);
      const result = await service.sync(request);
      return { ok: true, data: result };
    },

    async listDevices(): Promise<DeviceRecord[]> {
      return repo.list();
    },
  };
}

/** 供外部生成新 ID（保持导出名兼容） */
export function createRequestId(): string {
  return newRequestId();
}
