import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type PersonnelChangeStatus = 'draft' | 'submitted' | 'approved' | 'rejected';

export interface PersonnelChangeDraft {
  id: string;
  employeeId: string;
  employeeName: string;
  fromPosition: string;
  toPosition: string;
  effectiveDate: string;
  reason: string;
  status: PersonnelChangeStatus;
  updatedAt: string;
}

export interface PersonnelChangeListResult {
  items: PersonnelChangeDraft[];
  total: number;
}

export interface PersonnelChangeApi {
  list(params: { page: number; pageSize: number; keyword?: string }): Promise<PersonnelChangeListResult>;
  create(input: Omit<PersonnelChangeDraft, 'id' | 'status' | 'updatedAt'>): Promise<PersonnelChangeDraft>;
}

export type ApiErrorCode =
  | 'INVALID_PARAM'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

export class PersonnelChangeError extends Error {
  public readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'PersonnelChangeError';
    this.code = code;
  }
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

export function validateDraftInput(input: Partial<Omit<PersonnelChangeDraft, 'id' | 'status' | 'updatedAt'>>): ValidationResult {
  const errors: string[] = [];
  if (!input.employeeId || input.employeeId.trim().length === 0) {
    errors.push('employeeId 不能为空');
  }
  if (!input.employeeName || input.employeeName.trim().length === 0) {
    errors.push('employeeName 不能为空');
  }
  if (!input.fromPosition || input.fromPosition.trim().length === 0) {
    errors.push('fromPosition 不能为空');
  }
  if (!input.toPosition || input.toPosition.trim().length === 0) {
    errors.push('toPosition 不能为空');
  }
  if (!input.effectiveDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.effectiveDate)) {
    errors.push('effectiveDate 必须为 YYYY-MM-DD');
  }
  if (input.reason !== undefined && input.reason.length > 500) {
    errors.push('reason 长度不能超过 500');
  }
  return { ok: errors.length === 0, errors };
}

export function validateListParams(params: { page: number; pageSize: number; keyword?: string }): ValidationResult {
  const errors: string[] = [];
  if (!Number.isInteger(params.page) || params.page < 1) {
    errors.push('page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(params.pageSize) || params.pageSize < 1 || params.pageSize > 200) {
    errors.push('pageSize 必须为 1..200 的整数');
  }
  if (params.keyword !== undefined && params.keyword.length > 100) {
    errors.push('keyword 长度不能超过 100');
  }
  return { ok: errors.length === 0, errors };
}

export interface PersonnelChangePageProps {
  api: PersonnelChangeApi;
}

const STATUS_LABEL: Record<PersonnelChangeStatus, string> = {
  draft: '草稿',
  submitted: '已提交',
  approved: '已通过',
  rejected: '已驳回',
};

export function PersonnelChangePage({ api }: PersonnelChangePageProps): JSX.Element {
  const [items, setItems] = useState<PersonnelChangeDraft[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [keyword, setKeyword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [form, setForm] = useState({
    employeeId: '',
    employeeName: '',
    fromPosition: '',
    toPosition: '',
    effectiveDate: '',
    reason: '',
  });

  const load = useCallback(async (): Promise<void> => {
    const check = validateListParams({ page, pageSize, keyword });
    if (!check.ok) {
      setError(check.errors.join('; '));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await api.list({ page, pageSize, keyword: keyword || undefined });
      setItems(result.items);
      setTotal(result.total);
    } catch (e) {
      const err = e as Error;
      setError(err.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }, [api, page, pageSize, keyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const onSubmit = useCallback(async (): Promise<void> => {
    if (submitting) {
      setError('提交中，请勿重复操作');
      return;
    }
    const check = validateDraftInput(form);
    if (!check.ok) {
      setError(check.errors.join('; '));
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await api.create({
        employeeId: form.employeeId.trim(),
        employeeName: form.employeeName.trim(),
        fromPosition: form.fromPosition.trim(),
        toPosition: form.toPosition.trim(),
        effectiveDate: form.effectiveDate,
        reason: form.reason.trim(),
      });
      setForm({
        employeeId: '',
        employeeName: '',
        fromPosition: '',
        toPosition: '',
        effectiveDate: '',
        reason: '',
      });
      await load();
    } catch (e) {
      const err = e as Error;
      setError(err.message || '提交失败');
    } finally {
      setSubmitting(false);
    }
  }, [api, form, load, submitting]);

  return (
    <div className="personnel-change-page" data-testid="personnel-change-page">
      <header className="personnel-change-page__header">
        <h1>任职变更草稿</h1>
        <p className="personnel-change-page__subtitle">管理员工任职变更草稿，提交后进入审批流程。</p>
      </header>

      <section className="personnel-change-page__toolbar">
        <input
          aria-label="关键字搜索"
          placeholder="按姓名/工号搜索"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="personnel-change-page__error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}

      <section className="personnel-change-page__form">
        <h2>新建变更草稿</h2>
        <div className="personnel-change-page__grid">
          <label>
            工号
            <input
              aria-label="工号"
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
            />
          </label>
          <label>
            姓名
            <input
              aria-label="姓名"
              value={form.employeeName}
              onChange={(e) => setForm({ ...form, employeeName: e.target.value })}
            />
          </label>
          <label>
            原岗位
            <input
              aria-label="原岗位"
              value={form.fromPosition}
              onChange={(e) => setForm({ ...form, fromPosition: e.target.value })}
            />
          </label>
          <label>
            新岗位
            <input
              aria-label="新岗位"
              value={form.toPosition}
              onChange={(e) => setForm({ ...form, toPosition: e.target.value })}
            />
          </label>
          <label>
            生效日期
            <input
              aria-label="生效日期"
              type="date"
              value={form.effectiveDate}
              onChange={(e) => setForm({ ...form, effectiveDate: e.target.value })}
            />
          </label>
          <label>
            变更原因
            <textarea
              aria-label="变更原因"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
            />
          </label>
        </div>
        <button type="button" onClick={() => void onSubmit()} disabled={submitting} data-testid="submit-draft">
          {submitting ? '提交中…' : '保存草稿'}
        </button>
      </section>

      <section className="personnel-change-page__list">
        <h2>草稿列表</h2>
        <table>
          <thead>
            <tr>
              <th>工号</th>
              <th>姓名</th>
              <th>原岗位</th>
              <th>新岗位</th>
              <th>生效日期</th>
              <th>状态</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} data-testid="empty-row">
                  暂无数据
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} data-testid={`row-${item.id}`}>
                  <td>{item.employeeId}</td>
                  <td>{item.employeeName}</td>
                  <td>{item.fromPosition}</td>
                  <td>{item.toPosition}</td>
                  <td>{item.effectiveDate}</td>
                  <td>{STATUS_LABEL[item.status]}</td>
                  <td>{item.updatedAt}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="personnel-change-page__pager">
          <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
            上一页
          </button>
          <span data-testid="pager-info">
            第 {page} / {totalPages} 页，共 {total} 条
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
          >
            下一页
          </button>
        </div>
      </section>
    </div>
  );
}

export default PersonnelChangePage;
