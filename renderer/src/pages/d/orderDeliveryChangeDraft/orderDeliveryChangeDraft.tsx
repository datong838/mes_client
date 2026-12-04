import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.orderDeliveryChangeDraft
 * 填写交期调整草稿页面。
 *
 * 该页面通过注入的 HTTP 客户端（T-D2-api-client 提供的类型化客户端）调用真实后端 API，
 * 不进行任何 mock。页面负责：
 *  - 加载订单当前交期信息（GET /tnet/order/:orderId/delivery）
 *  - 编辑交期调整草稿（新交期、调整原因、备注）
 *  - 提交草稿（POST /tnet/order/:orderId/deliveryChangeDraft），带幂等键
 */

export interface DeliveryInfo {
  orderId: string;
  orderNo: string;
  customerName: string;
  currentDeliveryDate: string;
  status: string;
}

export interface DeliveryChangeDraftInput {
  orderId: string;
  newDeliveryDate: string;
  reason: string;
  remark?: string;
}

export interface DeliveryChangeDraftResult {
  draftId: string;
  orderId: string;
  newDeliveryDate: string;
  status: 'DRAFT' | 'SUBMITTED';
  createdAt: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 实现注入）。 */
export interface HttpClient {
  get<T>(url: string): Promise<T>;
  post<T>(url: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

export type ApiErrorCode =
  | 'INVALID_ORDER_ID'
  | 'INVALID_DELIVERY_DATE'
  | 'INVALID_REASON'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

const ORDER_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 输入校验：返回错误码或 null。 */
export function validateDraftInput(input: DeliveryChangeDraftInput): ApiErrorCode | null {
  if (!input.orderId || !ORDER_ID_RE.test(input.orderId)) {
    return 'INVALID_ORDER_ID';
  }
  if (!input.newDeliveryDate || !DATE_RE.test(input.newDeliveryDate)) {
    return 'INVALID_DELIVERY_DATE';
  }
  const d = new Date(`${input.newDeliveryDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) {
    return 'INVALID_DELIVERY_DATE';
  }
  if (!input.reason || input.reason.trim().length < 2 || input.reason.trim().length > 200) {
    return 'INVALID_REASON';
  }
  return null;
}

/** 生成幂等键：同一订单+同一新交期+同一原因 视为同一次提交。 */
export function buildIdempotencyKey(input: DeliveryChangeDraftInput): string {
  const raw = `${input.orderId}|${input.newDeliveryDate}|${input.reason.trim()}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) | 0;
  }
  return `dcd-${input.orderId}-${Math.abs(hash).toString(36)}`;
}

/** 服务层：加载交期信息。 */
export async function fetchDeliveryInfo(client: HttpClient, orderId: string): Promise<DeliveryInfo> {
  if (!orderId || !ORDER_ID_RE.test(orderId)) {
    throw new ApiError('INVALID_ORDER_ID', '订单号非法');
  }
  try {
    return await client.get<DeliveryInfo>(`/tnet/order/${encodeURIComponent(orderId)}/delivery`);
  } catch (err) {
    throw new ApiError('NETWORK_ERROR', err instanceof Error ? err.message : '加载交期信息失败');
  }
}

/** 服务层：提交交期调整草稿（幂等）。 */
export async function submitDeliveryChangeDraft(
  client: HttpClient,
  input: DeliveryChangeDraftInput,
): Promise<DeliveryChangeDraftResult> {
  const invalid = validateDraftInput(input);
  if (invalid) {
    throw new ApiError(invalid, `参数非法: ${invalid}`);
  }
  const idempotencyKey = buildIdempotencyKey(input);
  try {
    return await client.post<DeliveryChangeDraftResult>(
      `/tnet/order/${encodeURIComponent(input.orderId)}/deliveryChangeDraft`,
      {
        orderId: input.orderId,
        newDeliveryDate: input.newDeliveryDate,
        reason: input.reason.trim(),
        remark: input.remark?.trim() ?? '',
      },
      { 'Idempotency-Key': idempotencyKey },
    );
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : '提交失败';
    if (/duplicate|409/i.test(message)) {
      throw new ApiError('DUPLICATE_SUBMIT', '重复提交，请勿重复操作');
    }
    throw new ApiError('NETWORK_ERROR', message);
  }
}

export interface OrderDeliveryChangeDraftPageProps {
  client: HttpClient;
  orderId: string;
  onSubmitted?: (result: DeliveryChangeDraftResult) => void;
}

export function OrderDeliveryChangeDraftPage(
  props: OrderDeliveryChangeDraftPageProps,
): React.ReactElement {
  const { client, orderId, onSubmitted } = props;
  const [info, setInfo] = useState<DeliveryInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [newDeliveryDate, setNewDeliveryDate] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [remark, setRemark] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<DeliveryChangeDraftResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    fetchDeliveryInfo(client, orderId)
      .then((data) => {
        if (!cancelled) {
          setInfo(data);
          setNewDeliveryDate(data.currentDeliveryDate);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : '加载失败');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client, orderId]);

  const validationError = useMemo<ApiErrorCode | null>(() => {
    if (!newDeliveryDate && !reason) {
      return null;
    }
    return validateDraftInput({ orderId, newDeliveryDate, reason, remark });
  }, [orderId, newDeliveryDate, reason, remark]);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setSubmitError(null);
      const input: DeliveryChangeDraftInput = { orderId, newDeliveryDate, reason, remark };
      const invalid = validateDraftInput(input);
      if (invalid) {
        setSubmitError(`参数非法: ${invalid}`);
        return;
      }
      setSubmitting(true);
      try {
        const res = await submitDeliveryChangeDraft(client, input);
        setResult(res);
        onSubmitted?.(res);
      } catch (err) {
        if (err instanceof ApiError) {
          setSubmitError(err.message);
        } else {
          setSubmitError(err instanceof Error ? err.message : '提交失败');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [client, orderId, newDeliveryDate, reason, remark, onSubmitted],
  );

  if (loading) {
    return <div data-testid="dcd-loading">加载中…</div>;
  }

  if (loadError) {
    return (
      <div data-testid="dcd-load-error" role="alert">
        加载交期信息失败：{loadError}
      </div>
    );
  }

  return (
    <div data-testid="order-delivery-change-draft-page" className="dcd-page">
      <header className="dcd-header">
        <h1>交期调整草稿</h1>
        {info ? (
          <dl className="dcd-info">
            <dt>订单号</dt>
            <dd data-testid="dcd-order-no">{info.orderNo}</dd>
            <dt>客户</dt>
            <dd data-testid="dcd-customer">{info.customerName}</dd>
            <dt>当前交期</dt>
            <dd data-testid="dcd-current-date">{info.currentDeliveryDate}</dd>
            <dt>状态</dt>
            <dd data-testid="dcd-status">{statusLabel(info.status)}</dd>
          </dl>
        ) : null}
      </header>

      <form className="dcd-form" onSubmit={handleSubmit} noValidate>
        <label htmlFor="dcd-new-date">新交期</label>
        <input
          id="dcd-new-date"
          data-testid="dcd-new-date"
          type="date"
          value={newDeliveryDate}
          onChange={(e) => setNewDeliveryDate(e.target.value)}
          required
        />

        <label htmlFor="dcd-reason">调整原因</label>
        <textarea
          id="dcd-reason"
          data-testid="dcd-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={200}
          required
        />

        <label htmlFor="dcd-remark">备注</label>
        <textarea
          id="dcd-remark"
          data-testid="dcd-remark"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          maxLength={500}
        />

        {validationError ? (
          <p data-testid="dcd-validation-error" role="alert">
            参数非法: {validationError}
          </p>
        ) : null}

        {submitError ? (
          <p data-testid="dcd-submit-error" role="alert">
            {submitError}
          </p>
        ) : null}

        <button type="submit" data-testid="dcd-submit" disabled={submitting}>
          {submitting ? '提交中…' : '提交草稿'}
        </button>
      </form>

      {result ? (
        <section data-testid="dcd-result" className="dcd-result">
          <h2>草稿已提交</h2>
          <p>草稿编号：{result.draftId}</p>
          <p>新交期：{result.newDeliveryDate}</p>
          <p>状态：{statusLabel(result.status)}</p>
        </section>
      ) : null}
    </div>
  );
}

export default OrderDeliveryChangeDraftPage;
