import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * 物料收发统计（material-stats）
 *
 * 位置：库存链的「物料视角」。入库台账（/stock/receipts）看单据流向，这页看物料本身 ——
 * 某物料一共进来多少、出去多少、差多少、值多少钱、均价多少。再往下一层是「谁领的」（领料台账）。
 *
 * 老库两张明细（2026-12-04 实测）：
 *   `clrkdnr` 入库明细 9,808 行 / 4,610 单：sl 数量 · dj 含税单价 · je 含税金额 · csj 除税金额
 *   `clckdnr` 出库明细 31,814 行 / 8,482 单：sl 数量 · csj 除税金额（**没有 je / dj**）
 *   两表 `jldw` 全空，单位只能取物料主数据 `pubclxx.jldw`（3,584/3,584 命中，全部有单位）
 *
 * 这决定了几件不能做的事：
 *   · 不能给「合计数量」—— 单位有 44 种（kg/个/支/只/件/套…），加起来没有意义；
 *   · 不能用含税金额对比 —— 入库有 je 和 csj，出库只有 csj，只有除税两侧同口径；
 *   · 不能按业务日期筛 —— 入库明细没有日期字段（只有 rkdh 单号），统一用单号前 6 位当期间。
 *
 * 均价 = 除税金额 / 数量。同物料码下逐行单价差 3 倍以上时，均价会失真 ——
 * 页面把「单价离散」单列出来（成因可能是编码复用、按次计价或录入错），提示均价不可全信。
 */

export interface MaterialFlowRow {
  materialId: string;
  materialName: string;
  spec: string;
  unit: string;
  categoryCode: string;
  categoryName: string;
  inQty: number;
  inAmount: number;
  outQty: number;
  outAmount: number;
  /** 除税金额 / 数量 */
  inUnitPrice: number;
  outUnitPrice: number;
  netQty: number;
  netAmount: number;
  inDocs: number;
  outDocs: number;
  inPriceMin: number;
  inPriceMax: number;
  outPriceMin: number;
  outPriceMax: number;
  /** 同物料码内逐行单价 max/min，≥3 说明均价不可信 */
  priceSpread: number;
}

export interface MaterialFlowSummary {
  materials: number;
  /** 全局去重单据数（一张单含多个物料，逐物料求和会放大） */
  inDocs: number;
  outDocs: number;
  inAmount: number;
  outAmount: number;
  netAmount: number;
  unitCount: number;
  periodFrom: string;
  periodTo: string;
  noUnit: number;
  noAmount: number;
  spreadCount: number;
}

export interface CategoryFlowStat {
  code: string;
  name: string;
  materials: number;
  inAmount: number;
  outAmount: number;
  netAmount: number;
}

export interface SpreadRow {
  materialId: string;
  materialName: string;
  unit: string;
  inPriceMin: number;
  inPriceMax: number;
  outPriceMin: number;
  outPriceMax: number;
  priceSpread: number;
}

export interface MaterialFlowResponse {
  items: MaterialFlowRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: MaterialFlowSummary;
  categoryStats?: CategoryFlowStat[];
  categoryOptions?: Array<{ code: string; name: string }>;
  priceSpread?: SpreadRow[];
  filters?: { keyword?: string | null; category?: string | null; from?: string | null; to?: string | null };
  note?: string;
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export const ENDPOINT = '/api/tnet/material-stats';
export const ErrorCodes = { NETWORK: 'E_NETWORK' } as const;

const PAGE_SIZE = 20;

export function createDefaultHttp(baseUrl = ''): HttpClientLike {
  const join = (path: string, query?: Record<string, string | number>): string => {
    const entries = query ? Object.entries(query).filter(([, v]) => v !== undefined && v !== '') : [];
    const qs = entries.length
      ? `?${entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}`
      : '';
    return `${baseUrl.replace(/\/$/, '')}${path}${qs}`;
  };
  return {
    async get<T>(path: string, query?: Record<string, string | number>): Promise<T> {
      const res = await fetch(join(path, query), { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
  };
}

function normalizeError(err: unknown): ApiErrorShape {
  if (err && typeof err === 'object') {
    const m = err as { code?: unknown; message?: unknown };
    if (typeof m.code === 'string' && typeof m.message === 'string') {
      return { code: m.code, message: m.message };
    }
    if (typeof m.message === 'string') return { code: ErrorCodes.NETWORK, message: m.message };
  }
  return { code: ErrorCodes.NETWORK, message: '网络请求失败，请稍后重试' };
}

/* ── 格式化 ─────────────────────────────────────────────── */

/** 金额按万元显示：3,584 个物料的金额从几元到 7,700 万，元会让列宽失控。 */
export function wan(v: number): string {
  if (!Number.isFinite(v)) return '—';
  return (v / 10000).toLocaleString('zh-CN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** 数量带千分位；小数最多 2 位（kg 会有小数）。 */
export function qty(v: number): string {
  if (!Number.isFinite(v)) return '—';
  return v.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
}

/** 「202409」→「2024-09」 */
export function periodLabel(p: string): string {
  return /^\d{6}$/.test(p) ? `${p.slice(0, 4)}-${p.slice(4, 6)}` : p || '—';
}

/** month 输入框的值（YYYY-MM）→ 服务端要的 yyyyMM */
export function toPeriod(month: string): string {
  return /^\d{4}-\d{2}$/.test(month) ? month.replace('-', '') : '';
}

/** 净额正负：正=净流入（入库多于出库）。 */
export function netTone(v: number): 'in' | 'out' | 'flat' {
  if (v > 0) return 'in';
  if (v < 0) return 'out';
  return 'flat';
}

/**
 * 查询参数组装（纯函数，便于钉住"空值不下发"这条规则）。
 * 空字符串不传：服务端把空 from/to 当无筛选，但传 category='' 会被当成筛选空类别。
 */
export function buildQuery(
  p: number,
  cat: string,
  kw: string,
  fromMonth: string,
  toMonth: string,
): Record<string, string | number> {
  const q: Record<string, string | number> = { page: p, pageSize: PAGE_SIZE };
  if (cat) q.category = cat;
  if (kw) q.keyword = kw;
  const f = toPeriod(fromMonth);
  const t = toPeriod(toMonth);
  if (f) q.from = f;
  if (t) q.to = t;
  return q;
}

export interface MaterialFlowPageProps {
  http?: HttpClientLike;
}

export function MaterialFlowPage(props: MaterialFlowPageProps): React.ReactElement {
  const http = useMemo<HttpClientLike>(() => props.http ?? createDefaultHttp(''), [props.http]);

  const [rows, setRows] = useState<MaterialFlowRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<MaterialFlowSummary | null>(null);
  const [categoryStats, setCategoryStats] = useState<CategoryFlowStat[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<Array<{ code: string; name: string }>>([]);
  const [spread, setSpread] = useState<SpreadRow[]>([]);
  const [note, setNote] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [category, setCategory] = useState<string>('');
  const [keyword, setKeyword] = useState<string>('');
  const [applied, setApplied] = useState<string>('');
  const [fromMonth, setFromMonth] = useState<string>('');
  const [toMonth, setToMonth] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(
    async (p: number, cat: string, kw: string, fm: string, tm: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await http.get<MaterialFlowResponse>(
          ENDPOINT,
          buildQuery(p, cat, kw, fm, tm),
        );
        setRows(res.items ?? []);
        setTotal(res.total ?? 0);
        setSummary(res.summary ?? null);
        setCategoryStats(res.categoryStats ?? []);
        setCategoryOptions(res.categoryOptions ?? []);
        setSpread(res.priceSpread ?? []);
        setNote(res.note ?? '');
      } catch (err) {
        setError(normalizeError(err));
        setRows([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [http],
  );

  useEffect(() => {
    void load(page, category, applied, fromMonth, toMonth);
  }, [load, page, category, applied, fromMonth, toMonth]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const inYi = (summary?.inAmount ?? 0) / 1e8;
  const outYi = (summary?.outAmount ?? 0) / 1e8;

  return (
    <div data-testid="material-stats-page">
      <ProtoPage
        eyebrow="INV-02 / 物料收发与结存"
        title="物料收发统计"
        hint={
          <>
            按物料看入库、出库、净变动与均价（除税）：{summary?.materials ?? 0} 个物料 / 入库{' '}
            {summary?.inDocs ?? 0} 单 / 出库 {summary?.outDocs ?? 0} 单，期间{' '}
            {periodLabel(summary?.periodFrom ?? '')} ~ {periodLabel(summary?.periodTo ?? '')}。
          </>
        }
        tabs={[
          { label: '物料收发（本步骤）', path: '/stock/material-flow', current: true },
          { label: '材料入库台账', path: '/stock/receipts' },
          { label: '物料收发平衡', path: '/stock/flow-balance' },
          { label: '现场领料', path: '/more/shop-material-pick' },
        ]}
        stepLabel={{ title: '库存链', note: '入库 → 领用出库 → 净变动 → 结存 → 盘点' }}
        steps={[
          { title: '采购入库', owner: '仓库 / 收货', state: 'done' },
          { title: '领用出库', owner: '车间 / 仓储', state: 'done' },
          { title: '物料净变动', owner: '物料核算', state: 'current' },
          { title: '结存核对', owner: '仓库' },
          { title: '盘点差异', owner: '仓储 / 财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '物料', value: `${summary?.materials ?? 0}（期间内）` },
              { label: '入库金额', value: `${inYi.toFixed(2)} 亿元 / ${summary?.inDocs ?? 0} 单` },
              { label: '出库金额', value: `${outYi.toFixed(2)} 亿元 / ${summary?.outDocs ?? 0} 单` },
              { label: '净流入', value: `${wan(summary?.netAmount ?? 0)} 万元`, tone: 'amber' },
              { label: '单价离散', value: summary?.spreadCount ?? 0, tone: 'amber' },
            ]}
          />
        }
        notice={
          <div className="notice">
            <span>
              <strong>不提供合计数量。</strong>
              3,584 个物料的计量单位有 {summary?.unitCount ?? 0} 种（kg / 个 / 支 / 只 / 件 / 套…），
              把 kg 和「个」加在一起没有意义。跨物料只比金额，数量只在同一物料内看。
            </span>
          </div>
        }
      >

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setApplied(keyword.trim().toLowerCase());
        }}
      >
        <label htmlFor="mf-from">期间</label>
        <input
          id="mf-from"
          type="month"
          value={fromMonth}
          onChange={(e) => {
            setFromMonth(e.target.value);
            setPage(1);
          }}
        />
        <span className="subtle">至</span>
        <input
          type="month"
          aria-label="结束月份"
          value={toMonth}
          onChange={(e) => {
            setToMonth(e.target.value);
            setPage(1);
          }}
        />
        <label htmlFor="mf-cat">类别</label>
        <select
          id="mf-cat"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="">全部类别</option>
          {categoryOptions.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}（{c.code}）
            </option>
          ))}
        </select>
        <label htmlFor="mf-kw">搜索</label>
        <input
          id="mf-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="物料代码 / 名称 / 规格"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {(applied || category || fromMonth || toMonth) && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setKeyword('');
              setApplied('');
              setCategory('');
              setFromMonth('');
              setToMonth('');
              setPage(1);
            }}
          >
            清除
          </button>
        )}
      </form>

      {error && (
        <div className="notice" role="alert" data-testid="error">
          [{error.code}] {error.message}
        </div>
      )}

      <ProtoSection
        title="按类别归集"
        meta={`${categoryStats.length} 个类别`}
        lead={<>数量跨单位不可加，所以类别层只比金额。类别名取自物料类别表 <code>pubcllb</code>（65 条三级类别）。</>}
      >
        <div className="table-scroll">
          <table data-testid="category-table" data-no-pager>
            <thead>
              <tr>
                <th>类别</th>
                <th>代码</th>
                <th className="number">物料数</th>
                <th className="number">入库金额(万元)</th>
                <th className="number">出库金额(万元)</th>
                <th className="number">净额(万元)</th>
              </tr>
            </thead>
            <tbody>
              {categoryStats.length > 0 ? (
                categoryStats.map((c) => (
                  <tr key={c.code}>
                    <td>{c.name || c.code}</td>
                    <td>{c.code}</td>
                    <td className="number">{c.materials}</td>
                    <td className="number">{wan(c.inAmount)}</td>
                    <td className="number">{wan(c.outAmount)}</td>
                    <td className="number">{wan(c.netAmount)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="subtle">
                    {loading ? '正在读取…' : '没有类别数据'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ProtoSection>

      <ProtoSection
        title="单价离散 · 均价不可信的物料"
        meta={`${spread.length} 个`}
        lead={<>同一物料码下，逐行单价（单行除税金额 ÷ 单行数量）最大与最小相差 3 倍以上。典型例子：某个标签 3,000 张共 24.35 元（0.008 元/张），另一张入库单 2 张 25.6 元（12.8 元/张）—— 这种码的「均价」会被个别行带跑。成因可能是编码复用、按次计价或录入错，页内不判定对错。</>}
      >
        <div className="table-scroll">
          <table data-testid="spread-table" data-no-pager>
            <thead>
              <tr>
                <th>物料</th>
                <th>单位</th>
                <th className="number">入库单价区间</th>
                <th className="number">出库单价区间</th>
                <th className="number">离散倍数</th>
              </tr>
            </thead>
            <tbody>
              {spread.length > 0 ? (
                spread.map((s) => (
                  <tr key={s.materialId}>
                    <td>
                      {s.materialName || '—'} <span className="subtle">{s.materialId}</span>
                    </td>
                    <td>{s.unit || '—'}</td>
                    <td className="number">
                      {s.inPriceMin > 0 ? `${s.inPriceMin} ~ ${s.inPriceMax}` : '—'}
                    </td>
                    <td className="number">
                      {s.outPriceMin > 0 ? `${s.outPriceMin} ~ ${s.outPriceMax}` : '—'}
                    </td>
                    <td className="number">
                      <strong>{s.priceSpread}×</strong>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="subtle">
                    {loading ? '正在读取…' : '没有单价离散异常的物料'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ProtoSection>

      <ProtoSection
        title="物料收发明细"
        meta={`${total} 个物料`}
        lead={<>按「入库金额 + 出库金额」倒序。净额 = 入库 − 出库，是期间净流入，<strong>不是库存余额</strong>（期初未含）。上方汇总与类别表是<strong>期间内全库</strong>口径；本表再叠加类别与关键字筛选，故条数可能更少。</>}
      >
        <div className="table-scroll">
          <table data-testid="material-flow-table">
            <thead>
              <tr>
                <th>物料</th>
                <th>规格</th>
                <th>单位</th>
                <th>类别</th>
                <th className="number">入库数量</th>
                <th className="number">入库金额(万元)</th>
                <th className="number">出库数量</th>
                <th className="number">出库金额(万元)</th>
                <th className="number">净额(万元)</th>
                <th className="number">均价 入 → 出</th>
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((r) => (
                  <tr key={r.materialId} data-testid={`row-${r.materialId}`}>
                    <td>
                      {r.materialName || '—'} <span className="subtle">{r.materialId}</span>
                    </td>
                    <td>{r.spec || '—'}</td>
                    <td>{r.unit || <span className="subtle">未知</span>}</td>
                    <td>{r.categoryName || r.categoryCode || '—'}</td>
                    <td className="number">{r.inQty ? qty(r.inQty) : '—'}</td>
                    <td className="number">{r.inAmount ? wan(r.inAmount) : '—'}</td>
                    <td className="number">{r.outQty ? qty(r.outQty) : '—'}</td>
                    <td className="number">{r.outAmount ? wan(r.outAmount) : '—'}</td>
                    <td className={`number net-${netTone(r.netAmount)}`}>{wan(r.netAmount)}</td>
                    <td className="number">
                      {r.inUnitPrice > 0 || r.outUnitPrice > 0
                        ? `${r.inUnitPrice > 0 ? r.inUnitPrice : '—'} → ${r.outUnitPrice > 0 ? r.outUnitPrice : '—'}`
                        : '—'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="subtle">
                    {loading ? '正在读取…' : '没有匹配的物料'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager" role="group" aria-label="物料分页">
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
            共 {total} 个物料 · 每页 {PAGE_SIZE} 条
          </span>
        </div>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="6 条">
        <dl className="kv">
          <dt>单位从哪来</dt>
          <dd>
            入出库明细表 <code>clrkdnr</code> / <code>clckdnr</code> 的 <code>jldw</code> 字段
            <strong>9,808 + 31,814 行全空</strong>。单位只能取物料主数据 <code>pubclxx.jldw</code>：
            3,584 个物料 <strong>3,584 个都能查到单位</strong>（kg 97 / 个 1,596 / 件 890 / 支 413 …共 44 种）。
            主数据缺失的物料会显示「未知」，本页当前为 {summary?.noUnit ?? 0} 个。
          </dd>
          <dt>金额为什么用除税</dt>
          <dd>
            入库行 <code>csj / je</code> 实测恒为 <strong>88.5%</strong>（= 1/1.13，13% 税率），
            即 <code>csj</code> 是除税金额、<code>je</code> 是含税金额；
            出库行<strong>没有 je 字段</strong>，只有 <code>csj</code>。
            只有拿除税对除税，两侧才可比，否则凭空多出 13% 差额。
          </dd>
          <dt>期间为什么按单号</dt>
          <dd>
            入库明细没有业务日期字段（只有 <code>rkdh</code> 单号，形如 2024090001）；
            出库有 <code>lysj</code> 领用时间，但入库侧没有对应字段。
            为了让两侧同口径，期间统一取单号前 6 位。实测覆盖 {periodLabel(summary?.periodFrom ?? '')} ~
            {periodLabel(summary?.periodTo ?? '')}。
          </dd>
          <dt>单据数为什么不是加总</dt>
          <dd>
            一张入库单含多个物料，逐物料把「单据数」相加会把 4,610 单放大成 9,489。
            汇总里的单数是全库去重值，明细行里的单数是「涉及该物料的单数」。
          </dd>
          <dt>净额不等于库存</dt>
          <dd>
            净额 = 入库 − 出库，只覆盖这两张明细表的期间发生额，不含期初结存、也不含盘点调整。
            铝棒类出现「出库略大于入库」（如 120*6000 铝棒 净 −14,847 kg），
            说明期初结存或口径差异存在，不能当库存余额用。
          </dd>
          <dt>金额缺失 {summary?.noAmount ?? 0} 个</dt>
          <dd>
            这些物料有数量没有金额（<code>csj</code> 为空或 0），金额列显示「—」，不计入合计，
            也不当作 0 元。
          </dd>
        </dl>
        {note && <p className="subtle">{note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default MaterialFlowPage;
