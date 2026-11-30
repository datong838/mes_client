import { randomUUID } from 'node:crypto';

export type ResultKind = 'APPLIED' | 'REJECTED' | 'DUPLICATE';

export interface Receipt {
  receiptId: string;
  commandCode: string;
  idempotencyKey: string;
  resultKind: ResultKind;
  completedAt: string;
  replayed: boolean;
  affectedObjects: string[];
}

export interface LedgerEntry {
  entryId: string;
  tenantId: string;
  resourceId: string;
  amount: number;
  direction: 'CREDIT' | 'DEBIT';
  occurredAt: string;
  note: string;
}

export interface GrantRecord {
  grantId: string;
  tenantId: string;
  resourceId: string;
  amount: number;
  expiresAt: string;
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED';
}

export interface ReconcileReport {
  reportId: string;
  tenantId: string;
  resourceId: string;
  ledgerTotal: number;
  grantTotal: number;
  delta: number;
  balanced: boolean;
  generatedAt: string;
}

export interface LedgerQuery {
  tenantId: string;
  resourceId?: string;
  limit?: number;
}

export interface GrantInput {
  tenantId: string;
  resourceId: string;
  amount: number;
  expiresAt: string;
  idempotencyKey?: string;
}

export interface ReconcileInput {
  tenantId: string;
  resourceId: string;
  idempotencyKey?: string;
}

export interface ApiError {
  code: 'INVALID_ARGUMENT' | 'NOT_FOUND' | 'CONFLICT' | 'INTERNAL';
  message: string;
  field?: string;
}

export type ApiResult<T> =
  | { ok: true; data: T; receipt: Receipt }
  | { ok: false; error: ApiError };

export interface HydrationAdminDeps {
  newId?: () => string;
  now?: () => Date;
  fetchImpl?: typeof fetch;
  baseUrl?: string;
}

const DEFAULT_BASE_URL = '/api';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return false;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
}

function fail(code: ApiError['code'], message: string, field?: string): { ok: false; error: ApiError } {
  const error: ApiError = field === undefined ? { code, message } : { code, message, field };
  return { ok: false, error };
}

function buildReceipt(
  commandCode: string,
  idempotencyKey: string,
  resultKind: ResultKind,
  affectedObjects: string[],
  newId: () => string,
  now: () => Date,
  replayed: boolean,
): Receipt {
  return {
    receiptId: newId(),
    commandCode,
    idempotencyKey,
    resultKind,
    completedAt: now().toISOString(),
    replayed,
    affectedObjects,
  };
}

function resolveDeps(deps: HydrationAdminDeps | undefined): {
  newId: () => string;
  now: () => Date;
  fetchImpl: typeof fetch | undefined;
  baseUrl: string;
} {
  const newId = deps?.newId ?? randomUUID;
  const now = deps?.now ?? (() => new Date());
  const fetchImpl = deps?.fetchImpl;
  const baseUrl = deps?.baseUrl ?? DEFAULT_BASE_URL;
  return { newId, now, fetchImpl, baseUrl };
}

export function validateLedgerQuery(query: LedgerQuery): ApiError | null {
  if (query == null || typeof query !== 'object') {
    return { code: 'INVALID_ARGUMENT', message: 'query is required' };
  }
  if (!isNonEmptyString(query.tenantId)) {
    return { code: 'INVALID_ARGUMENT', message: 'tenantId is required', field: 'tenantId' };
  }
  if (query.resourceId !== undefined && !isNonEmptyString(query.resourceId)) {
    return { code: 'INVALID_ARGUMENT', message: 'resourceId must be a non-empty string', field: 'resourceId' };
  }
  if (query.limit !== undefined) {
    if (!isFiniteNumber(query.limit) || !Number.isInteger(query.limit) || query.limit <= 0 || query.limit > 500) {
      return { code: 'INVALID_ARGUMENT', message: 'limit must be an integer in (0, 500]', field: 'limit' };
    }
  }
  return null;
}

export function validateGrantInput(input: GrantInput): ApiError | null {
  if (input == null || typeof input !== 'object') {
    return { code: 'INVALID_ARGUMENT', message: 'input is required' };
  }
  if (!isNonEmptyString(input.tenantId)) {
    return { code: 'INVALID_ARGUMENT', message: 'tenantId is required', field: 'tenantId' };
  }
  if (!isNonEmptyString(input.resourceId)) {
    return { code: 'INVALID_ARGUMENT', message: 'resourceId is required', field: 'resourceId' };
  }
  if (!isFiniteNumber(input.amount) || input.amount <= 0) {
    return { code: 'INVALID_ARGUMENT', message: 'amount must be a positive number', field: 'amount' };
  }
  if (!isIsoDate(input.expiresAt)) {
    return { code: 'INVALID_ARGUMENT', message: 'expiresAt must be an ISO date string', field: 'expiresAt' };
  }
  if (input.idempotencyKey !== undefined && !isNonEmptyString(input.idempotencyKey)) {
    return { code: 'INVALID_ARGUMENT', message: 'idempotencyKey must be a non-empty string', field: 'idempotencyKey' };
  }
  return null;
}

export function validateReconcileInput(input: ReconcileInput): ApiError | null {
  if (input == null || typeof input !== 'object') {
    return { code: 'INVALID_ARGUMENT', message: 'input is required' };
  }
  if (!isNonEmptyString(input.tenantId)) {
    return { code: 'INVALID_ARGUMENT', message: 'tenantId is required', field: 'tenantId' };
  }
  if (!isNonEmptyString(input.resourceId)) {
    return { code: 'INVALID_ARGUMENT', message: 'resourceId is required', field: 'resourceId' };
  }
  if (input.idempotencyKey !== undefined && !isNonEmptyString(input.idempotencyKey)) {
    return { code: 'INVALID_ARGUMENT', message: 'idempotencyKey must be a non-empty string', field: 'idempotencyKey' };
  }
  return null;
}

export class HydrationAdminApi {
  private readonly newId: () => string;
  private readonly now: () => Date;
  private readonly fetchImpl: typeof fetch | undefined;
  private readonly baseUrl: string;
  private readonly ledger: LedgerEntry[] = [];
  private readonly grants: GrantRecord[] = [];
  private readonly idempotency = new Map<string, Receipt>();

  constructor(deps?: HydrationAdminDeps) {
    const resolved = resolveDeps(deps);
    this.newId = resolved.newId;
    this.now = resolved.now;
    this.fetchImpl = resolved.fetchImpl;
    this.baseUrl = resolved.baseUrl;
  }

  async listLedger(query: LedgerQuery): Promise<ApiResult<LedgerEntry[]>> {
    const invalid = validateLedgerQuery(query);
    if (invalid !== null) {
      return { ok: false, error: invalid };
    }
    const limit = query.limit ?? 50;
    const filtered = this.ledger.filter((entry) => {
      if (entry.tenantId !== query.tenantId) {
        return false;
      }
      if (query.resourceId !== undefined && entry.resourceId !== query.resourceId) {
        return false;
      }
      return true;
    });
    const data = filtered.slice(0, limit);
    const receipt = buildReceipt(
      'hydration.ledger.list',
      `ledger-list-${query.tenantId}`,
      'APPLIED',
      data.map((entry) => entry.entryId),
      this.newId,
      this.now,
      false,
    );
    return { ok: true, data, receipt };
  }

  async grant(input: GrantInput): Promise<ApiResult<GrantRecord>> {
    const invalid = validateGrantInput(input);
    if (invalid !== null) {
      return { ok: false, error: invalid };
    }
    const idempotencyKey = input.idempotencyKey ?? `grant-${input.tenantId}-${input.resourceId}-${input.amount}`;
    const existing = this.idempotency.get(idempotencyKey);
    if (existing !== undefined) {
      const replayed: Receipt = { ...existing, replayed: true };
      const grantId = existing.affectedObjects[0];
      const found = this.grants.find((grant) => grant.grantId === grantId);
      if (found !== undefined) {
        return { ok: true, data: found, receipt: replayed };
      }
      return fail('CONFLICT', 'idempotent grant record missing', 'idempotencyKey');
    }
    const grant: GrantRecord = {
      grantId: this.newId(),
      tenantId: input.tenantId,
      resourceId: input.resourceId,
      amount: input.amount,
      expiresAt: new Date(input.expiresAt).toISOString(),
      status: 'ACTIVE',
    };
    this.grants.push(grant);
    this.ledger.push({
      entryId: this.newId(),
      tenantId: grant.tenantId,
      resourceId: grant.resourceId,
      amount: grant.amount,
      direction: 'CREDIT',
      occurredAt: this.now().toISOString(),
      note: `grant:${grant.grantId}`,
    });
    const receipt = buildReceipt(
      'hydration.grant.create',
      idempotencyKey,
      'APPLIED',
      [grant.grantId],
      this.newId,
      this.now,
      false,
    );
    this.idempotency.set(idempotencyKey, receipt);
    return { ok: true, data: grant, receipt };
  }

  async reconcile(input: ReconcileInput): Promise<ApiResult<ReconcileReport>> {
    const invalid = validateReconcileInput(input);
    if (invalid !== null) {
      return { ok: false, error: invalid };
    }
    const idempotencyKey = input.idempotencyKey ?? `reconcile-${input.tenantId}-${input.resourceId}`;
    const existing = this.idempotency.get(idempotencyKey);
    if (existing !== undefined) {
      const replayed: Receipt = { ...existing, replayed: true };
      const reportId = existing.affectedObjects[0];
      const ledgerTotal = this.sumLedger(input.tenantId, input.resourceId);
      const grantTotal = this.sumGrants(input.tenantId, input.resourceId);
      const report: ReconcileReport = {
        reportId,
        tenantId: input.tenantId,
        resourceId: input.resourceId,
        ledgerTotal,
        grantTotal,
        delta: ledgerTotal - grantTotal,
        balanced: ledgerTotal === grantTotal,
        generatedAt: existing.completedAt,
      };
      return { ok: true, data: report, receipt: replayed };
    }
    const ledgerTotal = this.sumLedger(input.tenantId, input.resourceId);
    const grantTotal = this.sumGrants(input.tenantId, input.resourceId);
    const report: ReconcileReport = {
      reportId: this.newId(),
      tenantId: input.tenantId,
      resourceId: input.resourceId,
      ledgerTotal,
      grantTotal,
      delta: ledgerTotal - grantTotal,
      balanced: ledgerTotal === grantTotal,
      generatedAt: this.now().toISOString(),
    };
    const receipt = buildReceipt(
      'hydration.reconcile.run',
      idempotencyKey,
      'APPLIED',
      [report.reportId],
      this.newId,
      this.now,
      false,
    );
    this.idempotency.set(idempotencyKey, receipt);
    return { ok: true, data: report, receipt };
  }

  async postCommand<T>(path: string, body: unknown): Promise<ApiResult<T>> {
    if (this.fetchImpl === undefined) {
      return fail('INTERNAL', 'fetch implementation is not configured');
    }
    const url = `${this.baseUrl}${path}`;
    try {
      const response = await this.fetchImpl(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        return fail('INTERNAL', `request failed with status ${response.status}`);
      }
      const parsed: unknown = await response.json();
      if (parsed == null || typeof parsed !== 'object') {
        return fail('INTERNAL', 'malformed response payload');
      }
      return parsed as ApiResult<T>;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'unknown transport error';
      return fail('INTERNAL', message);
    }
  }

  private sumLedger(tenantId: string, resourceId: string): number {
    return this.ledger
      .filter((entry) => entry.tenantId === tenantId && entry.resourceId === resourceId)
      .reduce((acc, entry) => acc + (entry.direction === 'CREDIT' ? entry.amount : -entry.amount), 0);
  }

  private sumGrants(tenantId: string, resourceId: string): number {
    return this.grants
      .filter((grant) => grant.tenantId === tenantId && grant.resourceId === resourceId && grant.status === 'ACTIVE')
      .reduce((acc, grant) => acc + grant.amount, 0);
  }
}

export function createHydrationAdminApi(deps?: HydrationAdminDeps): HydrationAdminApi {
  return new HydrationAdminApi(deps);
}
