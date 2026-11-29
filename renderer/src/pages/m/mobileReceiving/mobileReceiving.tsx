import React, { useCallback, useEffect, useMemo, useReducer } from 'react';

/**
 * M.page.mobileReceiving (TNET / page)
 *
 * Mobile receiving page: scan a container / order barcode, validate it against
 * the real TNET receiving API, then confirm the receipt. All network access goes
 * through the typed HTTP client produced by T-D2-api-client.
 */

/* -------------------------------------------------------------------------- */
/* Typed HTTP client (T-D2-api-client)                                         */
/* -------------------------------------------------------------------------- */

export interface HttpRequest {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
}

export interface HttpResponse {
  status: number;
  body: unknown;
}

export interface HttpClient {
  request(req: HttpRequest): Promise<HttpResponse>;
}

/* -------------------------------------------------------------------------- */
/* Domain types                                                               */
/* -------------------------------------------------------------------------- */

export interface ReceivingLine {
  lineId: string;
  sku: string;
  description: string;
  expectedQty: number;
  receivedQty: number;
  uom: string;
}

export interface ReceivingOrder {
  orderNo: string;
  containerNo: string;
  status: 'OPEN' | 'PARTIAL' | 'RECEIVED';
  lines: ReceivingLine[];
}

export interface ConfirmReceiptInput {
  orderNo: string;
  containerNo: string;
  lines: Array<{ lineId: string; receivedQty: number }>;
  idempotencyKey: string;
}

export interface ConfirmReceiptResult {
  orderNo: string;
  status: ReceivingOrder['status'];
  receivedAt: string;
}

export type ErrorCode =
  | 'INVALID_INPUT'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export interface PageError {
  code: ErrorCode;
  message: string;
}

export class ReceivingError extends Error {
  public readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'ReceivingError';
    this.code = code;
  }
}

/* -------------------------------------------------------------------------- */
/* Validation                                                                 */
/* -------------------------------------------------------------------------- */

const CONTAINER_PATTERN = /^[A-Z0-9-]{4,32}$/;

export function validateContainerNo(raw: string): string {
  const value = raw.trim().toUpperCase();
  if (value.length === 0) {
    throw new ReceivingError('INVALID_INPUT', 'Container number is required.');
  }
  if (!CONTAINER_PATTERN.test(value)) {
    throw new ReceivingError(
      'INVALID_INPUT',
      'Container number must be 4-32 chars of A-Z, 0-9 or dash.',
    );
  }
  return value;
}

export function validateReceivedQty(raw: number, expectedQty: number): number {
  if (!Number.isFinite(raw)) {
    throw new ReceivingError('INVALID_INPUT', 'Received quantity must be a number.');
  }
  if (raw < 0) {
    throw new ReceivingError('INVALID_INPUT', 'Received quantity cannot be negative.');
  }
  if (raw > expectedQty) {
    throw new ReceivingError(
      'INVALID_INPUT',
      `Received quantity cannot exceed expected quantity (${expectedQty}).`,
    );
  }
  return raw;
}

export function validateConfirmInput(input: ConfirmReceiptInput): ConfirmReceiptInput {
  if (!input.orderNo || input.orderNo.trim().length === 0) {
    throw new ReceivingError('INVALID_INPUT', 'Order number is required.');
  }
  if (!input.idempotencyKey || input.idempotencyKey.trim().length === 0) {
    throw new ReceivingError('INVALID_INPUT', 'Idempotency key is required.');
  }
  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    throw new ReceivingError('INVALID_INPUT', 'At least one receiving line is required.');
  }
  for (const line of input.lines) {
    if (!line.lineId || line.lineId.trim().length === 0) {
      throw new ReceivingError('INVALID_INPUT', 'Line id is required.');
    }
    if (!Number.isFinite(line.receivedQty) || line.receivedQty < 0) {
      throw new ReceivingError('INVALID_INPUT', 'Line received quantity is invalid.');
    }
  }
  return input;
}

/* -------------------------------------------------------------------------- */
/* Service layer                                                              */
/* -------------------------------------------------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseOrder(body: unknown): ReceivingOrder {
  if (!isRecord(body)) {
    throw new ReceivingError('SERVER_ERROR', 'Malformed order payload.');
  }
  const linesRaw = body.lines;
  if (!Array.isArray(linesRaw)) {
    throw new ReceivingError('SERVER_ERROR', 'Malformed order lines.');
  }
  const lines: ReceivingLine[] = linesRaw.map((raw) => {
    if (!isRecord(raw)) {
      throw new ReceivingError('SERVER_ERROR', 'Malformed receiving line.');
    }
    return {
      lineId: String(raw.lineId ?? ''),
      sku: String(raw.sku ?? ''),
      description: String(raw.description ?? ''),
      expectedQty: Number(raw.expectedQty ?? 0),
      receivedQty: Number(raw.receivedQty ?? 0),
      uom: String(raw.uom ?? 'EA'),
    };
  });
  const status = body.status;
  if (status !== 'OPEN' && status !== 'PARTIAL' && status !== 'RECEIVED') {
    throw new ReceivingError('SERVER_ERROR', 'Unknown order status.');
  }
  return {
    orderNo: String(body.orderNo ?? ''),
    containerNo: String(body.containerNo ?? ''),
    status,
    lines,
  };
}

export class ReceivingService {
  constructor(private readonly http: HttpClient) {}

  async lookupOrder(rawContainerNo: string): Promise<ReceivingOrder> {
    const containerNo = validateContainerNo(rawContainerNo);
    let res: HttpResponse;
    try {
      res = await this.http.request({
        method: 'GET',
        path: '/tnet/receiving/orders',
        query: { containerNo },
      });
    } catch (err) {
      throw new ReceivingError(
        'NETWORK_ERROR',
        err instanceof Error ? err.message : 'Network request failed.',
      );
    }
    if (res.status === 404) {
      throw new ReceivingError('NOT_FOUND', `No open order for container ${containerNo}.`);
    }
    if (res.status >= 500) {
      throw new ReceivingError('SERVER_ERROR', 'Receiving service unavailable.');
    }
    if (res.status !== 200) {
      throw new ReceivingError('SERVER_ERROR', `Unexpected status ${res.status}.`);
    }
    return parseOrder(res.body);
  }

  async confirmReceipt(input: ConfirmReceiptInput): Promise<ConfirmReceiptResult> {
    const valid = validateConfirmInput(input);
    let res: HttpResponse;
    try {
      res = await this.http.request({
        method: 'POST',
        path: '/tnet/receiving/confirm',
        body: {
          orderNo: valid.orderNo,
          containerNo: valid.containerNo,
          lines: valid.lines,
        },
        query: { idempotencyKey: valid.idempotencyKey },
      });
    } catch (err) {
      throw new ReceivingError(
        'NETWORK_ERROR',
        err instanceof Error ? err.message : 'Network request failed.',
      );
    }
    if (res.status === 409) {
      throw new ReceivingError('CONFLICT', 'Receipt already confirmed for this order.');
    }
    if (res.status >= 500) {
      throw new ReceivingError('SERVER_ERROR', 'Receiving service unavailable.');
    }
    if (res.status !== 200 && res.status !== 201) {
      throw new ReceivingError('SERVER_ERROR', `Unexpected status ${res.status}.`);
    }
    if (!isRecord(res.body)) {
      throw new ReceivingError('SERVER_ERROR', 'Malformed confirm payload.');
    }
    const status = res.body.status;
    if (status !== 'OPEN' && status !== 'PARTIAL' && status !== 'RECEIVED') {
      throw new ReceivingError('SERVER_ERROR', 'Unknown confirm status.');
    }
    return {
      orderNo: String(res.body.orderNo ?? valid.orderNo),
      status,
      receivedAt: String(res.body.receivedAt ?? ''),
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Page state                                                                 */
/* -------------------------------------------------------------------------- */

export interface PageState {
  containerInput: string;
  order: ReceivingOrder | null;
  quantities: Record<string, string>;
  loading: boolean;
  submitting: boolean;
  error: PageError | null;
  success: string | null;
  idempotencyKey: string;
}

export type PageAction =
  | { type: 'SET_CONTAINER'; value: string }
  | { type: 'LOOKUP_START' }
  | { type: 'LOOKUP_SUCCESS'; order: ReceivingOrder }
  | { type: 'SET_QTY'; lineId: string; value: string }
  | { type: 'SUBMIT_START' }
  | { type: 'SUBMIT_SUCCESS'; message: string }
  | { type: 'FAIL'; error: PageError }
  | { type: 'RESET' };

export function createInitialState(idempotencyKey: string): PageState {
  return {
    containerInput: '',
    order: null,
    quantities: {},
    loading: false,
    submitting: false,
    error: null,
    success: null,
    idempotencyKey,
  };
}

export function pageReducer(state: PageState, action: PageAction): PageState {
  switch (action.type) {
    case 'SET_CONTAINER':
      return { ...state, containerInput: action.value, error: null, success: null };
    case 'LOOKUP_START':
      return { ...state, loading: true, error: null, success: null };
    case 'LOOKUP_SUCCESS': {
      const quantities: Record<string, string> = {};
      for (const line of action.order.lines) {
        quantities[line.lineId] = String(line.receivedQty);
      }
      return {
        ...state,
        loading: false,
        order: action.order,
        quantities,
        error: null,
      };
    }
    case 'SET_QTY':
      return {
        ...state,
        quantities: { ...state.quantities, [action.lineId]: action.value },
      };
    case 'SUBMIT_START':
      return { ...state, submitting: true, error: null, success: null };
    case 'SUBMIT_SUCCESS':
      return { ...state, submitting: false, success: action.message };
    case 'FAIL':
      return { ...state, loading: false, submitting: false, error: action.error };
    case 'RESET':
      return createInitialState(state.idempotencyKey);
    default:
      return state;
  }
}

function toPageError(err: unknown): PageError {
  if (err instanceof ReceivingError) {
    return { code: err.code, message: err.message };
  }
  return {
    code: 'SERVER_ERROR',
    message: err instanceof Error ? err.message : 'Unexpected error.',
  };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export interface MobileReceivingProps {
  http: HttpClient;
  generateIdempotencyKey?: () => string;
}

function defaultIdempotencyKey(): string {
  const cryptoObj = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function MobileReceiving(props: MobileReceivingProps): React.ReactElement {
  const { http, generateIdempotencyKey = defaultIdempotencyKey } = props;
  const service = useMemo(() => new ReceivingService(http), [http]);
  const [state, dispatch] = useReducer(
    pageReducer,
    undefined,
    () => createInitialState(generateIdempotencyKey()),
  );

  useEffect(() => {
    dispatch({ type: 'RESET' });
  }, [http]);

  const onLookup = useCallback(async () => {
    dispatch({ type: 'LOOKUP_START' });
    try {
      const order = await service.lookupOrder(state.containerInput);
      dispatch({ type: 'LOOKUP_SUCCESS', order });
    } catch (err) {
      dispatch({ type: 'FAIL', error: toPageError(err) });
    }
  }, [service, state.containerInput]);

  const onConfirm = useCallback(async () => {
    if (!state.order) {
      dispatch({
        type: 'FAIL',
        error: { code: 'INVALID_INPUT', message: 'Look up an order first.' },
      });
      return;
    }
    dispatch({ type: 'SUBMIT_START' });
    try {
      const lines = state.order.lines.map((line) => {
        const raw = Number(state.quantities[line.lineId] ?? '0');
        return {
          lineId: line.lineId,
          receivedQty: validateReceivedQty(raw, line.expectedQty),
        };
      });
      const result = await service.confirmReceipt({
        orderNo: state.order.orderNo,
        containerNo: state.order.containerNo,
        lines,
        idempotencyKey: state.idempotencyKey,
      });
      dispatch({
        type: 'SUBMIT_SUCCESS',
        message: `Receipt ${result.orderNo} confirmed (${result.status}).`,
      });
    } catch (err) {
      dispatch({ type: 'FAIL', error: toPageError(err) });
    }
  }, [service, state.order, state.quantities, state.idempotencyKey]);

  return (
    <section className="m-page m-mobile-receiving" data-testid="mobile-receiving-page">
      <header className="m-page__header">
        <h1>Mobile Receiving</h1>
      </header>

      <form
        className="m-page__scan"
        onSubmit={(event) => {
          event.preventDefault();
          void onLookup();
        }}
      >
        <label htmlFor="container-no">Container / Order barcode</label>
        <input
          id="container-no"
          name="containerNo"
          value={state.containerInput}
          placeholder="Scan or type container number"
          autoComplete="off"
          onChange={(event) =>
            dispatch({ type: 'SET_CONTAINER', value: event.target.value })
          }
        />
        <button type="submit" disabled={state.loading || state.submitting}>
          {state.loading ? 'Looking up…' : 'Look up'}
        </button>
      </form>

      {state.error ? (
        <p className="m-page__error" role="alert" data-testid="receiving-error">
          [{state.error.code}] {state.error.message}
        </p>
      ) : null}

      {state.success ? (
        <p className="m-page__success" role="status" data-testid="receiving-success">
          {state.success}
        </p>
      ) : null}

      {state.order ? (
        <div className="m-page__order" data-testid="receiving-order">
          <h2>
            {state.order.orderNo} · {state.order.containerNo}
          </h2>
          <p className="m-page__status">Status: {state.order.status}</p>
          <ul className="m-page__lines">
            {state.order.lines.map((line) => (
              <li key={line.lineId} className="m-page__line" data-testid={`line-${line.lineId}`}>
                <span className="m-page__sku">{line.sku}</span>
                <span className="m-page__desc">{line.description}</span>
                <span className="m-page__expected">
                  Expected: {line.expectedQty} {line.uom}
                </span>
                <input
                  aria-label={`Received quantity for ${line.sku}`}
                  type="number"
                  min={0}
                  max={line.expectedQty}
                  value={state.quantities[line.lineId] ?? ''}
                  onChange={(event) =>
                    dispatch({
                      type: 'SET_QTY',
                      lineId: line.lineId,
                      value: event.target.value,
                    })
                  }
                />
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="m-page__confirm"
            disabled={state.submitting || state.order.status === 'RECEIVED'}
            onClick={() => void onConfirm()}
          >
            {state.submitting ? 'Confirming…' : 'Confirm receipt'}
          </button>
        </div>
      ) : null}
    </section>
  );
}

export default MobileReceiving;
