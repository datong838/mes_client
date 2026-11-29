import * as React from 'react';

/**
 * 移动来料收货（D.page.warehouseMobileReceiving）
 * 页面通过 preload 暴露的 window.tnetApi 调用真实后端 API，不包含任何 mock 数据。
 */

export type HttpMethod = 'GET' | 'POST';

export interface HttpRequest {
  method: HttpMethod;
  path: string;
  body?: unknown;
  headers?: Record<string, string>;
}

export interface HttpResponse<T> {
  status: number;
  data: T;
}

export interface HttpClient {
  request<T>(req: HttpRequest): Promise<HttpResponse<T>>;
}

export interface TnetBridge {
  http: HttpClient;
}

declare global {
  interface Window {
    tnetApi?: TnetBridge;
  }
}

export interface ReceivingLine {
  lineId: string;
  materialCode: string;
  materialName: string;
  unit: string;
  expectedQty: number;
  receivedQty: number;
}

export type ReceivingOrderStatus = 'PENDING' | 'RECEIVING' | 'DONE';

export interface ReceivingOrder {
  orderNo: string;
  supplierName: string;
  warehouseCode: string;
  status: ReceivingOrderStatus;
  lines: ReceivingLine[];
}

export interface ReceiptSubmitLine {
  lineId: string;
  receivedQty: number;
}

export interface ReceiptSubmitInput {
  orderNo: string;
  requestId: string;
  lines: ReceiptSubmitLine[];
}

export interface ReceiptSubmitResult {
  receiptNo: string;
  orderNo: string;
  acceptedQty: number;
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string };

interface ApiEnvelope<T> {
  code?: string;
  message?: string;
  data?: T;
}

export const RECEIVING_BASE_PATH = '/inventory/mobile-receiving';

export type SubmitValidationError =
  | 'ERR_ORDER_NO_EMPTY'
  | 'ERR_REQUEST_ID_EMPTY'
  | 'ERR_NO_LINES'
  | 'ERR_QTY_NOT_NUMBER'
  | 'ERR_QTY_NEGATIVE';

export function describeValidationError(code: SubmitValidationError): string {
  switch (code) {
    case 'ERR_ORDER_NO_EMPTY':
      return '收货单号不能为空';
    case 'ERR_REQUEST_ID_EMPTY':
      return '请求标识不能为空';
    case 'ERR_NO_LINES':
      return '至少需要一条收货明细';
    case 'ERR_QTY_NOT_NUMBER':
      return '收货数量必须为数字';
    case 'ERR_QTY_NEGATIVE':
      return '收货数量不能小于 0';
    default:
      return '未知参数错误';
  }
}

export function validateSubmitInput(input: ReceiptSubmitInput | null | undefined): SubmitValidationError | null {
  if (input === null || input === undefined) {
    return 'ERR_ORDER_NO_EMPTY';
  }
  if (typeof input.orderNo !== 'string' || input.orderNo.trim().length === 0) {
    return 'ERR_ORDER_NO_EMPTY';
  }
  if (typeof input.requestId !== 'string' || input.requestId.trim().length === 0) {
    return 'ERR_REQUEST_ID_EMPTY';
  }
  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    return 'ERR_NO_LINES';
  }
  const lines = input.lines as ReadonlyArray<ReceiptSubmitLine | null | undefined>;
  for (const raw of lines) {
    if (raw === null || raw === undefined) {
      return 'ERR_NO_LINES';
    }
    const qty: unknown = raw.receivedQty;
    if (typeof qty !== 'number' || !Number.isFinite(qty)) {
      return 'ERR_QTY_NOT_NUMBER';
    }
    if (qty < 0) {
      return 'ERR_QTY_NEGATIVE';
    }
  }
  return null;
}

function normalizeEnvelope<T>(response: HttpResponse<ApiEnvelope<T>>): ApiResult<T> {
  const envelope: ApiEnvelope<T> | undefined = response.data;
  const code = envelope?.code;
  const message = envelope?.message;
  if (response.status < 200 || response.status >= 300) {
    const failCode = typeof code === 'string' && code.length > 0 ? code : `ERR_HTTP_${response.status}`;
    const failMessage = typeof message === 'string' && message.length > 0 ? message : `HTTP 状态异常：${response.status}`;
    return { ok: false, code: failCode, message: failMessage };
  }
  if (typeof code === 'string' && code !== 'OK' && code !== '0' && code !== 'SUCCESS') {
    const failMessage = typeof message === 'string' && message.length > 0 ? message : '服务端返回业务错误';
    return { ok: false, code, message: failMessage };
  }
  const data = envelope?.data;
  if (data === undefined) {
    return { ok: false, code: 'ERR_EMPTY_RESPONSE', message: '服务端返回数据为空' };
  }
  return { ok: true, data: data as T };
}

export interface ReceivingApi {
  loadOrder(orderNo: string): Promise<ApiResult<ReceivingOrder>>;
  submitReceipt(input: ReceiptSubmitInput): Promise<ApiResult<ReceiptSubmitResult>>;
}

export function createReceivingApi(client: HttpClient, basePath: string = RECEIVING_BASE_PATH): ReceivingApi {
  async function request<T>(req: HttpRequest): Promise<ApiResult<T>> {
    try {
      const response = await client.request<ApiEnvelope<T>>(req);
      return normalizeEnvelope<T>(response);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      return { ok: false, code: 'ERR_NETWORK', message };
    }
  }

  return {
    loadOrder(orderNo: string): Promise<ApiResult<ReceivingOrder>> {
      return request<ReceivingOrder>({
        method: 'GET',
        path: `${basePath}/orders/${encodeURIComponent(orderNo)}`,
      });
    },
    submitReceipt(input: ReceiptSubmitInput): Promise<ApiResult<ReceiptSubmitResult>> {
      return request<ReceiptSubmitResult>({
        method: 'POST',
        path: `${basePath}/receipts`,
        body: input,
        headers: { 'content-type': 'application/json', 'x-idempotency-key': input.requestId },
      });
    },
  };
}

export function createReceivingApiFromWindow(win?: Window): ReceivingApi | null {
  const target: Window | undefined = win ?? (typeof window === 'undefined' ? undefined : window);
  const bridge = target?.tnetApi;
  if (bridge === undefined) {
    return null;
  }
  const http = bridge.http;
  if (http === undefined || typeof http.request !== 'function') {
    return null;
  }
  return createReceivingApi(http);
}

export interface ReceiptSubmitter {
  submit(input: ReceiptSubmitInput): Promise<ApiResult<ReceiptSubmitResult>>;
  pendingCount(): number;
}

/** 同一 requestId 的重复/并发提交只会真正发出一次请求（幂等）。 */
export function createReceiptSubmitter(api: ReceivingApi): ReceiptSubmitter {
  const results = new Map<string, ApiResult<ReceiptSubmitResult>>();
  const inflight = new Map<string, Promise<ApiResult<ReceiptSubmitResult>>>();

  function submit(input: ReceiptSubmitInput): Promise<ApiResult<ReceiptSubmitResult>> {
    const validation = validateSubmitInput(input);
    if (validation !== null) {
      return Promise.resolve<ApiResult<ReceiptSubmitResult>>({
        ok: false,
        code: validation,
        message: describeValidationError(validation),
      });
    }
    const key = input.requestId.trim();
    const cached = results.get(key);
    if (cached !== undefined) {
      return Promise.resolve(cached);
    }
    const running = inflight.get(key);
    if (running !== undefined) {
      return running;
    }
    const task: Promise<ApiResult<ReceiptSubmitResult>> = api.submitReceipt(input).then(
      (result) => {
        inflight.delete(key);
        if (result.ok) {
          results.set(key, result);
        }
        return result;
      },
      (error: unknown) => {
        inflight.delete(key);
        const message = error instanceof Error ? error.message : String(error);
        return { ok: false, code: 'ERR_NETWORK', message };
      },
    );
    inflight.set(key, task);
    return task;
  }

  return {
    submit,
    pendingCount: () => inflight.size,
  };
}

export interface WarehouseMobileReceivingProps {
  api?: ReceivingApi;
  initialOrderNo?: string;
}

const element = React.createElement;

function renderLine(
  line: ReceivingLine,
  value: string,
  disabled: boolean,
  onChange: (lineId: string, value: string) => void,
): React.ReactElement {
  return element(
    'li',
    { key: line.lineId, className: 'tnet-mobile-receiving__line', 'data-line-id': line.lineId },
    element('div', { className: 'tnet-mobile-receiving__line-title' }, `${line.materialCode} ${line.materialName}`),
    element(
      'div',
      { className: 'tnet-mobile-receiving__line-meta' },
      `单位：${line.unit}｜应收：${line.expectedQty}｜已收：${line.receivedQty}`,
    ),
    element('input', {
      className: 'tnet-mobile-receiving__line-qty',
      'aria-label': `收货数量 ${line.materialCode}`,
      inputMode: 'decimal',
      value,
      disabled,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange(line.lineId, event.target.value),
    }),
  );
}

export function WarehouseMobileReceiving(props: WarehouseMobileReceivingProps): React.ReactElement {
  const api = React.useMemo<ReceivingApi | null>(() => props.api ?? createReceivingApiFromWindow(), [props.api]);
  const submitter = React.useMemo<ReceiptSubmitter | null>(
    () => (api === null ? null : createReceiptSubmitter(api)),
    [api],
  );

  const [orderNo, setOrderNo] = React.useState<string>(props.initialOrderNo ?? '');
  const [order, setOrder] = React.useState<ReceivingOrder | null>(null);
  const [draft, setDraft] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState<boolean>(false);
  const [errorCode, setErrorCode] = React.useState<string>('');
  const [message, setMessage] = React.useState<string>('');
  const requestIdRef = React.useRef<string>('');

  const handleOrderNoChange = React.useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setOrderNo(event.target.value);
  }, []);

  const handleQtyChange = React.useCallback((lineId: string, value: string) => {
    setDraft((prev) => {
      const next: Record<string, string> = { ...prev };
      next[lineId] = value;
      return next;
    });
  }, []);

  const handleLoad = React.useCallback(async () => {
    setErrorCode('');
    setMessage('');
    if (api === null) {
      setErrorCode('ERR_BRIDGE_UNAVAILABLE');
      setMessage('未检测到 TNET 客户端桥接 window.tnetApi');
      return;
    }
    const trimmed = orderNo.trim();
    if (trimmed.length === 0) {
      setErrorCode('ERR_ORDER_NO_EMPTY');
      setMessage(describeValidationError('ERR_ORDER_NO_EMPTY'));
      return;
    }
    setBusy(true);
    const result = await api.loadOrder(trimmed);
    setBusy(false);
    if (!result.ok) {
      setOrder(null);
      setErrorCode(result.code);
      setMessage(result.message);
      return;
    }
    const nextDraft: Record<string, string> = {};
    for (const line of result.data.lines) {
      nextDraft[line.lineId] = String(line.receivedQty);
    }
    requestIdRef.current = '';
    setOrder(result.data);
    setDraft(nextDraft);
    setMessage(`已加载收货单 ${result.data.orderNo}`);
  }, [api, orderNo]);

  const handleSubmit = React.useCallback(async () => {
    setErrorCode('');
    setMessage('');
    if (submitter === null) {
      setErrorCode('ERR_BRIDGE_UNAVAILABLE');
      setMessage('未检测到 TNET 客户端桥接 window.tnetApi');
      return;
    }
    if (order === null) {
      setErrorCode('ERR_ORDER_NOT_LOADED');
      setMessage('请先加载收货单');
      return;
    }
    if (requestIdRef.current === '') {
      requestIdRef.current = `rcv-${order.orderNo}-${String(Date.now())}`;
    }
    const lines: ReceiptSubmitLine[] = order.lines.map((line) => {
      const raw = draft[line.lineId];
      const receivedQty = raw === undefined || raw.trim() === '' ? line.receivedQty : Number(raw);
      return { lineId: line.lineId, receivedQty };
    });
    const input: ReceiptSubmitInput = { orderNo: order.orderNo, requestId: requestIdRef.current, lines };
    const validation = validateSubmitInput(input);
    if (validation !== null) {
      setErrorCode(validation);
      setMessage(describeValidationError(validation));
      return;
    }
    setBusy(true);
    const result = await submitter.submit(input);
    setBusy(false);
    if (!result.ok) {
      setErrorCode(result.code);
      setMessage(result.message);
      return;
    }
    setMessage(`收货成功，收货单号 ${result.data.receiptNo}`);
  }, [draft, order, submitter]);

  const bridgeMissing = api === null;
  const disabled = busy || bridgeMissing;

  const orderSection =
    order === null
      ? null
      : element(
          'section',
          { className: 'tnet-mobile-receiving__order', 'data-testid': 'receiving-order' },
          element('div', { className: 'tnet-mobile-receiving__order-head' }, `单号：${order.orderNo}`),
          element(
            'div',
            { className: 'tnet-mobile-receiving__order-meta' },
            `供应商：${order.supplierName}｜仓库：${order.warehouseCode}｜状态：${order.status}`,
          ),
          element(
            'ul',
            { className: 'tnet-mobile-receiving__lines' },
            order.lines.map((line) =>
              renderLine(line, draft[line.lineId] ?? '', disabled || order.status === 'DONE', handleQtyChange),
            ),
          ),
          element(
            'button',
            {
              type: 'button',
              className: 'tnet-mobile-receiving__submit',
              onClick: () => {
                void handleSubmit();
              },
              disabled: disabled || order.status === 'DONE',
            },
            busy ? '提交中…' : '确认收货',
          ),
        );

  return element(
    'div',
    {
      className: 'tnet-mobile-receiving',
      'data-page': 'd/warehouseMobileReceiving',
      'data-testid': 'warehouseMobileReceiving',
    },
    element('header', { className: 'tnet-mobile-receiving__title' }, '移动来料收货'),
    bridgeMissing
      ? element(
          'p',
          { className: 'tnet-mobile-receiving__error', 'data-testid': 'bridge-error' },
          '未检测到 TNET 客户端桥接（window.tnetApi），请通过桌面客户端打开本页面。',
        )
      : null,
    element(
      'section',
      { className: 'tnet-mobile-receiving__scan' },
      element('label', { htmlFor: 'receiving-order-no' }, '收货单号'),
      element('input', {
        id: 'receiving-order-no',
        className: 'tnet-mobile-receiving__order-input',
        value: orderNo,
        placeholder: '请扫描或输入收货单号',
        disabled,
        onChange: handleOrderNoChange,
      }),
      element(
        'button',
        {
          type: 'button',
          className: 'tnet-mobile-receiving__load',
          onClick: () => {
            void handleLoad();
          },
          disabled,
        },
        busy ? '加载中…' : '加载收货单',
      ),
    ),
    errorCode === ''
      ? null
      : element(
          'p',
          { className: 'tnet-mobile-receiving__error', 'data-testid': 'error-code' },
          `${errorCode}：${message}`,
        ),
    message !== '' && errorCode === ''
      ? element('p', { className: 'tnet-mobile-receiving__message', 'data-testid': 'message' }, message)
      : null,
    orderSection,
  );
}

export default WarehouseMobileReceiving;
