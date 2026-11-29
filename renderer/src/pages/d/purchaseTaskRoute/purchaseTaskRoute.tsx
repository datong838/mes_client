import * as React from 'react';

/**
 * D.page.purchaseTaskRoute（模块 TNET / 域 page）
 * 页面：从采购需求到收货的采购任务路由。
 * 分层：handler（组件内入参校验 + 编排）/ service（PurchaseTaskRouteService 业务）/ repo（HttpTransport，默认 fetch 真接口，不 mock）。
 */

export type RouteErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'INVALID_RESPONSE'
  | 'UNKNOWN_ERROR';

export interface RouteError {
  readonly code: RouteErrorCode;
  readonly message: string;
}

export class PurchaseTaskRouteError extends Error {
  readonly code: RouteErrorCode;

  constructor(code: RouteErrorCode, message: string) {
    super(message);
    this.name = 'PurchaseTaskRouteError';
    this.code = code;
  }
}

export type StepStatus = 'pending' | 'active' | 'done' | 'failed';

export interface PurchaseTaskRouteStep {
  readonly code: string;
  readonly name: string;
  readonly status: StepStatus;
  readonly updatedAt?: string;
}

export interface PurchaseTaskRouteView {
  readonly purchaseTaskId: string;
  readonly purchaseDemandId: string;
  readonly supplierQuotationId: string | null;
  readonly currentStepCode: string;
  readonly steps: readonly PurchaseTaskRouteStep[];
}

export const PURCHASE_TASK_ROUTE_ENDPOINT = '/api/tnet/purchase-task-route';

const CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/;
const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

const STEP_STATUSES: readonly StepStatus[] = ['pending', 'active', 'done', 'failed'];

const STEP_STATUS_LABEL: Record<StepStatus, string> = {
  pending: '待处理',
  active: '进行中',
  done: '已完成',
  failed: '异常',
};

/* ------------------------------- 入参校验 -------------------------------- */

export function validatePurchaseTaskId(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new PurchaseTaskRouteError('VALIDATION_ERROR', 'purchaseTaskId 不能为空');
  }
  const trimmed = value.trim();
  if (!CODE_PATTERN.test(trimmed)) {
    throw new PurchaseTaskRouteError(
      'VALIDATION_ERROR',
      'purchaseTaskId 格式非法，仅允许字母、数字、下划线和连字符',
    );
  }
  return trimmed;
}

export function validateStepCode(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new PurchaseTaskRouteError('VALIDATION_ERROR', 'targetStepCode 不能为空');
  }
  const trimmed = value.trim();
  if (!CODE_PATTERN.test(trimmed)) {
    throw new PurchaseTaskRouteError(
      'VALIDATION_ERROR',
      'targetStepCode 格式非法，仅允许字母、数字、下划线和连字符',
    );
  }
  return trimmed;
}

export function validateRequestId(value: unknown): string {
  if (typeof value !== 'string' || !REQUEST_ID_PATTERN.test(value)) {
    throw new PurchaseTaskRouteError(
      'VALIDATION_ERROR',
      'requestId 格式非法，需为 8-64 位字母、数字、下划线或连字符',
    );
  }
  return value;
}

let requestSeq = 0;

export function createRequestId(): string {
  const cryptoRef = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (cryptoRef !== undefined && typeof cryptoRef.randomUUID === 'function') {
    return cryptoRef.randomUUID();
  }
  requestSeq += 1;
  return `req-${Date.now().toString(36)}-${requestSeq.toString(36)}`;
}

/* ------------------------------- repo 层 -------------------------------- */

export interface HttpRequest {
  readonly url: string;
  readonly method: 'GET' | 'POST';
  readonly body?: unknown;
}

export interface HttpResponse {
  readonly status: number;
  readonly body: unknown;
}

export type HttpTransport = (request: HttpRequest) => Promise<HttpResponse>;

interface FetchResponseLike {
  readonly status: number;
  text(): Promise<string>;
}

interface FetchInitLike {
  method: string;
  headers: Record<string, string>;
  body?: string;
}

type FetchLike = (input: string, init?: FetchInitLike) => Promise<FetchResponseLike>;

export function createFetchTransport(): HttpTransport {
  return async (request: HttpRequest): Promise<HttpResponse> => {
    const fetchImpl = (globalThis as { fetch?: unknown }).fetch;
    if (typeof fetchImpl !== 'function') {
      throw new PurchaseTaskRouteError(
        'NETWORK_ERROR',
        '当前运行环境不支持 fetch，无法访问采购任务路由接口',
      );
    }
    const fetchLike = fetchImpl as FetchLike;
    const init: FetchInitLike = {
      method: request.method,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    };
    if (request.body !== undefined) {
      init.body = JSON.stringify(request.body);
    }
    let response: FetchResponseLike;
    try {
      response = await fetchLike(request.url, init);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new PurchaseTaskRouteError(
        'NETWORK_ERROR',
        `请求采购任务路由接口失败：${message}`,
      );
    }
    const text = await response.text();
    let parsed: unknown = null;
    if (text.length > 0) {
      try {
        parsed = JSON.parse(text) as unknown;
      } catch {
        throw new PurchaseTaskRouteError('INVALID_RESPONSE', '接口返回内容不是合法 JSON');
      }
    }
    return { status: response.status, body: parsed };
  };
}

/* ----------------------------- 响应解析 -------------------------------- */

function unwrapPayload(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new PurchaseTaskRouteError('INVALID_RESPONSE', '接口响应体不是对象');
  }
  const record = body as Record<string, unknown>;
  const data = record['data'];
  if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
    return data as Record<string, unknown>;
  }
  return record;
}

function requireStringField(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new PurchaseTaskRouteError('INVALID_RESPONSE', `接口响应字段 ${field} 非法`);
  }
  return value;
}

function isStepStatus(value: unknown): value is StepStatus {
  return typeof value === 'string' && (STEP_STATUSES as readonly string[]).includes(value);
}

export function parsePurchaseTaskRouteView(body: unknown): PurchaseTaskRouteView {
  const record = unwrapPayload(body);
  const purchaseTaskId = requireStringField(record['purchaseTaskId'], 'purchaseTaskId');
  const purchaseDemandId = requireStringField(record['purchaseDemandId'], 'purchaseDemandId');
  const currentStepCode = requireStringField(record['currentStepCode'], 'currentStepCode');

  const rawQuotationId = record['supplierQuotationId'];
  const supplierQuotationId =
    typeof rawQuotationId === 'string' && rawQuotationId.trim().length > 0 ? rawQuotationId : null;

  const rawSteps = record['steps'];
  if (!Array.isArray(rawSteps) || rawSteps.length === 0) {
    throw new PurchaseTaskRouteError('INVALID_RESPONSE', '接口响应字段 steps 非法');
  }

  const steps: PurchaseTaskRouteStep[] = (rawSteps as unknown[]).map((item, index) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new PurchaseTaskRouteError('INVALID_RESPONSE', `接口响应字段 steps[${index}] 非法`);
    }
    const step = item as Record<string, unknown>;
    const status = step['status'];
    if (!isStepStatus(status)) {
      throw new PurchaseTaskRouteError(
        'INVALID_RESPONSE',
        `接口响应字段 steps[${index}].status 非法`,
      );
    }
    const parsedStep: PurchaseTaskRouteStep = {
      code: requireStringField(step['code'], `steps[${index}].code`),
      name: requireStringField(step['name'], `steps[${index}].name`),
      status,
    };
    const updatedAt = step['updatedAt'];
    if (typeof updatedAt === 'string' && updatedAt.length > 0) {
      return { ...parsedStep, updatedAt };
    }
    return parsedStep;
  });

  return { purchaseTaskId, purchaseDemandId, supplierQuotationId, currentStepCode, steps };
}

export function nextStepCode(view: PurchaseTaskRouteView): string | null {
  const index = view.steps.findIndex((step) => step.code === view.currentStepCode);
  if (index < 0) {
    return null;
  }
  const next = view.steps[index + 1];
  return next === undefined ? null : next.code;
}

export function toRouteError(error: unknown): RouteError {
  if (error instanceof PurchaseTaskRouteError) {
    return { code: error.code, message: error.message };
  }
  if (error instanceof Error) {
    return { code: 'UNKNOWN_ERROR', message: error.message };
  }
  return { code: 'UNKNOWN_ERROR', message: '未知错误' };
}

/* ------------------------------- service 层 ---------------------------- */

export interface AdvancePurchaseTaskInput {
  readonly purchaseTaskId: string;
  readonly targetStepCode: string;
  readonly requestId?: string;
}

export interface AdvancePurchaseTaskResult {
  readonly requestId: string;
  readonly duplicated: boolean;
  readonly view: PurchaseTaskRouteView;
}

export class PurchaseTaskRouteService {
  private readonly transport: HttpTransport;
  private readonly submittedRequests = new Map<string, AdvancePurchaseTaskResult>();

  constructor(transport: HttpTransport = createFetchTransport()) {
    this.transport = transport;
  }

  async load(purchaseTaskId: string): Promise<PurchaseTaskRouteView> {
    const taskId = validatePurchaseTaskId(purchaseTaskId);
    const response = await this.transport({
      url: `${PURCHASE_TASK_ROUTE_ENDPOINT}/${encodeURIComponent(taskId)}`,
      method: 'GET',
    });
    if (response.status === 404) {
      throw new PurchaseTaskRouteError('NOT_FOUND', `采购任务 ${taskId} 不存在`);
    }
    if (response.status >= 400) {
      throw new PurchaseTaskRouteError(
        'SERVER_ERROR',
        `加载采购任务路由失败，HTTP ${response.status}`,
      );
    }
    return parsePurchaseTaskRouteView(response.body);
  }

  async advance(input: AdvancePurchaseTaskInput): Promise<AdvancePurchaseTaskResult> {
    const taskId = validatePurchaseTaskId(input.purchaseTaskId);
    const targetStepCode = validateStepCode(input.targetStepCode);
    const requestId =
      input.requestId === undefined ? createRequestId() : validateRequestId(input.requestId);

    const cached = this.submittedRequests.get(requestId);
    if (cached !== undefined) {
      return { requestId: cached.requestId, duplicated: true, view: cached.view };
    }

    const response = await this.transport({
      url: `${PURCHASE_TASK_ROUTE_ENDPOINT}/${encodeURIComponent(taskId)}/advance`,
      method: 'POST',
      body: { purchaseTaskId: taskId, targetStepCode, requestId },
    });
    if (response.status >= 400) {
      throw new PurchaseTaskRouteError(
        'SERVER_ERROR',
        `推进采购任务节点失败，HTTP ${response.status}`,
      );
    }

    const view = parsePurchaseTaskRouteView(response.body);
    const result: AdvancePurchaseTaskResult = { requestId, duplicated: false, view };
    this.submittedRequests.set(requestId, result);
    return result;
  }
}

/* ------------------------------- handler/UI ---------------------------- */

export interface PurchaseTaskRoutePageProps {
  readonly purchaseTaskId: string;
  readonly service?: PurchaseTaskRouteService;
}

export function PurchaseTaskRoutePage(props: PurchaseTaskRoutePageProps): React.ReactElement {
  const service = React.useMemo(
    () => props.service ?? new PurchaseTaskRouteService(),
    [props.service],
  );
  const [view, setView] = React.useState<PurchaseTaskRouteView | null>(null);
  const [error, setError] = React.useState<RouteError | null>(null);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [submitting, setSubmitting] = React.useState<boolean>(false);

  const load = React.useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const data = await service.load(props.purchaseTaskId);
      setView(data);
    } catch (caught) {
      setView(null);
      setError(toRouteError(caught));
    } finally {
      setLoading(false);
    }
  }, [service, props.purchaseTaskId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleAdvance = React.useCallback(async (): Promise<void> => {
    if (view === null || submitting) {
      return;
    }
    const target = nextStepCode(view);
    if (target === null) {
      setError({ code: 'VALIDATION_ERROR', message: '当前任务已完成，没有可推进的节点' });
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const result = await service.advance({
        purchaseTaskId: view.purchaseTaskId,
        targetStepCode: target,
      });
      setView(result.view);
    } catch (caught) {
      setError(toRouteError(caught));
    } finally {
      setSubmitting(false);
    }
  }, [view, submitting, service]);

  return (
    <section className={'purchase-task-route'} data-testid={'purchase-task-route-page'}>
      <header className={'purchase-task-route__header'}>
        <h1 className={'purchase-task-route__title'}>{'采购任务路由'}</h1>
        <p className={'purchase-task-route__subtitle'}>
          {'从采购需求到收货的全流程节点跟踪'}
        </p>
      </header>

      {error !== null ? (
        <div
          className={'purchase-task-route__error'}
          role={'alert'}
          data-testid={'purchase-task-route-error'}
        >
          <span className={'purchase-task-route__error-code'}>{error.code}</span>
          <span className={'purchase-task-route__error-message'}>{error.message}</span>
          <button
            type={'button'}
            onClick={() => {
              void load();
            }}
            data-testid={'purchase-task-route-retry'}
          >
            {'重试'}
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className={'purchase-task-route__loading'} data-testid={'purchase-task-route-loading'}>
          {'加载中…'}
        </div>
      ) : null}

      {view !== null ? (
        <div className={'purchase-task-route__body'} data-testid={'purchase-task-route-body'}>
          <dl className={'purchase-task-route__meta'}>
            <dt>{'采购任务'}</dt>
            <dd data-testid={'purchase-task-route-task-id'}>{view.purchaseTaskId}</dd>
            <dt>{'采购需求'}</dt>
            <dd data-testid={'purchase-task-route-demand-id'}>{view.purchaseDemandId}</dd>
            <dt>{'供应商报价'}</dt>
            <dd data-testid={'purchase-task-route-quotation-id'}>
              {view.supplierQuotationId ?? '-'}
            </dd>
            <dt>{'当前节点'}</dt>
            <dd data-testid={'purchase-task-route-current-step'}>{view.currentStepCode}</dd>
          </dl>

          <ol className={'purchase-task-route__steps'} data-testid={'purchase-task-route-steps'}>
            {view.steps.map((step) => (
              <li
                key={step.code}
                className={`purchase-task-route__step purchase-task-route__step--${step.status}`}
                data-status={step.status}
                data-testid={`purchase-task-route-step-${step.code}`}
              >
                <span className={'purchase-task-route__step-name'}>{step.name}</span>
                <span className={'purchase-task-route__step-status'}>
                  {STEP_STATUS_LABEL[step.status]}
                </span>
              </li>
            ))}
          </ol>

          <button
            type={'button'}
            className={'purchase-task-route__advance'}
            disabled={submitting || nextStepCode(view) === null}
            onClick={() => {
              void handleAdvance();
            }}
            data-testid={'purchase-task-route-advance'}
          >
            {submitting ? '提交中…' : '推进到下一节点'}
          </button>
        </div>
      ) : null}
    </section>
  );
}

export default PurchaseTaskRoutePage;
