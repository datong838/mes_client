import * as React from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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

/** 后端 GET purchase-task-route 的真实返回：采购单进度清单（不是单任务节点路由） */
export interface PurchaseTaskRow {
  taskId: string;
  status: string;
  operator: string;
  createdAt: string;
  remark: string;
}

export interface PurchaseTaskRoutePageProps {
  /** 兼容旧契约：路由不再传该参数，页面改为拉清单 */
  readonly purchaseTaskId?: string;
  readonly service?: PurchaseTaskRouteService;
}

const STATUS_TEXT: Record<string, string> = {
  DONE: '已完成收货',
  IN_PROGRESS: '部分收货',
  PLANNED: '未收货',
};

function normalizeTaskRow(raw: Record<string, unknown>, idx: number): PurchaseTaskRow {
  const taskId = typeof raw.taskId === 'string' ? raw.taskId.trim() : '';
  if (taskId === '') {
    throw new Error(`tasks[${idx}].taskId 为空`);
  }
  return {
    taskId,
    status: typeof raw.status === 'string' ? raw.status : '',
    operator: typeof raw.operator === 'string' ? raw.operator : '',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
    remark: typeof raw.remark === 'string' ? raw.remark : '',
  };
}

export function PurchaseTaskRoutePage(_props: PurchaseTaskRoutePageProps): React.ReactElement {
  const [rows, setRows] = React.useState<PurchaseTaskRow[]>([]);
  const [error, setError] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);
  const [selected, setSelected] = React.useState<PurchaseTaskRow | null>(null);

  const load = React.useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${PURCHASE_TASK_ROUTE_ENDPOINT}?page=1&pageSize=50`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const body: unknown = await res.json();
      const record = body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : {};
      const data = record.data !== null && typeof record.data === 'object' ? (record.data as Record<string, unknown>) : record;
      const rawTasks = Array.isArray(data.tasks) ? data.tasks : [];
      setRows(rawTasks.map((t, i) => normalizeTaskRow(t as Record<string, unknown>, i)));
    } catch (caught) {
      setRows([]);
      setError(caught instanceof Error ? caught.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const doneCount = rows.filter((r) => r.status === 'DONE').length;
  const doingCount = rows.filter((r) => r.status === 'IN_PROGRESS').length;

  return (
    <section className={'purchase-task-route'} data-testid={'purchase-task-route-page'}>
      <ProtoPage
        eyebrow="PUR-06 / 采购任务路由"
        title="采购任务路由"
        hint={
          <>
            按采购单看收货进度：订货多少、已收多少、还差多少。一单采购跨六个岗（编制 → 定标 → 签发 → 供应商确认 → 收货 → 检验），
            接力最怕「以为对方接了」，所以要能一眼看出这一单卡在哪一步。
          </>
        }
        tabs={[
          { label: '采购需求分配', path: '/page/purchase-demand-allocation' },
          { label: '采购价格调整', path: '/page/purchase-revision' },
          { label: '采购到货差异', path: '/page/purchase-arrival-difference-workspace' },
          { label: '采购任务路由（本步骤）', path: '/page/purchase-task-route', current: true },
        ]}
        steps={[
          { title: '提需求', owner: '需求岗' },
          { title: '比价定标', owner: '采购' },
          { title: '签发下单', owner: '采购主管', state: 'current' },
          { title: '到货验收', owner: '收货岗' },
          { title: '结算付款', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '采购单', value: `${rows.length} 张` },
              { label: '已收齐', value: `${doneCount} 张`, tone: 'green' },
              { label: '部分收货', value: `${doingCount} 张`, tone: 'amber' },
            ]}
          />
        }
      >
        <div className="toolbar">
          <button type="button" onClick={() => void load()} disabled={loading} data-testid={'purchase-task-route-refresh'}>
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>

        {error !== '' ? (
          <div className="notice" role="alert" data-testid={'purchase-task-route-error'}>
            <span>{error}</span>
            <button type="button" onClick={() => void load()} data-testid={'purchase-task-route-retry'}>
              重试
            </button>
          </div>
        ) : null}

        <ProtoSection
          title="采购单收货进度"
          meta={`共 ${rows.length} 张`}
          lead="「1 行 · 收 0/3000」这种备注是这一单的真实进度：几行明细、收了多少、订了多少。收货没齐通常是还没到货，不是账错了。"
        >
          <div className="table-scroll">
            <table data-testid={'purchase-task-route-table'}>
              <thead>
                <tr>
                  <th>采购单号</th>
                  <th>状态</th>
                  <th>制单人</th>
                  <th>制单日期</th>
                  <th>进度（行数 · 已收/订货）</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} data-testid={'purchase-task-route-loading'}>
                      {loading ? '加载中…' : '暂无采购单'}
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr
                      key={r.taskId}
                      data-testid={`purchase-task-route-step-${r.taskId}`}
                      onClick={() => setSelected(r)}
                    >
                      <td>{r.taskId}</td>
                      <td>{STATUS_TEXT[r.status] ?? r.status ?? '—'}</td>
                      <td>{r.operator || '—'}</td>
                      <td>{r.createdAt || '—'}</td>
                      <td>{r.remark || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </ProtoSection>

        {selected !== null ? (
          <ProtoSection
            title={`采购单详情 · ${selected.taskId}`}
            meta={STATUS_TEXT[selected.status] ?? selected.status}
            bleed={false}
            aside={
              <button type="button" onClick={() => setSelected(null)}>
                关闭
              </button>
            }
          >
            <div data-testid={'purchase-task-route-body'}>
              <dl className={'purchase-task-route__meta'}>
                <dt>采购单号</dt>
                <dd data-testid={'purchase-task-route-task-id'}>{selected.taskId}</dd>
                <dt>收货状态</dt>
                <dd data-testid={'purchase-task-route-current-step'}>
                  {STATUS_TEXT[selected.status] ?? selected.status}
                </dd>
                <dt>制单人</dt>
                <dd>{selected.operator || '—'}</dd>
                <dt>制单日期</dt>
                <dd>{selected.createdAt || '—'}</dd>
                <dt>进度</dt>
                <dd data-testid={'purchase-task-route-steps'}>{selected.remark || '—'}</dd>
              </dl>
            </div>
          </ProtoSection>
        ) : null}

        <ProtoSection title="这页的口径" bleed={false} meta="2 条">
          <p>
            <strong>收货进度不是节点状态。</strong> 「已收齐」= 累计收货 ≥ 订货量，这是实打实的数量；节点推进只表示责任交到哪一步，不代表货到了。
          </p>
          <p>
            <strong>部分收货要盯剩余量。</strong> 收了一半就停的单，要么在等下一车，要么供应商交不出。这两种在到货差异页要定性，不能一直挂着。
          </p>
        </ProtoSection>
      </ProtoPage>
    </section>
  );
}

export default PurchaseTaskRoutePage;
