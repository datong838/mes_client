import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export type NotifyLevel = 'info' | 'mention' | 'urgent';

export interface NotifyMessage {
  id: string;
  groupId: string;
  senderId: string;
  text: string;
  level?: NotifyLevel;
  createdAt?: number;
}

export interface DndConfig {
  enabled: boolean;
  startHour: number;
  endHour: number;
  timezoneOffsetMinutes: number;
  allowLevels: NotifyLevel[];
}

export interface NotifyDecision {
  notify: boolean;
  reason: 'delivered' | 'dnd-suppressed' | 'duplicate' | 'invalid';
  level: NotifyLevel;
}

export type NotifyErrorCode =
  | 'INVALID_MESSAGE'
  | 'INVALID_CONFIG'
  | 'DUPLICATE_MESSAGE';

export class NotifyError extends Error {
  readonly code: NotifyErrorCode;
  constructor(code: NotifyErrorCode, message: string) {
    super(message);
    this.name = 'NotifyError';
    this.code = code;
  }
}

const LEVELS: readonly NotifyLevel[] = ['info', 'mention', 'urgent'];

function isNotifyLevel(value: unknown): value is NotifyLevel {
  return typeof value === 'string' && (LEVELS as readonly string[]).includes(value);
}

function isFiniteInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && Number.isFinite(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * 校验并规范化免打扰配置。
 */
export function validateDndConfig(raw: unknown): DndConfig {
  if (typeof raw !== 'object' || raw === null) {
    throw new NotifyError('INVALID_CONFIG', 'dnd config must be an object');
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.enabled !== 'boolean') {
    throw new NotifyError('INVALID_CONFIG', 'enabled must be boolean');
  }
  if (!isFiniteInt(obj.startHour) || obj.startHour < 0 || obj.startHour > 23) {
    throw new NotifyError('INVALID_CONFIG', 'startHour must be integer in [0,23]');
  }
  if (!isFiniteInt(obj.endHour) || obj.endHour < 0 || obj.endHour > 23) {
    throw new NotifyError('INVALID_CONFIG', 'endHour must be integer in [0,23]');
  }
  if (!isFiniteInt(obj.timezoneOffsetMinutes) || Math.abs(obj.timezoneOffsetMinutes) > 14 * 60) {
    throw new NotifyError('INVALID_CONFIG', 'timezoneOffsetMinutes out of range');
  }
  if (!Array.isArray(obj.allowLevels)) {
    throw new NotifyError('INVALID_CONFIG', 'allowLevels must be an array');
  }
  const allowLevels: NotifyLevel[] = [];
  for (const lvl of obj.allowLevels) {
    if (!isNotifyLevel(lvl)) {
      throw new NotifyError('INVALID_CONFIG', `invalid allowLevels entry: ${String(lvl)}`);
    }
    if (!allowLevels.includes(lvl)) {
      allowLevels.push(lvl);
    }
  }
  return {
    enabled: obj.enabled,
    startHour: obj.startHour,
    endHour: obj.endHour,
    timezoneOffsetMinutes: obj.timezoneOffsetMinutes,
    allowLevels,
  };
}

/**
 * 校验通知消息入参。
 */
export function validateNotifyMessage(raw: unknown): NotifyMessage {
  if (typeof raw !== 'object' || raw === null) {
    throw new NotifyError('INVALID_MESSAGE', 'message must be an object');
  }
  const obj = raw as Record<string, unknown>;
  if (!isNonEmptyString(obj.id)) {
    throw new NotifyError('INVALID_MESSAGE', 'id must be non-empty string');
  }
  if (!isNonEmptyString(obj.groupId)) {
    throw new NotifyError('INVALID_MESSAGE', 'groupId must be non-empty string');
  }
  if (!isNonEmptyString(obj.senderId)) {
    throw new NotifyError('INVALID_MESSAGE', 'senderId must be non-empty string');
  }
  if (typeof obj.text !== 'string') {
    throw new NotifyError('INVALID_MESSAGE', 'text must be string');
  }
  let level: NotifyLevel = 'info';
  if (obj.level !== undefined) {
    if (!isNotifyLevel(obj.level)) {
      throw new NotifyError('INVALID_MESSAGE', 'level must be info|mention|urgent');
    }
    level = obj.level;
  }
  let createdAt: number | undefined;
  if (obj.createdAt !== undefined) {
    if (!isFiniteInt(obj.createdAt) || obj.createdAt < 0) {
      throw new NotifyError('INVALID_MESSAGE', 'createdAt must be non-negative integer');
    }
    createdAt = obj.createdAt;
  }
  return {
    id: obj.id,
    groupId: obj.groupId,
    senderId: obj.senderId,
    text: obj.text,
    level,
    createdAt,
  };
}

/**
 * 判断给定时间是否落在免打扰时段内（支持跨午夜）。
 */
export function isWithinDndWindow(config: DndConfig, nowMs: number): boolean {
  if (!config.enabled) {
    return false;
  }
  const localMs = nowMs + config.timezoneOffsetMinutes * 60_000;
  const hour = Math.floor((localMs % 86_400_000) / 3_600_000);
  const { startHour, endHour } = config;
  if (startHour === endHour) {
    return false;
  }
  if (startHour < endHour) {
    return hour >= startHour && hour < endHour;
  }
  return hour >= startHour || hour < endHour;
}

/**
 * 通知调度服务：负责幂等去重与免打扰判定。
 */
export class NotifyService {
  private readonly seen = new Set<string>();
  private config: DndConfig;

  constructor(config: DndConfig) {
    this.config = validateDndConfig(config);
  }

  updateConfig(raw: unknown): DndConfig {
    this.config = validateDndConfig(raw);
    return this.config;
  }

  getConfig(): DndConfig {
    return { ...this.config, allowLevels: [...this.config.allowLevels] };
  }

  /**
   * 处理一条通知消息，返回是否投递。
   * 重复 id 视为幂等重复提交，返回 duplicate 决策。
   */
  dispatch(raw: unknown, nowMs: number = Date.now()): NotifyDecision {
    const message = validateNotifyMessage(raw);
    const level = message.level ?? 'info';
    if (this.seen.has(message.id)) {
      return { notify: false, reason: 'duplicate', level };
    }
    this.seen.add(message.id);
    if (isWithinDndWindow(this.config, nowMs) && !this.config.allowLevels.includes(level)) {
      return { notify: false, reason: 'dnd-suppressed', level };
    }
    return { notify: true, reason: 'delivered', level };
  }

  hasSeen(id: string): boolean {
    return this.seen.has(id);
  }
}

/**
 * 从磁盘加载 dnd.json 配置。
 */
export function loadDndConfig(path?: string): DndConfig {
  const here = dirname(fileURLToPath(import.meta.url));
  const target = path ?? join(here, 'dnd.json');
  const raw = JSON.parse(readFileSync(target, 'utf8')) as unknown;
  return validateDndConfig(raw);
}
