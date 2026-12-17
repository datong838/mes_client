import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * 会计期间台账（原「期间重开与历史记录」）
 *
 * 这页原来做的是「申请重开某个已结账期间」，但 2026-12-04 核实后发现三件事，
 * 让它必须重定，否则整页都是空转：
 *
 *   ① **老库从未结过账**。真实会计期间主数据是 `kjqj` 表：84 个期间 202101–202712，
 *      `jz`（结账标志）**84 行全是 0**。没有"已结账期间"，所以"反结账"没有对象。
 *   ② 原接口的数据源用错了：它拿 `clpdbnr`（**材料盘点单明细**，stock_count_line：
 *      批号/材料/核算数量/实际库存/本月购入耗用额）按 kjqj 分月，把每月行数当"已结账期间"，
 *      还硬编码 `closed: true`。盘点明细跟结账没有关系。
 *   ③ 原注释写"重开申请写新实体 periodReopenRequest"，但服务端**没有任何写路由** ——
 *      页面上的"提交重开申请"从来没落过库。
 *
 * 所以这页改定为「期间台账 + 覆盖缺口」：把 84 个期间的结账状态、
 * 盘点明细、入库单摆在一起，让"哪些月有业务却完全没盘点"直接可见。
 *
 * 为什么不做结账/反结账按钮：老库既没有结账动作的痕迹，也没有结账表；
 * 新增一个"结账写通道"等于自己定义会计控制流程（谁能结、能不能重开、审批到哪一级），
 * 这是业务决策，不该由页面擅自决定。这里如实说明，不摆假按钮。
 */

export interface PeriodRow {
  id: string;
  period: string;
  periodLabel: string;
  year: string;
  startDate: string;
  endDate: string;
  closed: boolean;
  closedRaw: string;
  countLines: number;
  countQty: number;
  countAmount: number;
  countZeroQtyLines: number;
  countZeroPriceLines: number;
  receiptOrders: number;
  receiptAmount: number;
  status: 'BOTH' | 'COUNT_ONLY' | 'RECEIPT_ONLY' | 'EMPTY';
}

export interface PeriodSummary {
  periods: number;
  closedPeriods: number;
  countPeriods: number;
  receiptPeriods: number;
  countLines: number;
  receiptOrders: number;
  receiptAmount: number;
  receiptWithoutCount: number;
  periodRange: string;
  years: string[];
}

export interface PeriodListResponse {
  items: PeriodRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: PeriodSummary;
  filters?: { view?: string; year?: string | null };
  note?: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export const ENDPOINT = '/api/tnet/page/periodReopen';

export const ErrorCodes = {
  NETWORK: 'E_NETWORK',
} as const;

export const VIEWS: ReadonlyArray<{ id: string; label: string; note: string }> = [
  { id: 'all', label: '全部期间', note: '会计期间按倒序排列（期间数与范围见上方汇总）' },
  { id: 'with-count', label: '有盘点', note: '该月有材料盘点单明细' },
  { id: 'with-receipt', label: '有入库', note: '该月有材料入库单' },
  { id: 'empty', label: '无业务', note: '既无盘点也无入库：多为建账头尾的空白期间' },
  { id: 'closed', label: '已结账', note: '结账标志为 1 的期间' },
];

/** 覆盖状态的中文标签 —— 这张表的核心信息就是"有没有盘点"。 */
export const STATUS_LABEL: Record<PeriodRow['status'], string> = {
  BOTH: '盘点 + 入库',
  COUNT_ONLY: '仅盘点',
  RECEIPT_ONLY: '仅入库（无盘点）',
  EMPTY: '无业务',
};

export function createDefaultHttp(baseUrl = ''): HttpClient {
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
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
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

/** 金额按万/亿缩写。 */
export function formatAmount(v: number): string {
  if (!Number.isFinite(v)) return '—';
  if (Math.abs(v) >= 1e8) return `${(v / 1e8).toFixed(2)} 亿`;
  if (Math.abs(v) >= 1e4) return `${(v / 1e4).toFixed(1)} 万`;
  if (v === 0) return '0';
  return v.toFixed(0);
}

/**
 * 盘点质量提示：数量或单价为 0 的行占比过高时要说出来，否则"有盘点"是假象。
 * 实测两期都不干净：202408 有 97.5% 的行数量为 0（合计只剩 318 kg），
 * 202407 有 98% 的行单价为 0（金额不可用）。所以这两条都按比例判，不要求 100%。
 */
export function countQualityHint(row: PeriodRow): string {
  if (row.countLines === 0) return '';
  const zeroQtyRatio = row.countZeroQtyLines / row.countLines;
  const zeroPriceRatio = row.countZeroPriceLines / row.countLines;
  const pct = (r: number): number => Math.round(r * 100);
  if (zeroQtyRatio >= 0.9) {
    return `${pct(zeroQtyRatio)}% 的行数量为 0，盘点等于没盘`;
  }
  if (zeroPriceRatio >= 0.9) {
    return `${pct(zeroPriceRatio)}% 的行单价为 0，金额不可用`;
  }
  if (zeroQtyRatio >= 0.5) {
    return `${pct(zeroQtyRatio)}% 的行数量为 0`;
  }
  return '';
}

const PAGE_SIZE = 20;

export interface PeriodReopenPageProps {
  http?: HttpClient;
}

export function PeriodReopenPage(props: PeriodReopenPageProps): React.ReactElement {
  const http = useMemo<HttpClient>(() => props.http ?? createDefaultHttp(''), [props.http]);

  const [rows, setRows] = useState<PeriodRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<PeriodSummary | null>(null);
  const [note, setNote] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [view, setView] = useState<string>('all');
  const [year, setYear] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(
    async (targetPage: number, targetView: string, targetYear: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await http.get<PeriodListResponse>(ENDPOINT, {
          page: targetPage,
          pageSize: PAGE_SIZE,
          view: targetView,
          ...(targetYear ? { year: targetYear } : {}),
        });
        setRows(res.items ?? []);
        setTotal(res.total ?? 0);
        setSummary(res.summary ?? null);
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
    void load(page, view, year);
  }, [load, page, view, year]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeView = VIEWS.find((v) => v.id === view) ?? VIEWS[0];

  return (
    <div className="period-ledger-page" data-testid="period-reopen-page">
      <ProtoPage
        eyebrow="FIN-10 / 会计期间与关账"
        title="会计期间台账"
        hint={
          <>
            会计期间是「凭证能记到哪个月」的开关。把 {summary?.periods ?? 84} 个期间的结账状态、盘点明细、入库单摆在一起，
            回答两个问题：账做到哪一期了？哪些月有业务却完全没盘点？
          </>
        }
        tabs={[
          { label: '铝锭价格', path: '/finance/aluminium-price' },
          { label: '铝价与套保平仓', path: '/finance/hedge-closing' },
          { label: '期间资金计划预览', path: '/finance/fund-plan-preview' },
          { label: '会计期间台账（本步骤）', path: '/finance/periods', current: true },
        ]}
        stepLabel={{ title: '经营与关账', note: '铝价观察 → 敞口判断 → 锁价 → 资金计划 → 关账' }}
        steps={[
          { title: '现价观察', owner: '采购 / 经营', state: 'done' },
          { title: '套保锁价', owner: '经营 / 财务', state: 'done' },
          { title: '资金计划', owner: '财务', state: 'done' },
          { title: '收付与核销', owner: '财务', state: 'done' },
          { title: '期间关账', owner: '财务', state: 'current' },
        ]}
      >

      <div className="status-line">
        <span>
          <i className="dot" />
          期间 {summary?.periods ?? 0}
        </span>
        <span>
          <i className="dot" />
          {summary?.periodRange || '—'}
        </span>
        <span>
          <i className="dot amber" />
          已结账 {summary?.closedPeriods ?? 0}
        </span>
        <span>
          <i className="dot green" />
          有盘点 {summary?.countPeriods ?? 0}
        </span>
        <span>
          <i className="dot" />
          有入库 {summary?.receiptPeriods ?? 0} 期
        </span>
        <span>
          <i className="dot amber" />
          有入库无盘点 {summary?.receiptWithoutCount ?? 0} 期
        </span>
      </div>

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
        }}
      >
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            className={v.id === view ? undefined : 'ghost'}
            aria-pressed={v.id === view}
            onClick={() => {
              setView(v.id);
              setPage(1);
            }}
          >
            {v.label}
          </button>
        ))}
        <label htmlFor="pl-year">年份</label>
        <select
          id="pl-year"
          value={year}
          onChange={(e) => {
            setYear(e.target.value);
            setPage(1);
          }}
        >
          <option value="">全部年份</option>
          {(summary?.years ?? []).map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </form>

      {error && (
        <div className="notice" role="alert" data-testid="error">
          [{error.code}] {error.message}
        </div>
      )}

      <ProtoSection
        title={`期间清单 · ${activeView.label}`}
        meta="逐项过，不批量忽略"
        lead={<>关账是把「这个月结束了」变成一件有据的事：该结的结了没、该摊的摊了没、该核的核了没。六项未结就一项一项处理。</>}
        aside={
          <>
            <small>下一步</small>
            <strong>关账后凭证只读</strong>
            <p>「单据冻结」是关账的结果，是保护——以后有人问「上月那笔怎么记的」，翻开就是当时的样子。错了走受控重开：授权、说明原因、保留原结果。</p>
            <a className="button" href="#/finance/invoicing">看税票与期间审核</a>
          </>
        }
      >
        <p className="subtle">{activeView.note}</p>

        <div className="table-scroll">
          <table data-testid="period-table">
            <thead>
              <tr>
                <th>期间</th>
                <th>起</th>
                <th>止</th>
                <th>结账</th>
                <th className="number">盘点行</th>
                <th className="number">盘点数量</th>
                <th className="number">盘点金额</th>
                <th className="number">入库单</th>
                <th className="number">入库金额</th>
                <th>覆盖</th>
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((r) => (
                  <tr key={r.id} data-testid={`period-row-${r.period}`}>
                    <td>{r.periodLabel}</td>
                    <td>{r.startDate || '—'}</td>
                    <td>{r.endDate || '—'}</td>
                    <td>
                      {r.closed ? (
                        <span className="badge success">
                          <i className="dot green" />
                          已结账
                        </span>
                      ) : (
                        <span className="subtle">未结账</span>
                      )}
                    </td>
                    <td className="number">{r.countLines > 0 ? r.countLines : '—'}</td>
                    <td className="number">
                      {r.countLines > 0 ? r.countQty.toFixed(0) : '—'}
                    </td>
                    <td className="number">
                      {r.countLines > 0 ? formatAmount(r.countAmount) : '—'}
                    </td>
                    <td className="number">{r.receiptOrders > 0 ? r.receiptOrders : '—'}</td>
                    <td className="number">{r.receiptOrders > 0 ? formatAmount(r.receiptAmount) : '—'}</td>
                    <td>
                      {STATUS_LABEL[r.status]}
                      {countQualityHint(r) && (
                        <span className="subtle">（{countQualityHint(r)}）</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="subtle">
                    {loading ? '正在读取…' : '没有匹配的期间'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager" role="group" aria-label="期间分页">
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
            共 {total} 期 · 每页 {PAGE_SIZE} 期
          </span>
        </div>
      </ProtoSection>

      <ProtoSection title="这页为什么没有「结账 / 反结账」按钮" bleed={false} meta="口径说明">
        <dl className="kv">
          <dt>现有数据从未结账</dt>
          <dd>
            会计期间主数据 <code>会计期间</code> 有 84 期（2021-01 至 2027-12），
            <code>结账标志</code>（结账标志）<strong>结账标志全部为未结账</strong>。
            没有已结账期间，所以「反结账」没有对象 —— 原来那张"待重开期间"的列表是空的。
          </dd>
          <dt>原页面的数据源是错的</dt>
          <dd>
            原接口拿 <code>盘点明细</code> 按 <code>会计期间</code> 分月，把每月行数当"已结账期间"，
            还硬编码 <code>closed: true</code>。但 <code>盘点明细</code> 是
            <strong>材料盘点单明细</strong>（批号 / 材料 / 核算数量 / 实际库存 / 本月购入耗用额），
            跟结账没有关系。现在用它算「该期盘点行数」，这才是它的本义。
          </dd>
          <dt>为什么不自建结账写通道</dt>
          <dd>
            结账意味着"这个月定稿了、不许再改数"，反结账意味着重新打开。谁有权结、谁能批重开、
            留什么审计痕迹 —— 这是会计控制流程的设计决策，现有数据里没有任何可参照的实现。
            页面擅自造一套等于把假流程当真流程用，所以这里只陈列事实，不摆假按钮。
          </dd>
          <dt>盘点覆盖的真相</dt>
          <dd>
            盘点明细只覆盖 <strong>202407 / 202408 两个月</strong>（{summary?.countLines?.toLocaleString('zh-CN') ?? '—'} 行）；
            入库单从 <strong>202409 才开始</strong>，一直到 2026-11，共 {summary?.receiptPeriods ?? '—'} 个月 {summary?.receiptOrders?.toLocaleString('zh-CN') ?? '—'} 单。
            两段区间<strong>完全不相交</strong> —— 有入库的月份里，一个月都没有盘点。
            这意味着这 {summary?.receiptWithoutCount ?? '—'} 个月的盘盈盘亏无从核对。
          </dd>
          <dt>202408 的盘点数量为什么只有一点点</dt>
          <dd>
            该期 {(rows.find(r => r.period === '202408')?.countLines ?? 0).toLocaleString('zh-CN')} 行里有 {(rows.find(r => r.period === '202408')?.countZeroQtyLines ?? 0).toLocaleString('zh-CN')} 行数量为 0
            （{(() => { const r202408 = rows.find(r => r.period === '202408'); return r202408 && r202408.countLines > 0 ? `${Math.round((r202408.countZeroQtyLines / r202408.countLines) * 1000) / 10}%` : '—'; })()}），
            所以合计只剩零头。「有盘点」在这里只是"有记录"，不等于"盘过"。
          </dd>
        </dl>
        {note && <p className="subtle">{note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default PeriodReopenPage;
