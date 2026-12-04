import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface PayrollQuestion {
  id: string;
  employeeId: string;
  period: string;
  category: PayrollQuestionCategory;
  content: string;
  status: 'open' | 'answered' | 'closed';
  createdAt: string;
  answer?: string;
}

export type PayrollQuestionCategory =
  | 'salary_amount'
  | 'deduction'
  | 'overtime'
  | 'bonus'
  | 'other';

export interface PayrollQuestionDraft {
  employeeId: string;
  period: string;
  category: PayrollQuestionCategory;
  content: string;
}

export interface PayrollQuestionApi {
  submit(draft: PayrollQuestionDraft, idempotencyKey: string): Promise<PayrollQuestion>;
  list(employeeId: string): Promise<PayrollQuestion[]>;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class PayrollQuestionApiError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'PayrollQuestionApiError';
    this.code = code;
  }
}

const CATEGORY_LABELS: Record<PayrollQuestionCategory, string> = {
  salary_amount: '工资数额',
  deduction: '扣款明细',
  overtime: '加班费',
  bonus: '奖金',
  other: '其他',
};

const CATEGORY_OPTIONS: PayrollQuestionCategory[] = [
  'salary_amount',
  'deduction',
  'overtime',
  'bonus',
  'other',
];

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const MIN_CONTENT_LENGTH = 5;
const MAX_CONTENT_LENGTH = 500;

export interface ValidationResult {
  ok: boolean;
  errors: Partial<Record<keyof PayrollQuestionDraft, string>>;
}

export function validateDraft(draft: PayrollQuestionDraft): ValidationResult {
  const errors: Partial<Record<keyof PayrollQuestionDraft, string>> = {};
  if (!draft.employeeId || draft.employeeId.trim().length === 0) {
    errors.employeeId = '员工编号不能为空';
  }
  if (!PERIOD_PATTERN.test(draft.period)) {
    errors.period = '工资期间格式应为 YYYY-MM';
  }
  if (!CATEGORY_OPTIONS.includes(draft.category)) {
    errors.category = '请选择有效的疑问类型';
  }
  const trimmed = draft.content.trim();
  if (trimmed.length < MIN_CONTENT_LENGTH) {
    errors.content = `疑问描述至少 ${MIN_CONTENT_LENGTH} 个字符`;
  } else if (trimmed.length > MAX_CONTENT_LENGTH) {
    errors.content = `疑问描述最多 ${MAX_CONTENT_LENGTH} 个字符`;
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

function buildIdempotencyKey(draft: PayrollQuestionDraft): string {
  return [draft.employeeId, draft.period, draft.category, draft.content.trim()].join('|');
}

function createHttpApi(baseUrl: string, fetchImpl: typeof fetch): PayrollQuestionApi {
  const root = baseUrl.replace(/\/$/, '');
  return {
    async submit(draft, idempotencyKey) {
      const res = await fetchImpl(`${root}/api/payroll/questions`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'idempotency-key': idempotencyKey,
        },
        body: JSON.stringify(draft),
      });
      const payload = (await res.json()) as
        | { data: PayrollQuestion }
        | { error: ApiErrorShape };
      if (!res.ok || 'error' in payload) {
        const err = 'error' in payload ? payload.error : { code: 'HTTP_ERROR', message: '请求失败' };
        throw new PayrollQuestionApiError(err.code, err.message);
      }
      return payload.data;
    },
    async list(employeeId) {
      const res = await fetchImpl(
        `${root}/api/payroll/questions?employeeId=${encodeURIComponent(employeeId)}`,
        { method: 'GET' },
      );
      const payload = (await res.json()) as
        | { data: PayrollQuestion[] }
        | { error: ApiErrorShape };
      if (!res.ok || 'error' in payload) {
        const err = 'error' in payload ? payload.error : { code: 'HTTP_ERROR', message: '请求失败' };
        throw new PayrollQuestionApiError(err.code, err.message);
      }
      return payload.data;
    },
  };
}

export interface MobilePayrollQuestionProps {
  api?: PayrollQuestionApi;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  defaultEmployeeId?: string;
  defaultPeriod?: string;
}

export function MobilePayrollQuestion(props: MobilePayrollQuestionProps): JSX.Element {
  const {
    baseUrl = '',
    fetchImpl,
    defaultEmployeeId = '',
    defaultPeriod = '',
  } = props;

  const api = useMemo<PayrollQuestionApi>(() => {
    if (props.api) return props.api;
    const f = fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined);
    if (!f) {
      throw new PayrollQuestionApiError('NO_FETCH', '当前环境不支持 fetch');
    }
    return createHttpApi(baseUrl, f);
  }, [props.api, baseUrl, fetchImpl]);

  const [employeeId, setEmployeeId] = useState(defaultEmployeeId);
  const [period, setPeriod] = useState(defaultPeriod);
  const [category, setCategory] = useState<PayrollQuestionCategory>('salary_amount');
  const [content, setContent] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof PayrollQuestionDraft, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<PayrollQuestion | null>(null);
  const [history, setHistory] = useState<PayrollQuestion[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const loadHistory = useCallback(
    async (id: string) => {
      if (!id) {
        setHistory([]);
        return;
      }
      try {
        const list = await api.list(id);
        setHistory(list);
        setHistoryError(null);
      } catch (e) {
        setHistoryError(e instanceof Error ? e.message : '加载历史记录失败');
      }
    },
    [api],
  );

  useEffect(() => {
    void loadHistory(employeeId);
  }, [employeeId, loadHistory]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting) return;
      const draft: PayrollQuestionDraft = {
        employeeId: employeeId.trim(),
        period: period.trim(),
        category,
        content: content.trim(),
      };
      const result = validateDraft(draft);
      setErrors(result.errors);
      if (!result.ok) {
        setSubmitError('请修正表单中的错误后重试');
        return;
      }
      setSubmitting(true);
      setSubmitError(null);
      try {
        const created = await api.submit(draft, buildIdempotencyKey(draft));
        setSubmitted(created);
        setContent('');
        await loadHistory(draft.employeeId);
      } catch (e) {
        if (e instanceof PayrollQuestionApiError) {
          setSubmitError(`${e.code}: ${e.message}`);
        } else {
          setSubmitError(e instanceof Error ? e.message : '提交失败');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [api, category, content, employeeId, loadHistory, period, submitting],
  );

  return (
    <div className="mobile-payroll-question" data-testid="mobile-payroll-question">
      <header className="mpq-header">
        <h1>工资疑问</h1>
        <p className="mpq-subtitle">对本月工资有疑问？在此提交，HR 会尽快答复。</p>
      </header>

      <form className="mpq-form" onSubmit={onSubmit} noValidate>
        <label className="mpq-field">
          <span>员工编号</span>
          <input
            type="text"
            name="employeeId"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            placeholder="例如 E1001"
            aria-invalid={errors.employeeId ? 'true' : 'false'}
          />
          {errors.employeeId ? <em className="mpq-error">{errors.employeeId}</em> : null}
        </label>

        <label className="mpq-field">
          <span>工资期间</span>
          <input
            type="text"
            name="period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="YYYY-MM"
            aria-invalid={errors.period ? 'true' : 'false'}
          />
          {errors.period ? <em className="mpq-error">{errors.period}</em> : null}
        </label>

        <label className="mpq-field">
          <span>疑问类型</span>
          <select
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value as PayrollQuestionCategory)}
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {CATEGORY_LABELS[opt]}
              </option>
            ))}
          </select>
          {errors.category ? <em className="mpq-error">{errors.category}</em> : null}
        </label>

        <label className="mpq-field">
          <span>疑问描述</span>
          <textarea
            name="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={5}
            maxLength={MAX_CONTENT_LENGTH}
            placeholder="请描述你的疑问，例如：本月加班费似乎少算了 2 小时"
            aria-invalid={errors.content ? 'true' : 'false'}
          />
          <small className="mpq-counter">
            {content.trim().length}/{MAX_CONTENT_LENGTH}
          </small>
          {errors.content ? <em className="mpq-error">{errors.content}</em> : null}
        </label>

        <button type="submit" className="mpq-submit" disabled={submitting}>
          {submitting ? '提交中…' : '提交疑问'}
        </button>

        {submitError ? (
          <p className="mpq-error" role="alert" data-testid="mpq-submit-error">
            {submitError}
          </p>
        ) : null}
        {submitted ? (
          <p className="mpq-success" role="status" data-testid="mpq-submit-success">
            已提交，单号 {submitted.id}，状态 {submitted.status}
          </p>
        ) : null}
      </form>

      <section className="mpq-history">
        <h2>我的疑问记录</h2>
        {historyError ? (
          <p className="mpq-error" role="alert">
            {historyError}
          </p>
        ) : null}
        {history.length === 0 ? (
          <p className="mpq-empty">暂无记录</p>
        ) : (
          <ul>
            {history.map((item) => (
              <li key={item.id} data-testid={`mpq-history-${item.id}`}>
                <div className="mpq-history-head">
                  <strong>{item.period}</strong>
                  <span>{CATEGORY_LABELS[item.category]}</span>
                  <span className={`mpq-status mpq-status-${item.status}`}>{statusLabel(item.status)}</span>
                </div>
                <p>{item.content}</p>
                {item.answer ? <p className="mpq-answer">答复：{item.answer}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default MobilePayrollQuestion;
