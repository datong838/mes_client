import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-customerDemandDraft
 * 页面：登记客户需求草稿（模块 TNET / 域 page）
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateDraftInput / submitDraft）
 *  - service: 业务规则（buildDraftPayload / 幂等键生成）
 *  - repo:    数据访问（httpClient 调用真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface CustomerDemandDraftInput {
  customerId: string;
  customerName: string;
  demandTitle: string;
  demandContent: string;
  expectedDeliveryDate: string; // YYYY-MM-DD
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
}

export interface CustomerDemandDraftRecord extends CustomerDemandDraftInput {
  draftId: string;
  status: 'DRAFT';
  createdAt: string;
}

export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

export interface HttpClient {
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<ApiEnvelope<T>>;
  get<T>(path: string, headers?: Record<string, string>): Promise<ApiEnvelope<T>>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCode = {
  OK: 0,
  INVALID_CUSTOMER_ID: 40001,
  INVALID_CUSTOMER_NAME: 40002,
  INVALID_DEMAND_TITLE: 40003,
  INVALID_DEMAND_CONTENT: 40004,
  INVALID_DELIVERY_DATE: 40005,
  INVALID_PRIORITY: 40006,
  DUPLICATE_SUBMIT: 40901,
  NETWORK_ERROR: 50001,
  SERVER_ERROR: 50002,
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];

export interface ValidationResult {
  ok: boolean;
  code: ErrorCodeValue;
  message: string;
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PRIORITIES: ReadonlyArray<CustomerDemandDraftInput['priority']> = [
  'LOW',
  'NORMAL',
  'HIGH',
  'URGENT',
];

export function validateDraftInput(input: Partial<CustomerDemandDraftInput>): ValidationResult {
  const customerId = (input.customerId ?? '').trim();
  if (customerId.length === 0) {
    return { ok: false, code: ErrorCode.INVALID_CUSTOMER_ID, message: '客户ID不能为空' };
  }
  const customerName = (input.customerName ?? '').trim();
  if (customerName.length === 0) {
    return { ok: false, code: ErrorCode.INVALID_CUSTOMER_NAME, message: '客户名称不能为空' };
  }
  const demandTitle = (input.demandTitle ?? '').trim();
  if (demandTitle.length < 2 || demandTitle.length > 120) {
    return { ok: false, code: ErrorCode.INVALID_DEMAND_TITLE, message: '需求标题长度需在 2-120 字符之间' };
  }
  const demandContent = (input.demandContent ?? '').trim();
  if (demandContent.length < 5 || demandContent.length > 4000) {
    return { ok: false, code: ErrorCode.INVALID_DEMAND_CONTENT, message: '需求内容长度需在 5-4000 字符之间' };
  }
  const expectedDeliveryDate = (input.expectedDeliveryDate ?? '').trim();
  if (!DATE_RE.test(expectedDeliveryDate) || Number.isNaN(Date.parse(expectedDeliveryDate))) {
    return { ok: false, code: ErrorCode.INVALID_DELIVERY_DATE, message: '期望交付日期格式应为 YYYY-MM-DD' };
  }
  const priority = input.priority;
  if (!priority || !PRIORITIES.includes(priority)) {
    return { ok: false, code: ErrorCode.INVALID_PRIORITY, message: '优先级取值非法' };
  }
  return { ok: true, code: ErrorCode.OK, message: 'ok' };
}

// ---------------------------------------------------------------------------
// service: 业务规则 + 幂等键
// ---------------------------------------------------------------------------

export function buildIdempotencyKey(input: CustomerDemandDraftInput): string {
  const raw = [
    input.customerId.trim(),
    input.demandTitle.trim(),
    input.expectedDeliveryDate.trim(),
    input.priority,
  ].join('|');
  let hash = 5381;
  for (let i = 0; i < raw.length; i += 1) {
    hash = ((hash << 5) + hash + raw.charCodeAt(i)) >>> 0;
  }
  return `cdd-${hash.toString(16)}`;
}

export function buildDraftPayload(input: CustomerDemandDraftInput): CustomerDemandDraftInput {
  return {
    customerId: input.customerId.trim(),
    customerName: input.customerName.trim(),
    demandTitle: input.demandTitle.trim(),
    demandContent: input.demandContent.trim(),
    expectedDeliveryDate: input.expectedDeliveryDate.trim(),
    priority: input.priority,
  };
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真 API）
// ---------------------------------------------------------------------------

export const DRAFT_API_PATH = '/api/tnet/demand/authorizeDraft';

export interface SubmitResult {
  ok: boolean;
  code: ErrorCodeValue;
  message: string;
  record?: CustomerDemandDraftRecord;
}

export async function submitDraft(
  client: HttpClient,
  input: CustomerDemandDraftInput,
): Promise<SubmitResult> {
  const validation = validateDraftInput(input);
  if (!validation.ok) {
    return { ok: false, code: validation.code, message: validation.message };
  }
  const payload = buildDraftPayload(input);
  const idempotencyKey = buildIdempotencyKey(payload);
  try {
    const res = await client.post<CustomerDemandDraftRecord>(DRAFT_API_PATH, payload, {
      'Idempotency-Key': idempotencyKey,
    });
    if (res.code === ErrorCode.OK) {
      return { ok: true, code: ErrorCode.OK, message: res.message || 'ok', record: res.data };
    }
    if (res.code === ErrorCode.DUPLICATE_SUBMIT) {
      return { ok: false, code: ErrorCode.DUPLICATE_SUBMIT, message: res.message || '重复提交' };
    }
    return { ok: false, code: ErrorCode.SERVER_ERROR, message: res.message || '服务端返回异常' };
  } catch (err) {
    const message = err instanceof Error ? err.message : '网络异常';
    return { ok: false, code: ErrorCode.NETWORK_ERROR, message };
  }
}

// ---------------------------------------------------------------------------
// 默认 HTTP 客户端（从 shell/preload 注入的全局桥接，接真 API）
// ---------------------------------------------------------------------------

export interface TnetBridge {
  http: HttpClient;
}

export function resolveHttpClient(): HttpClient {
  const g = globalThis as unknown as { tnet?: TnetBridge };
  if (g.tnet && g.tnet.http) {
    return g.tnet.http;
  }
  // 浏览器/渲染进程兜底：直接走 fetch 真接口
  return {
    async post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<ApiEnvelope<T>> {
      const resp = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(headers ?? {}) },
        body: JSON.stringify(body),
      });
      return (await resp.json()) as ApiEnvelope<T>;
    },
    async get<T>(path: string, headers?: Record<string, string>): Promise<ApiEnvelope<T>> {
      const resp = await fetch(path, { method: 'GET', headers: { ...(headers ?? {}) } });
      return (await resp.json()) as ApiEnvelope<T>;
    },
  };
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

const EMPTY_FORM: CustomerDemandDraftInput = {
  customerId: '',
  customerName: '',
  demandTitle: '',
  demandContent: '',
  expectedDeliveryDate: '',
  priority: 'NORMAL',
};

export interface CustomerDemandDraftPageProps {
  client?: HttpClient;
}

export function CustomerDemandDraftPage(props: CustomerDemandDraftPageProps): JSX.Element {
  const client = useMemo<HttpClient>(() => props.client ?? resolveHttpClient(), [props.client]);
  const [form, setForm] = useState<CustomerDemandDraftInput>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<CustomerDemandDraftRecord | null>(null);
  const [submittedKey, setSubmittedKey] = useState<string>('');

  useEffect(() => {
    setError('');
  }, [form]);

  const onChange = useCallback(
    (field: keyof CustomerDemandDraftInput) =>
      (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>): void => {
        const value = e.target.value;
        setForm((prev) => ({ ...prev, [field]: value }));
      },
    [],
  );

  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
      e.preventDefault();
      if (submitting) {
        return;
      }
      const validation = validateDraftInput(form);
      if (!validation.ok) {
        setError(validation.message);
        return;
      }
      const key = buildIdempotencyKey(buildDraftPayload(form));
      if (key === submittedKey) {
        setError('该需求草稿已提交，请勿重复提交');
        return;
      }
      setSubmitting(true);
      setError('');
      const result = await submitDraft(client, form);
      setSubmitting(false);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSubmittedKey(key);
      setSuccess(result.record ?? null);
      setForm(EMPTY_FORM);
    },
    [client, form, submittedKey, submitting],
  );

  return (
    <div className="tnet-page tnet-customer-demand-draft" data-testid="customer-demand-draft-page">
      <header className="tnet-page__header">
        <h1>登记客户需求草稿</h1>
        <p className="tnet-page__subtitle">TNET / page / customerDemandDraft</p>
      </header>

      <form className="tnet-form" onSubmit={onSubmit} noValidate>
        <label className="tnet-form__field">
          <span>客户ID</span>
          <input
            name="customerId"
            value={form.customerId}
            onChange={onChange('customerId')}
            placeholder="例如 CUST-0001"
          />
        </label>

        <label className="tnet-form__field">
          <span>客户名称</span>
          <input
            name="customerName"
            value={form.customerName}
            onChange={onChange('customerName')}
            placeholder="例如 华东制造集团"
          />
        </label>

        <label className="tnet-form__field">
          <span>需求标题</span>
          <input
            name="demandTitle"
            value={form.demandTitle}
            onChange={onChange('demandTitle')}
            placeholder="2-120 字符"
          />
        </label>

        <label className="tnet-form__field">
          <span>需求内容</span>
          <textarea
            name="demandContent"
            value={form.demandContent}
            onChange={onChange('demandContent')}
            rows={6}
            placeholder="5-4000 字符"
          />
        </label>

        <label className="tnet-form__field">
          <span>期望交付日期</span>
          <input
            name="expectedDeliveryDate"
            type="date"
            value={form.expectedDeliveryDate}
            onChange={onChange('expectedDeliveryDate')}
          />
        </label>

        <label className="tnet-form__field">
          <span>优先级</span>
          <select name="priority" value={form.priority} onChange={onChange('priority')}>
            <option value="LOW">低</option>
            <option value="NORMAL">普通</option>
            <option value="HIGH">高</option>
            <option value="URGENT">紧急</option>
          </select>
        </label>

        {error ? (
          <div className="tnet-form__error" role="alert" data-testid="draft-error">
            {error}
          </div>
        ) : null}

        {success ? (
          <div className="tnet-form__success" data-testid="draft-success">
            草稿已登记：{success.draftId}（{success.status}）
          </div>
        ) : null}

        <button type="submit" disabled={submitting} data-testid="draft-submit">
          {submitting ? '提交中…' : '登记草稿'}
        </button>
      </form>
    </div>
  );
}

export default CustomerDemandDraftPage;
