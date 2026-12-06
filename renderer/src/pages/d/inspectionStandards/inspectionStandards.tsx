// @ts-nocheck — 视觉稿移植
import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface InspectionStandard {
  id: string;
  code: string;
  name: string;
  category: string;
  samplingLevel: string;
  aql: number;
  status: 'active' | 'inactive';
  updatedAt: string;
}

export interface InspectionStandardsApi {
  list(params: { keyword?: string; category?: string; page: number; pageSize: number }): Promise<{
    items: InspectionStandard[];
    total: number;
  }>;
  create(input: Omit<InspectionStandard, 'id' | 'updatedAt'>): Promise<InspectionStandard>;
}

export interface InspectionStandardsPageProps {
  api: InspectionStandardsApi;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; items: InspectionStandard[]; total: number };

export interface FormValues {
  code: string;
  name: string;
  category: string;
  samplingLevel: string;
  aql: string;
}

export const EMPTY_FORM: FormValues = {
  code: '',
  name: '',
  category: '',
  samplingLevel: 'II',
  aql: '1.0',
};

export type ValidationResult =
  | { ok: true; value: Omit<InspectionStandard, 'id' | 'updatedAt'> }
  | { ok: false; code: string; message: string };

export function validateForm(values: FormValues): ValidationResult {
  const code = values.code.trim();
  const name = values.name.trim();
  const category = values.category.trim();
  const samplingLevel = values.samplingLevel.trim();
  if (code.length === 0) {
    return { ok: false, code: 'E_CODE_REQUIRED', message: '标准编码不能为空' };
  }
  if (!/^[A-Za-z0-9_-]{2,32}$/.test(code)) {
    return { ok: false, code: 'E_CODE_FORMAT', message: '标准编码需为 2-32 位字母数字下划线或短横线' };
  }
  if (name.length === 0) {
    return { ok: false, code: 'E_NAME_REQUIRED', message: '标准名称不能为空' };
  }
  if (category.length === 0) {
    return { ok: false, code: 'E_CATEGORY_REQUIRED', message: '检验类别不能为空' };
  }
  if (samplingLevel.length === 0) {
    return { ok: false, code: 'E_SAMPLING_REQUIRED', message: '抽样水平不能为空' };
  }
  const aql = Number(values.aql);
  if (!Number.isFinite(aql) || aql < 0 || aql > 100) {
    return { ok: false, code: 'E_AQL_INVALID', message: 'AQL 需为 0-100 之间的数字' };
  }
  return {
    ok: true,
    value: { code, name, category, samplingLevel, aql, status: 'active' },
  };
}

export function InspectionStandardsPage(props: InspectionStandardsPageProps): JSX.Element {
  const { api } = props;
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [keyword, setKeyword] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(10);
  const [form, setForm] = useState<FormValues>(EMPTY_FORM);
  const [formError, setFormError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitNotice, setSubmitNotice] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    try {
      const result = await api.list({
        keyword: keyword.trim() === '' ? undefined : keyword.trim(),
        category: category.trim() === '' ? undefined : category.trim(),
        page,
        pageSize,
      });
      setState({ kind: 'ready', items: result.items, total: result.total });
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载检验标准失败';
      setState({ kind: 'error', code: 'E_LIST_FAILED', message });
    }
  }, [api, keyword, category, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo<number>(() => {
    if (state.kind !== 'ready') {
      return 1;
    }
    return Math.max(1, Math.ceil(state.total / pageSize));
  }, [state, pageSize]);

  const onFieldChange = useCallback((field: keyof FormValues, value: string): void => {
    setForm((prev) => ({ ...prev, [field]: value }));
  }, []);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      if (submitting) {
        return;
      }
      const validation = validateForm(form);
      if (!validation.ok) {
        setFormError(`${validation.code}: ${validation.message}`);
        return;
      }
      setFormError('');
      setSubmitting(true);
      try {
        const created = await api.create(validation.value);
        setSubmitNotice(`已创建检验标准 ${created.code}`);
        setForm(EMPTY_FORM);
        await load();
      } catch (err) {
        const message = err instanceof Error ? err.message : '创建检验标准失败';
        setFormError(`E_CREATE_FAILED: ${message}`);
      } finally {
        setSubmitting(false);
      }
    },
    [api, form, submitting, load],
  );

  return (
    <div className="page-inspection-standards" data-testid="page-inspection-standards">
      <header className="page-header">
        <h1>检验标准</h1>
        <p className="page-subtitle">维护抽样检验标准（AQL / 抽样水平）</p>
      </header>

      <section className="filter-bar">
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="编码或名称"
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          类别
          <input
            type="text"
            value={category}
            placeholder="如 IQC"
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <button type="button" onClick={() => void load()}>
          查询
        </button>
      </section>

      <section className="table-area">
        {state.kind === 'loading' && <div className="state-loading">加载中…</div>}
        {state.kind === 'error' && (
          <div className="state-error" role="alert">
            {state.code}: {state.message}
          </div>
        )}
        {state.kind === 'ready' && (
          <table className="standards-table">
            <thead>
              <tr>
                <th>编码</th>
                <th>名称</th>
                <th>类别</th>
                <th>抽样水平</th>
                <th>AQL</th>
                <th>状态</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {state.items.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-row">
                    暂无数据
                  </td>
                </tr>
              )}
              {state.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.code}</td>
                  <td>{item.name}</td>
                  <td>{item.category}</td>
                  <td>{item.samplingLevel}</td>
                  <td>{item.aql}</td>
                  <td>{item.status === 'active' ? '启用' : '停用'}</td>
                  <td>{item.updatedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="pager">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            上一页
          </button>
          <span>
            第 {page} / {totalPages} 页
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            下一页
          </button>
        </div>
      </section>

      <section className="create-area">
        <h2>新增检验标准</h2>
        <form onSubmit={(e) => void onSubmit(e)}>
          <label>
            编码
            <input
              type="text"
              value={form.code}
              onChange={(e) => onFieldChange('code', e.target.value)}
            />
          </label>
          <label>
            名称
            <input
              type="text"
              value={form.name}
              onChange={(e) => onFieldChange('name', e.target.value)}
            />
          </label>
          <label>
            类别
            <input
              type="text"
              value={form.category}
              onChange={(e) => onFieldChange('category', e.target.value)}
            />
          </label>
          <label>
            抽样水平
            <input
              type="text"
              value={form.samplingLevel}
              onChange={(e) => onFieldChange('samplingLevel', e.target.value)}
            />
          </label>
          <label>
            AQL
            <input
              type="text"
              value={form.aql}
              onChange={(e) => onFieldChange('aql', e.target.value)}
            />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交'}
          </button>
        </form>
        {formError !== '' && (
          <div className="form-error" role="alert">
            {formError}
          </div>
        )}
        {submitNotice !== '' && <div className="form-notice">{submitNotice}</div>}
      </section>
    </div>
  );
}

export default InspectionStandardsPage;
