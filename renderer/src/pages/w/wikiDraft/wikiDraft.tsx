import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * W.page.wikiDraft —— 知识文档清单（wiki 承接页）
 *
 * 业务位置：文档域的**文档本体**一端。上游是文档任务（task-route 派任务），
 *   下游是文档旅程（journey 看版本链）。本页回答：现在库里有哪些文档文件、
 *   什么状态、哪个流程、谁发布、什么时候传的。
 *
 * 2026-12-04 重定数据源（原实现接错了表，四处问题）：
 *   ① 原页面读写 `page/wiki-drafts`，该接口是 `documentTask` 的投影 ——
 *      而 documentTask 全库只有 1 条，内容写着"联调验证"，是造的数据。
 *   ② 该接口只有 GET，没有 PUT/POST，页面上的"保存草稿"能力根本不存在。
 *   ③ 老库真正的文档数据在 `legacy.full.docFileDetails`（22 行：标题/版本/状态/文件名/发布人/上传时间）。
 *   ④ 该数据已由 `page/knowledgeScope` 提供（带 fileState 分组与关键字检索），
 *      本页改为接它；分类树 `docCata` 实测 0 行，因此不提供"按分类浏览"，不编造分类。
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export interface KnowledgeDoc {
  id: string;
  flowId: string;
  caption: string;
  version: string;
  state: string;
  fileName: string;
  publishedBy: string;
  uploadedAt: string;
  keyword: string;
}

export interface StateFacet {
  state: string;
  count: number;
}

export interface KnowledgeScopePage {
  items: KnowledgeDoc[];
  total: number;
  page: number;
  pageSize: number;
  facets: StateFacet[];
  note?: string;
}

export interface KnowledgeScopeApi {
  list(params: { page: number; pageSize: number; fileState?: string; keyword?: string }): Promise<KnowledgeScopePage>;
}

export interface WikiDraftPageProps {
  /** 合并页内渲染：撤跨页页签与自写文档链，段导航由合并页统一给出 */
  embedded?: boolean;
  api?: KnowledgeScopeApi;
}

// ---------------------------------------------------------------------------
// 纯逻辑（可单测）
// ---------------------------------------------------------------------------

const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

/** 服务端 items 归一：缺字段给空串，不编默认值 */
export function normalizeDoc(raw: Record<string, unknown>): KnowledgeDoc {
  return {
    id: String(raw.id ?? ''),
    flowId: String(raw.flowId ?? ''),
    caption: String(raw.caption ?? ''),
    version: String(raw.version ?? ''),
    state: String(raw.state ?? ''),
    fileName: String(raw.fileName ?? ''),
    publishedBy: String(raw.publishedBy ?? ''),
    uploadedAt: String(raw.uploadedAt ?? ''),
    keyword: String(raw.keyword ?? ''),
  };
}

/** facets → 状态选项（已审 4 / 待审 18 这类），按数量降序 */
export function buildStateOptions(facets: unknown): StateFacet[] {
  if (!Array.isArray(facets)) return [];
  return facets
    .map((f) => {
      const rec = (f ?? {}) as Record<string, unknown>;
      return { state: String(rec.state ?? ''), count: n(rec.count) };
    })
    .filter((f) => f.state !== '')
    .sort((a, b) => b.count - a.count);
}

/** 状态徽标色：待审=琥珀、已审=绿、其他=中性 */
export function stateTone(state: string): 'warn' | 'ok' | 'plain' {
  if (state.includes('待审') || state.includes('草稿')) return 'warn';
  if (state.includes('已审') || state.includes('发布')) return 'ok';
  return 'plain';
}

// ---------------------------------------------------------------------------
// repo
// ---------------------------------------------------------------------------

export function createHttpKnowledgeScopeApi(baseUrl = ''): KnowledgeScopeApi {
  return {
    async list(params) {
      const qs = new URLSearchParams();
      qs.set('page', String(params.page));
      qs.set('pageSize', String(params.pageSize));
      if (params.fileState) qs.set('fileState', params.fileState);
      if (params.keyword) qs.set('keyword', params.keyword);
      const res = await fetch(
        `${baseUrl.replace(/\/$/, '')}/api/tnet/page/knowledgeScope?${qs.toString()}`,
        { headers: { Accept: 'application/json' } },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = (await res.json()) as Record<string, unknown>;
      const items = Array.isArray(raw.items) ? (raw.items as Record<string, unknown>[]) : [];
      return {
        items: items.map(normalizeDoc),
        total: n(raw.total),
        page: n(raw.page) || params.page,
        pageSize: n(raw.pageSize) || params.pageSize,
        facets: buildStateOptions(raw.facets),
        note: typeof raw.note === 'string' ? raw.note : undefined,
      };
    },
  };
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

const PAGE_SIZE = 20;

export function WikiDraftPage(props: WikiDraftPageProps): React.ReactElement {
  const embedded = Boolean(props.embedded);
  const api = useMemo<KnowledgeScopeApi>(() => props.api ?? createHttpKnowledgeScopeApi(''), [props.api]);

  const [state, setState] = useState('');
  const [keyword, setKeyword] = useState('');
  const [applied, setApplied] = useState<{ state: string; keyword: string }>({ state: '', keyword: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<KnowledgeScopePage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (targetPage: number, filter: { state: string; keyword: string }): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.list({
          page: targetPage,
          pageSize: PAGE_SIZE,
          fileState: filter.state || undefined,
          keyword: filter.keyword || undefined,
        });
        setData(res);
      } catch (err) {
        setData(null);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void load(page, applied);
  }, [load, page, applied]);

  const submit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    setApplied({ state, keyword: keyword.trim() });
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const facets = data?.facets ?? [];
  const pending = facets.find((f) => f.state.includes('待审'))?.count ?? 0;
  const approved = facets.find((f) => f.state.includes('已审'))?.count ?? 0;

  return (
    <div className="wiki-doc-page">
      <ProtoPage
        eyebrow="知识文档清单"
        title="知识文档清单"
        hint={<>库里现有的文档文件（现有数据 <code>文档文件明细</code>）：按状态与关键字查，看标题、版本、发布人和上传时间。分类树（<code>文档分类</code>）现有数据为空，所以这里不提供按分类浏览。</>}
        tabs={embedded ? undefined : [
          { label: '文档任务派发', path: '/documents/task-route' },
          { label: '文档旅程', path: '/documents/journey' },
          { label: '知识文档清单（本步骤）', path: '/documents/knowledge', current: true },
        ]}
        stepLabel={embedded ? undefined : { title: '文档链', note: '上传检疫 → 修订审阅 → 权限治理 → 受控读取' }}
        steps={embedded ? undefined : [
          { title: '上传与检疫', owner: '文档岗', state: 'done' },
          { title: '修订发布审阅', owner: '文档岗 / 审阅人', state: 'done' },
          { title: '权限治理', owner: '文档岗', state: 'current' },
          { title: '受控读取', owner: '全员' },
          { title: '版本追溯', owner: '文档岗' },
        ]}
      >
        <ProtoSection title="按状态 / 关键字查询" bleed={false} meta="docFileDetails">
      <form className="toolbar" onSubmit={submit}>
        <label htmlFor="doc-state">文件状态</label>
        <select id="doc-state" value={state} onChange={(e) => setState(e.target.value)}>
          <option value="">全部状态</option>
          {facets.map((f) => (
            <option key={f.state} value={f.state}>
              {f.state}（{f.count}）
            </option>
          ))}
        </select>
        <label htmlFor="doc-keyword">关键字</label>
        <input
          id="doc-keyword"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="标题 / 文件名 / 摘要 / 关键词"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {(applied.state || applied.keyword) && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setState('');
              setKeyword('');
              setApplied({ state: '', keyword: '' });
              setPage(1);
            }}
          >
            清除筛选
          </button>
        )}
      </form>
        </ProtoSection>

      {error && (
        <div className="notice" role="alert">
          读取失败：{error}
        </div>
      )}

      {data && (
        <>
          <div className="status-line">
            <span>
              <i className="dot blue" />
              文档 {data.total} 份
            </span>
            <span>
              <i className="dot amber" />
              待审 {pending} 份
            </span>
            <span>
              <i className="dot green" />
              已审 {approved} 份
            </span>
            <span>
              <i className="dot" />
              {applied.state || applied.keyword ? '已筛选' : '全部状态'}
            </span>
          </div>

          <ProtoSection
            title="文档列表"
            meta="版本号 / 修订说明 / 审阅人缺一不可"
            lead={<>文件这一块三样必须写清，缺一样就不能发：<strong>版本号、修订说明、审阅人</strong>。带宏的表格、带外链的图纸一进厂就是风险——上传检疫最容易被跳过，也最容易出事。</>}
            aside={
              <>
                <small>下一步</small>
                <strong>看流转轨迹</strong>
                <p>四个页签是文件四个阶段：上传检疫 → 修订发布审阅 → 权限治理 → 受控读取；本页只给清单，轨迹到文档旅程看。</p>
                <a className="button" href="#/documents/journey">看文档旅程</a>
              </>
            }
          >
          <section className="doc-list">
            <table>
              <thead>
                <tr>
                  <th>文档流程</th>
                  <th>标题</th>
                  <th>版本</th>
                  <th>状态</th>
                  <th>文件名</th>
                  <th>发布人</th>
                  <th>上传时间</th>
                </tr>
              </thead>
              <tbody>
                {data.items.length > 0 ? (
                  data.items.map((d) => (
                    <tr key={d.id}>
                      <td>{d.flowId || '—'}</td>
                      <td>{d.caption || '—'}</td>
                      <td>{d.version || '—'}</td>
                      <td>
                        <span className={stateTone(d.state) === 'ok' ? 'badge success' : 'badge'}>
                          <i className="dot" />
                          {d.state || '未标'}
                        </span>
                      </td>
                      <td>{d.fileName || '—'}</td>
                      <td>{d.publishedBy || '—'}</td>
                      <td>{d.uploadedAt || '—'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="subtle">
                      该筛选下没有文档
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            <div className="pager" role="group" aria-label="文档分页">
              <button type="button" className="pager-step" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                上一页
              </button>
              <span className="pager-page">
                第 {page} / {totalPages} 页
              </span>
              <button
                type="button"
                className="pager-step"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                下一页
              </button>
              <span className="pager-meta">
                共 {data.total} 份 · 每页 {PAGE_SIZE} 份
              </span>
            </div>
            {data.note && <p className="subtle">{data.note}</p>}
          </section>
          </ProtoSection>
        </>
      )}

      {!data && !loading && !error && <p className="subtle">正在读取文档清单…</p>}
      </ProtoPage>
    </div>
  );
}

export default WikiDraftPage;
