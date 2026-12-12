import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface VerificationDraftItem {
  id: string;
  measureCode: string;
  measureTitle: string;
  owner: string;
  dueDate: string;
  status: 'draft' | 'submitted' | 'verified';
  verificationNote: string;
}

export interface VerificationDraftFormValues {
  measureCode: string;
  measureTitle: string;
  owner: string;
  dueDate: string;
  verificationNote: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; code: string; message: string };

export interface VerificationDraftApi {
  list(): Promise<ApiResult<VerificationDraftItem[]>>;
  create(values: VerificationDraftFormValues): Promise<ApiResult<VerificationDraftItem>>;
}

export const ERROR_CODES = {
  INVALID_MEASURE_CODE: 'E_INVALID_MEASURE_CODE',
  INVALID_MEASURE_TITLE: 'E_INVALID_MEASURE_TITLE',
  INVALID_OWNER: 'E_INVALID_OWNER',
  INVALID_DUE_DATE: 'E_INVALID_DUE_DATE',
  INVALID_NOTE: 'E_INVALID_NOTE',
  DUPLICATE_SUBMISSION: 'E_DUPLICATE_SUBMISSION',
  NETWORK_ERROR: 'E_NETWORK_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export interface ValidationIssue {
  field: keyof VerificationDraftFormValues;
  code: ErrorCode;
  message: string;
}

const MEASURE_CODE_PATTERN = /^[A-Z]{2,6}-\d{3,8}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function validateDraftForm(values: VerificationDraftFormValues): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const measureCode = values.measureCode.trim();
  const measureTitle = values.measureTitle.trim();
  const owner = values.owner.trim();
  const dueDate = values.dueDate.trim();
  const note = values.verificationNote.trim();

  if (!MEASURE_CODE_PATTERN.test(measureCode)) {
    issues.push({
      field: 'measureCode',
      code: ERROR_CODES.INVALID_MEASURE_CODE,
      message: '措施编号格式应为 XX-000 形式，例如 IMP-001',
    });
  }
  if (measureTitle.length < 2 || measureTitle.length > 120) {
    issues.push({
      field: 'measureTitle',
      code: ERROR_CODES.INVALID_MEASURE_TITLE,
      message: '措施标题长度需在 2 到 120 个字符之间',
    });
  }
  if (owner.length < 1 || owner.length > 40) {
    issues.push({
      field: 'owner',
      code: ERROR_CODES.INVALID_OWNER,
      message: '责任人不能为空且不超过 40 个字符',
    });
  }
  if (!DATE_PATTERN.test(dueDate) || Number.isNaN(Date.parse(dueDate))) {
    issues.push({
      field: 'dueDate',
      code: ERROR_CODES.INVALID_DUE_DATE,
      message: '截止日期格式应为 YYYY-MM-DD',
    });
  }
  if (note.length < 5 || note.length > 500) {
    issues.push({
      field: 'verificationNote',
      code: ERROR_CODES.INVALID_NOTE,
      message: '验证说明长度需在 5 到 500 个字符之间',
    });
  }
  return issues;
}

export function createHttpVerificationDraftApi(baseUrl: string, fetchImpl?: typeof fetch): VerificationDraftApi {
  const doFetch: typeof fetch = fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
  const root = baseUrl.replace(/\/+$/, '');

  return {
    async list(): Promise<ApiResult<VerificationDraftItem[]>> {
      try {
        const res = await doFetch(`${root}/tnet/improvement-verification-drafts`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
          return { ok: false, code: ERROR_CODES.NETWORK_ERROR, message: `列表加载失败: HTTP ${res.status}` };
        }
        const body = (await res.json()) as { items?: VerificationDraftItem[] };
        return { ok: true, data: Array.isArray(body.items) ? body.items : [] };
      } catch (err) {
        return { ok: false, code: ERROR_CODES.NETWORK_ERROR, message: `列表加载异常: ${String(err)}` };
      }
    },
    async create(values: VerificationDraftFormValues): Promise<ApiResult<VerificationDraftItem>> {
      const issues = validateDraftForm(values);
      if (issues.length > 0) {
        return { ok: false, code: issues[0].code, message: issues[0].message };
      }
      try {
        const res = await doFetch(`${root}/tnet/improvement-verification-drafts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            measureCode: values.measureCode.trim(),
            measureTitle: values.measureTitle.trim(),
            owner: values.owner.trim(),
            dueDate: values.dueDate.trim(),
            verificationNote: values.verificationNote.trim(),
          }),
        });
        if (res.status === 409) {
          return { ok: false, code: ERROR_CODES.DUPLICATE_SUBMISSION, message: '该措施验证草稿已存在，请勿重复提交' };
        }
        if (!res.ok) {
          return { ok: false, code: ERROR_CODES.NETWORK_ERROR, message: `提交失败: HTTP ${res.status}` };
        }
        const body = (await res.json()) as { item?: VerificationDraftItem };
        if (!body.item) {
          return { ok: false, code: ERROR_CODES.NETWORK_ERROR, message: '提交响应缺少数据' };
        }
        return { ok: true, data: body.item };
      } catch (err) {
        return { ok: false, code: ERROR_CODES.NETWORK_ERROR, message: `提交异常: ${String(err)}` };
      }
    },
  };
}

export interface ImprovementVerificationDraftPageProps {
  api: VerificationDraftApi;
}

const EMPTY_FORM: VerificationDraftFormValues = {
  measureCode: '',
  measureTitle: '',
  owner: '',
  dueDate: '',
  verificationNote: '',
};

export function ImprovementVerificationDraftPage(props: ImprovementVerificationDraftPageProps): JSX.Element {
  const { api } = props;
  const [items, setItems] = useState<VerificationDraftItem[]>([]);
  const [form, setForm] = useState<VerificationDraftFormValues>(EMPTY_FORM);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [banner, setBanner] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const result = await api.list();
    setLoading(false);
    if (result.ok) {
      setItems(result.data);
      setBanner('');
    } else {
      setBanner(result.message);
    }
  }, [api]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const issueMap = useMemo(() => {
    const map = new Map<keyof VerificationDraftFormValues, ValidationIssue>();
    for (const issue of issues) {
      if (!map.has(issue.field)) {
        map.set(issue.field, issue);
      }
    }
    return map;
  }, [issues]);

  const onChange = useCallback((field: keyof VerificationDraftFormValues, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  }, []);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting) {
        return;
      }
      const found = validateDraftForm(form);
      setIssues(found);
      if (found.length > 0) {
        setBanner('请修正表单中的错误后再提交');
        return;
      }
      setSubmitting(true);
      const result = await api.create(form);
      setSubmitting(false);
      if (!result.ok) {
        setBanner(result.message);
        return;
      }
      setBanner('措施验证草稿已保存');
      setForm(EMPTY_FORM);
      setIssues([]);
      await refresh();
    },
    [api, form, refresh, submitting],
  );

  return (
    <section className="tnet-page tnet-improvement-verification-draft" data-testid="improvement-verification-draft-page">
      <header className="tnet-page__header">
        <h1>填写措施验证草稿</h1>
        <p className="tnet-page__subtitle">针对改进措施登记验证结论草稿，提交后进入验证流程。</p>
      </header>

      {banner ? (
        <div className="tnet-banner" role="status" data-testid="draft-banner">
          {banner}
        </div>
      ) : null}

      <form className="tnet-form" onSubmit={onSubmit} noValidate>
        <label className="tnet-field">
          <span>措施编号</span>
          <input
            name="measureCode"
            value={form.measureCode}
            onChange={(e) => onChange('measureCode', e.target.value)}
            placeholder="IMP-001"
            aria-invalid={issueMap.has('measureCode')}
          />
          {issueMap.get('measureCode') ? (
            <em className="tnet-field__error">{issueMap.get('measureCode')?.message}</em>
          ) : null}
        </label>

        <label className="tnet-field">
          <span>措施标题</span>
          <input
            name="measureTitle"
            value={form.measureTitle}
            onChange={(e) => onChange('measureTitle', e.target.value)}
            placeholder="例如：优化来料检验流程"
            aria-invalid={issueMap.has('measureTitle')}
          />
          {issueMap.get('measureTitle') ? (
            <em className="tnet-field__error">{issueMap.get('measureTitle')?.message}</em>
          ) : null}
        </label>

        <label className="tnet-field">
          <span>责任人</span>
          <input
            name="owner"
            value={form.owner}
            onChange={(e) => onChange('owner', e.target.value)}
            placeholder="填写真实姓名"
            aria-invalid={issueMap.has('owner')}
          />
          {issueMap.get('owner') ? (
            <em className="tnet-field__error">{issueMap.get('owner')?.message}</em>
          ) : null}
        </label>

        <label className="tnet-field">
          <span>截止日期</span>
          <input
            name="dueDate"
            type="date"
            value={form.dueDate}
            onChange={(e) => onChange('dueDate', e.target.value)}
            aria-invalid={issueMap.has('dueDate')}
          />
          {issueMap.get('dueDate') ? (
            <em className="tnet-field__error">{issueMap.get('dueDate')?.message}</em>
          ) : null}
        </label>

        <label className="tnet-field tnet-field--wide">
          <span>验证说明</span>
          <textarea
            name="verificationNote"
            value={form.verificationNote}
            onChange={(e) => onChange('verificationNote', e.target.value)}
            rows={4}
            placeholder="描述验证方式、证据与结论"
            aria-invalid={issueMap.has('verificationNote')}
          />
          {issueMap.get('verificationNote') ? (
            <em className="tnet-field__error">{issueMap.get('verificationNote')?.message}</em>
          ) : null}
        </label>

        <div className="tnet-form__actions">
          <button type="submit" disabled={submitting} data-testid="draft-submit">
            {submitting ? '提交中…' : '保存草稿'}
          </button>
          <button type="button" onClick={() => void refresh()} disabled={loading} data-testid="draft-refresh">
            {loading ? '刷新中…' : '刷新列表'}
          </button>
        </div>
      </form>

      <section className="tnet-list">
        <h2>已登记草稿（{items.length}）</h2>
        {items.length === 0 ? (
          <p className="tnet-list__empty" data-testid="draft-empty">
            暂无草稿记录
          </p>
        ) : (
          <table className="tnet-table">
            <thead>
              <tr>
                <th>措施编号</th>
                <th>措施标题</th>
                <th>责任人</th>
                <th>截止日期</th>
                <th>状态</th>
                <th>验证说明</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} data-testid={`draft-row-${item.id}`}>
                  <td>{item.measureCode}</td>
                  <td>{item.measureTitle}</td>
                  <td>{item.owner}</td>
                  <td>{item.dueDate}</td>
                  <td>{statusLabel(item.status)}</td>
                  <td>{item.verificationNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </section>
  );
}

export default ImprovementVerificationDraftPage;
