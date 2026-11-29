import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-orderAssistCompare
 * API: D.page.orderAssistCompare (module TNET, domain page)
 *
 * 页面职责：核对沟通建议。
 * - 通过类型化 HTTP 客户端（T-D2-api-client）接真 API，不 mock。
 * - 展示订单核对项与沟通建议，支持采纳/驳回建议并提交。
 * - 明确的输入校验与错误码。
 */

export type CompareItemStatus = 'pending' | 'matched' | 'mismatched';

export interface OrderAssistCompareItem {
  readonly itemId: string;
  readonly field: string;
  readonly expected: string;
  readonly actual: string;
  readonly status: CompareItemStatus;
  readonly suggestion: string;
}

export interface OrderAssistComparePayload {
  readonly orderId: string;
  readonly items: ReadonlyArray<OrderAssistCompareItem>;
}

export type SuggestionDecision = 'accept' | 'reject';

export interface SubmitDecisionInput {
  readonly orderId: string;
  readonly itemId: string;
  readonly decision: SuggestionDecision;
  readonly comment?: string;
}

export interface SubmitDecisionResult {
  readonly ok: boolean;
  readonly appliedAt: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface TypedHttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/** 错误码：与后端约定保持一致。 */
export const OrderAssistCompareErrorCode = {
  INVALID_ORDER_ID: 'E_INVALID_ORDER_ID',
  INVALID_ITEM_ID: 'E_INVALID_ITEM_ID',
  INVALID_DECISION: 'E_INVALID_DECISION',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export type OrderAssistCompareErrorCodeValue =
  (typeof OrderAssistCompareErrorCode)[keyof typeof OrderAssistCompareErrorCode];

export class OrderAssistCompareError extends Error {
  public readonly code: OrderAssistCompareErrorCodeValue;

  constructor(code: OrderAssistCompareErrorCodeValue, message: string) {
    super(message);
    this.name = 'OrderAssistCompareError';
    this.code = code;
  }
}

const ORDER_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const ITEM_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_COMMENT_LENGTH = 500;

/** 入参校验：orderId。 */
export function validateOrderId(orderId: unknown): string {
  if (typeof orderId !== 'string' || !ORDER_ID_PATTERN.test(orderId)) {
    throw new OrderAssistCompareError(
      OrderAssistCompareErrorCode.INVALID_ORDER_ID,
      'orderId 非法：需为 1-64 位字母、数字、下划线或短横线',
    );
  }
  return orderId;
}

/** 入参校验：itemId。 */
export function validateItemId(itemId: unknown): string {
  if (typeof itemId !== 'string' || !ITEM_ID_PATTERN.test(itemId)) {
    throw new OrderAssistCompareError(
      OrderAssistCompareErrorCode.INVALID_ITEM_ID,
      'itemId 非法：需为 1-64 位字母、数字、下划线或短横线',
    );
  }
  return itemId;
}

/** 入参校验：decision。 */
export function validateDecision(decision: unknown): SuggestionDecision {
  if (decision !== 'accept' && decision !== 'reject') {
    throw new OrderAssistCompareError(
      OrderAssistCompareErrorCode.INVALID_DECISION,
      'decision 非法：仅支持 accept / reject',
    );
  }
  return decision;
}

/** 入参校验：comment（可选）。 */
export function validateComment(comment: unknown): string | undefined {
  if (comment === undefined || comment === null) {
    return undefined;
  }
  if (typeof comment !== 'string') {
    throw new OrderAssistCompareError(
      OrderAssistCompareErrorCode.INVALID_DECISION,
      'comment 非法：需为字符串',
    );
  }
  const trimmed = comment.trim();
  if (trimmed.length > MAX_COMMENT_LENGTH) {
    throw new OrderAssistCompareError(
      OrderAssistCompareErrorCode.INVALID_DECISION,
      `comment 非法：长度不得超过 ${MAX_COMMENT_LENGTH}`,
    );
  }
  return trimmed.length === 0 ? undefined : trimmed;
}

/** 校验并规范化提交入参。 */
export function validateSubmitDecisionInput(input: SubmitDecisionInput): SubmitDecisionInput {
  return {
    orderId: validateOrderId(input.orderId),
    itemId: validateItemId(input.itemId),
    decision: validateDecision(input.decision),
    comment: validateComment(input.comment),
  };
}

/** 幂等键：orderId + itemId + decision。 */
export function buildIdempotencyKey(input: SubmitDecisionInput): string {
  return `${input.orderId}::${input.itemId}::${input.decision}`;
}

/** 服务层：加载核对数据。 */
export async function loadOrderAssistCompare(
  client: TypedHttpClient,
  orderId: string,
): Promise<OrderAssistComparePayload> {
  const safeOrderId = validateOrderId(orderId);
  try {
    const payload = await client.get<OrderAssistComparePayload>(
      `/api/tnet/page/orderAssistCompare?orderId=${encodeURIComponent(safeOrderId)}`,
    );
    if (!payload || payload.orderId !== safeOrderId || !Array.isArray(payload.items)) {
      throw new OrderAssistCompareError(
        OrderAssistCompareErrorCode.UNKNOWN,
        '服务端返回数据格式非法',
      );
    }
    return payload;
  } catch (err) {
    if (err instanceof OrderAssistCompareError) {
      throw err;
    }
    throw new OrderAssistCompareError(
      OrderAssistCompareErrorCode.NETWORK,
      `加载核对数据失败：${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

/** 服务层：提交建议决策（带幂等保护）。 */
export async function submitSuggestionDecision(
  client: TypedHttpClient,
  input: SubmitDecisionInput,
  submittedKeys: Set<string>,
): Promise<SubmitDecisionResult> {
  const safeInput = validateSubmitDecisionInput(input);
  const key = buildIdempotencyKey(safeInput);
  if (submittedKeys.has(key)) {
    throw new OrderAssistCompareError(
      OrderAssistCompareErrorCode.DUPLICATE_SUBMIT,
      '重复提交：该建议已处理',
    );
  }
  submittedKeys.add(key);
  try {
    const result = await client.post<SubmitDecisionResult>(
      '/api/tnet/page/orderAssistCompare/decision',
      safeInput,
    );
    if (!result || typeof result.ok !== 'boolean') {
      throw new OrderAssistCompareError(
        OrderAssistCompareErrorCode.UNKNOWN,
        '服务端返回数据格式非法',
      );
    }
    return result;
  } catch (err) {
    submittedKeys.delete(key);
    if (err instanceof OrderAssistCompareError) {
      throw err;
    }
    throw new OrderAssistCompareError(
      OrderAssistCompareErrorCode.NETWORK,
      `提交建议失败：${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

export interface OrderAssistComparePageProps {
  readonly client: TypedHttpClient;
  readonly orderId: string;
}

type LoadState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'loading' }
  | { readonly kind: 'ready'; readonly payload: OrderAssistComparePayload }
  | { readonly kind: 'error'; readonly code: string; readonly message: string };

const STATUS_LABEL: Record<CompareItemStatus, string> = {
  pending: '待核对',
  matched: '一致',
  mismatched: '不一致',
};

const STATUS_COLOR: Record<CompareItemStatus, string> = {
  pending: '#8c8c8c',
  matched: '#389e0d',
  mismatched: '#cf1322',
};

export function OrderAssistComparePage(props: OrderAssistComparePageProps): JSX.Element {
  const { client, orderId } = props;
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [submittedKeys] = useState<Set<string>>(() => new Set<string>());
  const [feedback, setFeedback] = useState<string>('');
  const [busyItemId, setBusyItemId] = useState<string>('');

  const reload = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    setFeedback('');
    try {
      const payload = await loadOrderAssistCompare(client, orderId);
      setState({ kind: 'ready', payload });
    } catch (err) {
      if (err instanceof OrderAssistCompareError) {
        setState({ kind: 'error', code: err.code, message: err.message });
      } else {
        setState({
          kind: 'error',
          code: OrderAssistCompareErrorCode.UNKNOWN,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }, [client, orderId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleDecision = useCallback(
    async (item: OrderAssistCompareItem, decision: SuggestionDecision): Promise<void> => {
      setBusyItemId(item.itemId);
      setFeedback('');
      try {
        const result = await submitSuggestionDecision(
          client,
          { orderId, itemId: item.itemId, decision },
          submittedKeys,
        );
        setFeedback(
          result.ok
            ? `已${decision === 'accept' ? '采纳' : '驳回'}建议：${item.field}`
            : `处理未生效：${item.field}`,
        );
      } catch (err) {
        if (err instanceof OrderAssistCompareError) {
          setFeedback(`[${err.code}] ${err.message}`);
        } else {
          setFeedback(`[${OrderAssistCompareErrorCode.UNKNOWN}] ${String(err)}`);
        }
      } finally {
        setBusyItemId('');
      }
    },
    [client, orderId, submittedKeys],
  );

  const items = useMemo<ReadonlyArray<OrderAssistCompareItem>>(
    () => (state.kind === 'ready' ? state.payload.items : []),
    [state],
  );

  return (
    <div className="order-assist-compare" data-testid="order-assist-compare">
      <header className="order-assist-compare__header">
        <h2>核对沟通建议</h2>
        <span className="order-assist-compare__order-id">订单号：{orderId}</span>
        <button type="button" onClick={() => void reload()} disabled={state.kind === 'loading'}>
          刷新
        </button>
      </header>

      {state.kind === 'loading' ? (
        <p data-testid="order-assist-compare-loading">加载中…</p>
      ) : null}

      {state.kind === 'error' ? (
        <p role="alert" data-testid="order-assist-compare-error">
          [{state.code}] {state.message}
        </p>
      ) : null}

      {state.kind === 'ready' && items.length === 0 ? (
        <p data-testid="order-assist-compare-empty">暂无需要核对的字段</p>
      ) : null}

      {items.length > 0 ? (
        <table className="order-assist-compare__table">
          <thead>
            <tr>
              <th>字段</th>
              <th>期望值</th>
              <th>实际值</th>
              <th>状态</th>
              <th>沟通建议</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.itemId} data-testid={`order-assist-compare-row-${item.itemId}`}>
                <td>{item.field}</td>
                <td>{item.expected}</td>
                <td>{item.actual}</td>
                <td style={{ color: STATUS_COLOR[item.status] }}>{STATUS_LABEL[item.status]}</td>
                <td>{item.suggestion}</td>
                <td>
                  <button
                    type="button"
                    disabled={busyItemId === item.itemId}
                    onClick={() => void handleDecision(item, 'accept')}
                  >
                    采纳
                  </button>
                  <button
                    type="button"
                    disabled={busyItemId === item.itemId}
                    onClick={() => void handleDecision(item, 'reject')}
                  >
                    驳回
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      {feedback ? (
        <p role="status" data-testid="order-assist-compare-feedback">
          {feedback}
        </p>
      ) : null}
    </div>
  );
}

export default OrderAssistComparePage;
