import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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

/**
 * 2026-12-04 实测：`POST /api/tnet/page/designOverview` 返回
 * `405 METHOD_NOT_ALLOWED — page:GET page/designOverview expects GET`，契约只有查询。
 * 表单保留（版式与视觉稿一致）但不可提交，页内写明来源缺失；后端补接口后改 true 即恢复。
 */
export const DESIGN_OVERVIEW_WRITE_AVAILABLE = false;
export const DESIGN_OVERVIEW_WRITE_UNAVAILABLE =
  '后端当前只提供设计总览查询接口，未提供创建接口（来源缺失）——新建表单暂不可提交。';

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
      if (!DESIGN_OVERVIEW_WRITE_AVAILABLE) {
        setFormError(`SOURCE_MISSING: ${DESIGN_OVERVIEW_WRITE_UNAVAILABLE}`);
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
    <section data-testid="design-overview-page">
      <ProtoPage
        eyebrow="ENG-00 / 设计总览"
        title="设计总览"
        hint={
          <>
            设计任务的总览：谁在做、什么状态、最近更新。设计是工程链的起点——
            这里只说明「有哪几件在办」，正式技术版发布要看排模号版本页。
          </>
        }
        tabs={[
          { label: '设计总览（本步骤）', path: '/page/design-overview', current: true },
          { label: '设计状态', path: '/page/design-states' },
          { label: '工艺路线', path: '/page/process-route-draft' },
          { label: '产品规格', path: '/page/product-specification' },
        ]}
        stepLabel={{ title: '工程链', note: '设计总览 → 设计状态 → 工艺路线 → 规格 → 发布' }}
        steps={[
          { title: '设计立项', owner: '工程', state: 'current' },
          { title: '设计进行', owner: '工程' },
          { title: '工艺编制', owner: '工艺' },
          { title: '规格定稿', owner: '工程' },
          { title: '版本发布', owner: '工程 / 计划' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '设计任务', value: `${total} 条` },
              {
                label: '未归档',
                value: `${items.filter((i) => i.status !== 'archived').length} 条`,
                tone: 'blue',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="设计任务"
        meta={`共 ${total} 条`}
        lead="按标题/负责人/状态看设计任务与摘要。摘要说明「这一版在做什么」，状态说明「走到哪一步」——两者分开看。"
      >
      <div className="toolbar">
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
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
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
      </ProtoSection>

      <ProtoSection title="新建设计总览" bleed={false} lead="新建一条设计任务记录。这里只登记「要做什么」，不发布正式技术版——正式版要在版本页做冻结与审阅。">
      {!DESIGN_OVERVIEW_WRITE_AVAILABLE && (
        <p className="source-missing-note" data-testid="design-overview-write-unavailable">
          {DESIGN_OVERVIEW_WRITE_UNAVAILABLE}
        </p>
      )}
      <form className="design-overview__form" onSubmit={(e) => void onSubmit(e)}>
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
        <button
          type="submit"
          disabled={!DESIGN_OVERVIEW_WRITE_AVAILABLE || submitting}
          title={DESIGN_OVERVIEW_WRITE_AVAILABLE ? undefined : DESIGN_OVERVIEW_WRITE_UNAVAILABLE}
        >
          {submitting ? '提交中…' : `创建${DESIGN_OVERVIEW_WRITE_AVAILABLE ? '' : '（后端未提供接口）'}`}
        </button>
      </form>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>总览只管「在办什么」。</strong> 这页登记设计任务与摘要，不发布正式技术版。正式版的冻结、审阅、版本号在排模号版本页做。
        </p>
        <p>
          <strong>草稿不等于发给车间。</strong> 设计摘要写在这里只是内部记录；车间按的是已释放工单上冻结的那一版，不是这里的草稿。
        </p>
      </ProtoSection>
      </ProtoPage>
    </section>
  );
}

export default DesignOverviewPage;
