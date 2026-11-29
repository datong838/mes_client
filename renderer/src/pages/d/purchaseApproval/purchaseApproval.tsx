import * as React from 'react';

/**
 * T-D-purchaseApproval —— 采购申请部分核准页面（模块 TNET / 域 page）。
 *
 * 分层约定（handler / service / repo 明确分离，合并于本文件）：
 *  - handler：validateApprovalInput（入参校验）+ PurchaseApprovalPage 内 handleSubmit（编排）+ 错误码
 *  - service：computeApprovalPlan（业务规则：部分核准计划、是否全部核准、金额合计）
 *  - repo  ：fetchPurchaseRequest / postPurchaseApproval（真实 HTTP API，不 mock）
 *
 * 真实 API 约定：
 *  - GET  /api/purchase/requests/:requestId            读取采购申请明细
 *  - POST /api/purchase/requests/:requestId/approve    提交部分核准（Idempotency-Key 头做幂等）
 */

export const PURCHASE_APPROVAL_BASE_PATH = '/api/purchase';

export function detailUrl(requestId: string, basePath: string = PURCHASE_APPROVAL_BASE_PATH): string {
  return `${basePath}/requests/${encodeURIComponent(requestId.trim())}`;
}

export function approveUrl(requestId: string, basePath: string = PURCHASE_APPROVAL_BASE_PATH): string {
  return `${basePath}/requests/${encodeURIComponent(requestId.trim())}/approve`;
}

/* ------------------------------- HTTP 抽象 ------------------------------- */

export interface HttpRequestInit {
  method: 'GET' | 'POST';
  headers: Record<string, string>;
  body?: string;
}

export interface HttpResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export type FetchLike = (url: string, init?: HttpRequestInit) => Promise<HttpResponseLike>;

export class PurchaseApprovalApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'PurchaseApprovalApiError';
    this.code = code;
    this.status = status;
  }
}

export function resolveFetch(fetchImpl?: FetchLike): FetchLike {
  if (fetchImpl) return fetchImpl;
  const candidate = (globalThis as unknown as { fetch?: FetchLike }).fetch;
  if (typeof candidate !== 'function') {
    throw new PurchaseApprovalApiError('FETCH_UNAVAILABLE', '当前运行环境缺少 fetch 实现，无法访问采购核准接口', 0);
  }
  return candidate.bind(globalThis) as FetchLike;
}

/* -------------------------------- 领域类型 -------------------------------- */

export type PurchaseRequestStatus = 'PENDING' | 'PARTIALLY_APPROVED' | 'APPROVED' | 'REJECTED';

export const STATUS_TEXT: Record<PurchaseRequestStatus, string> = {
  PENDING: '待核准',
  PARTIALLY_APPROVED: '部分核准',
  APPROVED: '已核准',
  REJECTED: '已驳回',
};

export interface PurchaseRequestLine {
  lineId: string;
  materialName: string;
  unit: string;
  requestedQty: number;
  approvedQty: number;
  unitPrice: number;
}

export interface PurchaseRequestDetail {
  requestId: string;
  code: string;
  applicant: string;
  supplierName: string;
  status: PurchaseRequestStatus;
  lines: PurchaseRequestLine[];
}

export type LineApprovalDecision = 'APPROVE' | 'REJECT';

export interface LineApprovalDraft {
  lineId: string;
  decision: LineApprovalDecision;
  approveQty: number;
  remark?: string;
}

export interface ApprovalBatchInput {
  requestId: string;
  operator: string;
  idempotencyKey: string;
  lines: LineApprovalDraft[];
  remark?: string;
}

export interface ApprovePayload {
  requestId: string;
  operator: string;
  idempotencyKey: string;
  remark: string;
  lines: Array<{ lineId: string; decision: LineApprovalDecision; approveQty: number; remark: string }>;
}

export interface ApprovalResult {
  requestId: string;
  status: PurchaseRequestStatus;
  approvedAmount: number;
  duplicate: boolean;
  traceId: string;
}

export interface ApprovalPlan {
  lines: Array<{ lineId: string; approveQty: number }>;
  rejectedLineIds: string[];
  approvedAmount: number;
  fullyApproved: boolean;
}

export interface Failure {
  code: string;
  message: string;
}

/* ------------------------------- 基础工具 -------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

const REQUEST_STATUSES: readonly PurchaseRequestStatus[] = ['PENDING', 'PARTIALLY_APPROVED', 'APPROVED', 'REJECTED'];

function asStatus(value: unknown): PurchaseRequestStatus {
  return typeof value === 'string' && (REQUEST_STATUSES as readonly string[]).includes(value)
    ? (value as PurchaseRequestStatus)
    : 'PENDING';
}

export function remainingQty(line: PurchaseRequestLine): number {
  return Math.max(line.requestedQty - line.approvedQty, 0);
}

export function normalizePurchaseRequest(payload: unknown): PurchaseRequestDetail | null {
  if (!isRecord(payload)) return null;
  const nested = payload['data'];
  const source: Record<string, unknown> = isRecord(nested) ? nested : payload;
  const requestId = asString(source['requestId']);
  if (requestId.length === 0) return null;
  const rawLines = Array.isArray(source['lines']) ? (source['lines'] as unknown[]) : [];
  const lines: PurchaseRequestLine[] = [];
  rawLines.forEach((raw, index) => {
    if (!isRecord(raw)) return;
    lines.push({
      lineId: asString(raw['lineId'], `L${index + 1}`),
      materialName: asString(raw['materialName'], '未命名物料'),
      unit: asString(raw['unit'], '件'),
      requestedQty: asNumber(raw['requestedQty']),
      approvedQty: asNumber(raw['approvedQty']),
      unitPrice: asNumber(raw['unitPrice']),
    });
  });
  return {
    requestId,
    code: asString(source['code'], requestId),
    applicant: asString(source['applicant'], '-'),
    supplierName: asString(source['supplierName'], '-'),
    status: asStatus(source['status']),
    lines,
  };
}

/* ------------------------------ 输入校验 -------------------------------- */

export type ApprovalErrorCode =
  | 'INVALID_REQUEST_ID'
  | 'INVALID_OPERATOR'
  | 'INVALID_IDEMPOTENCY_KEY'
  | 'NO_LINES_SELECTED'
  | 'INVALID_LINE'
  | 'DUPLICATE_LINE'
  | 'INVALID_DECISION'
  | 'QTY_NOT_POSITIVE'
  | 'QTY_EXCEEDS_REMAINING'
  | 'DOC_NOT_APPROVABLE';

export interface ValidationIssue {
  code: ApprovalErrorCode;
  message: string;
  lineId?: string;
}

const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9:_-]{8,128}$/;

export function validateRequestId(requestId: unknown): ValidationIssue[] {
  if (typeof requestId !== 'string' || requestId.trim().length === 0) {
    return [{ code: 'INVALID_REQUEST_ID', message: '采购申请编号不能为空' }];
  }
  if (!REQUEST_ID_PATTERN.test(requestId.trim())) {
    return [{ code: 'INVALID_REQUEST_ID', message: '采购申请编号格式非法，仅允许字母、数字、下划线或连字符，长度 1-64' }];
  }
  return [];
}

export function validateApprovalInput(input: ApprovalBatchInput, detail: PurchaseRequestDetail): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  issues.push(...validateRequestId(input.requestId));

  const trimmedId = typeof input.requestId === 'string' ? input.requestId.trim() : '';
  if (trimmedId.length > 0 && trimmedId !== detail.requestId) {
    issues.push({ code: 'INVALID_REQUEST_ID', message: '提交的采购申请编号与当前单据不一致' });
  }

  const operator = typeof input.operator === 'string' ? input.operator.trim() : '';
  if (operator.length === 0) {
    issues.push({ code: 'INVALID_OPERATOR', message: '核准人不能为空' });
  } else if (operator.length > 64) {
    issues.push({ code: 'INVALID_OPERATOR', message: '核准人长度不能超过 64 个字符' });
  }

  const key = typeof input.idempotencyKey === 'string' ? input.idempotencyKey.trim() : '';
  if (!IDEMPOTENCY_KEY_PATTERN.test(key)) {
    issues.push({ code: 'INVALID_IDEMPOTENCY_KEY', message: '幂等键非法（8-128 位字母、数字、下划线、连字符或冒号）' });
  }

  if (detail.status === 'APPROVED' || detail.status === 'REJECTED') {
    issues.push({ code: 'DOC_NOT_APPROVABLE', message: `单据状态为 ${detail.status}，不可再核准` });
  }

  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    issues.push({ code: 'NO_LINES_SELECTED', message: '请至少选择一行进行核准' });
    return issues;
  }

  const lineIndex = new Map<string, PurchaseRequestLine>();
  for (const line of detail.lines) lineIndex.set(line.lineId, line);
  const seen = new Set<string>();

  for (const draft of input.lines) {
    const lineId = typeof draft.lineId === 'string' ? draft.lineId.trim() : '';
    if (lineId.length === 0) {
      issues.push({ code: 'INVALID_LINE', message: '明细行标识不能为空' });
      continue;
    }
    if (seen.has(lineId)) {
      issues.push({ code: 'DUPLICATE_LINE', message: `明细行 ${lineId} 重复提交`, lineId });
      continue;
    }
    seen.add(lineId);

    const line = lineIndex.get(lineId);
    if (!line) {
      issues.push({ code: 'INVALID_LINE', message: `明细行 ${lineId} 不属于当前采购申请`, lineId });
      continue;
    }

    const decision: unknown = draft.decision;
    if (decision !== 'APPROVE' && decision !== 'REJECT') {
      issues.push({ code: 'INVALID_DECISION', message: `明细行 ${lineId} 的核准结论非法`, lineId });
      continue;
    }
    if (decision === 'REJECT') continue;

    const qty: unknown = draft.approveQty;
    if (typeof qty !== 'number' || !Number.isFinite(qty)) {
      issues.push({ code: 'QTY_NOT_POSITIVE', message: `明细行 ${lineId} 的核准数量非法`, lineId });
      continue;
    }
    if (qty <= 0) {
      issues.push({ code: 'QTY_NOT_POSITIVE', message: `明细行 ${lineId} 的核准数量必须大于 0`, lineId });
      continue;
    }
    const remaining = remainingQty(line);
    if (qty > remaining + 1e-9) {
      issues.push({
        code: 'QTY_EXCEEDS_REMAINING',
        message: `明细行 ${lineId} 的核准数量 ${qty} 超过剩余可核准数量 ${remaining}`,
        lineId,
      });
    }
  }

  return issues;
}

/* ------------------------------ 业务（service） --------------------------- */

export function computeApprovalPlan(detail: PurchaseRequestDetail, drafts: readonly LineApprovalDraft[]): ApprovalPlan {
  const lineIndex = new Map<string, PurchaseRequestLine>();
  for (const line of detail.lines) lineIndex.set(line.lineId, line);

  const lines: Array<{ lineId: string; approveQty: number }> = [];
  const rejectedLineIds: string[] = [];
  let approvedAmount = 0;

  for (const draft of drafts) {
    const line = lineIndex.get(draft.lineId);
    if (!line) continue;
    if (draft.decision === 'REJECT') {
      rejectedLineIds.push(draft.lineId);
      continue;
    }
    const qty = Number.isFinite(draft.approveQty) ? draft.approveQty : 0;
    lines.push({ lineId: draft.lineId, approveQty: qty });
    approvedAmount += qty * line.unitPrice;
  }

  const approvedByLine = new Map<string, number>();
  for (const entry of lines) approvedByLine.set(entry.lineId, entry.approveQty);

  const fullyApproved = detail.lines.every(line => {
    if (rejectedLineIds.indexOf(line.lineId) >= 0) return true;
    const extra = approvedByLine.get(line.lineId) ?? 0;
    return line.approvedQty + extra >= line.requestedQty;
  });

  return {
    lines,
    rejectedLineIds,
    approvedAmount: Math.round(approvedAmount * 100) / 100,
    fullyApproved,
  };
}

export function buildApprovePayload(input: ApprovalBatchInput): ApprovePayload {
  return {
    requestId: input.requestId.trim(),
    operator: input.operator.trim(),
    idempotencyKey: input.idempotencyKey.trim(),
    remark: (input.remark ?? '').trim(),
    lines: input.lines.map(line => ({
      lineId: line.lineId.trim(),
      decision: line.decision,
      approveQty: line.decision === 'APPROVE' ? line.approveQty : 0,
      remark: (line.remark ?? '').trim(),
    })),
  };
}

/* ------------------------------- 数据访问（repo） ------------------------- */

export async function fetchPurchaseRequest(
  fetchImpl: FetchLike,
  requestId: string,
  basePath: string = PURCHASE_APPROVAL_BASE_PATH,
): Promise<PurchaseRequestDetail> {
  const issues = validateRequestId(requestId);
  if (issues.length > 0) {
    const first = issues[0] as ValidationIssue;
    throw new PurchaseApprovalApiError(first.code, first.message, 0);
  }

  const response = await fetchImpl(detailUrl(requestId, basePath), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new PurchaseApprovalApiError('DETAIL_HTTP_ERROR', `读取采购申请失败（HTTP ${response.status}）`, response.status);
  }

  let parsed: unknown = null;
  try {
    parsed = await response.json();
  } catch {
    parsed = null;
  }

  const detail = normalizePurchaseRequest(parsed);
  if (!detail) {
    throw new PurchaseApprovalApiError('DETAIL_INVALID', '采购申请数据结构非法，缺少 requestId 字段', response.status);
  }
  return detail;
}

export async function postPurchaseApproval(
  fetchImpl: FetchLike,
  payload: ApprovePayload,
  basePath: string = PURCHASE_APPROVAL_BASE_PATH,
): Promise<ApprovalResult> {
  const response = await fetchImpl(approveUrl(payload.requestId, basePath), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'Idempotency-Key': payload.idempotencyKey,
    },
    body: JSON.stringify(payload),
  });

  if (response.status === 409) {
    return {
      requestId: payload.requestId,
      status: 'PARTIALLY_APPROVED',
      approvedAmount: 0,
      duplicate: true,
      traceId: payload.idempotencyKey,
    };
  }

  if (!response.ok) {
    throw new PurchaseApprovalApiError('APPROVE_HTTP_ERROR', `提交核准失败（HTTP ${response.status}）`, response.status);
  }

  let parsed: unknown = null;
  try {
    parsed = await response.json();
  } catch {
    parsed = null;
  }

  const parsedRecord: Record<string, unknown> | null = isRecord(parsed) ? parsed : null;
  const nested = parsedRecord ? parsedRecord['data'] : null;
  const source: Record<string, unknown> = isRecord(nested) ? nested : parsedRecord ?? {};

  return {
    requestId: asString(source['requestId'], payload.requestId),
    status: asStatus(source['status']),
    approvedAmount: asNumber(source['approvedAmount']),
    duplicate: source['duplicate'] === true,
    traceId: asString(source['traceId'], payload.idempotencyKey),
  };
}

/* --------------------------- handler 编排（纯函数） ------------------------ */

export async function submitPurchaseApproval(
  fetchImpl: FetchLike,
  input: ApprovalBatchInput,
  detail: PurchaseRequestDetail,
  basePath: string = PURCHASE_APPROVAL_BASE_PATH,
): Promise<ApprovalResult> {
  const issues = validateApprovalInput(input, detail);
  if (issues.length > 0) {
    const first = issues[0] as ValidationIssue;
    throw new PurchaseApprovalApiError(first.code, first.message, 0);
  }
  const payload = buildApprovePayload(input);
  return postPurchaseApproval(fetchImpl, payload, basePath);
}

/* ------------------------------- 页面状态工具 ----------------------------- */

export function createIdempotencyKey(requestId: string, seed: number = Date.now()): string {
  const random = Math.random().toString(36).slice(2, 10);
  const raw = `pa-${requestId}-${seed}-${random}`;
  return raw.replace(/[^A-Za-z0-9:_-]/g, '-').slice(0, 128);
}

export interface DraftState {
  selected: boolean;
  decision: LineApprovalDecision;
  approveQty: number;
  remark: string;
}

export function buildInitialDrafts(detail: PurchaseRequestDetail): Record<string, DraftState> {
  const drafts: Record<string, DraftState> = {};
  for (const line of detail.lines) {
    const remaining = remainingQty(line);
    drafts[line.lineId] = {
      selected: remaining > 0,
      decision: 'APPROVE',
      approveQty: remaining,
      remark: '',
    };
  }
  return drafts;
}

function getDraft(drafts: Record<string, DraftState>, lineId: string): DraftState {
  const found = drafts[lineId];
  if (found) return found;
  return { selected: false, decision: 'APPROVE', approveQty: 0, remark: '' };
}

export function collectSelectedDrafts(
  detail: PurchaseRequestDetail,
  drafts: Record<string, DraftState>,
): LineApprovalDraft[] {
  const result: LineApprovalDraft[] = [];
  for (const line of detail.lines) {
    const draft = getDraft(drafts, line.lineId);
    if (!draft.selected) continue;
    result.push({
      lineId: line.lineId,
      decision: draft.decision,
      approveQty: draft.decision === 'APPROVE' ? draft.approveQty : 0,
      remark: draft.remark,
    });
  }
  return result;
}

function toFailure(error: unknown): Failure {
  if (error instanceof PurchaseApprovalApiError) {
    return { code: error.code, message: error.message };
  }
  if (error instanceof Error) {
    return { code: 'UNEXPECTED_ERROR', message: error.message };
  }
  return { code: 'UNEXPECTED_ERROR', message: String(error) };
}

function toNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/* --------------------------------- 页面 ---------------------------------- */

export interface PurchaseApprovalPageProps {
  requestId: string;
  operator: string;
  apiBasePath?: string;
  fetchImpl?: FetchLike;
  idempotencyKey?: string;
  remark?: string;
}

export function PurchaseApprovalPage(props: PurchaseApprovalPageProps): React.ReactElement {
  const {
    requestId,
    operator,
    apiBasePath = PURCHASE_APPROVAL_BASE_PATH,
    fetchImpl,
    idempotencyKey,
    remark = '',
  } = props;

  const [detail, setDetail] = React.useState<PurchaseRequestDetail | null>(null);
  const [drafts, setDrafts] = React.useState<Record<string, DraftState>>({});
  const [loading, setLoading] = React.useState<boolean>(true);
  const [loadError, setLoadError] = React.useState<Failure | null>(null);
  const [issues, setIssues] = React.useState<ValidationIssue[]>([]);
  const [submitting, setSubmitting] = React.useState<boolean>(false);
  const [submitError, setSubmitError] = React.useState<Failure | null>(null);
  const [submitResult, setSubmitResult] = React.useState<ApprovalResult | null>(null);
  const [currentKey, setCurrentKey] = React.useState<string>(() => idempotencyKey ?? createIdempotencyKey(requestId));

  React.useEffect(() => {
    let cancelled = false;
    const run = async (): Promise<void> => {
      setLoading(true);
      setLoadError(null);
      try {
        const client = resolveFetch(fetchImpl);
        const loaded = await fetchPurchaseRequest(client, requestId, apiBasePath);
        if (cancelled) return;
        setDetail(loaded);
        setDrafts(buildInitialDrafts(loaded));
      } catch (error) {
        if (cancelled) return;
        setDetail(null);
        setDrafts({});
        setLoadError(toFailure(error));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [requestId, apiBasePath, fetchImpl]);

  const updateDraft = React.useCallback((lineId: string, patch: Partial<DraftState>): void => {
    setDrafts(prev => {
      const current = getDraft(prev, lineId);
      return { ...prev, [lineId]: { ...current, ...patch } };
    });
  }, []);

  const plan = React.useMemo<ApprovalPlan | null>(() => {
    if (!detail) return null;
    return computeApprovalPlan(detail, collectSelectedDrafts(detail, drafts));
  }, [detail, drafts]);

  const handleReset = React.useCallback((): void => {
    if (!detail) return;
    setDrafts(buildInitialDrafts(detail));
    setIssues([]);
    setSubmitError(null);
    setSubmitResult(null);
  }, [detail]);

  const handleSubmit = React.useCallback((): void => {
    if (!detail) {
      setSubmitError({ code: 'DETAIL_NOT_LOADED', message: '采购申请尚未加载完成，无法提交核准' });
      return;
    }
    setSubmitError(null);
    setSubmitResult(null);

    const input: ApprovalBatchInput = {
      requestId,
      operator,
      idempotencyKey: currentKey,
      lines: collectSelectedDrafts(detail, drafts),
      remark,
    };

    const found = validateApprovalInput(input, detail);
    setIssues(found);
    if (found.length > 0) return;

    let client: FetchLike;
    try {
      client = resolveFetch(fetchImpl);
    } catch (error) {
      setSubmitError(toFailure(error));
      return;
    }

    setSubmitting(true);
    void submitPurchaseApproval(client, input, detail, apiBasePath)
      .then((result): void => {
        setSubmitResult(result);
        if (!result.duplicate) {
          setCurrentKey(createIdempotencyKey(requestId));
        }
      })
      .catch((error: unknown): void => {
        setSubmitError(toFailure(error));
      })
      .finally((): void => {
        setSubmitting(false);
      });
  }, [detail, drafts, requestId, operator, currentKey, remark, fetchImpl, apiBasePath]);

  return (
    <div className='purchase-approval' data-testid='purchase-approval-page'>
      <header className='purchase-approval__header'>
        <h1 className='purchase-approval__title'>采购申请部分核准</h1>
        <span className='purchase-approval__status' data-testid='purchase-approval-status'>
          {detail ? STATUS_TEXT[detail.status] : loading ? '加载中' : '未加载'}
        </span>
      </header>

      {detail ? (
        <section className='purchase-approval__meta' data-testid='purchase-approval-meta'>
          <dl>
            <div>
              <dt>申请单号</dt>
              <dd>{detail.code}</dd>
            </div>
            <div>
              <dt>申请人</dt>
              <dd>{detail.applicant}</dd>
            </div>
            <div>
              <dt>供应商</dt>
              <dd>{detail.supplierName}</dd>
            </div>
            <div>
              <dt>核准人</dt>
              <dd>{operator}</dd>
            </div>
          </dl>
        </section>
      ) : null}

      {loading ? <p data-testid='purchase-approval-loading'>正在加载采购申请…</p> : null}

      {loadError ? (
        <p role='alert' data-testid='purchase-approval-load-error'>
          {`[${loadError.code}] ${loadError.message}`}
        </p>
      ) : null}

      {detail ? (
        <table className='purchase-approval__table' data-testid='purchase-approval-lines'>
          <thead>
            <tr>
              <th scope='col'>选择</th>
              <th scope='col'>物料</th>
              <th scope='col'>申请数量</th>
              <th scope='col'>已核准</th>
              <th scope='col'>剩余可核准</th>
              <th scope='col'>本次核准数量</th>
              <th scope='col'>结论</th>
              <th scope='col'>备注</th>
            </tr>
          </thead>
          <tbody>
            {detail.lines.map(line => {
              const draft = getDraft(drafts, line.lineId);
              const remaining = remainingQty(line);
              return (
                <tr key={line.lineId} data-testid={`purchase-approval-line-${line.lineId}`}>
                  <td>
                    <input
                      type='checkbox'
                      aria-label={`选择明细行 ${line.materialName}`}
                      checked={draft.selected}
                      onChange={event => updateDraft(line.lineId, { selected: event.target.checked })}
                    />
                  </td>
                  <td>
                    {line.materialName}
                    <small className='purchase-approval__unit'>{` / ${line.unit}`}</small>
                  </td>
                  <td>{line.requestedQty}</td>
                  <td>{line.approvedQty}</td>
                  <td>{remaining}</td>
                  <td>
                    <input
                      type='number'
                      min={0}
                      max={remaining}
                      step={1}
                      aria-label={`明细行 ${line.materialName} 核准数量`}
                      value={draft.approveQty}
                      disabled={!draft.selected || draft.decision === 'REJECT'}
                      onChange={event => updateDraft(line.lineId, { approveQty: toNumber(event.target.value) })}
                    />
                  </td>
                  <td>
                    <select
                      aria-label={`明细行 ${line.materialName} 核准结论`}
                      value={draft.decision}
                      disabled={!draft.selected}
                      onChange={event =>
                        updateDraft(line.lineId, { decision: event.target.value === 'REJECT' ? 'REJECT' : 'APPROVE' })
                      }
                    >
                      <option value='APPROVE'>核准</option>
                      <option value='REJECT'>驳回</option>
                    </select>
                  </td>
                  <td>
                    <input
                      type='text'
                      aria-label={`明细行 ${line.materialName} 备注`}
                      value={draft.remark}
                      disabled={!draft.selected}
                      onChange={event => updateDraft(line.lineId, { remark: event.target.value })}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : null}

      {plan ? (
        <section className='purchase-approval__summary' data-testid='purchase-approval-summary'>
          <p>{`本次核准金额合计：¥${plan.approvedAmount.toFixed(2)}`}</p>
          <p>{`是否全部核准：${plan.fullyApproved ? '是' : '否（存在部分核准或驳回行）'}`}</p>
          <p>{`提交行数：${plan.lines.length}，驳回行数：${plan.rejectedLineIds.length}`}</p>
        </section>
      ) : null}

      {issues.length > 0 ? (
        <ul className='purchase-approval__issues' role='alert' data-testid='purchase-approval-issues'>
          {issues.map((issue, index) => (
            <li key={`${issue.code}-${issue.lineId ?? index}`}>{`[${issue.code}] ${issue.message}`}</li>
          ))}
        </ul>
      ) : null}

      {submitError ? (
        <p role='alert' data-testid='purchase-approval-submit-error'>
          {`[${submitError.code}] ${submitError.message}`}
        </p>
      ) : null}

      {submitResult ? (
        <p data-testid='purchase-approval-result'>
          {submitResult.duplicate
            ? `幂等命中：该核准（幂等键 ${submitResult.traceId}）已提交过，本次未重复入账`
            : `核准成功：单据状态 ${STATUS_TEXT[submitResult.status]}，核准金额 ¥${submitResult.approvedAmount.toFixed(2)}`}
        </p>
      ) : null}

      <footer className='purchase-approval__actions'>
        <button
          type='button'
          onClick={handleSubmit}
          disabled={submitting || !detail}
          data-testid='purchase-approval-submit'
        >
          {submitting ? '提交中…' : '提交核准'}
        </button>
        <button
          type='button'
          onClick={handleReset}
          disabled={submitting || !detail}
          data-testid='purchase-approval-reset'
        >
          重置
        </button>
        <span className='purchase-approval__key' data-testid='purchase-approval-idempotency-key'>
          {`幂等键：${currentKey}`}
        </span>
      </footer>
    </div>
  );
}

export default PurchaseApprovalPage;
