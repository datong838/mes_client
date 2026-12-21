import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * D.page.designVersions —— 排模号版本
 *
 * 业务位置：工程链的**型材排模环节**。上游是客户工程档案（wlmz：客户/产品/客户模具编号），
 * 下游是工艺路线与切割（wlPmNo 上的定尺、最优投产长度直接决定切法）。
 *
 * 数据事实（2026-12-04 实测 wlPmNo 1,430 行）：
 *   ① 1,430 行只覆盖 **905 个型材** —— 每个型材都有一条 `pmNO = 'normalPmno'` 的默认记录（905 条），
 *      真实排模号只有 51 个不同值（0101/0102/A/B…），共 525 条。
 *      「1,430 个版本」是假象，真实是「905 个型材，其中 155 个有多套排模号」。
 *   ② pmFileName（型材文件）与 pmChangeFileName（设计变更文件）**实测全为 0 条**，一条附件都没有。
 *      页面如实标「无附件」，不拿 wlmz 的 pdf/pic 顶替（那是产品档案附件，不是排模号的）。
 *   ③ pmStopFlag=1 有 143 条，是唯一能判断"版本失效"的字段。
 *
 * 与相邻页的分工：
 *   · 客户工程档案（customerEngineering）看「客户 → 客户产品 → 客户模具编号」，是 wlmz 视角；
 *   · 本页看「型材 → 排模号」，是 wlPmNo 视角；
 *   · 尺寸规格录入（specEntry）看几何参数（宽/高/长/重/公差）。
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export type VersionView = 'all' | 'pm-only' | 'multi' | 'stopped';

export interface PmVersionRow {
  id: string;
  productCode: string;
  version: string;
  isDefault: boolean;
  customerCode: string;
  customerName: string;
  customerProduct: string;
  customerPartNo: string;
  fixLength: number;
  bestLength: number;
  weight: number;
  material: string;
  heatTreat: string;
  cutFlag: number;
  status: string;
  wlPmCount: number;
  hasPmFile: boolean;
  hasChangeFile: boolean;
}

export interface VersionSummary {
  rows: number;
  products: number;
  realPmRows: number;
  multiPmProducts: number;
  stoppedRows: number;
  rowsWithFile: number;
}

export interface PmVersionPage {
  items: PmVersionRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: VersionSummary;
  filters: { view: string; keyword: string | null };
  note?: string;
}

export interface PmVersionApi {
  list(params: { page: number; pageSize: number; view: VersionView; keyword?: string }): Promise<PmVersionPage>;
}

// ---------------------------------------------------------------------------
// 纯逻辑（可单测）
// ---------------------------------------------------------------------------

const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

export function normalizeRow(raw: Record<string, unknown>): PmVersionRow {
  return {
    id: String(raw.id ?? `${String(raw.productCode ?? '')}:${String(raw.version ?? '')}`),
    productCode: String(raw.productCode ?? raw.productId ?? ''),
    version: String(raw.version ?? ''),
    isDefault: Boolean(raw.isDefault),
    customerCode: String(raw.customerCode ?? ''),
    customerName: String(raw.customerName ?? ''),
    customerProduct: String(raw.customerProduct ?? ''),
    customerPartNo: String(raw.customerPartNo ?? ''),
    fixLength: n(raw.fixLength),
    bestLength: n(raw.bestLength),
    weight: n(raw.weight),
    material: String(raw.material ?? ''),
    heatTreat: String(raw.heatTreat ?? ''),
    cutFlag: n(raw.cutFlag),
    status: String(raw.status ?? 'ACTIVE'),
    wlPmCount: n(raw.wlPmCount),
    hasPmFile: Boolean(raw.hasPmFile),
    hasChangeFile: Boolean(raw.hasChangeFile),
  };
}

export function versionKindLabel(isDefault: boolean): string {
  return isDefault ? '默认' : '具体排模号';
}

/**
 * 老库型材型号有脏值：部分记录带冒号前缀（`:XD-01-0444`），
 * 是同一条数据被两种写法导入留下的。显示时去掉前导冒号，但落库值不改。
 */
export function cleanProductCode(code: string): string {
  return code.replace(/^:+/, '');
}

/** 附件状态：两列都空就是"无"。不把 wlmz 的 pdf/pic 混进来。 */
export function fileState(row: Pick<PmVersionRow, 'hasPmFile' | 'hasChangeFile'>): string {
  if (row.hasPmFile && row.hasChangeFile) return '型材文件 + 变更文件';
  if (row.hasPmFile) return '仅型材文件';
  if (row.hasChangeFile) return '仅变更文件';
  return '无附件';
}

export const VIEWS: Array<{ key: VersionView; label: string }> = [
  { key: 'all', label: '全部记录' },
  { key: 'pm-only', label: '具体排模号' },
  { key: 'multi', label: '多排模型材' },
  { key: 'stopped', label: '已停用' },
];

// ---------------------------------------------------------------------------
// repo
// ---------------------------------------------------------------------------

export function createHttpPmVersionApi(baseUrl = ''): PmVersionApi {
  const root = baseUrl.replace(/\/$/, '');
  return {
    async list(params) {
      const qs = new URLSearchParams();
      qs.set('page', String(params.page));
      qs.set('pageSize', String(params.pageSize));
      qs.set('view', params.view);
      if (params.keyword) qs.set('keyword', params.keyword);
      const res = await fetch(`${root}/api/tnet/page/designVersions?${qs.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = (await res.json()) as Record<string, unknown>;
      const items = Array.isArray(raw.items) ? (raw.items as Record<string, unknown>[]) : [];
      const sm = (raw.summary ?? {}) as Record<string, unknown>;
      return {
        items: items.map(normalizeRow),
        total: n(raw.total),
        page: n(raw.page) || params.page,
        pageSize: n(raw.pageSize) || params.pageSize,
        summary: {
          rows: n(sm.rows),
          products: n(sm.products),
          realPmRows: n(sm.realPmRows),
          multiPmProducts: n(sm.multiPmProducts),
          stoppedRows: n(sm.stoppedRows),
          rowsWithFile: n(sm.rowsWithFile),
        },
        filters: (raw.filters ?? { view: params.view, keyword: null }) as PmVersionPage['filters'],
        note: typeof raw.note === 'string' ? raw.note : undefined,
      };
    },
  };
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

const PAGE_SIZE = 20;

export interface DesignVersionsProps {
  api?: PmVersionApi;
  /** F110 工程族合并：在 EngineeringFollowWorkspace 内嵌时撤旧跨页页签与自写工程链 */
  embedded?: boolean;
}

export function DesignVersions(props: DesignVersionsProps): React.ReactElement {
  const api = useMemo<PmVersionApi>(() => props.api ?? createHttpPmVersionApi(''), [props.api]);

  const [view, setView] = useState<VersionView>('all');
  const [keyword, setKeyword] = useState('');
  const [applied, setApplied] = useState<{ view: VersionView; keyword: string }>({ view: 'all', keyword: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PmVersionPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (targetPage: number, filter: { view: VersionView; keyword: string }): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.list({
          page: targetPage,
          pageSize: PAGE_SIZE,
          view: filter.view,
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
    setApplied({ view, keyword: keyword.trim() });
  };

  const pickView = (key: VersionView): void => {
    setView(key);
    setPage(1);
    setApplied({ view: key, keyword: applied.keyword });
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const sm = data?.summary;
  const viewCount = (key: VersionView): number => {
    if (!sm) return 0;
    if (key === 'pm-only') return sm.realPmRows;
    if (key === 'multi') return sm.multiPmProducts;
    if (key === 'stopped') return sm.stoppedRows;
    return sm.rows;
  };

  return (
    <div className="design-versions">
      <ProtoPage
        eyebrow="排模号与规格"
        title="排模号版本"
        hint={<>型材对应的排模号清单。每个型材都有一条 <code>正常排模号</code> 默认记录，其余是具体排模号；定尺与最优投产长度直接决定后面怎么切。</>}
        tabs={props.embedded ? undefined : [
          { label: '客户产品工程档案', path: '/engineering/customer-products' },
          { label: '排模号版本（本步骤）', path: '/engineering/design-versions', current: true },
          { label: '工程任务路线', path: '/engineering/task-route' },
        ]}
        stepLabel={props.embedded ? undefined : { title: '工程链', note: '产品定义 → 图纸参数 → 工艺路线 → 版本草稿 → 发布' }}
        steps={props.embedded ? undefined : [
          { title: '产品定义', owner: '工程', state: 'done' },
          { title: '图纸与参数', owner: '工程', state: 'done' },
          { title: '排模与规格', owner: '工程', state: 'current' },
          { title: '版本草稿', owner: '工程' },
          { title: '正式发布', owner: '工程 / 审批' },
        ]}
      >

      <div className="status-line">
        <span>
          <i className="dot blue" />
          型材 {sm?.products ?? 0} 个
        </span>
        <span>
          <i className="dot" />
          排模号记录 {sm?.rows ?? 0} 条
        </span>
        <span>
          <i className="dot" />
          具体排模号 {sm?.realPmRows ?? 0} 条
        </span>
        <span>
          <i className="dot" />
          多排模型材 {sm?.multiPmProducts ?? 0} 个
        </span>
        <span>
          <i className={(sm?.stoppedRows ?? 0) > 0 ? 'dot amber' : 'dot green'} />
          已停用 {sm?.stoppedRows ?? 0} 条
        </span>
        <span>
          <i className={(sm?.rowsWithFile ?? 0) === 0 ? 'dot amber' : 'dot green'} />
          有附件 {sm?.rowsWithFile ?? 0} 条
        </span>
      </div>

      <div className="toolbar">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            className={applied.view === v.key ? 'primary' : undefined}
            onClick={() => pickView(v.key)}
          >
            {v.label}（{viewCount(v.key)}）
          </button>
        ))}
      </div>

      <form className="toolbar" onSubmit={submit}>
        <label htmlFor="dv-kw">查型材</label>
        <input
          id="dv-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="型材型号 / 排模号 / 客户产品"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {applied.keyword && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setKeyword('');
              setApplied({ view: applied.view, keyword: '' });
              setPage(1);
            }}
          >
            清除关键词
          </button>
        )}
      </form>

      {error && (
        <div className="notice" role="alert">
          读取失败：{error}
        </div>
      )}

      {data && (
        <ProtoSection
          title={`${VIEWS.find((v) => v.key === applied.view)?.label ?? '全部记录'}${applied.keyword ? ` · 关键词「${applied.keyword}」` : ''}`}
          meta={`${sm?.products ?? 0} 个型材`}
          lead={<>涂层厚度、外观、追溯要求、表面颜色四组参数定义，是「定义」不是「值」——保存草稿前先核清楚。</>}
          aside={
            <>
              <small>下一步</small>
              <strong>工艺路线与用料</strong>
              <p>当前工艺路线与当前用料明细要在保存前核对；本页只存草稿，不发正式技术版。</p>
              <a className="button" href="#/engineering/task-route">看工程任务路线</a>
            </>
          }
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>型材型号</th>
                  <th>排模号</th>
                  <th>类型</th>
                  <th>客户</th>
                  <th>客户产品</th>
                  <th>客户料号</th>
                  <th className="number">定尺</th>
                  <th className="number">最优投产长度</th>
                  <th className="number">支重</th>
                  <th>材质</th>
                  <th>热处理</th>
                  <th className="number">该型材排模数</th>
                  <th>状态</th>
                  <th>附件</th>
                </tr>
              </thead>
              <tbody>
                {data.items.length > 0 ? (
                  data.items.map((r) => (
                    <tr key={r.id}>
                      <td>{cleanProductCode(r.productCode)}</td>
                      <td>{r.version}</td>
                      <td>
                        <span className={r.isDefault ? 'badge' : 'badge success'}>
                          <i className="dot" />
                          {versionKindLabel(r.isDefault)}
                        </span>
                      </td>
                      <td>{r.customerName || r.customerCode || '—'}</td>
                      <td>{r.customerProduct || '—'}</td>
                      <td>{r.customerPartNo || '—'}</td>
                      <td className="number">{r.fixLength ? r.fixLength.toFixed(2) : '—'}</td>
                      <td className="number">{r.bestLength ? r.bestLength.toFixed(2) : '—'}</td>
                      <td className="number">{r.weight ? r.weight.toFixed(3) : '—'}</td>
                      <td>{r.material || '—'}</td>
                      <td>{r.heatTreat || '—'}</td>
                      <td className="number">{r.wlPmCount}</td>
                      <td>{r.status === 'STOPPED' ? '已停用' : '正常'}</td>
                      <td>{fileState(r)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={14} className="subtle">
                      该筛选下没有排模号记录
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="pager" role="group" aria-label="排模号分页">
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
              共 {data.total} 条 · 每页 {PAGE_SIZE} 条
            </span>
          </div>
        </ProtoSection>
      )}

      <ProtoSection title="口径说明" bleed={false} meta="排模号口径">
        <table className="wrap-cells">
          <thead>
            <tr>
              <th>为什么这么算</th>
              <th>实测依据</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>行数不等于版本数</td>
              <td>
                wlPmNo 只覆盖部分型材：每个型材都有一条 `pmNO='normalPmno'` 的默认记录，
                其余行才是具体排模号，且有多种不同写法（0101/0102/A/B…）。
              </td>
            </tr>
            <tr>
              <td>附件全空，如实标注</td>
              <td>
                `pmFileName`（型材文件）与 `pmChangeFileName`（设计变更文件）实测 无记录。
                不拿客户工程档案型材里的 PDF/图片顶替——那是产品附件，不是排模号附件。
              </td>
            </tr>
            <tr>
              <td>状态只有「正常 / 已停用」</td>
              <td>现有数据唯一可判断失效的字段是 `pmStopFlag=1`，没有生效/作废/草稿这类状态机。</td>
            </tr>
            <tr>
              <td>型号前导冒号</td>
              <td>
                部分记录型材型号带冒号前缀（`:XD-01-0444`），是同一数据两种导入写法留下的；
                页面显示时去掉，落库值不动。
              </td>
            </tr>
          </tbody>
        </table>
        {data?.note && <p className="subtle">{data.note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default DesignVersions;
