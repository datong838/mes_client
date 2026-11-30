import { randomUUID } from 'node:crypto';

/** 扫码/称重设备种类 */
export type ScanDeviceKind = 'barcode' | 'qrcode' | 'scale' | 'rfid';

/** 错误码 */
export type ScanErrorCode =
  | 'INVALID_PAYLOAD'
  | 'DEVICE_NOT_FOUND'
  | 'DEVICE_BUSY'
  | 'DUPLICATE_SUBMIT'
  | 'READ_FAILED'
  | 'INTERNAL';

/** 扫码桥错误 */
export class ScanError extends Error {
  readonly code: ScanErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: ScanErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'ScanError';
    this.code = code;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

/** 泛型错误守卫：入参必须泛型化，避免收窄失败 */
export function isScanError<T>(v: T | ScanError): v is ScanError {
  return v instanceof ScanError;
}

/** 一次设备读数 */
export interface ScanReading {
  readonly readingId: string;
  readonly deviceId: string;
  readonly kind: ScanDeviceKind;
  readonly value: string;
  readonly weightGram?: number;
  readonly capturedAt: string;
}

/** 提交载荷 */
export interface ScanSubmitPayload {
  readonly deviceId: string;
  readonly kind: ScanDeviceKind;
  readonly value: string;
  readonly weightGram?: number;
  /** 幂等键：同一 requestId 重复提交返回同一结果 */
  readonly requestId?: string;
}

/** 提交结果 */
export interface ScanSubmitResult {
  readonly accepted: boolean;
  readonly reading: ScanReading;
  readonly duplicate: boolean;
}

/** 状态查询结果 */
export interface ScanStatusResult {
  readonly deviceId: string;
  readonly kind: ScanDeviceKind;
  readonly online: boolean;
  readonly lastReadingAt: string | null;
  readonly totalReadings: number;
}

/** 复位结果 */
export interface ScanResetResult {
  readonly deviceId: string;
  readonly cleared: number;
  readonly resetAt: string;
}

/** 统一结果包装 */
export type ScanResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: ScanError };

/** IPC 通道名 */
export const SCAN_CHANNELS = {
  submit: 'tnet:scan:submit',
  status: 'tnet:scan:status',
  reset: 'tnet:scan:reset',
  list: 'tnet:scan:list',
} as const;

export type ScanChannel = (typeof SCAN_CHANNELS)[keyof typeof SCAN_CHANNELS];

/** IPC handler 签名 */
export type IpcHandler<TPayload = unknown, TResult = unknown> = (
  payload: TPayload,
) => Promise<ScanResult<TResult>>;

/** IPC 注册表 */
export interface IpcRegistry {
  register<TPayload, TResult>(
    channel: ScanChannel,
    handler: IpcHandler<TPayload, TResult>,
  ): void;
  has(channel: ScanChannel): boolean;
  invoke<TPayload, TResult>(channel: ScanChannel, payload: TPayload): Promise<ScanResult<TResult>>;
}

/** 内存注册表实现 */
export function createIpcRegistry(): IpcRegistry {
  const handlers = new Map<string, IpcHandler<unknown, unknown>>();

  return {
    register<TPayload, TResult>(
      channel: ScanChannel,
      handler: IpcHandler<TPayload, TResult>,
    ): void {
      handlers.set(channel, handler as IpcHandler<unknown, unknown>);
    },
    has(channel: ScanChannel): boolean {
      return handlers.has(channel);
    },
    async invoke<TPayload, TResult>(
      channel: ScanChannel,
      payload: TPayload,
    ): Promise<ScanResult<TResult>> {
      const handler = handlers.get(channel);
      if (handler === undefined) {
        return {
          ok: false,
          error: new ScanError('DEVICE_NOT_FOUND', `未注册的通道: ${channel}`),
        };
      }
      return (await handler(payload)) as ScanResult<TResult>;
    },
  };
}

/** 设备状态存储 */
interface DeviceState {
  deviceId: string;
  kind: ScanDeviceKind;
  online: boolean;
  lastReadingAt: string | null;
  totalReadings: number;
  readings: ScanReading[];
}

/** 业务服务 */
export interface ScanService {
  submit(payload: ScanSubmitPayload): Promise<ScanSubmitResult>;
  status(deviceId: string): Promise<ScanStatusResult>;
  reset(deviceId: string): Promise<ScanResetResult>;
  list(): Promise<ScanStatusResult[]>;
}

export interface ScanServiceDeps {
  readonly newId?: () => string;
  readonly now?: () => Date;
}

const DEVICE_KINDS: readonly ScanDeviceKind[] = ['barcode', 'qrcode', 'scale', 'rfid'];

function isDeviceKind(v: unknown): v is ScanDeviceKind {
  return typeof v === 'string' && (DEVICE_KINDS as readonly string[]).includes(v);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function validateSubmitPayload(payload: unknown): ScanSubmitPayload {
  if (payload == null || typeof payload !== 'object') {
    throw new ScanError('INVALID_PAYLOAD', '提交载荷必须是对象');
  }
  const raw = payload as Record<string, unknown>;
  if (!isNonEmptyString(raw['deviceId'])) {
    throw new ScanError('INVALID_PAYLOAD', 'deviceId 必须是非空字符串');
  }
  if (!isDeviceKind(raw['kind'])) {
    throw new ScanError('INVALID_PAYLOAD', 'kind 非法');
  }
  if (!isNonEmptyString(raw['value'])) {
    throw new ScanError('INVALID_PAYLOAD', 'value 必须是非空字符串');
  }
  const weightRaw = raw['weightGram'];
  if (weightRaw !== undefined) {
    if (typeof weightRaw !== 'number' || !Number.isFinite(weightRaw) || weightRaw < 0) {
      throw new ScanError('INVALID_PAYLOAD', 'weightGram 必须是非负有限数字');
    }
  }
  const requestRaw = raw['requestId'];
  if (requestRaw !== undefined && !isNonEmptyString(requestRaw)) {
    throw new ScanError('INVALID_PAYLOAD', 'requestId 必须是非空字符串');
  }

  const result: ScanSubmitPayload = {
    deviceId: raw['deviceId'],
    kind: raw['kind'],
    value: raw['value'],
  };
  if (typeof weightRaw === 'number') {
    return requestRaw === undefined
      ? { ...result, weightGram: weightRaw }
      : { ...result, weightGram: weightRaw, requestId: requestRaw };
  }
  return requestRaw === undefined ? result : { ...result, requestId: requestRaw };
}

function validateDeviceId(deviceId: unknown): string {
  if (!isNonEmptyString(deviceId)) {
    throw new ScanError('INVALID_PAYLOAD', 'deviceId 必须是非空字符串');
  }
  return deviceId;
}

/** 创建业务服务 */
export function createScanService(deps: ScanServiceDeps = {}): ScanService {
  const newId: () => string = deps.newId ?? (() => randomUUID());
  const now: () => Date = deps.now ?? (() => new Date());

  const devices = new Map<string, DeviceState>();
  const idempotency = new Map<string, ScanSubmitResult>();

  function ensureDevice(deviceId: string, kind: ScanDeviceKind): DeviceState {
    const existing = devices.get(deviceId);
    if (existing !== undefined) {
      return existing;
    }
    const created: DeviceState = {
      deviceId,
      kind,
      online: true,
      lastReadingAt: null,
      totalReadings: 0,
      readings: [],
    };
    devices.set(deviceId, created);
    return created;
  }

  return {
    async submit(payload: ScanSubmitPayload): Promise<ScanSubmitResult> {
      const validated = validateSubmitPayload(payload);
      const idemKey = validated.requestId;
      if (idemKey !== undefined) {
        const cached = idempotency.get(idemKey);
        if (cached !== undefined) {
          return { ...cached, duplicate: true };
        }
      }

      const device = ensureDevice(validated.deviceId, validated.kind);
      if (!device.online) {
        throw new ScanError('DEVICE_BUSY', `设备离线: ${validated.deviceId}`);
      }

      const capturedAt = now().toISOString();
      const reading: ScanReading =
        validated.weightGram === undefined
          ? {
              readingId: newId(),
              deviceId: validated.deviceId,
              kind: validated.kind,
              value: validated.value,
              capturedAt,
            }
          : {
              readingId: newId(),
              deviceId: validated.deviceId,
              kind: validated.kind,
              value: validated.value,
              weightGram: validated.weightGram,
              capturedAt,
            };

      device.readings.push(reading);
      device.totalReadings += 1;
      device.lastReadingAt = capturedAt;

      const result: ScanSubmitResult = { accepted: true, reading, duplicate: false };
      if (idemKey !== undefined) {
        idempotency.set(idemKey, result);
      }
      return result;
    },

    async status(deviceId: string): Promise<ScanStatusResult> {
      const id = validateDeviceId(deviceId);
      const device = devices.get(id);
      if (device === undefined) {
        throw new ScanError('DEVICE_NOT_FOUND', `设备不存在: ${id}`);
      }
      return {
        deviceId: device.deviceId,
        kind: device.kind,
        online: device.online,
        lastReadingAt: device.lastReadingAt,
        totalReadings: device.totalReadings,
      };
    },

    async reset(deviceId: string): Promise<ScanResetResult> {
      const id = validateDeviceId(deviceId);
      const device = devices.get(id);
      if (device === undefined) {
        throw new ScanError('DEVICE_NOT_FOUND', `设备不存在: ${id}`);
      }
      const cleared = device.readings.length;
      device.readings = [];
      device.totalReadings = 0;
      device.lastReadingAt = null;
      return { deviceId: id, cleared, resetAt: now().toISOString() };
    },

    async list(): Promise<ScanStatusResult[]> {
      return Array.from(devices.values()).map((device) => ({
        deviceId: device.deviceId,
        kind: device.kind,
        online: device.online,
        lastReadingAt: device.lastReadingAt,
        totalReadings: device.totalReadings,
      }));
    },
  };
}

/** 扫码桥 */
export interface ScanBridge {
  readonly registry: IpcRegistry;
  readonly service: ScanService;
  submit(payload: ScanSubmitPayload): Promise<ScanResult<ScanSubmitResult>>;
  status(deviceId: string): Promise<ScanResult<ScanStatusResult>>;
  reset(deviceId: string): Promise<ScanResult<ScanResetResult>>;
  list(): Promise<ScanResult<ScanStatusResult[]>>;
}

export interface ScanBridgeDeps extends ScanServiceDeps {
  readonly service?: ScanService;
  readonly registry?: IpcRegistry;
}

function toScanError(err: unknown): ScanError {
  if (isScanError(err)) {
    return err;
  }
  const message = err instanceof Error ? err.message : String(err);
  return new ScanError('INTERNAL', message);
}

/** 创建扫码桥并注册 IPC 通道 */
export function createScanBridge(deps: ScanBridgeDeps = {}): ScanBridge {
  const service: ScanService = deps.service ?? createScanService(deps);
  const registry: IpcRegistry = deps.registry ?? createIpcRegistry();

  const submitHandler: IpcHandler<ScanSubmitPayload, ScanSubmitResult> = async (payload) => {
    try {
      const data = await service.submit(payload);
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: toScanError(err) };
    }
  };

  const statusHandler: IpcHandler<{ deviceId: string }, ScanStatusResult> = async (payload) => {
    try {
      const deviceId = validateDeviceId(
        payload != null && typeof payload === 'object'
          ? (payload as Record<string, unknown>)['deviceId']
          : undefined,
      );
      const data = await service.status(deviceId);
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: toScanError(err) };
    }
  };

  const resetHandler: IpcHandler<{ deviceId: string }, ScanResetResult> = async (payload) => {
    try {
      const deviceId = validateDeviceId(
        payload != null && typeof payload === 'object'
          ? (payload as Record<string, unknown>)['deviceId']
          : undefined,
      );
      const data = await service.reset(deviceId);
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: toScanError(err) };
    }
  };

  const listHandler: IpcHandler<undefined, ScanStatusResult[]> = async () => {
    try {
      const data = await service.list();
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: toScanError(err) };
    }
  };

  registry.register(SCAN_CHANNELS.submit, submitHandler);
  registry.register(SCAN_CHANNELS.status, statusHandler);
  registry.register(SCAN_CHANNELS.reset, resetHandler);
  registry.register(SCAN_CHANNELS.list, listHandler);

  return {
    registry,
    service,
    submit: (payload: ScanSubmitPayload) => submitHandler(payload),
    status: (deviceId: string) => statusHandler({ deviceId }),
    reset: (deviceId: string) => resetHandler({ deviceId }),
    list: () => listHandler(undefined),
  };
}
