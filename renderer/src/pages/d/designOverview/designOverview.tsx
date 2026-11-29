import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.designOverview (module TNET, domain page)
 *
 * Design overview page: lists design documents for the TNET module, allows
 * filtering by keyword/status, and supports creating a new design overview
 * entry through the typed HTTP client (real API, no mocks).
 */

export type DesignOverviewStatus = 'draft' | 'review' | 'approved' | 'archived';

export interface DesignOverviewItem {
  id: string;
  title: string;
  owner: string;
  status: DesignOverviewStatus;
  updatedAt: string;
  summary: string;
}

export interface DesignOverviewListResponse {
  items: DesignOverviewItem[];
  total: number;
}

export interface CreateDesignOverviewInput {
  title: string;
  owner: string;
  summary: string;
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export const DESIGN_OVERVIEW_API_BASE = '/api/tnet/page/designOverview';

export const DESIGN_OVERVIEW_STATUSES: readonly DesignOverviewStatus[] = [
  'draft',
  'review',
  'approved',
  'archived',
] as const;

export const STATUS_LABELS: Record<DesignOverviewStatus, string> = {
  draft: '草稿',
  review: '评审中',
  approved: '已通过',
  archived: '已归档',
};

export type ErrorCode =
  | 'INVALID_TITLE'
  | 'INVALID_OWNER'
  | 'INVALID_SUMMARY'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR';

export interface ValidationResult {
  ok: boolean;
  code?: ErrorCode;
  message?: string;
}

export function validateCreateInput(input: CreateDesignOverviewInput): ValidationResult {
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const owner = typeof input.owner === 'string' ? input.owner.trim() : '';
  const summary = typeof input.summary === 'string' ? input.summary.trim() : '';
  if (title.length < 2 || title.length > 120) {
    return { ok: false, code: 'INVALID_TITLE', message: '标题长度需在 2-120 个字符之间' };
  }
  if (owner.length < 1 || owner.length > 64) {
    return { ok: false, code: 'INVALID_OWNER', message: '负责人长度需在 1-64 个字符之间' };
  }
  if (summary.length > 500) {
    return { ok: false, code: 'INVALID_SUMMARY', message: '摘要不能超过 500 个字符' };
  }
  return { ok: true };
}

export function buildListQuery(keyword: string, status: DesignOverviewStatus | 'all'): Record<string, string> {
  const query: Record<string, string> = {};
  const trimmed = keyword.trim();
  if (trimmed.length > 0) {
    query.keyword = trimmed;
  }
  if (status !== 'all') {
    query.status = status;
  }
  return query;
}

export interface DesignOverviewService {
  list(keyword: string, status: DesignOverviewStatus | 'all'): Promise<DesignOverviewListResponse>;
  create(input: CreateDesignOverviewInput): Promise<DesignOverviewItem>;
}

export function createDesignOverviewService(http: HttpClientLike): DesignOverviewService {
  return {
    async list(keyword, status) {
      const query = buildListQuery(keyword, status);
      const res = await http.get<DesignOverviewListResponse>(DESIGN_OVERVIEW_API_BASE, query);
      if (!res || !Array.isArray(res.items)) {
        throw new Error('NETWORK_ERROR: 响应格式非法');
      }
      return { items: res.items, total: typeof res.total === 'number' ? res.total : res.items.length };
    },
    async create(input) {
      const validation = validateCreateInput(input);
      if (!validation.ok) {
        const err = new Error(`${validation.code}: ${validation.message}`);
        (err as Error & { code?: ErrorCode }).code = validation.code;
        throw err;
      }
      return http.post<DesignOverviewItem>(DESIGN_OVERVIEW_API_BASE, {
        title: input.title.trim(),
        owner: input.owner.trim(),
        summary: input.summary.trim(),
      });
    },
  };
}

export interface DesignOverviewPageProps {
  http: HttpClientLike;
}

export function DesignOverviewPage({ http }: DesignOverviewPageProps): JSX.Element {
  const service = useMemo(() => createDesignOverviewService(http), [http]);
  const [items, setItems] = useState<DesignOverviewItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [keyword, setKeyword] = useState<string>('');
  const [status, setStatus] = useState<DesignOverviewStatus | 'all'>('all');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [form, setForm] = useState<CreateDesignOverviewInput>({ title: '', owner: '', summary: '' });
  const [formError, setFormError] = useState<string>('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await service.list(keyword, status);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [service, keyword, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting) {
        setFormError('DUPLICATE_SUBMIT: 正在提交，请勿重复操作');
        return;
      }
      const validation = validateCreateInput(form);
      if (!validation.ok) {
        setFormError(`${validation.code}: ${validation.message}`);
        return;
      }
      setSubmitting(true);
      setFormError('');
      try {
        await service.create(form);
        setForm({ title: '', owner: '', summary: '' });
        await load();
      } catch (e) {
        setFormError(e instanceof Error ? e.message : '创建失败');
      } finally {
        setSubmitting(false);
      }
    },
    [form, submitting, service, load],
  );

  return (
    <section className="design-overview" data-testid="design-overview-page">
      <header className="design-overview__header">
        <h1>设计总览</h1>
        <span className="design-overview__total" data-testid="design-overview-total">
          共 {total} 条
        </span>
      </header>

      <div className="design-overview__filters">
        <input
          aria-label="关键字"
          placeholder="按标题/负责人搜索"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => setStatus(e.target.value as DesignOverviewStatus | 'all')}
        >
          <option value="all">全部状态</option>
          {DESIGN_OVERVIEW_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </div>

      {error ? (
        <p className="design-overview__error" role="alert">
          {error}
        </p>
      ) : null}

      <ul className="design-overview__list" data-testid="design-overview-list">
        {items.map((item) => (
          <li key={item.id} className="design-overview__item" data-status={item.status}>
            <div className="design-overview__item-title">{item.title}</div>
            <div className="design-overview__item-meta">
              <span>{item.owner}</span>
              <span>{STATUS_LABELS[item.status]}</span>
              <span>{item.updatedAt}</span>
            </div>
            <p className="design-overview__item-summary">{item.summary}</p>
          </li>
        ))}
        {!loading && items.length === 0 ? (
          <li className="design-overview__empty">暂无设计总览数据</li>
        ) : null}
      </ul>

      <form className="design-overview__form" onSubmit={(e) => void onSubmit(e)}>
        <h2>新建设计总览</h2>
        <input
          aria-label="标题"
          placeholder="标题"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <input
          aria-label="负责人"
          placeholder="负责人"
          value={form.owner}
          onChange={(e) => setForm({ ...form, owner: e.target.value })}
        />
        <textarea
          aria-label="摘要"
          placeholder="摘要"
          value={form.summary}
          onChange={(e) => setForm({ ...form, summary: e.target.value })}
        />
        {formError ? (
          <p className="design-overview__form-error" role="alert">
            {formError}
          </p>
        ) : null}
        <button type="submit" disabled={submitting}>
          {submitting ? '提交中…' : '创建'}
        </button>
      </form>
    </section>
  );
}

export default DesignOverviewPage;
