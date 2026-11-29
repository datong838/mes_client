import * as React from 'react';

/**
 * D.page.orderAssist（模块 TNET / 域 page）
 * 页面：订单辅助 —— 整理交付沟通内容。
 *
 * 依赖约定：
 *  - T-D2-api-client：类型化 HTTP 客户端，通过 props 注入接真 API（不 mock）
 *  - T-D1-shell：桌面壳 main/preload，本页仅使用注入的 client，不直接触碰 IPC
 *  - T-F1-workbench-home：工作台首页注册本页面路由（默认导出组件）
 *  - T-order.applyApprovedChange：审批变更服务；本页只读整理沟通内容，不直接调用写接口
 *
 * 分层：
 *  - handler：createOrderAssistHandler（入参校验 + 编排 + 错误码）
 *  - service：createOrderAssistService（业务逻辑 + 幂等）
 *  - repo：ApiClient.get（数据访问）
 */

export const ORDER_ASSIST_API_PATH = '/tnet/page/orderAssist';

export type OrderAssistErrorCode =
  | 'INVALID_ARGUMENT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UPSTREAM_ERROR';

export interface OrderAssistSuccess<T> {
  readonly ok: true;
  readonly data: T;
}

export interface OrderAssistFailure {
  readonly ok: false;
  readonly code: OrderAssistErrorCode;
  readonly message: string;
}

export type OrderAssistResult<T> = OrderAssistSuccess<T> | OrderAssistFailure;

/** T-D2-api-client 约定的类型化 HTTP 客户端最小面。 */
export interface ApiClient {
  get<T>(path: string, params?: Readonly<Record<string, string>>): Promise<T>;
}

export interface OrderAssistQuery {
  readonly tenantId: string;
  readonly orderId: string;
  readonly requestId?: string;
}

export const MESSAGE_CHANNELS = ['IM', 'MAIL', 'PHONE', 'SYSTEM'] as const;

export type MessageChannel = (typeof MESSAGE_CHANNELS)[number];

export interface OrderAssistMessage {
  readonly id: string;
  readonly channel: MessageChannel;
  readonly sender: string;
  readonly content: string;
  readonly createdAt: string;
}

export interface OrderAssistDelivery {
  readonly orderId: string;
  readonly orderNo: string;
  readonly status: string;
  readonly summary: string;
  readonly updatedAt: string;
  readonly messages: readonly OrderAssistMessage[];
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function fail(code: OrderAssistErrorCode, message: string): OrderAssistFailure {
  return { ok: false, code, message };
}

/** handler 第一层：入参校验。 */
export function parseOrderAssistQuery(raw: unknown): OrderAssistResult<OrderAssistQuery> {
  if (!isRecord(raw)) {
    return fail('INVALID_ARGUMENT', '查询参数必须是对象');
  }
  const tenantId = readString(raw.tenantId);
  if (tenantId === null || !ID_PATTERN.test(tenantId)) {
    return fail('INVALID_ARGUMENT', 'tenantId 非法：需为 1-64 位字母、数字、下划线或短横线');
  }
  const orderId = readString(raw.orderId);
  if (orderId === null || !ID_PATTERN.test(orderId)) {
    return fail('INVALID_ARGUMENT', 'orderId 非法：需为 1-64 位字母、数字、下划线或短横线');
  }
  const rawRequestId = raw.requestId;
  if (rawRequestId === undefined || rawRequestId === null) {
    return { ok: true, data: { tenantId, orderId } };
  }
  const requestId = readString(rawRequestId);
  if (requestId === null || requestId.length > 128) {
    return fail('INVALID_ARGUMENT', 'requestId 非法：需为 1-128 位非空字符串');
  }
  return { ok: true, data: { tenantId, orderId, requestId } };
}

function normalizeChannel(value: unknown): MessageChannel {
  if (typeof value === 'string') {
    for (const channel of MESSAGE_CHANNELS) {
      if (channel === value) return channel;
    }
  }
  return 'SYSTEM';
}

function unwrapPayload(raw: unknown): unknown {
  if (isRecord(raw) && raw.orderId === undefined && isRecord(raw.data)) {
    return raw.data;
  }
  return raw;
}

/** repo 层返回值防御性归一化，结构不符返回 null 由上层映射成 UPSTREAM_ERROR。 */
export function normalizeDelivery(raw: unknown): OrderAssistDelivery | null {
  const node = unwrapPayload(raw);
  if (!isRecord(node)) return null;
  const orderId = readString(node.orderId);
  const orderNo = readString(node.orderNo);
  const status = readString(node.status);
  const updatedAt = readString(node.updatedAt);
  if (orderId === null || orderNo === null || status === null || updatedAt === null) {
    return null;
  }
  const summary = typeof node.summary === 'string' ? node.summary.trim() : '';
  const rawMessages: unknown[] = Array.isArray(node.messages) ? node.messages : [];
  const messages: OrderAssistMessage[] = [];
  for (const item of rawMessages) {
    if (!isRecord(item)) continue;
    const id = readString(item.id);
    const sender = readString(item.sender);
    const createdAt = readString(item.createdAt);
    if (id === null || sender === null || createdAt === null) continue;
    messages.push({
      id,
      channel: normalizeChannel(item.channel),
      sender,
      content: typeof item.content === 'string' ? item.content.trim() : '',
      createdAt
    });
  }
  return { orderId, orderNo, status, summary, updatedAt, messages };
}

function readStatusCode(error: unknown): number | null {
  if (!isRecord(error)) return null;
  const candidates: unknown[] = [error.status, error.statusCode, error.code];
  if (isRecord(error.response)) {
    candidates.push(error.response.status, error.response.statusCode);
  }
  for (const candidate of candidates) {
    if (typeof candidate === 'number' && Number.isInteger(candidate) && candidate >= 100 && candidate <= 599) {
      return candidate;
    }
    if (typeof candidate === 'string' && /^\d{3}$/.test(candidate)) {
      const parsed = Number(candidate);
      if (parsed >= 100 && parsed <= 599) return parsed;
    }
  }
  return null;
}

function mapUpstreamError(error: unknown): OrderAssistFailure {
  const message = error instanceof Error && error.message.length > 0 ? error.message : '上游服务调用失败';
  switch (readStatusCode(error)) {
    case 400:
      return fail('INVALID_ARGUMENT', message);
    case 401:
      return fail('UNAUTHORIZED', message);
    case 403:
      return fail('FORBIDDEN', message);
    case 404:
      return fail('NOT_FOUND', message);
    case 409:
      return fail('CONFLICT', message);
    default:
      return fail('UPSTREAM_ERROR', message);
  }
}

export interface OrderAssistService {
  load(raw: unknown): Promise<OrderAssistResult<OrderAssistDelivery>>;
  reset(): void;
}

export function idempotencyKey(query: OrderAssistQuery): string {
  return `${query.tenantId}|${query.orderId}|${query.requestId ?? '-'}`;
}

/** service 层：业务编排 + 幂等（同一幂等键并发/重复提交共用一次上游请求）。 */
export function createOrderAssistService(client: ApiClient): OrderAssistService {
  const inflight = new Map<string, Promise<OrderAssistResult<OrderAssistDelivery>>>();
  const settled = new Map<string, OrderAssistResult<OrderAssistDelivery>>();

  async function fetchDelivery(query: OrderAssistQuery): Promise<OrderAssistResult<OrderAssistDelivery>> {
    const params: Record<string, string> = { tenantId: query.tenantId, orderId: query.orderId };
    if (query.requestId !== undefined) params.requestId = query.requestId;
    try {
      const payload = await client.get<unknown>(ORDER_ASSIST_API_PATH, params);
      const delivery = normalizeDelivery(payload);
      if (delivery === null) {
        return fail('UPSTREAM_ERROR', '上游返回的交付沟通数据结构不符合约定');
      }
      return { ok: true, data: delivery };
    } catch (error) {
      return mapUpstreamError(error);
    }
  }

  return {
    async load(raw: unknown): Promise<OrderAssistResult<OrderAssistDelivery>> {
      const parsed = parseOrderAssistQuery(raw);
      if (!parsed.ok) return parsed;
      const key = idempotencyKey(parsed.data);
      const settledResult = settled.get(key);
      if (settledResult !== undefined) return settledResult;
      const pending = inflight.get(key);
      if (pending !== undefined) return pending;
      const task = fetchDelivery(parsed.data).then((result) => {
        inflight.delete(key);
        settled.set(key, result);
        return result;
      });
      inflight.set(key, task);
      return task;
    },
    reset(): void {
      inflight.clear();
      settled.clear();
    }
  };
}

export interface OrderAssistHandler {
  handle(raw: unknown): Promise<OrderAssistResult<OrderAssistDelivery>>;
  service: OrderAssistService;
}

/** handler 层：校验 -> 编排 -> 统一错误码。 */
export function createOrderAssistHandler(client: ApiClient): OrderAssistHandler {
  const service = createOrderAssistService(client);
  return {
    service,
    handle(raw: unknown): Promise<OrderAssistResult<OrderAssistDelivery>> {
      return service.load(raw);
    }
  };
}

export type OrderAssistPageStatus = 'loading' | 'ready' | 'error';

export interface OrderAssistViewState {
  readonly status: OrderAssistPageStatus;
  readonly delivery: OrderAssistDelivery | null;
  readonly error: OrderAssistFailure | null;
}

export interface OrderAssistPageProps {
  readonly client: ApiClient;
  readonly tenantId: string;
  readonly orderId: string;
  readonly requestId?: string;
}

const STATUS_TEXT: Record<OrderAssistPageStatus, string> = {
  loading: '加载中',
  ready: '已加载',
  error: '加载失败'
};

/** 页面组件：由 workbench-home 路由挂载，探活可直接渲染。 */
export function OrderAssistPage(props: OrderAssistPageProps): React.ReactElement {
  const { client, tenantId, orderId, requestId } = props;
  const service = React.useMemo<OrderAssistService>(() => createOrderAssistService(client), [client]);
  const [state, setState] = React.useState<OrderAssistViewState>({ status: 'loading', delivery: null, error: null });
  const aliveRef = React.useRef<boolean>(true);

  React.useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const load = React.useCallback(async (): Promise<void> => {
    setState({ status: 'loading', delivery: null, error: null });
    const query: OrderAssistQuery =
      requestId === undefined ? { tenantId, orderId } : { tenantId, orderId, requestId };
    const result = await service.load(query);
    if (!aliveRef.current) return;
    if (result.ok) {
      setState({ status: 'ready', delivery: result.data, error: null });
      return;
    }
    setState({ status: 'error', delivery: null, error: result });
  }, [service, tenantId, orderId, requestId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const delivery = state.delivery;
  const messageNodes: React.ReactNode[] =
    delivery === null
      ? []
      : delivery.messages.map((message: OrderAssistMessage) =>
          React.createElement(
            'li',
            { key: message.id, className: 'order-assist__message' },
            React.createElement('span', { className: 'order-assist__message-channel' }, message.channel),
            React.createElement('span', { className: 'order-assist__message-sender' }, message.sender),
            React.createElement('time', { className: 'order-assist__message-time' }, message.createdAt),
            React.createElement('p', { className: 'order-assist__message-content' }, message.content)
          )
        );

  const header = React.createElement(
    'header',
    { className: 'order-assist__header' },
    React.createElement('h1', { className: 'order-assist__title' }, '订单辅助 · 交付沟通整理'),
    React.createElement('span', { className: 'order-assist__status' }, STATUS_TEXT[state.status])
  );

  let body: React.ReactElement;
  if (state.status === 'loading') {
    body = React.createElement('p', { className: 'order-assist__hint' }, '正在加载交付沟通内容…');
  } else if (state.status === 'error') {
    const error = state.error;
    const codeText = error === null ? 'UPSTREAM_ERROR' : error.code;
    const messageText = error === null ? '未知错误' : error.message;
    body = React.createElement(
      'div',
      { className: 'order-assist__error' },
      React.createElement('p', { className: 'order-assist__error-text' }, `加载失败（${codeText}）：${messageText}`),
      React.createElement(
        'button',
        {
          type: 'button',
          className: 'order-assist__retry',
          onClick: () => {
            void load();
          }
        },
        '重试'
      )
    );
  } else {
    body = React.createElement(
      'div',
      { className: 'order-assist__body' },
      React.createElement(
        'section',
        { className: 'order-assist__summary' },
        React.createElement('h2', { className: 'order-assist__section-title' }, '沟通摘要'),
        React.createElement('p', { className: 'order-assist__summary-text' }, delivery === null ? '' : delivery.summary),
        React.createElement(
          'dl',
          { className: 'order-assist__meta' },
          React.createElement('dt', null, '订单号'),
          React.createElement('dd', null, delivery === null ? '—' : delivery.orderNo),
          React.createElement('dt', null, '履约状态'),
          React.createElement('dd', null, delivery === null ? '—' : delivery.status),
          React.createElement('dt', null, '更新时间'),
          React.createElement('dd', null, delivery === null ? '—' : delivery.updatedAt)
        )
      ),
      React.createElement(
        'section',
        { className: 'order-assist__messages' },
        React.createElement('h2', { className: 'order-assist__section-title' }, '沟通记录'),
        React.createElement('ul', { className: 'order-assist__message-list' }, ...messageNodes)
      )
    );
  }

  return React.createElement('section', { className: 'order-assist' }, header, body);
}

export default OrderAssistPage;
