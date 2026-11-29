/**
 * T-F8-collab — 协同会话工作区 (framework/collab)
 *
 * 复用原型 src/shared 的会话/工作区模型，提供跨岗位公共工作区的
 * 纯逻辑实现：会话生命周期、参与者管理、工作区共享、幂等提交。
 *
 * 分层：
 *  - handler: 入参校验 + 编排 + 错误码
 *  - service: 业务规则（会话/参与者/工作区）
 *  - repo:    内存数据访问（可替换为真实后端）
 */

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const CollabErrorCode = {
  INVALID_ARGUMENT: 'COLLAB_INVALID_ARGUMENT',
  SESSION_NOT_FOUND: 'COLLAB_SESSION_NOT_FOUND',
  SESSION_CLOSED: 'COLLAB_SESSION_CLOSED',
  PARTICIPANT_NOT_FOUND: 'COLLAB_PARTICIPANT_NOT_FOUND',
  PARTICIPANT_EXISTS: 'COLLAB_PARTICIPANT_EXISTS',
  WORKSPACE_NOT_FOUND: 'COLLAB_WORKSPACE_NOT_FOUND',
  DUPLICATE_SUBMISSION: 'COLLAB_DUPLICATE_SUBMISSION',
  CONFLICT: 'COLLAB_CONFLICT',
} as const;

export type CollabErrorCode =
  (typeof CollabErrorCode)[keyof typeof CollabErrorCode];

export class CollabError extends Error {
  readonly code: CollabErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(
    code: CollabErrorCode,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'CollabError';
    this.code = code;
    this.details = details;
  }
}

/* ------------------------------------------------------------------ */
/* 领域模型（对齐原型 src/shared 的会话/工作区语义）                    */
/* ------------------------------------------------------------------ */

export type SessionStatus = 'open' | 'closed';

export type ParticipantRole = 'owner' | 'editor' | 'viewer';

export interface Participant {
  readonly id: string;
  readonly name: string;
  readonly role: ParticipantRole;
  readonly joinedAt: number;
}

export interface WorkspaceEntry {
  readonly key: string;
  readonly value: unknown;
  readonly updatedBy: string;
  readonly updatedAt: number;
  readonly version: number;
}

export interface CollabSession {
  readonly id: string;
  readonly title: string;
  readonly status: SessionStatus;
  readonly createdAt: number;
  readonly participants: ReadonlyArray<Participant>;
  readonly workspace: Readonly<Record<string, WorkspaceEntry>>;
}

/* ------------------------------------------------------------------ */
/* 输入类型                                                            */
/* ------------------------------------------------------------------ */

export interface CreateSessionInput {
  readonly id: string;
  readonly title: string;
  readonly ownerId: string;
  readonly ownerName: string;
  readonly now?: number;
}

export interface JoinSessionInput {
  readonly sessionId: string;
  readonly participantId: string;
  readonly participantName: string;
  readonly role?: ParticipantRole;
  readonly now?: number;
}

export interface LeaveSessionInput {
  readonly sessionId: string;
  readonly participantId: string;
}

export interface CloseSessionInput {
  readonly sessionId: string;
  readonly actorId: string;
}

export interface PutWorkspaceInput {
  readonly sessionId: string;
  readonly actorId: string;
  readonly key: string;
  readonly value: unknown;
  /** 幂等键：同一 requestId 重复提交返回首次结果 */
  readonly requestId: string;
  /** 乐观并发：期望的当前版本，0 表示新建 */
  readonly expectedVersion?: number;
  readonly now?: number;
}

export interface GetWorkspaceInput {
  readonly sessionId: string;
  readonly key?: string;
}

export interface GetSessionInput {
  readonly sessionId: string;
}

/* ------------------------------------------------------------------ */
/* 校验工具                                                            */
/* ------------------------------------------------------------------ */

function assertNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new CollabError(
      CollabErrorCode.INVALID_ARGUMENT,
      `字段 ${field} 必须为非空字符串`,
      { field },
    );
  }
  return value;
}

function assertObject(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new CollabError(
      CollabErrorCode.INVALID_ARGUMENT,
      `字段 ${field} 必须为对象`,
      { field },
    );
  }
  return value as Record<string, unknown>;
}

function assertRole(value: unknown): ParticipantRole {
  if (value === undefined) return 'editor';
  if (value === 'owner' || value === 'editor' || value === 'viewer') {
    return value;
  }
  throw new CollabError(
    CollabErrorCode.INVALID_ARGUMENT,
    '字段 role 必须为 owner|editor|viewer',
    { field: 'role' },
  );
}

function assertVersion(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new CollabError(
      CollabErrorCode.INVALID_ARGUMENT,
      '字段 expectedVersion 必须为非负整数',
      { field: 'expectedVersion' },
    );
  }
  return value;
}

function assertNow(value: unknown): number {
  if (value === undefined) return Date.now();
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new CollabError(
      CollabErrorCode.INVALID_ARGUMENT,
      '字段 now 必须为有限数字',
      { field: 'now' },
    );
  }
  return value;
}

/* ------------------------------------------------------------------ */
/* repo：内存数据访问                                                  */
/* ------------------------------------------------------------------ */

interface SessionRecord {
  id: string;
  title: string;
  status: SessionStatus;
  createdAt: number;
  participants: Map<string, Participant>;
  workspace: Map<string, WorkspaceEntry>;
  /** requestId -> 首次提交结果（幂等） */
  submissions: Map<string, WorkspaceEntry>;
}

export class InMemoryCollabRepo {
  private readonly sessions = new Map<string, SessionRecord>();

  getSession(id: string): SessionRecord | undefined {
    return this.sessions.get(id);
  }

  saveSession(record: SessionRecord): void {
    this.sessions.set(record.id, record);
  }

  hasSession(id: string): boolean {
    return this.sessions.has(id);
  }

  listSessions(): ReadonlyArray<SessionRecord> {
    return Array.from(this.sessions.values());
  }
}

/* ------------------------------------------------------------------ */
/* service：业务规则                                                   */
/* ------------------------------------------------------------------ */

export class CollabService {
  constructor(private readonly repo: InMemoryCollabRepo) {}

  createSession(input: CreateSessionInput): CollabSession {
    const id = assertNonEmptyString(input.id, 'id');
    const title = assertNonEmptyString(input.title, 'title');
    const ownerId = assertNonEmptyString(input.ownerId, 'ownerId');
    const ownerName = assertNonEmptyString(input.ownerName, 'ownerName');
    const now = assertNow(input.now);

    if (this.repo.hasSession(id)) {
      throw new CollabError(
        CollabErrorCode.CONFLICT,
        `会话 ${id} 已存在`,
        { sessionId: id },
      );
    }

    const owner: Participant = {
      id: ownerId,
      name: ownerName,
      role: 'owner',
      joinedAt: now,
    };

    const record: SessionRecord = {
      id,
      title,
      status: 'open',
      createdAt: now,
      participants: new Map([[owner.id, owner]]),
      workspace: new Map(),
      submissions: new Map(),
    };
    this.repo.saveSession(record);
    return toSessionView(record);
  }

  getSession(input: GetSessionInput): CollabSession {
    const sessionId = assertNonEmptyString(input.sessionId, 'sessionId');
    return toSessionView(this.requireSession(sessionId));
  }

  joinSession(input: JoinSessionInput): CollabSession {
    const sessionId = assertNonEmptyString(input.sessionId, 'sessionId');
    const participantId = assertNonEmptyString(
      input.participantId,
      'participantId',
    );
    const participantName = assertNonEmptyString(
      input.participantName,
      'participantName',
    );
    const role = assertRole(input.role);
    const now = assertNow(input.now);

    const record = this.requireSession(sessionId);
    this.requireOpen(record);

    if (record.participants.has(participantId)) {
      throw new CollabError(
        CollabErrorCode.PARTICIPANT_EXISTS,
        `参与者 ${participantId} 已在会话中`,
        { sessionId, participantId },
      );
    }

    record.participants.set(participantId, {
      id: participantId,
      name: participantName,
      role,
      joinedAt: now,
    });
    this.repo.saveSession(record);
    return toSessionView(record);
  }

  leaveSession(input: LeaveSessionInput): CollabSession {
    const sessionId = assertNonEmptyString(input.sessionId, 'sessionId');
    const participantId = assertNonEmptyString(
      input.participantId,
      'participantId',
    );

    const record = this.requireSession(sessionId);
    const participant = record.participants.get(participantId);
    if (!participant) {
      throw new CollabError(
        CollabErrorCode.PARTICIPANT_NOT_FOUND,
        `参与者 ${participantId} 不在会话中`,
        { sessionId, participantId },
      );
    }
    if (participant.role === 'owner') {
      throw new CollabError(
        CollabErrorCode.CONFLICT,
        '会话所有者不能离开会话，请先关闭会话',
        { sessionId, participantId },
      );
    }
    record.participants.delete(participantId);
    this.repo.saveSession(record);
    return toSessionView(record);
  }

  closeSession(input: CloseSessionInput): CollabSession {
    const sessionId = assertNonEmptyString(input.sessionId, 'sessionId');
    const actorId = assertNonEmptyString(input.actorId, 'actorId');

    const record = this.requireSession(sessionId);
    const actor = record.participants.get(actorId);
    if (!actor) {
      throw new CollabError(
        CollabErrorCode.PARTICIPANT_NOT_FOUND,
        `参与者 ${actorId} 不在会话中`,
        { sessionId, actorId },
      );
    }
    if (actor.role !== 'owner') {
      throw new CollabError(
        CollabErrorCode.CONFLICT,
        '仅会话所有者可关闭会话',
        { sessionId, actorId },
      );
    }
    record.status = 'closed';
    this.repo.saveSession(record);
    return toSessionView(record);
  }

  putWorkspace(input: PutWorkspaceInput): WorkspaceEntry {
    const sessionId = assertNonEmptyString(input.sessionId, 'sessionId');
    const actorId = assertNonEmptyString(input.actorId, 'actorId');
    const key = assertNonEmptyString(input.key, 'key');
    const requestId = assertNonEmptyString(input.requestId, 'requestId');
    const expectedVersion = assertVersion(input.expectedVersion);
    const now = assertNow(input.now);
    assertObject({ value: input.value }, 'value');

    const record = this.requireSession(sessionId);
    this.requireOpen(record);

    const actor = record.participants.get(actorId);
    if (!actor) {
      throw new CollabError(
        CollabErrorCode.PARTICIPANT_NOT_FOUND,
        `参与者 ${actorId} 不在会话中`,
        { sessionId, actorId },
      );
    }
    if (actor.role === 'viewer') {
      throw new CollabError(
        CollabErrorCode.CONFLICT,
        '只读参与者不能写入工作区',
        { sessionId, actorId },
      );
    }

    // 幂等：同一 requestId 重复提交返回首次结果
    const prior = record.submissions.get(requestId);
    if (prior) {
      if (prior.key !== key) {
        throw new CollabError(
          CollabErrorCode.DUPLICATE_SUBMISSION,
          `requestId ${requestId} 已用于其他 key`,
          { sessionId, requestId, key },
        );
      }
      return prior;
    }

    const current = record.workspace.get(key);
    const currentVersion = current ? current.version : 0;
    if (expectedVersion !== undefined && expectedVersion !== currentVersion) {
      throw new CollabError(
        CollabErrorCode.CONFLICT,
        `版本冲突：期望 ${expectedVersion}，实际 ${currentVersion}`,
        { sessionId, key, expectedVersion, actualVersion: currentVersion },
      );
    }

    const entry: WorkspaceEntry = {
      key,
      value: input.value,
      updatedBy: actorId,
      updatedAt: now,
      version: currentVersion + 1,
    };
    record.workspace.set(key, entry);
    record.submissions.set(requestId, entry);
    this.repo.saveSession(record);
    return entry;
  }

  getWorkspace(
    input: GetWorkspaceInput,
  ): WorkspaceEntry | Readonly<Record<string, WorkspaceEntry>> {
    const sessionId = assertNonEmptyString(input.sessionId, 'sessionId');
    const record = this.requireSession(sessionId);

    if (input.key !== undefined) {
      const key = assertNonEmptyString(input.key, 'key');
      const entry = record.workspace.get(key);
      if (!entry) {
        throw new CollabError(
          CollabErrorCode.WORKSPACE_NOT_FOUND,
          `工作区条目 ${key} 不存在`,
          { sessionId, key },
        );
      }
      return entry;
    }

    const out: Record<string, WorkspaceEntry> = {};
    for (const [k, v] of record.workspace) {
      out[k] = v;
    }
    return out;
  }

  private requireSession(sessionId: string): SessionRecord {
    const record = this.repo.getSession(sessionId);
    if (!record) {
      throw new CollabError(
        CollabErrorCode.SESSION_NOT_FOUND,
        `会话 ${sessionId} 不存在`,
        { sessionId },
      );
    }
    return record;
  }

  private requireOpen(record: SessionRecord): void {
    if (record.status !== 'open') {
      throw new CollabError(
        CollabErrorCode.SESSION_CLOSED,
        `会话 ${record.id} 已关闭`,
        { sessionId: record.id },
      );
    }
  }
}

/* ------------------------------------------------------------------ */
/* handler：入参校验 + 编排 + 错误码                                   */
/* ------------------------------------------------------------------ */

export type CollabResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly code: CollabErrorCode; readonly message: string };

function toResult<T>(fn: () => T): CollabResult<T> {
  try {
    return { ok: true, data: fn() };
  } catch (err) {
    if (err instanceof CollabError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return {
      ok: false,
      code: CollabErrorCode.INVALID_ARGUMENT,
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

export class CollabHandler {
  private readonly service: CollabService;

  constructor(repo: InMemoryCollabRepo = new InMemoryCollabRepo()) {
    this.service = new CollabService(repo);
  }

  createSession(input: unknown): CollabResult<CollabSession> {
    return toResult(() => {
      const raw = assertObject(input, 'input');
      return this.service.createSession({
        id: assertNonEmptyString(raw.id, 'id'),
        title: assertNonEmptyString(raw.title, 'title'),
        ownerId: assertNonEmptyString(raw.ownerId, 'ownerId'),
        ownerName: assertNonEmptyString(raw.ownerName, 'ownerName'),
        now: raw.now as number | undefined,
      });
    });
  }

  getSession(input: unknown): CollabResult<CollabSession> {
    return toResult(() => {
      const raw = assertObject(input, 'input');
      return this.service.getSession({
        sessionId: assertNonEmptyString(raw.sessionId, 'sessionId'),
      });
    });
  }

  joinSession(input: unknown): CollabResult<CollabSession> {
    return toResult(() => {
      const raw = assertObject(input, 'input');
      return this.service.joinSession({
        sessionId: assertNonEmptyString(raw.sessionId, 'sessionId'),
        participantId: assertNonEmptyString(raw.participantId, 'participantId'),
        participantName: assertNonEmptyString(
          raw.participantName,
          'participantName',
        ),
        role: assertRole(raw.role),
        now: raw.now as number | undefined,
      });
    });
  }

  leaveSession(input: unknown): CollabResult<CollabSession> {
    return toResult(() => {
      const raw = assertObject(input, 'input');
      return this.service.leaveSession({
        sessionId: assertNonEmptyString(raw.sessionId, 'sessionId'),
        participantId: assertNonEmptyString(raw.participantId, 'participantId'),
      });
    });
  }

  closeSession(input: unknown): CollabResult<CollabSession> {
    return toResult(() => {
      const raw = assertObject(input, 'input');
      return this.service.closeSession({
        sessionId: assertNonEmptyString(raw.sessionId, 'sessionId'),
        actorId: assertNonEmptyString(raw.actorId, 'actorId'),
      });
    });
  }

  putWorkspace(input: unknown): CollabResult<WorkspaceEntry> {
    return toResult(() => {
      const raw = assertObject(input, 'input');
      return this.service.putWorkspace({
        sessionId: assertNonEmptyString(raw.sessionId, 'sessionId'),
        actorId: assertNonEmptyString(raw.actorId, 'actorId'),
        key: assertNonEmptyString(raw.key, 'key'),
        value: raw.value,
        requestId: assertNonEmptyString(raw.requestId, 'requestId'),
        expectedVersion: assertVersion(raw.expectedVersion),
        now: raw.now as number | undefined,
      });
    });
  }

  getWorkspace(
    input: unknown,
  ): CollabResult<WorkspaceEntry | Readonly<Record<string, WorkspaceEntry>>> {
    return toResult(() => {
      const raw = assertObject(input, 'input');
      return this.service.getWorkspace({
        sessionId: assertNonEmptyString(raw.sessionId, 'sessionId'),
        key: raw.key as string | undefined,
      });
    });
  }
}

/* ------------------------------------------------------------------ */
/* 视图转换                                                            */
/* ------------------------------------------------------------------ */

function toSessionView(record: SessionRecord): CollabSession {
  const participants: Participant[] = Array.from(record.participants.values());
  const workspace: Record<string, WorkspaceEntry> = {};
  for (const [k, v] of record.workspace) {
    workspace[k] = v;
  }
  return {
    id: record.id,
    title: record.title,
    status: record.status,
    createdAt: record.createdAt,
    participants,
    workspace,
  };
}

/* ------------------------------------------------------------------ */
/* 默认导出：便捷单例工厂                                              */
/* ------------------------------------------------------------------ */

export function createCollabHandler(
  repo: InMemoryCollabRepo = new InMemoryCollabRepo(),
): CollabHandler {
  return new CollabHandler(repo);
}

export default CollabHandler;
