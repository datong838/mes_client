import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-subcontractAgreement
 * 委外加工协议草稿页面（模块 TNET / 域 page）
 *
 * 说明：
 * - 页面通过注入的 apiClient（T-D2-api-client 提供的类型化 HTTP 客户端）访问真实 API，不做 mock。
 * - 页面自身包含输入校验、错误码映射与幂等提交（同一草稿重复提交返回既有结果）。
 * - 渲染层保持纯函数式组件，便于 vitest 在无 DOM 环境下测试纯逻辑（校验/幂等/错误码）。
 */

export interface SubcontractAgreementDraft {
  /** 草稿唯一键（幂等键） */
  draftId: string;
  /** 委外加工协议编号 */
  agreementNo: string;
  /** 供应商编码 */
  supplierCode: string;
  /** 供应商名称 */
  supplierName: string;
  /** 加工物料编码 */
  materialCode: string;
  /** 加工数量 */
  quantity: number;
  /** 单价（元） */
  unitPrice: number;
  /** 币种 */
  currency: string;
  /** 交期（ISO 日期 yyyy-MM-dd） */
  deliveryDate: string;
  /** 备注 */
  remark?: string;
}

export interface SubcontractAgreementResult {
  draftId: string;
  agreementNo: string;
  status: 'DRAFT' | 'SUBMITTED';
  updatedAt: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 实现） */
export interface ApiClientLike {
  post<TReq, TRes>(path: string, body: TReq): Promise<TRes>;
  get<TRes>(path: string): Promise<TRes>;
}

export type PageErrorCode =
  | 'E_INVALID_DRAFT_ID'
  | 'E_INVALID_AGREEMENT_NO'
  | 'E_INVALID_SUPPLIER'
  | 'E_INVALID_MATERIAL'
  | 'E_INVALID_QUANTITY'
  | 'E_INVALID_UNIT_PRICE'
  | 'E_INVALID_CURRENCY'
  | 'E_INVALID_DELIVERY_DATE'
  | 'E_API_FAILED';

export interface PageError {
  code: PageErrorCode;
  message: string;
  field?: keyof SubcontractAgreementDraft;
}

export type ValidationResult =
  | { ok: true; value: SubcontractAgreementDraft }
  | { ok: false; error: PageError };

const CURRENCY_RE = /^[A-Z]{3}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const AGREEMENT_NO_RE = /^[A-Z0-9-]{4,32}$/;
const CODE_RE = /^[A-Za-z0-9_-]{2,32}$/;

/** 输入校验：返回规范化后的草稿或错误码 */
export function validateDraft(input: Partial<SubcontractAgreementDraft>): ValidationResult {
  const draftId = typeof input.draftId === 'string' ? input.draftId.trim() : '';
  if (draftId.length < 1 || draftId.length > 64) {
    return { ok: false, error: { code: 'E_INVALID_DRAFT_ID', message: '草稿ID不能为空且长度不超过64', field: 'draftId' } };
  }

  const agreementNo = typeof input.agreementNo === 'string' ? input.agreementNo.trim().toUpperCase() : '';
  if (!AGREEMENT_NO_RE.test(agreementNo)) {
    return { ok: false, error: { code: 'E_INVALID_AGREEMENT_NO', message: '协议编号需为4-32位大写字母/数字/中划线', field: 'agreementNo' } };
  }

  const supplierCode = typeof input.supplierCode === 'string' ? input.supplierCode.trim() : '';
  const supplierName = typeof input.supplierName === 'string' ? input.supplierName.trim() : '';
  if (!CODE_RE.test(supplierCode) || supplierName.length < 1 || supplierName.length > 128) {
    return { ok: false, error: { code: 'E_INVALID_SUPPLIER', message: '供应商编码或名称不合法', field: 'supplierCode' } };
  }

  const materialCode = typeof input.materialCode === 'string' ? input.materialCode.trim() : '';
  if (!CODE_RE.test(materialCode)) {
    return { ok: false, error: { code: 'E_INVALID_MATERIAL', message: '物料编码不合法', field: 'materialCode' } };
  }

  const quantity = typeof input.quantity === 'number' ? input.quantity : Number.NaN;
  if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isInteger(quantity)) {
    return { ok: false, error: { code: 'E_INVALID_QUANTITY', message: '加工数量必须为正整数', field: 'quantity' } };
  }

  const unitPrice = typeof input.unitPrice === 'number' ? input.unitPrice : Number.NaN;
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    return { ok: false, error: { code: 'E_INVALID_UNIT_PRICE', message: '单价必须为正数', field: 'unitPrice' } };
  }

  const currency = typeof input.currency === 'string' ? input.currency.trim().toUpperCase() : '';
  if (!CURRENCY_RE.test(currency)) {
    return { ok: false, error: { code: 'E_INVALID_CURRENCY', message: '币种需为3位大写字母', field: 'currency' } };
  }

  const deliveryDate = typeof input.deliveryDate === 'string' ? input.deliveryDate.trim() : '';
  if (!DATE_RE.test(deliveryDate) || Number.isNaN(Date.parse(deliveryDate))) {
    return { ok: false, error: { code: 'E_INVALID_DELIVERY_DATE', message: '交期需为 yyyy-MM-dd 格式', field: 'deliveryDate' } };
  }

  const remark = typeof input.remark === 'string' ? input.remark.trim() : undefined;
  if (remark !== undefined && remark.length > 500) {
    return { ok: false, error: { code: 'E_INVALID_DRAFT_ID', message: '备注长度不能超过500', field: 'remark' } };
  }

  return {
    ok: true,
    value: {
      draftId,
      agreementNo,
      supplierCode,
      supplierName,
      materialCode,
      quantity,
      unitPrice,
      currency,
      deliveryDate,
      ...(remark !== undefined && remark.length > 0 ? { remark } : {}),
    },
  };
}

/** 幂等提交器：同一 draftId 只发一次请求，重复提交复用同一 Promise */
export class IdempotentSubmitter {
  private readonly inflight = new Map<string, Promise<SubcontractAgreementResult>>();
  private readonly done = new Map<string, SubcontractAgreementResult>();

  constructor(private readonly client: ApiClientLike) {}

  submit(draft: SubcontractAgreementDraft): Promise<SubcontractAgreementResult> {
    const cached = this.done.get(draft.draftId);
    if (cached) {
      return Promise.resolve(cached);
    }
    const running = this.inflight.get(draft.draftId);
    if (running) {
      return running;
    }
    const p = this.client
      .post<SubcontractAgreementDraft, SubcontractAgreementResult>('/tnet/subcontract/agreement/draft', draft)
      .then((res) => {
        this.done.set(draft.draftId, res);
        this.inflight.delete(draft.draftId);
        return res;
      })
      .catch((err: unknown) => {
        this.inflight.delete(draft.draftId);
        throw err;
      });
    this.inflight.set(draft.draftId, p);
    return p;
  }

  hasSubmitted(draftId: string): boolean {
    return this.done.has(draftId);
  }
}

/** 把任意异常映射为页面错误码 */
export function toPageError(err: unknown): PageError {
  if (err && typeof err === 'object' && 'code' in err && typeof (err as { code: unknown }).code === 'string') {
    const code = (err as { code: string }).code;
    const message = 'message' in err && typeof (err as { message: unknown }).message === 'string'
      ? (err as { message: string }).message
      : '接口调用失败';
    return { code: 'E_API_FAILED', message: `${code}: ${message}` };
  }
  if (err instanceof Error) {
    return { code: 'E_API_FAILED', message: err.message };
  }
  return { code: 'E_API_FAILED', message: '未知错误' };
}

export interface SubcontractAgreementPageProps {
  apiClient: ApiClientLike;
  initialDraft?: Partial<SubcontractAgreementDraft>;
}

const EMPTY_DRAFT: Partial<SubcontractAgreementDraft> = {
  draftId: '',
  agreementNo: '',
  supplierCode: '',
  supplierName: '',
  materialCode: '',
  quantity: 0,
  unitPrice: 0,
  currency: 'CNY',
  deliveryDate: '',
  remark: '',
};

export const SubcontractAgreementPage: React.FC<SubcontractAgreementPageProps> = ({ apiClient, initialDraft }) => {
  const [form, setForm] = useState<Partial<SubcontractAgreementDraft>>({ ...EMPTY_DRAFT, ...initialDraft });
  const [error, setError] = useState<PageError | null>(null);
  const [result, setResult] = useState<SubcontractAgreementResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submitter = useMemo(() => new IdempotentSubmitter(apiClient), [apiClient]);

  useEffect(() => {
    setForm({ ...EMPTY_DRAFT, ...initialDraft });
  }, [initialDraft]);

  const onChange = useCallback(<K extends keyof SubcontractAgreementDraft>(key: K, value: SubcontractAgreementDraft[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const onSubmit = useCallback(async () => {
    setError(null);
    const validated = validateDraft(form);
    if (!validated.ok) {
      setError(validated.error);
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitter.submit(validated.value);
      setResult(res);
    } catch (err) {
      setError(toPageError(err));
    } finally {
      setSubmitting(false);
    }
  }, [form, submitter]);

  return (
    <div className="page-subcontract-agreement" data-testid="page-subcontract-agreement">
      <header className="page-header">
        <h1>委外加工协议草稿</h1>
        <span className="module-tag">TNET / page</span>
      </header>

      <form
        className="agreement-form"
        onSubmit={(e) => {
          e.preventDefault();
          void onSubmit();
        }}
      >
        <label>
          草稿ID
          <input
            value={form.draftId ?? ''}
            onChange={(e) => onChange('draftId', e.target.value)}
            placeholder="唯一草稿ID"
          />
        </label>
        <label>
          协议编号
          <input
            value={form.agreementNo ?? ''}
            onChange={(e) => onChange('agreementNo', e.target.value)}
            placeholder="如 SC-2024-0001"
          />
        </label>
        <label>
          供应商编码
          <input
            value={form.supplierCode ?? ''}
            onChange={(e) => onChange('supplierCode', e.target.value)}
          />
        </label>
        <label>
          供应商名称
          <input
            value={form.supplierName ?? ''}
            onChange={(e) => onChange('supplierName', e.target.value)}
          />
        </label>
        <label>
          物料编码
          <input
            value={form.materialCode ?? ''}
            onChange={(e) => onChange('materialCode', e.target.value)}
          />
        </label>
        <label>
          加工数量
          <input
            type="number"
            value={form.quantity ?? 0}
            onChange={(e) => onChange('quantity', Number(e.target.value))}
          />
        </label>
        <label>
          单价
          <input
            type="number"
            step="0.01"
            value={form.unitPrice ?? 0}
            onChange={(e) => onChange('unitPrice', Number(e.target.value))}
          />
        </label>
        <label>
          币种
          <input
            value={form.currency ?? ''}
            onChange={(e) => onChange('currency', e.target.value)}
          />
        </label>
        <label>
          交期
          <input
            type="date"
            value={form.deliveryDate ?? ''}
            onChange={(e) => onChange('deliveryDate', e.target.value)}
          />
        </label>
        <label>
          备注
          <textarea
            value={form.remark ?? ''}
            onChange={(e) => onChange('remark', e.target.value)}
          />
        </label>

        <button type="submit" disabled={submitting}>
          {submitting ? '提交中…' : '保存草稿'}
        </button>
      </form>

      {error ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {result ? (
        <div className="result-banner" data-testid="result-banner">
          草稿 {result.draftId} 已保存，协议编号 {result.agreementNo}，状态 {result.status}
        </div>
      ) : null}
    </div>
  );
};

export default SubcontractAgreementPage;
