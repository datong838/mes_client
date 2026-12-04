import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface PurchaseStepFormApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface PurchaseRequestLine {
  materialCode: string;
  materialName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface PurchaseRequestDraft {
  id: string;
  requestNo: string;
  applicant: string;
  department: string;
  supplierQuotationId: string;
  remark: string;
  lines: PurchaseRequestLine[];
  status: 'draft' | 'submitted';
  createdAt: string;
}

export interface PurchaseStepFormProps {
  apiClient: PurchaseStepFormApiClient;
  supplierQuotationId: string;
  applicant: string;
  department: string;
  onSubmitted?: (draft: PurchaseRequestDraft) => void;
}

export type FormField = 'applicant' | 'department' | 'supplierQuotationId' | 'remark';

export interface FormState {
  applicant: string;
  department: string;
  supplierQuotationId: string;
  remark: string;
}

export interface ValidationResult {
  ok: boolean;
  errors: Partial<Record<FormField, string>>;
}

export const PURCHASE_STEP_FORM_ERRORS = {
  APPLICANT_REQUIRED: 'E_APPLICANT_REQUIRED',
  DEPARTMENT_REQUIRED: 'E_DEPARTMENT_REQUIRED',
  QUOTATION_REQUIRED: 'E_QUOTATION_REQUIRED',
  REMARK_TOO_LONG: 'E_REMARK_TOO_LONG',
  SUBMIT_FAILED: 'E_SUBMIT_FAILED',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
} as const;

export type PurchaseStepFormErrorCode =
  (typeof PURCHASE_STEP_FORM_ERRORS)[keyof typeof PURCHASE_STEP_FORM_ERRORS];

export const REMARK_MAX_LENGTH = 500;

export function validateForm(state: FormState): ValidationResult {
  const errors: Partial<Record<FormField, string>> = {};
  if (!state.applicant.trim()) {
    errors.applicant = PURCHASE_STEP_FORM_ERRORS.APPLICANT_REQUIRED;
  }
  if (!state.department.trim()) {
    errors.department = PURCHASE_STEP_FORM_ERRORS.DEPARTMENT_REQUIRED;
  }
  if (!state.supplierQuotationId.trim()) {
    errors.supplierQuotationId = PURCHASE_STEP_FORM_ERRORS.QUOTATION_REQUIRED;
  }
  if (state.remark.length > REMARK_MAX_LENGTH) {
    errors.remark = PURCHASE_STEP_FORM_ERRORS.REMARK_TOO_LONG;
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

export function buildDraftPayload(state: FormState): {
  applicant: string;
  department: string;
  supplierQuotationId: string;
  remark: string;
} {
  return {
    applicant: state.applicant.trim(),
    department: state.department.trim(),
    supplierQuotationId: state.supplierQuotationId.trim(),
    remark: state.remark.trim(),
  };
}

export const PURCHASE_STEP_FORM_ENDPOINT = '/api/purchase/step-form';

export function PurchaseStepForm(props: PurchaseStepFormProps): JSX.Element {
  const { apiClient, supplierQuotationId, applicant, department, onSubmitted } = props;

  const [form, setForm] = useState<FormState>({
    applicant,
    department,
    supplierQuotationId,
    remark: '',
  });
  const [errors, setErrors] = useState<Partial<Record<FormField, string>>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<PurchaseRequestDraft | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createIdempotencyKey());

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      applicant: prev.applicant || applicant,
      department: prev.department || department,
      supplierQuotationId: prev.supplierQuotationId || supplierQuotationId,
    }));
  }, [applicant, department, supplierQuotationId]);

  const onChange = useCallback((field: FormField, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting) {
        setSubmitError(PURCHASE_STEP_FORM_ERRORS.DUPLICATE_SUBMIT);
        return;
      }
      const validation = validateForm(form);
      if (!validation.ok) {
        setErrors(validation.errors);
        return;
      }
      setSubmitting(true);
      setSubmitError(null);
      try {
        const payload = buildDraftPayload(form);
        const draft = await apiClient.post<PurchaseRequestDraft>(PURCHASE_STEP_FORM_ENDPOINT, {
          ...payload,
          idempotencyKey,
        });
        setSubmitted(draft);
        setIdempotencyKey(createIdempotencyKey());
        if (onSubmitted) {
          onSubmitted(draft);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setSubmitError(message || PURCHASE_STEP_FORM_ERRORS.SUBMIT_FAILED);
      } finally {
        setSubmitting(false);
      }
    },
    [apiClient, form, idempotencyKey, onSubmitted, submitting],
  );

  const totalAmount = useMemo(() => {
    if (!submitted) {
      return 0;
    }
    return submitted.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  }, [submitted]);

  return (
    <section className="purchase-step-form" data-testid="purchase-step-form">
      <header className="purchase-step-form__header">
        <h2>填写采购申请</h2>
        <p className="purchase-step-form__hint">基于供应商报价生成采购申请草稿</p>
      </header>

      <form className="purchase-step-form__form" onSubmit={onSubmit} noValidate>
        <label className="purchase-step-form__field">
          <span>申请人</span>
          <input
            name="applicant"
            value={form.applicant}
            onChange={(e) => onChange('applicant', e.target.value)}
            aria-invalid={errors.applicant ? 'true' : 'false'}
          />
          {errors.applicant ? (
            <em className="purchase-step-form__error" data-error={errors.applicant}>
              {errors.applicant}
            </em>
          ) : null}
        </label>

        <label className="purchase-step-form__field">
          <span>申请部门</span>
          <input
            name="department"
            value={form.department}
            onChange={(e) => onChange('department', e.target.value)}
            aria-invalid={errors.department ? 'true' : 'false'}
          />
          {errors.department ? (
            <em className="purchase-step-form__error" data-error={errors.department}>
              {errors.department}
            </em>
          ) : null}
        </label>

        <label className="purchase-step-form__field">
          <span>供应商报价单</span>
          <input
            name="supplierQuotationId"
            value={form.supplierQuotationId}
            onChange={(e) => onChange('supplierQuotationId', e.target.value)}
            aria-invalid={errors.supplierQuotationId ? 'true' : 'false'}
          />
          {errors.supplierQuotationId ? (
            <em className="purchase-step-form__error" data-error={errors.supplierQuotationId}>
              {errors.supplierQuotationId}
            </em>
          ) : null}
        </label>

        <label className="purchase-step-form__field">
          <span>备注</span>
          <textarea
            name="remark"
            value={form.remark}
            maxLength={REMARK_MAX_LENGTH + 1}
            onChange={(e) => onChange('remark', e.target.value)}
            aria-invalid={errors.remark ? 'true' : 'false'}
          />
          {errors.remark ? (
            <em className="purchase-step-form__error" data-error={errors.remark}>
              {errors.remark}
            </em>
          ) : null}
        </label>

        <div className="purchase-step-form__actions">
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交采购申请'}
          </button>
        </div>

        {submitError ? (
          <p className="purchase-step-form__submit-error" role="alert">
            {submitError}
          </p>
        ) : null}
      </form>

      {submitted ? (
        <div className="purchase-step-form__result" data-testid="purchase-step-form-result">
          <h3>采购申请已生成</h3>
          <dl>
            <dt>申请单号</dt>
            <dd>{submitted.requestNo}</dd>
            <dt>状态</dt>
            <dd>{statusLabel(submitted.status)}</dd>
            <dt>合计金额</dt>
            <dd>{totalAmount.toFixed(2)}</dd>
          </dl>
          <table className="purchase-step-form__lines">
            <thead>
              <tr>
                <th>物料编码</th>
                <th>物料名称</th>
                <th>数量</th>
                <th>单位</th>
                <th>单价</th>
              </tr>
            </thead>
            <tbody>
              {submitted.lines.map((line) => (
                <tr key={line.materialCode}>
                  <td>{line.materialCode}</td>
                  <td>{line.materialName}</td>
                  <td>{line.quantity}</td>
                  <td>{line.unit}</td>
                  <td>{line.unitPrice.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

let idempotencyCounter = 0;

export function createIdempotencyKey(): string {
  idempotencyCounter += 1;
  const random = Math.random().toString(36).slice(2, 10);
  return `purchase-step-${Date.now()}-${idempotencyCounter}-${random}`;
}

export default PurchaseStepForm;
