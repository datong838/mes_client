/**
 * F.dict-state — 数据字典 / 持久状态 / 工具（framework 域，TNET 模块）
 *
 * 设计要点：
 * - 纯 TypeScript、无外部依赖，可在 renderer 与 node 测试环境复用。
 * - 分层：DictStateStore（service + repo 合并，内存持久化适配器可替换）
 *           + 输入校验 + 明确错误码。
 * - 幂等：同一 key 的重复写入（相同值）返回 { idempotent: true }，不重复落库。
 */

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const DictStateErrorCode = {
  INVALID_ARGUMENT: 'INVALID_ARGUMENT',
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',
  STORAGE_FAILURE: 'STORAGE_FAILURE',
} as const;

export type DictStateErrorCode =
  (typeof DictStateErrorCode)[keyof typeof DictStateErrorCode];

export class DictStateError extends Error {
  public readonly code: DictStateErrorCode;
  public readonly details?: unknown;

  constructor(code: DictStateErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'DictStateError';
    this.code = code;
    this.details = details;
  }
}

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export type DictValue = string | number | boolean | null;

export interface DictEntry {
  /** 字典分组，例如 'status' / 'unit' */
  readonly group: string;
  /** 字典键 */
  readonly key: string;
  /** 字典值 */
  readonly value: DictValue;
  /** 展示标签 */
  readonly label: string;
  /** 排序权重，越小越靠前 */
  readonly order: number;
  /** 是否启用 */
  readonly enabled: boolean;
  /** 更新时间戳（ms） */
  readonly updatedAt: number;
}

export interface PersistedStateRecord {
  readonly key: string;
  readonly value: unknown;
  readonly updatedAt: number;
}

export interface WriteResult {
  readonly entry: DictEntry;
  /** true 表示本次写入与既有数据完全一致，未产生变更（幂等命中） */
  readonly idempotent: boolean;
}

export interface StateWriteResult {
  readonly record: PersistedStateRecord;
  readonly idempotent: boolean;
}

/** 持久化适配器（repo 层抽象），默认提供内存实现 */
export interface DictStatePersistence {
  loadDictEntries(): DictEntry[];
  saveDictEntries(entries: DictEntry[]): void;
  loadStateRecords(): PersistedStateRecord[];
  saveStateRecords(records: PersistedStateRecord[]): void;
}

/* ------------------------------------------------------------------ */
/* 默认内存持久化                                                      */
/* ------------------------------------------------------------------ */

export class InMemoryDictStatePersistence implements DictStatePersistence {
  private dictEntries: DictEntry[] = [];
  private stateRecords: PersistedStateRecord[] = [];

  loadDictEntries(): DictEntry[] {
    return this.dictEntries.map((e) => ({ ...e }));
  }

  saveDictEntries(entries: DictEntry[]): void {
    this.dictEntries = entries.map((e) => ({ ...e }));
  }

  loadStateRecords(): PersistedStateRecord[] {
    return this.stateRecords.map((r) => ({ ...r }));
  }

  saveStateRecords(records: PersistedStateRecord[]): void {
    this.stateRecords = records.map((r) => ({ ...r }));
  }
}

/* ------------------------------------------------------------------ */
/* 输入校验工具                                                        */
/* ------------------------------------------------------------------ */

function assertNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new DictStateError(
      DictStateErrorCode.INVALID_ARGUMENT,
      `字段 ${field} 必须为非空字符串`,
      { field, value },
    );
  }
  return value;
}

function assertDictValue(value: unknown, field: string): DictValue {
  const t = typeof value;
  if (value === null || t === 'string' || t === 'number' || t === 'boolean') {
    if (t === 'number' && !Number.isFinite(value as number)) {
      throw new DictStateError(
        DictStateErrorCode.INVALID_ARGUMENT,
        `字段 ${field} 必须为有限数字`,
        { field, value },
      );
    }
    return value as DictValue;
  }
  throw new DictStateError(
    DictStateErrorCode.INVALID_ARGUMENT,
    `字段 ${field} 必须为 string | number | boolean | null`,
    { field, value },
  );
}

function assertOrder(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new DictStateError(
      DictStateErrorCode.INVALID_ARGUMENT,
      '字段 order 必须为有限数字',
      { value },
    );
  }
  return value;
}

function assertBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') {
    throw new DictStateError(
      DictStateErrorCode.INVALID_ARGUMENT,
      `字段 ${field} 必须为布尔值`,
      { field, value },
    );
  }
  return value;
}

function dictIdentity(group: string, key: string): string {
  return `${group}\u0000${key}`;
}

function isSameDictEntry(a: DictEntry, b: DictEntry): boolean {
  return (
    a.group === b.group &&
    a.key === b.key &&
    a.value === b.value &&
    a.label === b.label &&
    a.order === b.order &&
    a.enabled === b.enabled
  );
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (a === null || b === null) return false;
  if (typeof a !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) return false;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  const ao = a as Record<string, unknown>;
  const bo = b as Record<string, unknown>;
  const ak = Object.keys(ao);
  const bk = Object.keys(bo);
  if (ak.length !== bk.length) return false;
  for (const k of ak) {
    if (!Object.prototype.hasOwnProperty.call(bo, k)) return false;
    if (!deepEqual(ao[k], bo[k])) return false;
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* 输入 DTO                                                            */
/* ------------------------------------------------------------------ */

export interface UpsertDictEntryInput {
  group: string;
  key: string;
  value: DictValue;
  label: string;
  order?: number;
  enabled?: boolean;
}

export interface SetStateInput {
  key: string;
  value: unknown;
}

/* ------------------------------------------------------------------ */
/* 核心 Store（service + repo 合并）                                   */
/* ------------------------------------------------------------------ */

export interface DictStateStoreOptions {
  persistence?: DictStatePersistence;
  /** 时钟注入，便于测试 */
  now?: () => number;
}

export class DictStateStore {
  private readonly persistence: DictStatePersistence;
  private readonly now: () => number;
  private dictEntries: DictEntry[];
  private stateRecords: PersistedStateRecord[];

  constructor(options: DictStateStoreOptions = {}) {
    this.persistence = options.persistence ?? new InMemoryDictStatePersistence();
    this.now = options.now ?? (() => Date.now());
    this.dictEntries = this.persistence.loadDictEntries();
    this.stateRecords = this.persistence.loadStateRecords();
  }

  /* ------------------------- 字典：写 ------------------------- */

  upsertDictEntry(input: UpsertDictEntryInput): WriteResult {
    if (input === null || typeof input !== 'object') {
      throw new DictStateError(
        DictStateErrorCode.INVALID_ARGUMENT,
        '入参必须为对象',
        { input },
      );
    }
    const group = assertNonEmptyString(input.group, 'group');
    const key = assertNonEmptyString(input.key, 'key');
    const value = assertDictValue(input.value, 'value');
    const label = assertNonEmptyString(input.label, 'label');
    const order = input.order === undefined ? 0 : assertOrder(input.order);
    const enabled =
      input.enabled === undefined ? true : assertBoolean(input.enabled, 'enabled');

    const identity = dictIdentity(group, key);
    const index = this.dictEntries.findIndex(
      (e) => dictIdentity(e.group, e.key) === identity,
    );

    const candidate: DictEntry = {
      group,
      key,
      value,
      label,
      order,
      enabled,
      updatedAt: this.now(),
    };

    if (index >= 0) {
      const existing = this.dictEntries[index] as DictEntry;
      if (isSameDictEntry(existing, candidate)) {
        return { entry: { ...existing }, idempotent: true };
      }
      const next: DictEntry = { ...candidate };
      const updated = this.dictEntries.slice();
      updated[index] = next;
      this.commitDictEntries(updated);
      return { entry: { ...next }, idempotent: false };
    }

    const created: DictEntry = { ...candidate };
    this.commitDictEntries([...this.dictEntries, created]);
    return { entry: { ...created }, idempotent: false };
  }

  /* ------------------------- 字典：读 ------------------------- */

  getDictEntry(group: string, key: string): DictEntry {
    const g = assertNonEmptyString(group, 'group');
    const k = assertNonEmptyString(key, 'key');
    const identity = dictIdentity(g, k);
    const found = this.dictEntries.find(
      (e) => dictIdentity(e.group, e.key) === identity,
    );
    if (!found) {
      throw new DictStateError(
        DictStateErrorCode.NOT_FOUND,
        `字典项不存在: ${g}/${k}`,
        { group: g, key: k },
      );
    }
    return { ...found };
  }

  listDictEntries(group?: string): DictEntry[] {
    let list = this.dictEntries;
    if (group !== undefined) {
      const g = assertNonEmptyString(group, 'group');
      list = list.filter((e) => e.group === g);
    }
    return list
      .slice()
      .sort((a, b) => {
        if (a.group !== b.group) return a.group < b.group ? -1 : 1;
        if (a.order !== b.order) return a.order - b.order;
        return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
      })
      .map((e) => ({ ...e }));
  }

  removeDictEntry(group: string, key: string): boolean {
    const g = assertNonEmptyString(group, 'group');
    const k = assertNonEmptyString(key, 'key');
    const identity = dictIdentity(g, k);
    const next = this.dictEntries.filter(
      (e) => dictIdentity(e.group, e.key) !== identity,
    );
    if (next.length === this.dictEntries.length) {
      return false;
    }
    this.commitDictEntries(next);
    return true;
  }

  /* ------------------------- 持久状态 ------------------------- */

  setState(input: SetStateInput): StateWriteResult {
    if (input === null || typeof input !== 'object') {
      throw new DictStateError(
        DictStateErrorCode.INVALID_ARGUMENT,
        '入参必须为对象',
        { input },
      );
    }
    const key = assertNonEmptyString(input.key, 'key');
    if (input.value === undefined) {
      throw new DictStateError(
        DictStateErrorCode.INVALID_ARGUMENT,
        '字段 value 不能为 undefined',
        { key },
      );
    }

    const index = this.stateRecords.findIndex((r) => r.key === key);
    if (index >= 0) {
      const existing = this.stateRecords[index] as PersistedStateRecord;
      if (deepEqual(existing.value, input.value)) {
        return { record: { ...existing }, idempotent: true };
      }
      const next: PersistedStateRecord = {
        key,
        value: input.value,
        updatedAt: this.now(),
      };
      const updated = this.stateRecords.slice();
      updated[index] = next;
      this.commitStateRecords(updated);
      return { record: { ...next }, idempotent: false };
    }

    const created: PersistedStateRecord = {
      key,
      value: input.value,
      updatedAt: this.now(),
    };
    this.commitStateRecords([...this.stateRecords, created]);
    return { record: { ...created }, idempotent: false };
  }

  getState<T = unknown>(key: string): T | undefined {
    const k = assertNonEmptyString(key, 'key');
    const found = this.stateRecords.find((r) => r.key === k);
    return found ? (found.value as T) : undefined;
  }

  requireState<T = unknown>(key: string): T {
    const k = assertNonEmptyString(key, 'key');
    const found = this.stateRecords.find((r) => r.key === k);
    if (!found) {
      throw new DictStateError(
        DictStateErrorCode.NOT_FOUND,
        `持久状态不存在: ${k}`,
        { key: k },
      );
    }
    return found.value as T;
  }

  listStateKeys(): string[] {
    return this.stateRecords.map((r) => r.key).sort();
  }

  removeState(key: string): boolean {
    const k = assertNonEmptyString(key, 'key');
    const next = this.stateRecords.filter((r) => r.key !== k);
    if (next.length === this.stateRecords.length) {
      return false;
    }
    this.commitStateRecords(next);
    return true;
  }

  /* ------------------------- 内部提交 ------------------------- */

  private commitDictEntries(entries: DictEntry[]): void {
    try {
      this.persistence.saveDictEntries(entries);
    } catch (err) {
      throw new DictStateError(
        DictStateErrorCode.STORAGE_FAILURE,
        '字典持久化失败',
        err,
      );
    }
    this.dictEntries = entries;
  }

  private commitStateRecords(records: PersistedStateRecord[]): void {
    try {
      this.persistence.saveStateRecords(records);
    } catch (err) {
      throw new DictStateError(
        DictStateErrorCode.STORAGE_FAILURE,
        '状态持久化失败',
        err,
      );
    }
    this.stateRecords = records;
  }
}

/* ------------------------------------------------------------------ */
/* 工具函数                                                            */
/* ------------------------------------------------------------------ */

/** 将字典项列表转为 key -> label 的映射（仅启用项） */
export function toLabelMap(entries: readonly DictEntry[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const entry of entries) {
    if (entry.enabled) {
      map[entry.key] = entry.label;
    }
  }
  return map;
}

/** 按 key 查找启用字典项的 label，未命中返回 fallback */
export function resolveLabel(
  entries: readonly DictEntry[],
  key: string,
  fallback = key,
): string {
  const found = entries.find((e) => e.key === key && e.enabled);
  return found ? found.label : fallback;
}

/** 创建默认 Store 实例 */
export function createDictStateStore(
  options: DictStateStoreOptions = {},
): DictStateStore {
  return new DictStateStore(options);
}
