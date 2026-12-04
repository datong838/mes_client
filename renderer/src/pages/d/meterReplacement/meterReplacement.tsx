import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-D-meterReplacement
 * API: D.page.meterReplacement (module TNET, domain page)
 *
 * 换表业务页面：查询待换表工单、提交换表结果。
 * 通过 T-D2-api-client 提供的类型化 HTTP 客户端访问真实 API（不 mock）。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface MeterReplacementOrder {
  orderId: string;
  meterNo: string;
  customerName: string;
  address: string;
  status: 'PENDING' | 'DONE' | 'CANCELLED';
  plannedDate: string;
}

export interface MeterReplacementSubmitPayload {
  orderId: string;
  oldMeterNo: string;
  newMeterNo: string;
  reading: number;
  operator: string;
  remark?: string;
}

export interface MeterReplacementSubmitResult {
  orderId: string;
  accepted: boolean;
  message: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

/**
 * 类型化 HTTP 客户端接口（由 T-D2-api-client 提供实现）。
 * 页面只依赖该接口，便于在测试中注入真实 fetch 实现。
 */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export const ERROR_CODES = {
  INVALID_ORDER_ID: 'E_INVALID_ORDER_ID',
  INVALID_METER_NO: 'E_INVALID_METER_NO',
  INVALID_READING: 'E_INVALID_READING',
  INVALID_OPERATOR: 'E_INVALID_OPERATOR',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
} as const;

export type ValidationResult =
  | { ok: true; value: MeterReplacementSubmitPayload }
  | { ok: false; error: ApiErrorShape };

const METER_NO_RE = /^[A-Za-z0-9-]{4,32}$/;

export function validateSubmitPayload(input: unknown): ValidationResult {
  if (typeof input !== 'object' || input === null) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_ORDER_ID, message: '提交内容必须为对象' } };
  }
  const raw = input as Record<string, unknown>;

  const orderId = typeof raw.orderId === 'string' ? raw.orderId.trim() : '';
  if (orderId.length === 0) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_ORDER_ID, message: '工单号不能为空' } };
  }

  const oldMeterNo = typeof raw.oldMeterNo === 'string' ? raw.oldMeterNo.trim() : '';
  const newMeterNo = typeof raw.newMeterNo === 'string' ? raw.newMeterNo.trim() : '';
  if (!METER_NO_RE.test(oldMeterNo)) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_METER_NO, message: '旧表号格式非法' } };
  }
  if (!METER_NO_RE.test(newMeterNo)) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_METER_NO, message: '新表号格式非法' } };
  }
  if (oldMeterNo === newMeterNo) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_METER_NO, message: '新旧表号不能相同' } };
  }

  const reading = typeof raw.reading === 'number' ? raw.reading : Number(raw.reading);
  if (!Number.isFinite(reading) || reading < 0) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_READING, message: '读数必须为非负数字' } };
  }

  const operator = typeof raw.operator === 'string' ? raw.operator.trim() : '';
  if (operator.length === 0) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_OPERATOR, message: '操作员不能为空' } };
  }

  const remark = typeof raw.remark === 'string' ? raw.remark.trim() : undefined;

  return {
    ok: true,
    value: {
      orderId,
      oldMeterNo,
      newMeterNo,
      reading,
      operator,
      ...(remark !== undefined && remark.length > 0 ? { remark } : {}),
    },
  };
}

// ---------------------------------------------------------------------------
// Service 层：业务编排 + 幂等
// ---------------------------------------------------------------------------

export interface MeterReplacementService {
  listOrders(): Promise<MeterReplacementOrder[]>;
  submit(payload: unknown): Promise<MeterReplacementSubmitResult>;
}

export function createMeterReplacementService(client: TypedHttpClient): MeterReplacementService {
  // 幂等：同一 orderId 的提交只允许成功一次
  const submitted = new Set<string>();

  return {
    async listOrders(): Promise<MeterReplacementOrder[]> {
      try {
        const res = await client.get<{ items: MeterReplacementOrder[] }>('/tnet/meter-replacement/orders');
        return Array.isArray(res.items) ? res.items : [];
      } catch (err) {
        throw toApiError(err);
      }
    },

    async submit(payload: unknown): Promise<MeterReplacementSubmitResult> {
      const validated = validateSubmitPayload(payload);
      if (!validated.ok) {
        throw new ApiError(validated.error.code, validated.error.message);
      }
      const value = validated.value;
      if (submitted.has(value.orderId)) {
        throw new ApiError(ERROR_CODES.DUPLICATE_SUBMIT, `工单 ${value.orderId} 已提交，请勿重复提交`);
      }
      try {
        const res = await client.post<MeterReplacementSubmitResult>(
          '/tnet/meter-replacement/submit',
          value,
        );
        submitted.add(value.orderId);
        return res;
      } catch (err) {
        throw toApiError(err);
      }
    },
  };
}

function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (typeof err === 'object' && err !== null) {
    const e = err as Record<string, unknown>;
    if (typeof e.code === 'string' && typeof e.message === 'string') {
      return new ApiError(e.code, e.message);
    }
  }
  return new ApiError(ERROR_CODES.NETWORK, err instanceof Error ? err.message : '网络请求失败');
}

// ---------------------------------------------------------------------------
// 默认 HTTP 客户端（基于 fetch，接真 API）
// ---------------------------------------------------------------------------

export function createFetchHttpClient(baseUrl: string, fetchImpl: typeof fetch = fetch): TypedHttpClient {
  const join = (path: string, query?: Record<string, string>): string => {
    const url = `${baseUrl.replace(/\/$/, '')}${path}`;
    if (!query) return url;
    const qs = new URLSearchParams(query).toString();
    return qs.length > 0 ? `${url}?${qs}` : url;
  };

  return {
    async get<T>(path: string, query?: Record<string, string>): Promise<T> {
      const resp = await fetchImpl(join(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      return parseResponse<T>(resp);
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const resp = await fetchImpl(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      return parseResponse<T>(resp);
    },
  };
}

async function parseResponse<T>(resp: Response): Promise<T> {
  const text = await resp.text();
  let data: unknown = undefined;
  if (text.length > 0) {
    try {
      data = JSON.parse(text);
    } catch {
      data = undefined;
    }
  }
  if (!resp.ok) {
    const errObj = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>;
    const code = typeof errObj.code === 'string' ? errObj.code : `E_HTTP_${resp.status}`;
    const message = typeof errObj.message === 'string' ? errObj.message : `HTTP ${resp.status}`;
    throw new ApiError(code, message);
  }
  return data as T;
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface MeterReplacementPageProps {
  service: MeterReplacementService;
}

interface FormState {
  orderId: string;
  oldMeterNo: string;
  newMeterNo: string;
  reading: string;
  operator: string;
  remark: string;
}

const EMPTY_FORM: FormState = {
  orderId: '',
  oldMeterNo: '',
  newMeterNo: '',
  reading: '',
  operator: '',
  remark: '',
};

export function MeterReplacementPage({ service }: MeterReplacementPageProps): JSX.Element {
  const [orders, setOrders] = useState<MeterReplacementOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await service.listOrders();
      setOrders(items);
    } catch (err) {
      const e = toApiError(err);
      setError({ code: e.code, message: e.message });
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const onFieldChange = useCallback(
    (field: keyof FormState) =>
      (evt: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
        const value = evt.target.value;
        setForm((prev) => ({ ...prev, [field]: value }));
      },
    [],
  );

  const onPickOrder = useCallback((order: MeterReplacementOrder) => {
    setForm((prev) => ({ ...prev, orderId: order.orderId, oldMeterNo: order.meterNo }));
  }, []);

  const onSubmit = useCallback(
    async (evt: React.FormEvent<HTMLFormElement>) => {
      evt.preventDefault();
      setError(null);
      setSuccess(null);
      setSubmitting(true);
      try {
        const result = await service.submit({
          orderId: form.orderId,
          oldMeterNo: form.oldMeterNo,
          newMeterNo: form.newMeterNo,
          reading: form.reading === '' ? Number.NaN : Number(form.reading),
          operator: form.operator,
          remark: form.remark,
        });
        setSuccess(result.message || `工单 ${result.orderId} 换表提交成功`);
        setForm(EMPTY_FORM);
        await loadOrders();
      } catch (err) {
        const e = toApiError(err);
        setError({ code: e.code, message: e.message });
      } finally {
        setSubmitting(false);
      }
    },
    [form, service, loadOrders],
  );

  const pendingCount = useMemo(
    () => orders.filter((o) => o.status === 'PENDING').length,
    [orders],
  );

  return (
    <div className="meter-replacement-page" data-testid="meter-replacement-page">
      <header className="meter-replacement-page__header">
        <h1>换表业务</h1>
        <p data-testid="pending-count">待换表工单：{pendingCount} 条</p>
      </header>

      {error ? (
        <div className="meter-replacement-page__error" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {success ? (
        <div className="meter-replacement-page__success" role="status" data-testid="success-banner">
          {success}
        </div>
      ) : null}

      <section className="meter-replacement-page__orders">
        <div className="meter-replacement-page__toolbar">
          <button type="button" onClick={() => void loadOrders()} disabled={loading}>
            {loading ? '加载中…' : '刷新工单'}
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th>工单号</th>
              <th>表号</th>
              <th>客户</th>
              <th>地址</th>
              <th>计划日期</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} data-testid="empty-row">
                  暂无工单
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.orderId} data-testid={`order-row-${order.orderId}`}>
                  <td>{order.orderId}</td>
                  <td>{order.meterNo}</td>
                  <td>{order.customerName}</td>
                  <td>{order.address}</td>
                  <td>{order.plannedDate}</td>
                  <td>{statusLabel(order.status)}</td>
                  <td>
                    <button type="button" onClick={() => onPickOrder(order)}>
                      选择
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <section className="meter-replacement-page__form">
        <h2>提交换表结果</h2>
        <form onSubmit={(e) => void onSubmit(e)}>
          <label>
            工单号
            <input
              name="orderId"
              value={form.orderId}
              onChange={onFieldChange('orderId')}
              required
            />
          </label>
          <label>
            旧表号
            <input
              name="oldMeterNo"
              value={form.oldMeterNo}
              onChange={onFieldChange('oldMeterNo')}
              required
            />
          </label>
          <label>
            新表号
            <input
              name="newMeterNo"
              value={form.newMeterNo}
              onChange={onFieldChange('newMeterNo')}
              required
            />
          </label>
          <label>
            读数
            <input
              name="reading"
              type="number"
              min={0}
              value={form.reading}
              onChange={onFieldChange('reading')}
              required
            />
          </label>
          <label>
            操作员
            <input
              name="operator"
              value={form.operator}
              onChange={onFieldChange('operator')}
              required
            />
          </label>
          <label>
            备注
            <textarea name="remark" value={form.remark} onChange={onFieldChange('remark')} />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交换表'}
          </button>
        </form>
      </section>
    </div>
  );
}

export default MeterReplacementPage;
