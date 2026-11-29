import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface NonconformingDispositionDraft {
  id: string;
  nonconformingId: string;
  dispositionType: DispositionType;
  quantity: number;
  unit: string;
  reason: string;
  status: DraftStatus;
  createdAt: string;
  updatedAt: string;
}

export type DispositionType = 'rework' | 'scrap' | 'return' | 'concession';
export type DraftStatus = 'draft' | 'submitted';

export interface DraftFormValues {
  nonconformingId: string;
  dispositionType: DispositionType;
  quantity: string;
  unit: string;
  reason: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
  put<T>(path: string, body: unknown): Promise<T>;
}

export const DISPOSITION_TYPES: readonly DispositionType[] = [
  'rework',
  'scrap',
  'return',
  'concession',
];

export const DISPOSITION_TYPE_LABELS: Record<DispositionType, string> = {
  rework: '返工',
  scrap: '报废',
  return: '退货',
  concession: '让步接收',
};

export const DRAFT_STATUS_LABELS: Record<DraftStatus, string> = {
  draft: '草稿',
  submitted: '已提交',
};

export const API_BASE = '/api/tnet/nonconforming-disposition-drafts';

export const ERROR_CODES = {
  VALIDATION: 'E_VALIDATION',
  DUPLICATE: 'E_DUPLICATE',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export class DraftValidationError extends Error {
  readonly code: string;
  readonly field: string;
  constructor(field: string, message: string) {
    super(message);
    this.name = 'DraftValidationError';
    this.code = ERROR_CODES.VALIDATION;
    this.field = field;
  }
}

export class DraftDuplicateError extends Error {
  readonly code: string;
  constructor(message: string) {
    super(message);
    this.name = 'DraftDuplicateError';
    this.code = ERROR_CODES.DUPLICATE;
  }
}

export interface ValidationResult {
  ok: boolean;
  errors: Record<string, string>;
  value?: {
    nonconformingId: string;
    dispositionType: DispositionType;
    quantity: number;
    unit: string;
    reason: string;
  };
}

export function validateDraftForm(values: DraftFormValues): ValidationResult {
  const errors: Record<string, string> = {};

  const nonconformingId = values.nonconformingId.trim();
  if (nonconformingId.length === 0) {
    errors.nonconformingId = '不合格单号不能为空';
  } else if (!/^[A-Za-z0-9_-]{3,64}$/.test(nonconformingId)) {
    errors.nonconformingId = '不合格单号格式非法（3-64 位字母数字下划线）';
  }

  if (!DISPOSITION_TYPES.includes(values.dispositionType)) {
    errors.dispositionType = '处置方式非法';
  }

  const rawQty = values.quantity.trim();
  const quantity = Number(rawQty);
  if (rawQty.length === 0) {
    errors.quantity = '处置数量不能为空';
  } else if (!Number.isFinite(quantity)) {
    errors.quantity = '处置数量必须为数字';
  } else if (quantity <= 0) {
    errors.quantity = '处置数量必须大于 0';
  } else if (quantity > 1_000_000) {
    errors.quantity = '处置数量超出上限';
  } else if (!/^\d+(\.\d{1,3})?$/.test(rawQty)) {
    errors.quantity = '处置数量最多三位小数';
  }

  const unit = values.unit.trim();
  if (unit.length === 0) {
    errors.unit = '单位不能为空';
  } else if (unit.length > 16) {
    errors.unit = '单位长度不能超过 16';
  }

  const reason = values.reason.trim();
  if (reason.length === 0) {
    errors.reason = '处置原因不能为空';
  } else if (reason.length > 500) {
    errors.reason = '处置原因不能超过 500 字';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    value: {
      nonconformingId,
      dispositionType: values.dispositionType,
      quantity,
      unit,
      reason,
    },
  };
}

export function buildIdempotencyKey(values: DraftFormValues): string {
  const normalized = [
    values.nonconformingId.trim(),
    values.dispositionType,
    values.quantity.trim(),
    values.unit.trim(),
    values.reason.trim(),
  ].join('|');
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return `ncd-${hash.toString(16)}`;
}

export interface DraftService {
  list(): Promise<NonconformingDispositionDraft[]>;
  create(values: DraftFormValues): Promise<NonconformingDispositionDraft>;
}

export function createDraftService(http: HttpClient): DraftService {
  const seenKeys = new Set<string>();

  return {
    async list(): Promise<NonconformingDispositionDraft[]> {
      const res = await http.get<{ items: NonconformingDispositionDraft[] }>(API_BASE);
      if (!res || !Array.isArray(res.items)) {
        throw new Error(`${ERROR_CODES.SERVER}: 列表响应格式非法`);
      }
      return res.items;
    },

    async create(values: DraftFormValues): Promise<NonconformingDispositionDraft> {
      const validation = validateDraftForm(values);
      if (!validation.ok || !validation.value) {
        const firstField = Object.keys(validation.errors)[0] ?? 'form';
        throw new DraftValidationError(firstField, validation.errors[firstField] ?? '参数非法');
      }

      const key = buildIdempotencyKey(values);
      if (seenKeys.has(key)) {
        throw new DraftDuplicateError('相同处置草稿已提交，请勿重复提交');
      }

      const payload = {
        ...validation.value,
        idempotencyKey: key,
      };

      const created = await http.post<NonconformingDispositionDraft>(API_BASE, payload);
      if (!created || typeof created.id !== 'string') {
        throw new Error(`${ERROR_CODES.SERVER}: 创建响应格式非法`);
      }
      seenKeys.add(key);
      return created;
    },
  };
}

export interface NonconformingDispositionDraftPageProps {
  http: HttpClient;
}

const EMPTY_FORM: DraftFormValues = {
  nonconformingId: '',
  dispositionType: 'rework',
  quantity: '',
  unit: 'PCS',
  reason: '',
};

export function NonconformingDispositionDraftPage(
  props: NonconformingDispositionDraftPageProps,
): React.ReactElement {
  const { http } = props;
  const service = useMemo(() => createDraftService(http), [http]);

  const [form, setForm] = useState<DraftFormValues>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [drafts, setDrafts] = useState<NonconformingDispositionDraft[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const items = await service.list();
      setDrafts(items);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : '加载草稿列表失败');
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onChange = useCallback(
    (field: keyof DraftFormValues, value: string): void => {
      setForm((prev) => ({ ...prev, [field]: value }));
      setFieldErrors((prev) => {
        if (!(field in prev)) {
          return prev;
        }
        const next = { ...prev };
        delete next[field];
        return next;
      });
    },
    [],
  );

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setSubmitError(null);

      const validation = validateDraftForm(form);
      if (!validation.ok) {
        setFieldErrors(validation.errors);
        return;
      }

      setSubmitting(true);
      try {
        const created = await service.create(form);
        setDrafts((prev) => [created, ...prev]);
        setForm(EMPTY_FORM);
        setFieldErrors({});
      } catch (err) {
        if (err instanceof DraftValidationError) {
          setFieldErrors({ [err.field]: err.message });
        } else if (err instanceof DraftDuplicateError) {
          setSubmitError(err.message);
        } else {
          setSubmitError(err instanceof Error ? err.message : '提交失败');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [form, service],
  );

  return (
    <div className="ncd-page" data-testid="ncd-page">
      <header className="ncd-page__header">
        <h1>不合格品处置草稿</h1>
        <p className="ncd-page__hint">填写处置数量并保存为草稿，提交后进入处置流程。</p>
      </header>

      <form className="ncd-form" onSubmit={onSubmit} noValidate>
        <div className="ncd-form__row">
          <label htmlFor="ncd-nonconformingId">不合格单号</label>
          <input
            id="ncd-nonconformingId"
            name="nonconformingId"
            value={form.nonconformingId}
            onChange={(e) => onChange('nonconformingId', e.target.value)}
            placeholder="如 NC-20240001"
          />
          {fieldErrors.nonconformingId ? (
            <span className="ncd-form__error" role="alert">
              {fieldErrors.nonconformingId}
            </span>
          ) : null}
        </div>

        <div className="ncd-form__row">
          <label htmlFor="ncd-dispositionType">处置方式</label>
          <select
            id="ncd-dispositionType"
            name="dispositionType"
            value={form.dispositionType}
            onChange={(e) => onChange('dispositionType', e.target.value)}
          >
            {DISPOSITION_TYPES.map((t) => (
              <option key={t} value={t}>
                {DISPOSITION_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          {fieldErrors.dispositionType ? (
            <span className="ncd-form__error" role="alert">
              {fieldErrors.dispositionType}
            </span>
          ) : null}
        </div>

        <div className="ncd-form__row">
          <label htmlFor="ncd-quantity">处置数量</label>
          <input
            id="ncd-quantity"
            name="quantity"
            inputMode="decimal"
            value={form.quantity}
            onChange={(e) => onChange('quantity', e.target.value)}
            placeholder="如 12.5"
          />
          {fieldErrors.quantity ? (
            <span className="ncd-form__error" role="alert">
              {fieldErrors.quantity}
            </span>
          ) : null}
        </div>

        <div className="ncd-form__row">
          <label htmlFor="ncd-unit">单位</label>
          <input
            id="ncd-unit"
            name="unit"
            value={form.unit}
            onChange={(e) => onChange('unit', e.target.value)}
            placeholder="如 PCS"
          />
          {fieldErrors.unit ? (
            <span className="ncd-form__error" role="alert">
              {fieldErrors.unit}
            </span>
          ) : null}
        </div>

        <div className="ncd-form__row">
          <label htmlFor="ncd-reason">处置原因</label>
          <textarea
            id="ncd-reason"
            name="reason"
            value={form.reason}
            onChange={(e) => onChange('reason', e.target.value)}
            placeholder="描述处置原因"
            rows={3}
          />
          {fieldErrors.reason ? (
            <span className="ncd-form__error" role="alert">
              {fieldErrors.reason}
            </span>
          ) : null}
        </div>

        {submitError ? (
          <div className="ncd-form__submit-error" role="alert">
            {submitError}
          </div>
        ) : null}

        <div className="ncd-form__actions">
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '保存草稿'}
          </button>
          <button type="button" onClick={() => void refresh()} disabled={loading}>
            {loading ? '刷新中…' : '刷新列表'}
          </button>
        </div>
      </form>

      <section className="ncd-list" aria-label="处置草稿列表">
        <h2>草稿列表</h2>
        {drafts.length === 0 ? (
          <p className="ncd-list__empty">暂无草稿</p>
        ) : (
          <table className="ncd-list__table">
            <thead>
              <tr>
                <th>单号</th>
                <th>处置方式</th>
                <th>数量</th>
                <th>单位</th>
                <th>状态</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {drafts.map((d) => (
                <tr key={d.id}>
                  <td>{d.nonconformingId}</td>
                  <td>{DISPOSITION_TYPE_LABELS[d.dispositionType]}</td>
                  <td>{d.quantity}</td>
                  <td>{d.unit}</td>
                  <td>{DRAFT_STATUS_LABELS[d.status]}</td>
                  <td>{d.updatedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default NonconformingDispositionDraftPage;
