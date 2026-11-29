import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-purchaseOrderDraft
 * 页面：填写铝棒采购草稿（模块 TNET / 域 page）
 *
 * 说明：
 * - 本页面通过类型化 HTTP 客户端（T-D2-api-client）接真实 API，不做 mock。
 * - 依赖上游接口：
 *   - T-quote.createDraft: POST /api/quote/createDraft
 *   - T-purchase.adoptSupplierQuotation: POST /api/purchase/adoptSupplierQuotation
 *   - T-order.applyApprovedChange: POST /api/order/applyApprovedChange
 * - 页面职责：填写铝棒采购草稿表单 -> 校验 -> 提交创建草稿 -> 采纳供应商报价 -> 应用已审批变更。
 */

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（T-D2-api-client 约定）
// ---------------------------------------------------------------------------

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export class ApiError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly details?: unknown;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = payload.code;
    this.details = payload.details;
  }
}

export interface HttpClient {
  post<TReq, TRes>(path: string, body: TReq): Promise<TRes>;
}

/**
 * 默认 HTTP 客户端：基于 fetch，接真实 API。
 * 可通过 setHttpClient 注入（例如 shell/preload 暴露的客户端）。
 */
let httpClient: HttpClient = {
  async post<TReq, TRes>(path: string, body: TReq): Promise<TRes> {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    let parsed: unknown = undefined;
    if (text.length > 0) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = undefined;
      }
    }
    if (!res.ok) {
      const payload = parsed as ApiErrorPayload | undefined;
      throw new ApiError(res.status, {
        code: payload?.code ?? `HTTP_${res.status}`,
        message: payload?.message ?? `请求失败（HTTP ${res.status}）`,
        details: payload?.details,
      });
    }
    return parsed as TRes;
  },
};

export function setHttpClient(client: HttpClient): void {
  httpClient = client;
}

export function getHttpClient(): HttpClient {
  return httpClient;
}

// ---------------------------------------------------------------------------
// 领域类型
// ---------------------------------------------------------------------------

export type AluminumAlloyGrade = '6061' | '6063' | '6082' | '7075';

export interface PurchaseOrderDraftForm {
  /** 采购单标题 */
  title: string;
  /** 供应商编码 */
  supplierCode: string;
  /** 铝棒牌号 */
  alloyGrade: AluminumAlloyGrade;
  /** 直径（mm） */
  diameterMm: number;
  /** 长度（mm） */
  lengthMm: number;
  /** 数量（根） */
  quantity: number;
  /** 单价（元/根） */
  unitPrice: number;
  /** 期望交期（ISO 日期 yyyy-MM-dd） */
  expectedDeliveryDate: string;
  /** 备注 */
  remark: string;
}

export interface QuoteCreateDraftRequest {
  title: string;
  supplierCode: string;
  alloyGrade: AluminumAlloyGrade;
  diameterMm: number;
  lengthMm: number;
  quantity: number;
  unitPrice: number;
  expectedDeliveryDate: string;
  remark: string;
  /** 幂等键，防止重复提交 */
  idempotencyKey: string;
}

export interface QuoteCreateDraftResponse {
  quoteId: string;
  draftId: string;
  status: 'DRAFT';
}

export interface AdoptSupplierQuotationRequest {
  quoteId: string;
  supplierCode: string;
  idempotencyKey: string;
}

export interface AdoptSupplierQuotationResponse {
  purchaseOrderId: string;
  adopted: boolean;
}

export interface ApplyApprovedChangeRequest {
  purchaseOrderId: string;
  changeRequestId: string;
  idempotencyKey: string;
}

export interface ApplyApprovedChangeResponse {
  purchaseOrderId: string;
  applied: boolean;
}

// ---------------------------------------------------------------------------
// 校验
// ---------------------------------------------------------------------------

export interface ValidationIssue {
  field: keyof PurchaseOrderDraftForm | 'form';
  code: string;
  message: string;
}

export const ALLOY_GRADES: readonly AluminumAlloyGrade[] = ['6061', '6063', '6082', '7075'];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateForm(form: PurchaseOrderDraftForm): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (form.title.trim().length === 0) {
    issues.push({ field: 'title', code: 'REQUIRED', message: '采购单标题不能为空' });
  } else if (form.title.trim().length > 120) {
    issues.push({ field: 'title', code: 'TOO_LONG', message: '采购单标题不能超过 120 字符' });
  }

  if (form.supplierCode.trim().length === 0) {
    issues.push({ field: 'supplierCode', code: 'REQUIRED', message: '供应商编码不能为空' });
  } else if (!/^[A-Za-z0-9_-]{2,32}$/.test(form.supplierCode.trim())) {
    issues.push({
      field: 'supplierCode',
      code: 'INVALID_FORMAT',
      message: '供应商编码需为 2-32 位字母、数字、下划线或短横线',
    });
  }

  if (!ALLOY_GRADES.includes(form.alloyGrade)) {
    issues.push({ field: 'alloyGrade', code: 'INVALID_ENUM', message: '铝棒牌号不合法' });
  }

  if (!Number.isFinite(form.diameterMm) || form.diameterMm <= 0 || form.diameterMm > 1000) {
    issues.push({ field: 'diameterMm', code: 'OUT_OF_RANGE', message: '直径需在 (0, 1000] mm 之间' });
  }

  if (!Number.isFinite(form.lengthMm) || form.lengthMm <= 0 || form.lengthMm > 12000) {
    issues.push({ field: 'lengthMm', code: 'OUT_OF_RANGE', message: '长度需在 (0, 12000] mm 之间' });
  }

  if (!Number.isInteger(form.quantity) || form.quantity <= 0 || form.quantity > 1_000_000) {
    issues.push({ field: 'quantity', code: 'OUT_OF_RANGE', message: '数量需为正整数且不超过 1000000' });
  }

  if (!Number.isFinite(form.unitPrice) || form.unitPrice <= 0) {
    issues.push({ field: 'unitPrice', code: 'OUT_OF_RANGE', message: '单价需大于 0' });
  }

  if (!DATE_RE.test(form.expectedDeliveryDate)) {
    issues.push({
      field: 'expectedDeliveryDate',
      code: 'INVALID_FORMAT',
      message: '期望交期格式需为 yyyy-MM-dd',
    });
  } else {
    const d = new Date(`${form.expectedDeliveryDate}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) {
      issues.push({ field: 'expectedDeliveryDate', code: 'INVALID_DATE', message: '期望交期不是有效日期' });
    }
  }

  if (form.remark.length > 500) {
    issues.push({ field: 'remark', code: 'TOO_LONG', message: '备注不能超过 500 字符' });
  }

  return issues;
}

// ---------------------------------------------------------------------------
// 幂等键
// ---------------------------------------------------------------------------

export function createIdempotencyKey(seed: string): string {
  // 简单稳定哈希（FNV-1a 32bit），用于同一表单内容重复提交时复用幂等键
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `pod-${hash.toString(16).padStart(8, '0')}`;
}

export function buildIdempotencySeed(form: PurchaseOrderDraftForm): string {
  return [
    form.title.trim(),
    form.supplierCode.trim(),
    form.alloyGrade,
    form.diameterMm,
    form.lengthMm,
    form.quantity,
    form.unitPrice,
    form.expectedDeliveryDate,
    form.remark.trim(),
  ].join('|');
}

// ---------------------------------------------------------------------------
// 提交编排（service 层）
// ---------------------------------------------------------------------------

export interface SubmitResult {
  quoteId: string;
  draftId: string;
  purchaseOrderId: string;
  adopted: boolean;
  changeApplied: boolean;
}

export interface SubmitOptions {
  /** 已审批的变更请求 ID（可选） */
  changeRequestId?: string;
  client?: HttpClient;
}

export async function submitPurchaseOrderDraft(
  form: PurchaseOrderDraftForm,
  options: SubmitOptions = {},
): Promise<SubmitResult> {
  const issues = validateForm(form);
  if (issues.length > 0) {
    throw new ApiError(400, {
      code: 'VALIDATION_FAILED',
      message: issues.map((i) => i.message).join('；'),
      details: issues,
    });
  }

  const client = options.client ?? getHttpClient();
  const idempotencyKey = createIdempotencyKey(buildIdempotencySeed(form));

  const createReq: QuoteCreateDraftRequest = {
    title: form.title.trim(),
    supplierCode: form.supplierCode.trim(),
    alloyGrade: form.alloyGrade,
    diameterMm: form.diameterMm,
    lengthMm: form.lengthMm,
    quantity: form.quantity,
    unitPrice: form.unitPrice,
    expectedDeliveryDate: form.expectedDeliveryDate,
    remark: form.remark.trim(),
    idempotencyKey,
  };

  const created = await client.post<QuoteCreateDraftRequest, QuoteCreateDraftResponse>(
    '/api/quote/createDraft',
    createReq,
  );

  const adoptReq: AdoptSupplierQuotationRequest = {
    quoteId: created.quoteId,
    supplierCode: createReq.supplierCode,
    idempotencyKey: `${idempotencyKey}-adopt`,
  };

  const adopted = await client.post<AdoptSupplierQuotationRequest, AdoptSupplierQuotationResponse>(
    '/api/purchase/adoptSupplierQuotation',
    adoptReq,
  );

  let changeApplied = false;
  if (options.changeRequestId) {
    const changeReq: ApplyApprovedChangeRequest = {
      purchaseOrderId: adopted.purchaseOrderId,
      changeRequestId: options.changeRequestId,
      idempotencyKey: `${idempotencyKey}-change-${options.changeRequestId}`,
    };
    const changeRes = await client.post<ApplyApprovedChangeRequest, ApplyApprovedChangeResponse>(
      '/api/order/applyApprovedChange',
      changeReq,
    );
    changeApplied = changeRes.applied;
  }

  return {
    quoteId: created.quoteId,
    draftId: created.draftId,
    purchaseOrderId: adopted.purchaseOrderId,
    adopted: adopted.adopted,
    changeApplied,
  };
}

// ---------------------------------------------------------------------------
// 表单初始值
// ---------------------------------------------------------------------------

export function createEmptyForm(): PurchaseOrderDraftForm {
  return {
    title: '',
    supplierCode: '',
    alloyGrade: '6061',
    diameterMm: 100,
    lengthMm: 3000,
    quantity: 1,
    unitPrice: 0,
    expectedDeliveryDate: '',
    remark: '',
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface PurchaseOrderDraftPageProps {
  /** 可选：注入 HTTP 客户端（默认使用全局 fetch 客户端） */
  client?: HttpClient;
  /** 可选：已审批的变更请求 ID */
  changeRequestId?: string;
  /** 可选：提交成功回调 */
  onSubmitted?: (result: SubmitResult) => void;
}

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'success'; result: SubmitResult }
  | { kind: 'error'; code: string; message: string };

export function PurchaseOrderDraftPage(props: PurchaseOrderDraftPageProps): JSX.Element {
  const [form, setForm] = useState<PurchaseOrderDraftForm>(() => createEmptyForm());
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const issues = useMemo(() => validateForm(form), [form]);
  const issueByField = useMemo(() => {
    const map = new Map<string, ValidationIssue>();
    for (const issue of issues) {
      if (!map.has(issue.field)) {
        map.set(issue.field, issue);
      }
    }
    return map;
  }, [issues]);

  const update = useCallback(<K extends keyof PurchaseOrderDraftForm>(key: K, value: PurchaseOrderDraftForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const markTouched = useCallback((key: keyof PurchaseOrderDraftForm) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
  }, []);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (state.kind === 'submitting') {
        return;
      }
      setState({ kind: 'submitting' });
      try {
        const result = await submitPurchaseOrderDraft(form, {
          client: props.client,
          changeRequestId: props.changeRequestId,
        });
        setState({ kind: 'success', result });
        props.onSubmitted?.(result);
      } catch (err) {
        if (err instanceof ApiError) {
          setState({ kind: 'error', code: err.code, message: err.message });
        } else {
          const message = err instanceof Error ? err.message : '未知错误';
          setState({ kind: 'error', code: 'UNKNOWN', message });
        }
      }
    },
    [form, props, state.kind],
  );

  useEffect(() => {
    // 页面挂载探活标记，便于验收脚本检测界面可访问
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-page', 'purchaseOrderDraft');
    }
  }, []);

  const fieldError = (key: keyof PurchaseOrderDraftForm): string | undefined => {
    if (!touched[key]) {
      return undefined;
    }
    return issueByField.get(key)?.message;
  };

  return (
    <div className="page-purchase-order-draft" data-testid="purchaseOrderDraftPage">
      <header className="page-header">
        <h1>填写铝棒采购草稿</h1>
        <p className="page-subtitle">TNET · 采购草稿 · 铝棒</p>
      </header>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          <label htmlFor="pod-title">采购单标题</label>
          <input
            id="pod-title"
            name="title"
            type="text"
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            onBlur={() => markTouched('title')}
            placeholder="例如：2024Q1 铝棒采购"
          />
          {fieldError('title') ? <span className="field-error">{fieldError('title')}</span> : null}
        </div>

        <div className="form-row">
          <label htmlFor="pod-supplier">供应商编码</label>
          <input
            id="pod-supplier"
            name="supplierCode"
            type="text"
            value={form.supplierCode}
            onChange={(e) => update('supplierCode', e.target.value)}
            onBlur={() => markTouched('supplierCode')}
            placeholder="例如：SUP-001"
          />
          {fieldError('supplierCode') ? <span className="field-error">{fieldError('supplierCode')}</span> : null}
        </div>

        <div className="form-row">
          <label htmlFor="pod-alloy">铝棒牌号</label>
          <select
            id="pod-alloy"
            name="alloyGrade"
            value={form.alloyGrade}
            onChange={(e) => update('alloyGrade', e.target.value as AluminumAlloyGrade)}
            onBlur={() => markTouched('alloyGrade')}
          >
            {ALLOY_GRADES.map((grade) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </select>
          {fieldError('alloyGrade') ? <span className="field-error">{fieldError('alloyGrade')}</span> : null}
        </div>

        <div className="form-row">
          <label htmlFor="pod-diameter">直径（mm）</label>
          <input
            id="pod-diameter"
            name="diameterMm"
            type="number"
            min={0}
            step={0.1}
            value={Number.isFinite(form.diameterMm) ? form.diameterMm : ''}
            onChange={(e) => update('diameterMm', e.target.value === '' ? Number.NaN : Number(e.target.value))}
            onBlur={() => markTouched('diameterMm')}
          />
          {fieldError('diameterMm') ? <span className="field-error">{fieldError('diameterMm')}</span> : null}
        </div>

        <div className="form-row">
          <label htmlFor="pod-length">长度（mm）</label>
          <input
            id="pod-length"
            name="lengthMm"
            type="number"
            min={0}
            step={1}
            value={Number.isFinite(form.lengthMm) ? form.lengthMm : ''}
            onChange={(e) => update('lengthMm', e.target.value === '' ? Number.NaN : Number(e.target.value))}
            onBlur={() => markTouched('lengthMm')}
          />
          {fieldError('lengthMm') ? <span className="field-error">{fieldError('lengthMm')}</span> : null}
        </div>

        <div className="form-row">
          <label htmlFor="pod-quantity">数量（根）</label>
          <input
            id="pod-quantity"
            name="quantity"
            type="number"
            min={1}
            step={1}
            value={Number.isFinite(form.quantity) ? form.quantity : ''}
            onChange={(e) => update('quantity', e.target.value === '' ? Number.NaN : Number(e.target.value))}
            onBlur={() => markTouched('quantity')}
          />
          {fieldError('quantity') ? <span className="field-error">{fieldError('quantity')}</span> : null}
        </div>

        <div className="form-row">
          <label htmlFor="pod-unit-price">单价（元/根）</label>
          <input
            id="pod-unit-price"
            name="unitPrice"
            type="number"
            min={0}
            step={0.01}
            value={Number.isFinite(form.unitPrice) ? form.unitPrice : ''}
            onChange={(e) => update('unitPrice', e.target.value === '' ? Number.NaN : Number(e.target.value))}
            onBlur={() => markTouched('unitPrice')}
          />
          {fieldError('unitPrice') ? <span className="field-error">{fieldError('unitPrice')}</span> : null}
        </div>

        <div className="form-row">
          <label htmlFor="pod-delivery">期望交期</label>
          <input
            id="pod-delivery"
            name="expectedDeliveryDate"
            type="date"
            value={form.expectedDeliveryDate}
            onChange={(e) => update('expectedDeliveryDate', e.target.value)}
            onBlur={() => markTouched('expectedDeliveryDate')}
          />
          {fieldError('expectedDeliveryDate') ? (
            <span className="field-error">{fieldError('expectedDeliveryDate')}</span>
          ) : null}
        </div>

        <div className="form-row">
          <label htmlFor="pod-remark">备注</label>
          <textarea
            id="pod-remark"
            name="remark"
            value={form.remark}
            onChange={(e) => update('remark', e.target.value)}
            onBlur={() => markTouched('remark')}
            rows={3}
          />
          {fieldError('remark') ? <span className="field-error">{fieldError('remark')}</span> : null}
        </div>

        <div className="form-actions">
          <button type="submit" disabled={state.kind === 'submitting' || issues.length > 0}>
            {state.kind === 'submitting' ? '提交中…' : '提交采购草稿'}
          </button>
        </div>

        {state.kind === 'error' ? (
          <div className="submit-error" role="alert" data-testid="submitError">
            [{state.code}] {state.message}
          </div>
        ) : null}

        {state.kind === 'success' ? (
          <div className="submit-success" role="status" data-testid="submitSuccess">
            草稿已创建：quoteId={state.result.quoteId}，purchaseOrderId={state.result.purchaseOrderId}
          </div>
        ) : null}
      </form>
    </div>
  );
}

export default PurchaseOrderDraftPage;
