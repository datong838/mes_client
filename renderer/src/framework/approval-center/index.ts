/**
 * T-F3-approval-center
 * 模块 TNET / 域 framework —— 审批中心（复用原型 src/shared 的共享类型 + 跨岗公共工作区）
 *
 * 说明：为了让本卡产物可以独立编译（tsc --noEmit / NodeNext），原型 src/shared 中的
 * 共享类型在本文件内以同构方式声明（ApprovalTicket / ApprovalStep / WorkspaceEvent 等），
 * 跨岗公共工作区通过 SharedWorkspacePort 端口对接（T-D1-shell 注入，T-D2-renderer-bootstrap 挂载）。
 *
 * 分层（合并于本文件，但职责边界清晰）：
 *  - handler: 入参校验 + 编排，返回 Result，绝不向调用方抛异常；错误码显式。
 *  - service: 业务规则（岗位匹配、职责分离、状态机、幂等）。
 *  - repo:    内存数据访问（审批单表 + 幂等键索引），对外返回克隆对象。
 */

/* ============================== 错误码 ============================== */

export const APPROVAL_ERROR = {
  INVALID_INPUT: 'APPROVAL_INVALID_INPUT',
  NOT_FOUND: 'APPROVAL_NOT_FOUND',
  DUPLICATE_SUBMIT: 'APPROVAL_DUPLICATE_SUBMIT',
  INVALID_STATE: 'APPROVAL_INVALID_STATE',
  FORBIDDEN: 'APPROVAL_FORBIDDEN',
  INTERNAL: 'APPROVAL_INTERNAL',
} as const;

export type ApprovalErrorCode = (typeof APPROVAL_ERROR)[keyof typeof APPROVAL_ERROR];

export class ApprovalError extends Error {
  readonly code: ApprovalErrorCode;
  readonly details: Readonly<Record<string, unknown>>;

  constructor(code: ApprovalErrorCode, message: string, details: Record<string, unknown> = {}) {
    super(message);
    this.name = 'ApprovalError';
    this.code = code;
    this.details = { ...details };
  }
}

/* ============================== Result ============================== */

export interface Success<T> {
  readonly ok: true;
  readonly value: T;
}

export interface Failure {
  readonly ok: false;
  readonly error: {
    readonly code: ApprovalErrorCode;
    readonly message: string;
    readonly details: Readonly<Record<string, unknown>>;
  };
}

export type Result<T> = Success<T> | Failure;

function toFailure(error: unknown): Failure {
  if (error instanceof ApprovalError) {
    return {
      ok: false,
      error: { code: error.code, message: error.message, details: error.details },
    };
  }
  const message = error instanceof Error ? error.message : String(error);
  return { ok: false, error: { code: APPROVAL_ERROR.INTERNAL, message, details: {} } };
}

function run<T>(operation: () => T): Result<T> {
  try {
    return { ok: true, value: operation() };
  } catch (error) {
    return toFailure(error);
  }
}

/* ============================== 领域类型 ============================== */

export type ApprovalStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'cancelled';
export type StepDecision = 'pending' | 'approved' | 'rejected';
export type ApprovalDecision = 'approve' | 'reject';
export type ApprovalPriority = 'low' | 'normal' | 'high';
export type ApprovalPayloadValue = string | number | boolean | null;
export type ApprovalPayload = Record<string, ApprovalPayloadValue>;

export interface ApprovalStep {
  readonly index: number;
  readonly role: string;
  decision: StepDecision;
  actorId: string | null;
  comment: string | null;
  decidedAt: string | null;
}

export interface ApprovalTicket {
  readonly id: string;
  readonly workspaceId: string;
  readonly type: string;
  readonly title: string;
  readonly payload: ApprovalPayload;
  readonly applicantId: string;
  readonly applicantRole: string;
  priority: ApprovalPriority;
  status: ApprovalStatus;
  steps: ApprovalStep[];
  currentStep: number;
  readonly createdAt: string;
  updatedAt: string;
  version: number;
  readonly idempotencyKey: string;
  readonly fingerprint: string;
}

export interface WorkspaceEvent {
  readonly workspaceId: string;
  readonly topic: string;
  readonly ticketId: string;
  readonly actorId: string;
  readonly at: string;
  readonly payload: ApprovalPayload;
}

/* ============================== 跨岗公共工作区端口 ============================== */

export interface SharedWorkspacePort {
  readonly id: string;
  publish(event: WorkspaceEvent): void;
}

export class InMemorySharedWorkspace implements SharedWorkspacePort {
  readonly id: string;
  private readonly buffer: WorkspaceEvent[] = [];

  constructor(id: string) {
    this.id = id;
  }

  publish(event: WorkspaceEvent): void {
    this.buffer.push(this.copy(event));
  }

  snapshot(): WorkspaceEvent[] {
    return this.buffer.map((event) => this.copy(event));
  }

  private copy(event: WorkspaceEvent): WorkspaceEvent {
    return {
      workspaceId: event.workspaceId,
      topic: event.topic,
      ticketId: event.ticketId,
      actorId: event.actorId,
      at: event.at,
      payload: { ...event.payload },
    };
  }
}

/** 记录型装饰器：把事件同时转发给真实工作区并本地留痕，供审批中心回放。 */
class RecordingWorkspace implements SharedWorkspacePort {
  readonly id: string;
  private readonly inner: SharedWorkspacePort;
  private readonly log: WorkspaceEvent[] = [];

  constructor(inner: SharedWorkspacePort) {
    this.inner = inner;
    this.id = inner.id;
  }

  publish(event: WorkspaceEvent): void {
    this.log.push({
      workspaceId: event.workspaceId,
      topic: event.topic,
      ticketId: event.ticketId,
      actorId: event.actorId,
      at: event.at,
      payload: { ...event.payload },
    });
    this.inner.publish(event);
  }

  snapshot(): WorkspaceEvent[] {
    return this.log.map((event) => ({
      workspaceId: event.workspaceId,
      topic: event.topic,
      ticketId: event.ticketId,
      actorId: event.actorId,
      at: event.at,
      payload: { ...event.payload },
    }));
  }
}

/* ============================== 克隆工具 ============================== */

function cloneStep(step: ApprovalStep): ApprovalStep {
  return {
    index: step.index,
    role: step.role,
    decision: step.decision,
    actorId: step.actorId,
    comment: step.comment,
    decidedAt: step.decidedAt,
  };
}

function cloneTicket(ticket: ApprovalTicket): ApprovalTicket {
  return {
    id: ticket.id,
    workspaceId: ticket.workspaceId,
    type: ticket.type,
    title: ticket.title,
    payload: { ...ticket.payload },
    applicantId: ticket.applicantId,
    applicantRole: ticket.applicantRole,
    priority: ticket.priority,
    status: ticket.status,
    steps: ticket.steps.map(cloneStep),
    currentStep: ticket.currentStep,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
    version: ticket.version,
    idempotencyKey: ticket.idempotencyKey,
    fingerprint: ticket.fingerprint,
  };
}

/* ============================== repo 层 ============================== */

export interface ApprovalQuery {
  status?: ApprovalStatus;
  applicantId?: string;
  role?: string;
  limit?: number;
}

export class ApprovalRepository {
  private readonly tickets = new Map<string, ApprovalTicket>();
  private readonly idempotency = new Map<string, string>();

  insert(ticket: ApprovalTicket): void {
    if (this.tickets.has(ticket.id)) {
      throw new ApprovalError(APPROVAL_ERROR.INVALID_STATE, `审批单已存在: ${ticket.id}`, { ticketId: ticket.id });
    }
    this.tickets.set(ticket.id, cloneTicket(ticket));
  }

  replace(ticket: ApprovalTicket): void {
    if (!this.tickets.has(ticket.id)) {
      throw new ApprovalError(APPROVAL_ERROR.NOT_FOUND, `审批单不存在: ${ticket.id}`, { ticketId: ticket.id });
    }
    this.tickets.set(ticket.id, cloneTicket(ticket));
  }

  findById(ticketId: string): ApprovalTicket | null {
    const found = this.tickets.get(ticketId);
    return found === undefined ? null : cloneTicket(found);
  }

  findByIdempotencyKey(key: string): ApprovalTicket | null {
    const ticketId = this.idempotency.get(key);
    if (ticketId === undefined) {
      return null;
    }
    return this.findById(ticketId);
  }

  linkIdempotency(key: string, ticketId: string): void {
    this.idempotency.set(key, ticketId);
  }

  list(query: ApprovalQuery = {}): ApprovalTicket[] {
    const all = Array.from(this.tickets.values()).map(cloneTicket);
    const filtered = all.filter((ticket) => {
      if (query.status !== undefined && ticket.status !== query.status) {
        return false;
      }
      if (query.applicantId !== undefined && ticket.applicantId !== query.applicantId) {
        return false;
      }
      if (query.role !== undefined && !ticket.steps.some((step) => step.role === query.role)) {
        return false;
      }
      return true;
    });
    filtered.sort((left, right) => {
      if (left.createdAt !== right.createdAt) {
        return left.createdAt < right.createdAt ? 1 : -1;
      }
      return left.id < right.id ? 1 : -1;
    });
    const limit = query.limit === undefined ? filtered.length : query.limit;
    return filtered.slice(0, limit);
  }

  size(): number {
    return this.tickets.size;
  }
}

/* ============================== service 层 ============================== */

export interface SubmitCommand {
  workspaceId: string;
  type: string;
  title: string;
  applicantId: string;
  applicantRole: string;
  roles: string[];
  payload: ApprovalPayload;
  priority: ApprovalPriority;
  idempotencyKey: string;
}

export interface DecideCommand {
  ticketId: string;
  actorId: string;
  actorRole: string;
  decision: ApprovalDecision;
  comment: string | null;
}

export interface CancelCommand {
  ticketId: string;
  actorId: string;
  reason: string | null;
}

export interface SubmitResult {
  ticket: ApprovalTicket;
  deduplicated: boolean;
}

function defaultIdGenerator(): () => string {
  let seq = 0;
  return (): string => {
    seq += 1;
    return `APR-${Date.now().toString(36)}-${seq.toString(36).padStart(4, '0')}`;
  };
}

function fingerprintOf(command: SubmitCommand): string {
  const payloadEntries = Object.keys(command.payload)
    .sort()
    .map((key) => [key, command.payload[key]] as [string, ApprovalPayloadValue]);
  return JSON.stringify({
    workspaceId: command.workspaceId,
    type: command.type,
    title: command.title,
    applicantId: command.applicantId,
    applicantRole: command.applicantRole,
    roles: command.roles,
    priority: command.priority,
    payload: payloadEntries,
  });
}

export class ApprovalService {
  private readonly repo: ApprovalRepository;
  private readonly workspace: SharedWorkspacePort;
  private readonly clock: () => Date;
  private readonly nextId: () => string;

  constructor(repo: ApprovalRepository, workspace: SharedWorkspacePort, clock?: () => Date, generateId?: () => string) {
    this.repo = repo;
    this.workspace = workspace;
    this.clock = clock === undefined ? (): Date => new Date() : clock;
    this.nextId = generateId === undefined ? defaultIdGenerator() : generateId;
  }

  submit(command: SubmitCommand): SubmitResult {
    const fingerprint = fingerprintOf(command);
    const existing = this.repo.findByIdempotencyKey(command.idempotencyKey);
    if (existing !== null) {
      if (existing.fingerprint !== fingerprint) {
        throw new ApprovalError(
          APPROVAL_ERROR.DUPLICATE_SUBMIT,
          '重复提交：同一幂等键对应了不同的审批内容',
          { idempotencyKey: command.idempotencyKey, ticketId: existing.id },
        );
      }
      return { ticket: existing, deduplicated: true };
    }

    const at = this.clock().toISOString();
    const ticket: ApprovalTicket = {
      id: this.nextId(),
      workspaceId: command.workspaceId,
      type: command.type,
      title: command.title,
      payload: { ...command.payload },
      applicantId: command.applicantId,
      applicantRole: command.applicantRole,
      priority: command.priority,
      status: 'pending',
      steps: command.roles.map((role, index): ApprovalStep => ({
        index,
        role,
        decision: 'pending',
        actorId: null,
        comment: null,
        decidedAt: null,
      })),
      currentStep: 0,
      createdAt: at,
      updatedAt: at,
      version: 1,
      idempotencyKey: command.idempotencyKey,
      fingerprint,
    };

    this.repo.insert(ticket);
    this.repo.linkIdempotency(command.idempotencyKey, ticket.id);
    this.publish('approval.submitted', ticket, command.applicantId, at, {
      priority: ticket.priority,
      stepCount: ticket.steps.length,
    });

    return { ticket: cloneTicket(ticket), deduplicated: false };
  }

  decide(command: DecideCommand): ApprovalTicket {
    const ticket = this.repo.findById(command.ticketId);
    if (ticket === null) {
      throw new ApprovalError(APPROVAL_ERROR.NOT_FOUND, `审批单不存在: ${command.ticketId}`, {
        ticketId: command.ticketId,
      });
    }
    if (ticket.status !== 'pending') {
      throw new ApprovalError(APPROVAL_ERROR.INVALID_STATE, `审批单当前状态不可审批: ${ticket.status}`, {
        ticketId: ticket.id,
        status: ticket.status,
      });
    }
    const step = ticket.steps[ticket.currentStep];
    if (step === undefined) {
      throw new ApprovalError(APPROVAL_ERROR.INVALID_STATE, '审批单流程节点缺失', { ticketId: ticket.id });
    }
    if (step.role !== command.actorRole) {
      throw new ApprovalError(APPROVAL_ERROR.FORBIDDEN, `当前节点需要 ${step.role} 岗位审批`, {
        ticketId: ticket.id,
        expectedRole: step.role,
        actualRole: command.actorRole,
      });
    }
    if (command.actorId === ticket.applicantId) {
      throw new ApprovalError(APPROVAL_ERROR.FORBIDDEN, '申请人不得审批自己提交的审批单', {
        ticketId: ticket.id,
        actorId: command.actorId,
      });
    }

    const at = this.clock().toISOString();
    const decidedStep: ApprovalStep = {
      index: step.index,
      role: step.role,
      decision: command.decision === 'approve' ? 'approved' : 'rejected',
      actorId: command.actorId,
      comment: command.comment,
      decidedAt: at,
    };
    const steps = ticket.steps.map((item, index) => (index === ticket.currentStep ? decidedStep : cloneStep(item)));

    let status: ApprovalStatus = ticket.status;
    let currentStep = ticket.currentStep;
    if (command.decision === 'reject') {
      status = 'rejected';
    } else if (currentStep + 1 >= steps.length) {
      status = 'approved';
    } else {
      currentStep += 1;
    }

    const updated: ApprovalTicket = {
      ...ticket,
      steps,
      status,
      currentStep,
      updatedAt: at,
      version: ticket.version + 1,
    };
    this.repo.replace(updated);
    this.publish(command.decision === 'approve' ? 'approval.approved' : 'approval.rejected', updated, command.actorId, at, {
      stepIndex: decidedStep.index,
      stepRole: decidedStep.role,
    });

    return cloneTicket(updated);
  }

  cancel(command: CancelCommand): ApprovalTicket {
    const ticket = this.repo.findById(command.ticketId);
    if (ticket === null) {
      throw new ApprovalError(APPROVAL_ERROR.NOT_FOUND, `审批单不存在: ${command.ticketId}`, {
        ticketId: command.ticketId,
      });
    }
    if (ticket.applicantId !== command.actorId) {
      throw new ApprovalError(APPROVAL_ERROR.FORBIDDEN, '只有申请人可以撤回审批单', {
        ticketId: ticket.id,
        actorId: command.actorId,
      });
    }
    if (ticket.status !== 'pending' && ticket.status !== 'draft') {
      throw new ApprovalError(APPROVAL_ERROR.INVALID_STATE, `审批单当前状态不可撤回: ${ticket.status}`, {
        ticketId: ticket.id,
        status: ticket.status,
      });
    }

    const at = this.clock().toISOString();
    const updated: ApprovalTicket = {
      ...ticket,
      status: 'cancelled',
      updatedAt: at,
      version: ticket.version + 1,
    };
    this.repo.replace(updated);
    this.publish('approval.cancelled', updated, command.actorId, at, { reason: command.reason });
    return cloneTicket(updated);
  }

  get(ticketId: string): ApprovalTicket {
    const ticket = this.repo.findById(ticketId);
    if (ticket === null) {
      throw new ApprovalError(APPROVAL_ERROR.NOT_FOUND, `审批单不存在: ${ticketId}`, { ticketId });
    }
    return ticket;
  }

  list(query: ApprovalQuery = {}): ApprovalTicket[] {
    return this.repo.list(query);
  }

  private publish(topic: string, ticket: ApprovalTicket, actorId: string, at: string, extra: ApprovalPayload): void {
    this.workspace.publish({
      workspaceId: ticket.workspaceId,
      topic,
      ticketId: ticket.id,
      actorId,
      at,
      payload: { ...extra, status: ticket.status, version: ticket.version },
    });
  }
}

/* ============================== handler 层：入参校验 ============================== */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function ensureRecord(value: unknown, name: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `${name} 必须为对象`, { field: name });
  }
  return value;
}

function ensureString(source: Record<string, unknown>, field: string, maxLength = 128): string {
  const value = source[field];
  if (typeof value !== 'string') {
    throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 必须为字符串`, { field });
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 不能为空`, { field });
  }
  if (trimmed.length > maxLength) {
    throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 超过最大长度 ${maxLength}`, {
      field,
      maxLength,
    });
  }
  return trimmed;
}

function optionalString(source: Record<string, unknown>, field: string, maxLength = 512): string | null {
  const value = source[field];
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'string') {
    throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 必须为字符串`, { field });
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (trimmed.length > maxLength) {
    throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 超过最大长度 ${maxLength}`, {
      field,
      maxLength,
    });
  }
  return trimmed;
}

function ensureStringArray(
  source: Record<string, unknown>,
  field: string,
  options: { min?: number; max?: number; maxLength?: number } = {},
): string[] {
  const value = source[field];
  const min = options.min === undefined ? 1 : options.min;
  const max = options.max === undefined ? 8 : options.max;
  const maxLength = options.maxLength === undefined ? 64 : options.maxLength;
  if (!Array.isArray(value)) {
    throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 必须为字符串数组`, { field });
  }
  if (value.length < min || value.length > max) {
    throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 长度必须在 ${min}-${max} 之间`, {
      field,
      min,
      max,
    });
  }
  return value.map((item, index) => {
    if (typeof item !== 'string') {
      throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field}[${index}] 必须为字符串`, {
        field,
        index,
      });
    }
    const trimmed = item.trim();
    if (trimmed.length === 0) {
      throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field}[${index}] 不能为空`, { field, index });
    }
    if (trimmed.length > maxLength) {
      throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field}[${index}] 超过最大长度 ${maxLength}`, {
        field,
        index,
        maxLength,
      });
    }
    return trimmed;
  });
}

function ensurePayload(source: Record<string, unknown>, field: string): ApprovalPayload {
  const value = source[field];
  if (value === undefined || value === null) {
    return {};
  }
  if (!isRecord(value)) {
    throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 必须为对象`, { field });
  }
  const entries = Object.entries(value);
  if (entries.length > 64) {
    throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 最多 64 个键`, { field });
  }
  const payload: ApprovalPayload = {};
  for (const [key, raw] of entries) {
    if (key.length === 0 || key.length > 64) {
      throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 的键名长度非法`, { field, key });
    }
    if (raw === null || typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean') {
      if (typeof raw === 'number' && !Number.isFinite(raw)) {
        throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field}.${key} 必须是有限数字`, { field, key });
      }
      if (typeof raw === 'string' && raw.length > 1024) {
        throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field}.${key} 超过最大长度 1024`, {
          field,
          key,
        });
      }
      payload[key] = raw;
      continue;
    }
    throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field}.${key} 类型不受支持`, { field, key });
  }
  return payload;
}

function ensurePriority(source: Record<string, unknown>, field: string): ApprovalPriority {
  const value = source[field];
  if (value === undefined || value === null) {
    return 'normal';
  }
  if (value === 'low' || value === 'normal' || value === 'high') {
    return value;
  }
  throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 必须是 low|normal|high`, { field });
}

function ensureDecision(source: Record<string, unknown>, field: string): ApprovalDecision {
  const value = source[field];
  if (value === 'approve' || value === 'reject') {
    return value;
  }
  throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 必须是 approve|reject`, { field });
}

function optionalStatus(source: Record<string, unknown>, field: string): ApprovalStatus | null {
  const value = source[field];
  if (value === undefined || value === null) {
    return null;
  }
  if (value === 'draft' || value === 'pending' || value === 'approved' || value === 'rejected' || value === 'cancelled') {
    return value;
  }
  throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 不是合法的审批状态`, { field });
}

function optionalLimit(source: Record<string, unknown>, field: string): number | null {
  const value = source[field];
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0 || value > 200) {
    throw new ApprovalError(APPROVAL_ERROR.INVALID_INPUT, `字段 ${field} 必须是 1-200 的整数`, { field });
  }
  return value;
}

/* ============================== handler 层：审批中心 ============================== */

export const APPROVAL_CENTER_NAME = 'T-F3-approval-center';

export interface ApprovalCenterOptions {
  workspace: SharedWorkspacePort;
  now?: () => Date;
  generateId?: () => string;
}

export interface ApprovalCenter {
  readonly name: string;
  submit(input: unknown): Result<SubmitResult>;
  decide(input: unknown): Result<ApprovalTicket>;
  cancel(input: unknown): Result<ApprovalTicket>;
  get(input: unknown): Result<ApprovalTicket>;
  list(input?: unknown): Result<ApprovalTicket[]>;
  events(): Result<WorkspaceEvent[]>;
}

export function createApprovalCenter(options: ApprovalCenterOptions): ApprovalCenter {
  const repo = new ApprovalRepository();
  const workspace = new RecordingWorkspace(options.workspace);
  const service = new ApprovalService(repo, workspace, options.now, options.generateId);

  return {
    name: APPROVAL_CENTER_NAME,

    submit(input: unknown): Result<SubmitResult> {
      return run(() => {
        const source = ensureRecord(input, 'input');
        const command: SubmitCommand = {
          workspaceId: ensureString(source, 'workspaceId', 128),
          type: ensureString(source, 'type', 64),
          title: ensureString(source, 'title', 200),
          applicantId: ensureString(source, 'applicantId', 128),
          applicantRole: ensureString(source, 'applicantRole', 64),
          roles: ensureStringArray(source, 'roles', { min: 1, max: 8, maxLength: 64 }),
          payload: ensurePayload(source, 'payload'),
          priority: ensurePriority(source, 'priority'),
          idempotencyKey: ensureString(source, 'idempotencyKey', 128),
        };
        return service.submit(command);
      });
    },

    decide(input: unknown): Result<ApprovalTicket> {
      return run(() => {
        const source = ensureRecord(input, 'input');
        const command: DecideCommand = {
          ticketId: ensureString(source, 'ticketId', 128),
          actorId: ensureString(source, 'actorId', 128),
          actorRole: ensureString(source, 'actorRole', 64),
          decision: ensureDecision(source, 'decision'),
          comment: optionalString(source, 'comment', 512),
        };
        return service.decide(command);
      });
    },

    cancel(input: unknown): Result<ApprovalTicket> {
      return run(() => {
        const source = ensureRecord(input, 'input');
        const command: CancelCommand = {
          ticketId: ensureString(source, 'ticketId', 128),
          actorId: ensureString(source, 'actorId', 128),
          reason: optionalString(source, 'reason', 512),
        };
        return service.cancel(command);
      });
    },

    get(input: unknown): Result<ApprovalTicket> {
      return run(() => {
        const source = ensureRecord(input, 'input');
        return service.get(ensureString(source, 'ticketId', 128));
      });
    },

    list(input?: unknown): Result<ApprovalTicket[]> {
      return run(() => {
        const source = input === undefined || input === null ? {} : ensureRecord(input, 'input');
        const status = optionalStatus(source, 'status');
        const applicantId = optionalString(source, 'applicantId', 128);
        const role = optionalString(source, 'role', 64);
        const limit = optionalLimit(source, 'limit');
        const query: ApprovalQuery = {};
        if (status !== null) {
          query.status = status;
        }
        if (applicantId !== null) {
          query.applicantId = applicantId;
        }
        if (role !== null) {
          query.role = role;
        }
        if (limit !== null) {
          query.limit = limit;
        }
        return service.list(query);
      });
    },

    events(): Result<WorkspaceEvent[]> {
      return run(() => workspace.snapshot());
    },
  };
}

export default createApprovalCenter;
