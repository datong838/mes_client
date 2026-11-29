import React from 'react';

export interface OrderChangeLine {
  lineId: string;
  sku: string;
  productName: string;
  batchNo: string;
  quantity: number;
  unitPrice: number;
  changeType: 'ADD' | 'UPDATE' | 'REMOVE';
}

export interface OrderChangePreview {
  orderId: string;
  orderNo: string;
  customerName: string;
  changeRequestId: string;
  requestedBy: string;
  requestedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  lines: OrderChangeLine[];
}

export interface ApiError {
  code: string;
  message: string;
}

export interface HttpClient {
  get<T>(path: string): Promise<T>;
}

export interface OrderChangePreviewPageProps {
  http: HttpClient;
  orderId: string;
  changeRequestId: string;
}

export type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; error: ApiError }
  | { status: 'success'; data: OrderChangePreview };

export const ERROR_CODES = {
  INVALID_ORDER_ID: 'INVALID_ORDER_ID',
  INVALID_CHANGE_REQUEST_ID: 'INVALID_CHANGE_REQUEST_ID',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  FETCH_FAILED: 'FETCH_FAILED',
} as const;

export function validateParams(orderId: string, changeRequestId: string): ApiError | null {
  if (typeof orderId !== 'string' || orderId.trim().length === 0) {
    return { code: ERROR_CODES.INVALID_ORDER_ID, message: 'orderId is required' };
  }
  if (typeof changeRequestId !== 'string' || changeRequestId.trim().length === 0) {
    return { code: ERROR_CODES.INVALID_CHANGE_REQUEST_ID, message: 'changeRequestId is required' };
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isOrderChangeLine(value: unknown): value is OrderChangeLine {
  if (!isRecord(value)) {
    return false;
  }
  const changeType = value['changeType'];
  return (
    typeof value['lineId'] === 'string' &&
    typeof value['sku'] === 'string' &&
    typeof value['productName'] === 'string' &&
    typeof value['batchNo'] === 'string' &&
    typeof value['quantity'] === 'number' &&
    typeof value['unitPrice'] === 'number' &&
    (changeType === 'ADD' || changeType === 'UPDATE' || changeType === 'REMOVE')
  );
}

export function isOrderChangePreview(value: unknown): value is OrderChangePreview {
  if (!isRecord(value)) {
    return false;
  }
  const status = value['status'];
  const lines = value['lines'];
  return (
    typeof value['orderId'] === 'string' &&
    typeof value['orderNo'] === 'string' &&
    typeof value['customerName'] === 'string' &&
    typeof value['changeRequestId'] === 'string' &&
    typeof value['requestedBy'] === 'string' &&
    typeof value['requestedAt'] === 'string' &&
    (status === 'PENDING' || status === 'APPROVED' || status === 'REJECTED') &&
    Array.isArray(lines) &&
    lines.every(isOrderChangeLine)
  );
}

export function buildPreviewPath(orderId: string, changeRequestId: string): string {
  return `/api/tnet/orders/${encodeURIComponent(orderId)}/change-requests/${encodeURIComponent(
    changeRequestId,
  )}/preview`;
}

export async function fetchOrderChangePreview(
  http: HttpClient,
  orderId: string,
  changeRequestId: string,
): Promise<OrderChangePreview> {
  const invalid = validateParams(orderId, changeRequestId);
  if (invalid !== null) {
    throw new Error(`${invalid.code}: ${invalid.message}`);
  }
  const path = buildPreviewPath(orderId, changeRequestId);
  const raw = await http.get<unknown>(path);
  if (!isOrderChangePreview(raw)) {
    throw new Error(`${ERROR_CODES.INVALID_RESPONSE}: unexpected response shape`);
  }
  return raw;
}

const CHANGE_TYPE_LABEL: Record<OrderChangeLine['changeType'], string> = {
  ADD: '新增',
  UPDATE: '修改',
  REMOVE: '删除',
};

const STATUS_LABEL: Record<OrderChangePreview['status'], string> = {
  PENDING: '待审批',
  APPROVED: '已通过',
  REJECTED: '已驳回',
};

export function OrderChangePreviewPage(props: OrderChangePreviewPageProps): React.ReactElement {
  const { http, orderId, changeRequestId } = props;
  const [state, setState] = React.useState<LoadState>({ status: 'idle' });

  React.useEffect(() => {
    let cancelled = false;
    const invalid = validateParams(orderId, changeRequestId);
    if (invalid !== null) {
      setState({ status: 'error', error: invalid });
      return;
    }
    setState({ status: 'loading' });
    fetchOrderChangePreview(http, orderId, changeRequestId)
      .then((data) => {
        if (!cancelled) {
          setState({ status: 'success', data });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        const message = err instanceof Error ? err.message : String(err);
        setState({ status: 'error', error: { code: ERROR_CODES.FETCH_FAILED, message } });
      });
    return () => {
      cancelled = true;
    };
  }, [http, orderId, changeRequestId]);

  if (state.status === 'loading' || state.status === 'idle') {
    return React.createElement('div', { className: 'order-change-preview loading' }, '加载中…');
  }

  if (state.status === 'error') {
    return React.createElement(
      'div',
      { className: 'order-change-preview error' },
      `加载失败 [${state.error.code}] ${state.error.message}`,
    );
  }

  const preview = state.data;
  const totalQuantity = preview.lines.reduce((sum, line) => sum + line.quantity, 0);
  const totalAmount = preview.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);

  return React.createElement(
    'div',
    { className: 'order-change-preview' },
    React.createElement('h2', null, '订单变更预览 · 批次明细'),
    React.createElement(
      'dl',
      { className: 'order-change-preview__meta' },
      React.createElement('dt', null, '订单号'),
      React.createElement('dd', null, preview.orderNo),
      React.createElement('dt', null, '客户'),
      React.createElement('dd', null, preview.customerName),
      React.createElement('dt', null, '变更申请'),
      React.createElement('dd', null, preview.changeRequestId),
      React.createElement('dt', null, '申请人'),
      React.createElement('dd', null, preview.requestedBy),
      React.createElement('dt', null, '申请时间'),
      React.createElement('dd', null, preview.requestedAt),
      React.createElement('dt', null, '状态'),
      React.createElement('dd', null, STATUS_LABEL[preview.status]),
    ),
    React.createElement(
      'table',
      { className: 'order-change-preview__lines' },
      React.createElement(
        'thead',
        null,
        React.createElement(
          'tr',
          null,
          React.createElement('th', null, '行号'),
          React.createElement('th', null, 'SKU'),
          React.createElement('th', null, '商品名称'),
          React.createElement('th', null, '批次号'),
          React.createElement('th', null, '数量'),
          React.createElement('th', null, '单价'),
          React.createElement('th', null, '变更类型'),
        ),
      ),
      React.createElement(
        'tbody',
        null,
        preview.lines.map((line) =>
          React.createElement(
            'tr',
            { key: line.lineId },
            React.createElement('td', null, line.lineId),
            React.createElement('td', null, line.sku),
            React.createElement('td', null, line.productName),
            React.createElement('td', null, line.batchNo),
            React.createElement('td', null, String(line.quantity)),
            React.createElement('td', null, line.unitPrice.toFixed(2)),
            React.createElement('td', null, CHANGE_TYPE_LABEL[line.changeType]),
          ),
        ),
      ),
    ),
    React.createElement(
      'div',
      { className: 'order-change-preview__summary' },
      `合计数量 ${totalQuantity}，合计金额 ${totalAmount.toFixed(2)}`,
    ),
  );
}

export default OrderChangePreviewPage;
