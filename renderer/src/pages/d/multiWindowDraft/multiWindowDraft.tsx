import React, { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';

/**
 * D.page.multiWindowDraft
 * 多窗口报价草稿查看页（TNET / page 域）。
 *
 * 该页面通过类型化 HTTP 客户端（T-D2-api-client）访问真实 API，
 * 不进行任何 mock。页面支持在多个“窗口”（草稿视图）之间切换查看报价草稿。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface QuoteDraftLine {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly currency: string;
}

export interface QuoteDraft {
  readonly id: string;
  readonly title: string;
  readonly customer: string;
  readonly status: 'draft' | 'pending' | 'confirmed';
  readonly updatedAt: string;
  readonly lines: readonly QuoteDraftLine[];
}

export interface QuoteDraftListResponse {
  readonly items: readonly QuoteDraft[];
  readonly total: number;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供）。 */
export interface ApiClient {
  get<T>(path: string, init?: { signal?: AbortSignal }): Promise<T>;
}

/** 页面错误码。 */
export type MultiWindowDraftErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NETWORK_ERROR'
  | 'HTTP_ERROR'
  | 'EMPTY_RESULT';

export class MultiWindowDraftError extends Error {
  public readonly code: MultiWindowDraftErrorCode;

  constructor(code: MultiWindowDraftErrorCode, message: string) {
    super(message);
    this.name = 'MultiWindowDraftError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

export interface LoadDraftsInput {
  readonly windowId: string;
  readonly page?: number;
  readonly pageSize?: number;
}

export interface NormalizedLoadInput {
  readonly windowId: string;
  readonly page: number;
  readonly pageSize: number;
}

const WINDOW_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_PAGE_SIZE = 100;

export function validateLoadInput(input: LoadDraftsInput): NormalizedLoadInput {
  if (input === null || typeof input !== 'object') {
    throw new MultiWindowDraftError('INVALID_ARGUMENT', 'input must be an object');
  }
  const { windowId } = input;
  if (typeof windowId !== 'string' || !WINDOW_ID_PATTERN.test(windowId)) {
    throw new MultiWindowDraftError(
      'INVALID_ARGUMENT',
      'windowId must match /^[A-Za-z0-9_-]{1,64}$/',
    );
  }
  const page = input.page ?? 1;
  if (!Number.isInteger(page) || page < 1) {
    throw new MultiWindowDraftError('INVALID_ARGUMENT', 'page must be a positive integer');
  }
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new MultiWindowDraftError(
      'INVALID_ARGUMENT',
      `pageSize must be an integer in [1, ${MAX_PAGE_SIZE}]`,
    );
  }
  return { windowId, page, pageSize };
}

// ---------------------------------------------------------------------------
// Service 层：业务编排 + 数据访问（repo 合并）
// ---------------------------------------------------------------------------

export interface DraftService {
  loadDrafts(input: LoadDraftsInput, signal?: AbortSignal): Promise<QuoteDraftListResponse>;
}

export function createDraftService(client: ApiClient): DraftService {
  if (client === null || typeof client !== 'object' || typeof client.get !== 'function') {
    throw new MultiWindowDraftError('INVALID_ARGUMENT', 'api client is required');
  }

  return {
    async loadDrafts(input: LoadDraftsInput, signal?: AbortSignal): Promise<QuoteDraftListResponse> {
      const normalized = validateLoadInput(input);
      const query = new URLSearchParams({
        windowId: normalized.windowId,
        page: String(normalized.page),
        pageSize: String(normalized.pageSize),
      });
      const path = `/tnet/page/quote-drafts?${query.toString()}`;

      let raw: unknown;
      try {
        raw = await client.get<unknown>(path, signal ? { signal } : undefined);
      } catch (err) {
        if (err instanceof MultiWindowDraftError) {
          throw err;
        }
        const message = err instanceof Error ? err.message : String(err);
        throw new MultiWindowDraftError('NETWORK_ERROR', `failed to load drafts: ${message}`);
      }

      return parseDraftListResponse(raw);
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseDraftLine(raw: unknown, index: number): QuoteDraftLine {
  if (!isRecord(raw)) {
    throw new MultiWindowDraftError('HTTP_ERROR', `line[${index}] is not an object`);
  }
  const { id, sku, name, quantity, unitPrice, currency } = raw;
  if (typeof id !== 'string' || id.length === 0) {
    throw new MultiWindowDraftError('HTTP_ERROR', `line[${index}].id is invalid`);
  }
  if (typeof sku !== 'string') {
    throw new MultiWindowDraftError('HTTP_ERROR', `line[${index}].sku is invalid`);
  }
  if (typeof name !== 'string') {
    throw new MultiWindowDraftError('HTTP_ERROR', `line[${index}].name is invalid`);
  }
  if (typeof quantity !== 'number' || !Number.isFinite(quantity)) {
    throw new MultiWindowDraftError('HTTP_ERROR', `line[${index}].quantity is invalid`);
  }
  if (typeof unitPrice !== 'number' || !Number.isFinite(unitPrice)) {
    throw new MultiWindowDraftError('HTTP_ERROR', `line[${index}].unitPrice is invalid`);
  }
  if (typeof currency !== 'string') {
    throw new MultiWindowDraftError('HTTP_ERROR', `line[${index}].currency is invalid`);
  }
  return { id, sku, name, quantity, unitPrice, currency };
}

function parseDraft(raw: unknown, index: number): QuoteDraft {
  if (!isRecord(raw)) {
    throw new MultiWindowDraftError('HTTP_ERROR', `draft[${index}] is not an object`);
  }
  const { id, title, customer, status, updatedAt, lines } = raw;
  if (typeof id !== 'string' || id.length === 0) {
    throw new MultiWindowDraftError('HTTP_ERROR', `draft[${index}].id is invalid`);
  }
  if (typeof title !== 'string') {
    throw new MultiWindowDraftError('HTTP_ERROR', `draft[${index}].title is invalid`);
  }
  if (typeof customer !== 'string') {
    throw new MultiWindowDraftError('HTTP_ERROR', `draft[${index}].customer is invalid`);
  }
  if (status !== 'draft' && status !== 'pending' && status !== 'confirmed') {
    throw new MultiWindowDraftError('HTTP_ERROR', `draft[${index}].status is invalid`);
  }
  if (typeof updatedAt !== 'string') {
    throw new MultiWindowDraftError('HTTP_ERROR', `draft[${index}].updatedAt is invalid`);
  }
  if (!Array.isArray(lines)) {
    throw new MultiWindowDraftError('HTTP_ERROR', `draft[${index}].lines is invalid`);
  }
  return {
    id,
    title,
    customer,
    status,
    updatedAt,
    lines: lines.map((line, lineIndex) => parseDraftLine(line, lineIndex)),
  };
}

export function parseDraftListResponse(raw: unknown): QuoteDraftListResponse {
  if (!isRecord(raw)) {
    throw new MultiWindowDraftError('HTTP_ERROR', 'response is not an object');
  }
  const { items, total } = raw;
  if (!Array.isArray(items)) {
    throw new MultiWindowDraftError('HTTP_ERROR', 'response.items is not an array');
  }
  if (typeof total !== 'number' || !Number.isInteger(total) || total < 0) {
    throw new MultiWindowDraftError('HTTP_ERROR', 'response.total is invalid');
  }
  return {
    items: items.map((item, index) => parseDraft(item, index)),
    total,
  };
}

// ---------------------------------------------------------------------------
// 视图状态（reducer）
// ---------------------------------------------------------------------------

export interface WindowViewState {
  readonly windowId: string;
  readonly status: 'idle' | 'loading' | 'ready' | 'error';
  readonly data: QuoteDraftListResponse | null;
  readonly error: MultiWindowDraftError | null;
  readonly requestSeq: number;
}

export interface MultiWindowState {
  readonly activeWindowId: string;
  readonly windows: Readonly<Record<string, WindowViewState>>;
}

export type MultiWindowAction =
  | { readonly type: 'switch'; readonly windowId: string }
  | { readonly type: 'loadStart'; readonly windowId: string; readonly seq: number }
  | {
      readonly type: 'loadSuccess';
      readonly windowId: string;
      readonly seq: number;
      readonly data: QuoteDraftListResponse;
    }
  | {
      readonly type: 'loadFailure';
      readonly windowId: string;
      readonly seq: number;
      readonly error: MultiWindowDraftError;
    };

function emptyWindowState(windowId: string): WindowViewState {
  return { windowId, status: 'idle', data: null, error: null, requestSeq: 0 };
}

export function createInitialState(activeWindowId: string): MultiWindowState {
  return {
    activeWindowId,
    windows: { [activeWindowId]: emptyWindowState(activeWindowId) },
  };
}

export function multiWindowReducer(
  state: MultiWindowState,
  action: MultiWindowAction,
): MultiWindowState {
  switch (action.type) {
    case 'switch': {
      const existing = state.windows[action.windowId] ?? emptyWindowState(action.windowId);
      return {
        activeWindowId: action.windowId,
        windows: { ...state.windows, [action.windowId]: existing },
      };
    }
    case 'loadStart': {
      const current = state.windows[action.windowId] ?? emptyWindowState(action.windowId);
      return {
        ...state,
        windows: {
          ...state.windows,
          [action.windowId]: {
            ...current,
            status: 'loading',
            error: null,
            requestSeq: action.seq,
          },
        },
      };
    }
    case 'loadSuccess': {
      const current = state.windows[action.windowId] ?? emptyWindowState(action.windowId);
      if (current.requestSeq !== action.seq) {
        return state;
      }
      return {
        ...state,
        windows: {
          ...state.windows,
          [action.windowId]: {
            ...current,
            status: 'ready',
            data: action.data,
            error: null,
          },
        },
      };
    }
    case 'loadFailure': {
      const current = state.windows[action.windowId] ?? emptyWindowState(action.windowId);
      if (current.requestSeq !== action.seq) {
        return state;
      }
      return {
        ...state,
        windows: {
          ...state.windows,
          [action.windowId]: {
            ...current,
            status: 'error',
            error: action.error,
          },
        },
      };
    }
    default: {
      return state;
    }
  }
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface MultiWindowDraftProps {
  readonly client: ApiClient;
  readonly windowIds: readonly string[];
  readonly initialWindowId?: string;
  readonly pageSize?: number;
}

export function MultiWindowDraft(props: MultiWindowDraftProps): React.ReactElement {
  const { client, windowIds, initialWindowId, pageSize } = props;

  const normalizedWindowIds = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const id of windowIds) {
      if (typeof id === 'string' && WINDOW_ID_PATTERN.test(id) && !seen.has(id)) {
        seen.add(id);
        result.push(id);
      }
    }
    return result;
  }, [windowIds]);

  const firstWindowId = normalizedWindowIds[0] ?? 'default';
  const startWindowId =
    initialWindowId && normalizedWindowIds.includes(initialWindowId)
      ? initialWindowId
      : firstWindowId;

  const [state, dispatch] = useReducer(multiWindowReducer, startWindowId, createInitialState);
  const service = useMemo(() => createDraftService(client), [client]);
  const seqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const loadWindow = useCallback(
    (windowId: string) => {
      seqRef.current += 1;
      const seq = seqRef.current;
      dispatch({ type: 'loadStart', windowId, seq });

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      service
        .loadDrafts({ windowId, page: 1, pageSize: pageSize ?? 20 }, controller.signal)
        .then((data) => {
          dispatch({ type: 'loadSuccess', windowId, seq, data });
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) {
            return;
          }
          const error =
            err instanceof MultiWindowDraftError
              ? err
              : new MultiWindowDraftError(
                  'NETWORK_ERROR',
                  err instanceof Error ? err.message : String(err),
                );
          dispatch({ type: 'loadFailure', windowId, seq, error });
        });
    },
    [service, pageSize],
  );

  useEffect(() => {
    loadWindow(state.activeWindowId);
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
    // 仅在激活窗口变化时重新加载
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.activeWindowId]);

  const handleSwitch = useCallback(
    (windowId: string) => {
      if (windowId === state.activeWindowId) {
        return;
      }
      dispatch({ type: 'switch', windowId });
    },
    [state.activeWindowId],
  );

  const active = state.windows[state.activeWindowId] ?? emptyWindowState(state.activeWindowId);

  return (
    <div className="multi-window-draft" data-testid="multi-window-draft">
      <header className="multi-window-draft__header">
        <h1 className="multi-window-draft__title">报价草稿 · 多窗口查看</h1>
        <nav className="multi-window-draft__tabs" role="tablist" aria-label="草稿窗口">
          {normalizedWindowIds.map((windowId) => {
            const isActive = windowId === state.activeWindowId;
            return (
              <button
                key={windowId}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`window-tab-${windowId}`}
                className={
                  isActive
                    ? 'multi-window-draft__tab multi-window-draft__tab--active'
                    : 'multi-window-draft__tab'
                }
                onClick={() => handleSwitch(windowId)}
              >
                {windowId}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="multi-window-draft__body" data-testid="draft-body">
        {active.status === 'loading' && (
          <p className="multi-window-draft__loading" data-testid="draft-loading">
            正在加载草稿…
          </p>
        )}

        {active.status === 'error' && active.error && (
          <div className="multi-window-draft__error" data-testid="draft-error" role="alert">
            <span className="multi-window-draft__error-code">[{active.error.code}]</span>
            <span className="multi-window-draft__error-message">{active.error.message}</span>
            <button
              type="button"
              className="multi-window-draft__retry"
              onClick={() => loadWindow(state.activeWindowId)}
            >
              重试
            </button>
          </div>
        )}

        {active.status === 'ready' && active.data && (
          <DraftList data={active.data} />
        )}

        {active.status === 'idle' && (
          <p className="multi-window-draft__idle" data-testid="draft-idle">
            选择窗口以查看报价草稿
          </p>
        )}
      </main>
    </div>
  );
}

function DraftList(props: { readonly data: QuoteDraftListResponse }): React.ReactElement {
  const { data } = props;
  if (data.items.length === 0) {
    return (
      <p className="multi-window-draft__empty" data-testid="draft-empty">
        暂无报价草稿
      </p>
    );
  }
  return (
    <div className="multi-window-draft__list" data-testid="draft-list">
      <p className="multi-window-draft__total" data-testid="draft-total">
        共 {data.total} 条草稿
      </p>
      <ul className="multi-window-draft__items">
        {data.items.map((draft) => (
          <li
            key={draft.id}
            className="multi-window-draft__item"
            data-testid={`draft-item-${draft.id}`}
          >
            <div className="multi-window-draft__item-head">
              <strong className="multi-window-draft__item-title">{draft.title}</strong>
              <span className="multi-window-draft__item-status" data-status={draft.status}>
                {statusLabel(draft.status)}
              </span>
            </div>
            <div className="multi-window-draft__item-meta">
              <span className="multi-window-draft__item-customer">{draft.customer}</span>
              <span className="multi-window-draft__item-updated">{draft.updatedAt}</span>
            </div>
            <table className="multi-window-draft__lines">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>名称</th>
                  <th>数量</th>
                  <th>单价</th>
                  <th>小计</th>
                </tr>
              </thead>
              <tbody>
                {draft.lines.map((line) => (
                  <tr key={line.id}>
                    <td>{line.sku}</td>
                    <td>{line.name}</td>
                    <td>{line.quantity}</td>
                    <td>
                      {formatMoney(line.unitPrice, line.currency)}
                    </td>
                    <td>{formatMoney(line.quantity * line.unitPrice, line.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </li>
        ))}
      </ul>
    </div>
  );
}

function statusLabel(status: QuoteDraft['status']): string {
  switch (status) {
    case 'draft':
      return '草稿';
    case 'pending':
      return '待确认';
    case 'confirmed':
      return '已确认';
    default:
      return status;
  }
}

function formatMoney(amount: number, currency: string): string {
  const fixed = Number.isFinite(amount) ? amount.toFixed(2) : '0.00';
  return `${currency} ${fixed}`;
}

export default MultiWindowDraft;
