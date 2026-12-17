import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';
import {useWorkbenchFacts} from '../shared/useWorkbenchFacts';

/**
 * 发货台账（销售发货单 · 实际出库）
 *
 * 位置：交付链的「实际出库」环节。订单 → **发货单** → 拣配批次 → 客户签收。
 * 这页回答：哪天发了什么给谁、发了多少支多少吨、对应哪些订单、是不是退货、拣了哪些批次。
 *
 * 为什么不是「发货通知 + 确认出库」：
 * 老库没有带状态的通知单（设计稿的 DRAFT/CONFIRMED/SHIPPED 三态无处可落），
 * 只有已经发生的发货事实：`xsfhdml` 7,359 单 + `xsfhdnr` 31,661 行 + `xsfhdFlow` 44,176 行。
 * 所以这页做成**台账 + 明细 + 批次**，不做假的"确认发货"按钮。
 *
 * 数量口径（实测，容易搞反）：
 *   `hssl` = 换算数量 = **支数**（31,661 行 0 行小数）
 *   `fhsl` = 发货数量 = **重量 kg**（29,586 行带小数；单支重 0.001~63.4kg，均值 0.395kg）
 *
 * 三个必须如实呈现的缺口：
 *   ① 退货 810 单（数量占 1.0%），誉球 413、皇田 226 两家占 79%；
 *   ② 1,459 单（20%）整单没有订单号 —— 手工发货留下的洞，标「未关联订单」；
 *   ③ 50 单没有拣配记录；另有 1,157 单有拣配但批号为空 —— 能追库位、追不到批号。
 */

export interface ShippingRow {
  docNo: string;
  shipDate: string;
  customerCode: string;
  customerName: string;
  carNo: string;
  isReturn: boolean;
  deptCode: string;
  handler: string;
  lineCount: number;
  /** 支数（hssl） */
  qty: number;
  /** 重量 kg（fhsl） */
  weightKg: number;
  orderCount: number;
  /** 有效批号数 */
  batchCount: number;
  /** 是否有拣配记录 */
  hasFlow: boolean;
  /** 整单没有关联订单号 */
  noOrder: boolean;
}

export interface ShippingSummary {
  documents: number;
  lines: number;
  customers: number;
  qty: number;
  weightKg: number;
  returnDocs: number;
  noOrderDocs: number;
  noFlowDocs: number;
  noBatchNoPhDocs: number;
  dateFrom: string;
  dateTo: string;
}

export interface ShippingMonthStat {
  month: string;
  documents: number;
  qty: number;
  weightKg: number;
}

export interface ShippingCustomerStat {
  code: string;
  name: string;
  documents: number;
  qty: number;
  weightKg: number;
  returnDocs: number;
}

export interface ShippingResponse {
  items: ShippingRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: ShippingSummary;
  monthStats?: ShippingMonthStat[];
  /** 客户下拉全集（不随筛选收缩） */
  customerOptions?: Array<{ code: string; name: string }>;
  /** 客户分布（随筛选变化） */
  customerStats?: ShippingCustomerStat[];
  filters?: { view?: string; customerCode?: string | null; keyword?: string | null; from?: string | null; to?: string | null };
  note?: string;
}

export interface ShippingNotice {
  docNo: string;
  shipDate: string;
  customerCode: string;
  customerName: string;
  lineCount: number;
  orderCount: number;
  /** 通知量 kg（fhdnr.fhsl） */
  noticeQty: number;
  /** 累计实发 kg（fhdnr.sjfhsl） */
  shippedQty: number;
  /** 待发 = 通知量 − 实发 */
  pendingQty: number;
  status: string;
}

export interface ShippingNoticeSummary {
  documents: number;
  noticeQty: number;
  shippedQty: number;
  pendingQty: number;
  pendingDocs: number;
  dateFrom: string;
  dateTo: string;
}

export interface ShippingNoticeResponse {
  items: ShippingNotice[];
  total: number;
  page: number;
  pageSize: number;
  summary: ShippingNoticeSummary;
  note?: string;
}

export interface ShippingLine {
  materialCode: string;
  materialName: string;
  color: string;
  length: number;
  qty: number;
  weightKg: number;
  orderNo: string;
}

export interface ShippingBatch {
  batchNo: string;
  storePosition: string;
  qty: number;
}

export interface ShippingDocDetail {
  docNo: string;
  shipDate: string;
  customerCode: string;
  carNo: string;
  isReturn: boolean;
  deptCode: string;
  handler: string;
  items: ShippingLine[];
  batches: ShippingBatch[];
  note?: string;
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export const ENDPOINT = '/api/tnet/page/shipping';
export const LINES_ENDPOINT = '/api/tnet/page/shipping/lines';
export const NOTICES_ENDPOINT = '/api/tnet/page/shipping/notices';
export const ErrorCodes = { NETWORK: 'E_NETWORK' } as const;

const PAGE_SIZE = 20;

// P10/F33（2026-12-13）：note 里的数字原先誊自 2026-12-04 调研快照（e96b213），
// 与端点 summary 双轨自欺——数字对只是暂时。现在 note 文案由 summarizeViews() 用
// 端点 summary 现算；VIEWS 常量只保留视图骨架（id/label），不再承载业务数字。
export const VIEWS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'all', label: '全部发货' },
  { id: 'return', label: '退货' },
  { id: 'noOrder', label: '未关联订单' },
  { id: 'batchMissing', label: '无拣配记录' },
];

/** 数字一律来自端点 summary（现算）；summary 未就绪/缺字段显示「—」，不回落写死值。 */
const numText = (v: number | undefined | null): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

export function viewNote(id: string, summary: ShippingSummary | null): string {
  const pct = (a: number | undefined, b: number | undefined): string =>
    typeof a === 'number' && typeof b === 'number' && b > 0 ? `${((a / b) * 100).toFixed(1)}%` : '—';
  switch (id) {
    case 'all':
      return `${numText(summary?.documents)} 张销售发货单，按发货日期倒序`;
    case 'return':
      return `thbs=1 的退货单：${numText(summary?.returnDocs)} 单，数量占全部发货 ${pct(summary?.returnDocs, summary?.documents)}`;
    case 'noOrder':
      return `整单没有订单号的手工发货：${numText(summary?.noOrderDocs)} 单（${pct(summary?.noOrderDocs, summary?.documents)}）`;
    case 'batchMissing':
      return `在 xsfhdFlow 里找不到拣配批次的单：${numText(summary?.noFlowDocs)} 单`;
    default:
      return '';
  }
}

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

/** 支数带千分位 */
export function pcs(v: number): string {
  if (!Number.isFinite(v)) return '—';
  return Math.round(v).toLocaleString('zh-CN');
}

/** 重量按吨，保留 2 位（5,734,151 kg → 5,734.15 吨） */
export function tons(kg: number): string {
  if (!Number.isFinite(kg)) return '—';
  return (kg / 1000).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** 单支重量 kg，保留 3 位（0.001 也要看得见） */
export function perPiece(kg: number, qty: number): string {
  if (!Number.isFinite(kg) || !Number.isFinite(qty) || qty <= 0) return '—';
  return (kg / qty).toFixed(3);
}

/** 「2026-11」原样返回，空值显示 — */
export function monthLabel(m: string): string {
  return /^\d{4}-\d{2}$/.test(m) ? m : m || '—';
}

export interface ShippingPageProps {
  http?: HttpClientLike;
}

export function ShippingLedgerPage(props: ShippingPageProps): React.ReactElement {
  const http = useMemo<HttpClientLike>(() => props.http ?? createDefaultHttp(''), [props.http]);

  const [rows, setRows] = useState<ShippingRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<ShippingSummary | null>(null);
  // P10/F33：全库 summary（不随视图/筛选收窄）。切「退货/未关联」等视图时端点 summary
  // 会按视图过滤（documents=810），拿它算「占全部发货 x%」会得到 100% 的错读数。
  // 占比/全部数一律用这份全库口径。
  const [allSummary, setAllSummary] = useState<ShippingSummary | null>(null);
  const wf = useWorkbenchFacts();
  const wfNum = (k: string): string => {
    const v = wf.facts?.[k];
    return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—';
  };
  const [monthStats, setMonthStats] = useState<ShippingMonthStat[]>([]);
  const [customerStats, setCustomerStats] = useState<ShippingCustomerStat[]>([]);
  const [customerOptions, setCustomerOptions] = useState<Array<{ code: string; name: string }>>([]);
  const [note, setNote] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [view, setView] = useState<string>('all');
  const [customerCode, setCustomerCode] = useState<string>('');
  const [keyword, setKeyword] = useState<string>('');
  const [applied, setApplied] = useState<string>('');
  const [from, setFrom] = useState<string>('');
  const [to, setTo] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const [notices, setNotices] = useState<ShippingNotice[]>([]);
  const [noticeSummary, setNoticeSummary] = useState<ShippingNoticeSummary | null>(null);
  const [noticeTotal, setNoticeTotal] = useState<number>(0);
  const [noticePage, setNoticePage] = useState<number>(1);
  const [noticeView, setNoticeView] = useState<string>('pending');

  const [activeDoc, setActiveDoc] = useState<string>('');
  const [detail, setDetail] = useState<ShippingDocDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(
    async (p: number, v: string, cust: string, kw: string, f: string, t: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await http.get<ShippingResponse>(ENDPOINT, {
          page: p,
          pageSize: PAGE_SIZE,
          view: v,
          ...(cust ? { customerCode: cust } : {}),
          ...(kw ? { keyword: kw } : {}),
          ...(f ? { from: f } : {}),
          ...(t ? { to: t } : {}),
        });
        setRows(res.items ?? []);
        setTotal(res.total ?? 0);
        setSummary(res.summary ?? null);
        setMonthStats(res.monthStats ?? []);
        setCustomerStats(res.customerStats ?? []);
        setCustomerOptions(res.customerOptions ?? []);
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
    void load(page, view, customerCode, applied, from, to);
  }, [load, page, view, customerCode, applied, from, to]);

  const loadNotices = useCallback(
    async (p: number, v: string, kw: string): Promise<void> => {
      try {
        const res = await http.get<ShippingNoticeResponse>(NOTICES_ENDPOINT, {
          page: p,
          pageSize: PAGE_SIZE,
          view: v,
          ...(kw ? { keyword: kw } : {}),
        });
        setNotices(res.items ?? []);
        setNoticeTotal(res.total ?? 0);
        setNoticeSummary(res.summary ?? null);
      } catch {
        setNotices([]);
        setNoticeTotal(0);
      }
    },
    [http],
  );

  useEffect(() => {
    void loadNotices(noticePage, noticeView, applied);
  }, [loadNotices, noticePage, noticeView, applied]);

  // 全库 summary 只取一次（无筛选），供 viewNote 占比用
  useEffect(() => {
    let alive = true;
    http.get<ShippingResponse>(ENDPOINT, { page: 1, pageSize: 1 })
      .then((res) => { if (alive) setAllSummary(res.summary ?? null); })
      .catch(() => { /* 占比退化为「—」，不阻塞 */ });
    return () => { alive = false; };
  }, []);

  const openDoc = useCallback(
    async (docNo: string): Promise<void> => {
      setActiveDoc(docNo);
      setDetail(null);
      setDetailError(null);
      setDetailLoading(true);
      try {
        const res = await http.get<ShippingDocDetail>(LINES_ENDPOINT, { docNo });
        setDetail(res);
      } catch (err) {
        setDetailError(normalizeError(err));
      } finally {
        setDetailLoading(false);
      }
    },
    [http],
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeView = VIEWS.find((v) => v.id === view) ?? VIEWS[0];
  const noOrderShare = summary && summary.documents > 0 ? summary.noOrderDocs / summary.documents : 0;

  return (
    <div data-testid="shipping-page">
      <ProtoPage
        eyebrow="WH-04 / 发货通知拣配与实际出库"
        title="发货台账"
        hint={
          <>
            销售发货单的实际出库记录：{summary?.documents ?? 0} 单 / {summary?.lines ?? 0} 行明细 /{' '}
            {summary?.customers ?? 0} 家客户，期间 {summary?.dateFrom || '—'} ~ {summary?.dateTo || '—'}。
          </>
        }
        tabs={[
          { label: '发货台账（本步骤）', path: '/delivery/shipping', current: true },
          { label: '交付风险', path: '/order/delivery-risk' },
          { label: '订单穿透', path: '/order/link-audit' },
          { label: '结算来源', path: '/page/settlement-source' },
        ]}
        stepLabel={{ title: '交付链', note: '订单 → 通知 → 拣配 → 出库 → 签收 → 结算' }}
        steps={[
          { title: '发货通知', owner: '销售跟单', state: 'done' },
          { title: '拣配核对', owner: '仓储发运', state: 'done' },
          { title: '实际出库', owner: '获权发运岗', state: 'current' },
          { title: '运输签收', owner: '物流 / 客户核验' },
          { title: '商业结算', owner: '财务 / 跟单' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '发货单', value: summary?.documents ?? 0 },
              { label: '发货量', value: `${pcs(summary?.qty ?? 0)} 支 / ${tons(summary?.weightKg ?? 0)} 吨` },
              { label: '退货', value: `${pcs(summary?.returnDocs ?? 0)} 单`, tone: 'amber' },
              { label: '未关联订单', value: `${pcs(summary?.noOrderDocs ?? 0)} 单`, tone: 'amber' },
              { label: '无拣配', value: `${summary?.noFlowDocs ?? 0} 单` },
            ]}
          />
        }
        notice={
          noOrderShare >= 0.1 ? (
            <div className="notice">
              <span>
                <strong>
                  {Math.round(noOrderShare * 100)}% 的发货单（{summary?.noOrderDocs} 单）整单没有订单号。
                </strong>
                这些是手工发货留下的缺口：货已出、账在，但回指不到订单，交期与结算都无法自动勾对。
                另有 {summary?.noBatchNoPhDocs ?? 0} 单有拣配记录但批号为空 —— 能追到库位，追不到批号。
              </span>
            </div>
          ) : null
        }
      >
        <form
          className="toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setApplied(keyword.trim());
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
          <label htmlFor="sh-cust">客户</label>
          <select
            id="sh-cust"
            value={customerCode}
            onChange={(e) => {
              setCustomerCode(e.target.value);
              setPage(1);
            }}
          >
            <option value="">全部客户</option>
            {customerOptions.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name || c.code}（{c.code}）
              </option>
            ))}
          </select>
          <label htmlFor="sh-from">期间</label>
          <input
            id="sh-from"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
          <span className="subtle">至</span>
          <input
            type="date"
            aria-label="结束日期"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
          <label htmlFor="sh-kw">搜索</label>
          <input
            id="sh-kw"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="单号 / 客户 / 车牌 / 订单号"
            autoComplete="off"
          />
          <button type="submit" disabled={loading}>
            {loading ? '查询中…' : '查询'}
          </button>
          {(applied || customerCode || view !== 'all' || from || to) && (
            <button
              type="button"
              className="ghost"
              onClick={() => {
                setKeyword('');
                setApplied('');
                setCustomerCode('');
                setView('all');
                setFrom('');
                setTo('');
                setPage(1);
              }}
            >
              清除
            </button>
          )}
        </form>

        {error && (
          <div className="notice" role="alert" data-testid="error">
            <span>
              [{error.code}] {error.message}
            </span>
          </div>
        )}

        <ProtoSection
          title="发货通知与待发量"
          meta={`${noticeView === 'pending' ? '待发 ' : ''}${noticeTotal} 单`}
          lead={
            <>
              通知是<strong>许可</strong>，货还在账上；实发才扣账。通知量、实发量、待发量都按 kg 计
              （<code>发货单明细</code> / <code>已发量</code>），同层同单位可直接相减。
              {noticeSummary && (
                <>
                  {' '}本视图合计：通知{' '}
                  {(noticeSummary.noticeQty / 1000).toLocaleString('zh-CN', { maximumFractionDigits: 0 })} 吨 / 实发{' '}
                  {(noticeSummary.shippedQty / 1000).toLocaleString('zh-CN', { maximumFractionDigits: 0 })} 吨 / 待发{' '}
                  <strong>{tons(noticeSummary.pendingQty)} 吨</strong>（{noticeSummary.pendingDocs} 单）。
                </>
              )}
            </>
          }
          aside={
            <>
              <small>下一步</small>
              <strong>核对待发量与批次</strong>
              <p>通知剩余、库存实物、原预约、合同可交是四个上限；本页只确认第一项，其余见口径。</p>
              <button
                type="button"
                className="button"
                onClick={() => {
                  setNoticeView(noticeView === 'pending' ? 'all' : 'pending');
                  setNoticePage(1);
                }}
              >
                {noticeView === 'pending' ? '看全部通知' : '只看待发'}
              </button>
            </>
          }
        >
          <div className="table-scroll">
            <table data-testid="notice-table">
              <thead>
                <tr>
                  <th>发货通知</th>
                  <th>通知日期</th>
                  <th>客户</th>
                  <th className="number">通知量(吨)</th>
                  <th className="number">累计实发(吨)</th>
                  <th className="number">待发(吨)</th>
                  <th className="number">订单数</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {notices.length > 0 ? (
                  notices.map((n) => (
                    <tr key={n.docNo} data-testid={`notice-row-${n.docNo}`}>
                      <td>{n.docNo}</td>
                      <td>{n.shipDate || '—'}</td>
                      <td>{n.customerName || n.customerCode || '—'}</td>
                      <td className="number">{tons(n.noticeQty)}</td>
                      <td className="number">{tons(n.shippedQty)}</td>
                      <td className="number">
                        {n.pendingQty > 0 ? <strong>{tons(n.pendingQty)}</strong> : '—'}
                      </td>
                      <td className="number">{n.orderCount || '—'}</td>
                      <td className="subtle">{n.pendingQty > 0 ? '待发' : n.shippedQty > 0 ? '已发满' : '未发'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="subtle">
                      没有匹配的发货通知
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="pager" role="group" aria-label="发货通知分页">
            <button
              type="button"
              className="pager-step"
              disabled={noticePage <= 1}
              onClick={() => setNoticePage(noticePage - 1)}
            >
              上一页
            </button>
            <span className="pager-page">
              第 {noticePage} / {Math.max(1, Math.ceil(noticeTotal / PAGE_SIZE))} 页
            </span>
            <button
              type="button"
              className="pager-step"
              disabled={noticePage >= Math.max(1, Math.ceil(noticeTotal / PAGE_SIZE))}
              onClick={() => setNoticePage(noticePage + 1)}
            >
              下一页
            </button>
            <span className="pager-meta">
              共 {noticeTotal} 单 · 每页 {PAGE_SIZE} 条
            </span>
          </div>
        </ProtoSection>

        <ProtoSection
          title={`发货单 · ${activeView.label}`}
          meta={`${total} 单`}
          lead={`${viewNote(activeView.id, allSummary ?? summary)}　点单号看明细与拣配批次。`}
          aside={
            <>
              <small>下一步</small>
              <strong>{rows[0] ? '核对明细与拣配批次' : '先选一张发货单'}</strong>
              <p>通知、出库、签收与结算分别办理；本页只登记实际出库事实。</p>
              <button
                type="button"
                className="button primary"
                disabled={!rows[0]}
                onClick={() => {
                  if (rows[0]) void openDoc(rows[0].docNo);
                }}
              >
                查看最近一单
              </button>
            </>
          }
        >
          <div className="table-scroll">
            <table data-testid="shipping-table">
              <thead>
                <tr>
                  <th>单号</th>
                  <th>发货日</th>
                  <th>客户</th>
                  <th>车牌 / 承运</th>
                  <th className="number">支数</th>
                  <th className="number">重量(吨)</th>
                  <th className="number">行数</th>
                  <th className="number">订单数</th>
                  <th className="number">批号数</th>
                  <th>标记</th>
                </tr>
              </thead>
              <tbody>
                {rows.length > 0 ? (
                  rows.map((r) => (
                    <tr key={r.docNo} data-testid={`ship-row-${r.docNo}`}>
                      <td>
                        <button type="button" className="table-id" onClick={() => void openDoc(r.docNo)}>
                          {r.docNo}
                        </button>
                      </td>
                      <td>{r.shipDate || '—'}</td>
                      <td>{r.customerName || r.customerCode || '—'}</td>
                      <td>{r.carNo || '—'}</td>
                      <td className="number">{pcs(r.qty)}</td>
                      <td className="number">{tons(r.weightKg)}</td>
                      <td className="number">{r.lineCount}</td>
                      <td className="number">{r.orderCount > 0 ? r.orderCount : '—'}</td>
                      <td className="number">{r.batchCount > 0 ? r.batchCount : '—'}</td>
                      <td className="subtle">
                        {[
                          r.isReturn ? '退货' : '',
                          r.noOrder ? '未关联订单' : '',
                          r.hasFlow ? '' : '无拣配',
                        ]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={10} className="subtle">
                      {loading ? '正在读取…' : '没有匹配的发货单'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="pager" role="group" aria-label="发货单分页">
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
              共 {total} 单 · 每页 {PAGE_SIZE} 条
            </span>
          </div>
        </ProtoSection>

        {activeDoc && (
          <ProtoSection
            title={`发货明细 · ${activeDoc}`}
            meta={detail ? `${detail.items.length} 行 / ${detail.batches.length} 批` : '读取中'}
            lead={
              detail
                ? `发货日 ${detail.shipDate || '—'} · 客户 ${detail.customerCode || '—'} · 车牌 ${detail.carNo || '—'}${
                    detail.isReturn ? ' · 退货单' : ''
                  }`
                : ''
            }
          >
            {detailLoading && <p className="subtle">正在读取明细…</p>}
            {detailError && (
              <div className="notice" role="alert">
                <span>
                  [{detailError.code}] {detailError.message}
                </span>
              </div>
            )}
            {detail && (
              <>
                <div className="table-scroll">
                  <table data-testid="line-table" data-no-pager>
                    <thead>
                      <tr>
                        <th>型材</th>
                        <th>名称</th>
                        <th>颜色</th>
                        <th className="number">长度(mm)</th>
                        <th className="number">支数</th>
                        <th className="number">重量(吨)</th>
                        <th className="number">单支(kg)</th>
                        <th>订单号</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.items.length > 0 ? (
                        detail.items.map((l, i) => (
                          <tr key={`${l.materialCode}-${l.orderNo}-${i}`}>
                            <td>{l.materialCode || '—'}</td>
                            <td>{l.materialName || '—'}</td>
                            <td>{l.color || '—'}</td>
                            <td className="number">{l.length || '—'}</td>
                            <td className="number">{pcs(l.qty)}</td>
                            <td className="number">{tons(l.weightKg)}</td>
                            <td className="number">{perPiece(l.weightKg, l.qty)}</td>
                            <td>{l.orderNo || <span className="subtle">未关联</span>}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={8} className="subtle">
                            该单没有明细行
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="section-heading">
                  <h2>拣配批次</h2>
                  <span>{detail.batches.length} 批</span>
                </div>
                <div className="table-scroll">
                  <table data-testid="batch-table" data-no-pager>
                    <thead>
                      <tr>
                        <th>批号</th>
                        <th>库位</th>
                        <th className="number">支数</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.batches.length > 0 ? (
                        detail.batches.map((b, i) => (
                          <tr key={`${b.batchNo}-${b.storePosition}-${i}`}>
                            <td>{b.batchNo || <span className="subtle">无批号</span>}</td>
                            <td>{b.storePosition || '—'}</td>
                            <td className="number">{pcs(b.qty)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} className="subtle">
                            该单没有拣配记录
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {detail.note && <p className="proto-lead">{detail.note}</p>}
              </>
            )}
          </ProtoSection>
        )}

        <ProtoSection title="月度发货" meta={`${monthStats.length} 个月`} lead="按发货日期归月，看量是涨还是落（按最近月份）。">
          <div className="table-scroll">
            <table data-testid="month-table" data-no-pager>
              <thead>
                <tr>
                  <th>月份</th>
                  <th className="number">发货单</th>
                  <th className="number">支数</th>
                  <th className="number">重量(吨)</th>
                </tr>
              </thead>
              <tbody>
                {monthStats.length > 0 ? (
                  monthStats.map((m) => (
                    <tr key={m.month}>
                      <td>{monthLabel(m.month)}</td>
                      <td className="number">{m.documents}</td>
                      <td className="number">{pcs(m.qty)}</td>
                      <td className="number">{tons(m.weightKg)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="subtle">
                      {loading ? '正在读取…' : '没有月度数据'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </ProtoSection>

        <ProtoSection
          title="客户发货分布"
          meta={`${customerStats.length} 家`}
          lead="「退货」列是这家客户名下的退货单数。"
        >
          <div className="table-scroll">
            <table data-testid="customer-table" data-no-pager>
              <thead>
                <tr>
                  <th>客户</th>
                  <th>代码</th>
                  <th className="number">发货单</th>
                  <th className="number">支数</th>
                  <th className="number">重量(吨)</th>
                  <th className="number">退货</th>
                </tr>
              </thead>
              <tbody>
                {customerStats.length > 0 ? (
                  customerStats.map((c) => (
                    <tr key={c.code}>
                      <td>{c.name || c.code}</td>
                      <td>{c.code}</td>
                      <td className="number">{c.documents}</td>
                      <td className="number">{pcs(c.qty)}</td>
                      <td className="number">{tons(c.weightKg)}</td>
                      <td className="number">{c.returnDocs > 0 ? c.returnDocs : '—'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="subtle">
                      {loading ? '正在读取…' : '没有客户数据'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </ProtoSection>

        <ProtoSection
          title="四个上限：通知剩余 / 库存实物 / 原预约 / 合同可交"
          bleed={false}
          meta="部分可算 · 部分缺源或另页"
        >
          <dl className="kv">
            <dt>通知剩余（可算）</dt>
            <dd>
              <strong>{tons(noticeSummary?.pendingQty ?? 0)} 吨</strong>（{noticeSummary?.pendingDocs ?? 0} 单待发）——
              <code>发货单明细</code> 通知量减实发量，同层同单位，可直接用。
            </dd>
            <dt>库存实物（另页可查）</dt>
            <dd>
              在制结存看 <code>库存结存</code>（<code>/stock/flow-balance</code>）；本页不二次汇总，
              避免同一批货在两个页面出现两个数。
            </dd>
            <dt>原预约（缺源）</dt>
            <dd>
              现有数据<strong>没有预约表</strong>（<code>库存预留</code> 接口 404，无对应实体）。
              这里写「来源缺失」，不填 0 —— 填 0 等于宣称「没有预约」，那是编的。
            </dd>
            <dt>合同可交（另页按订单看）</dt>
            <dd>
              需要按订单把合同量与已发量配对（合同在 <code>客户订单行</code>，发运在 <code>发货明细</code>），
              本页只做单/批次层，不跨层合并。
            </dd>
          </dl>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <dl className="kv">
            <dt>为什么不是「发货通知 + 确认出库」</dt>
            <dd>
              设计稿的发货通知有 DRAFT / CONFIRMED / SHIPPED 三态，但现有数据没有带状态的通知单 ——
              只有已经发生的发货事实。做「确认发货」按钮等于编一个不存在的流程，所以这页只做
              <strong>台账 + 明细 + 拣配批次</strong>。
            </dd>
            <dt>数量为什么有两个</dt>
            <dd>
              <code>含税数量</code> 是<strong>支数</strong>（{(allSummary ?? summary)?.lines?.toLocaleString('zh-CN') ?? '—'} 行明细没有一行带小数）；
              <code>发货数量</code> 是<strong>重量 kg</strong>（同一批明细按 kg 记，单支重按明细统计）。
              两者都对，但绝不能互换：支数回答「发了几支」，重量回答「发了多少铝」。
            </dd>
            <dt>现有有两套发货单，这页只用 xsfhd</dt>
            <dd>
              另一套 <code>fhdml/fhdnr</code> 有 {wfNum('fhdmlDocs')} 单，订单号 100% 齐、还有「实际发货数」，
              但车牌全空、没有拣配批次，单数约为 xsfhd 的 3 倍 —— 那是<strong>一车拆多单</strong>的订单级执行行。
              两套单号部分重叠、覆盖订单几乎相同（交集 {wfNum('shippingLinkedDocs')} 张）。
              拿 fhd 单数当「发货单数」会翻倍，这是个很常见的口径坑。
            </dd>
            <dt>退货 {allSummary?.returnDocs ?? '—'} 单</dt>
            <dd>
              <code>thbs=1</code> 标记的退货单，数量占全部发货 {allSummary && allSummary.documents > 0 ? `${((allSummary.returnDocs / allSummary.documents) * 100).toFixed(1)}%` : '—'}。
              退货单在明细里是正数记录，不能与正常发货直接相减算净发货。
            </dd>
            <dt>未关联订单 {summary?.noOrderDocs ?? 0} 单</dt>
            <dd>
              整单明细的 <code>订单号</code> 全空 —— 手工发货留下的洞。页面标「未关联订单」，不做推断，
              也不按产品编码去「猜」订单（猜错比空着更糟）。
            </dd>
            <dt>拣配要看两层</dt>
            <dd>
              {summary?.noFlowDocs ?? 0} 单在 <code>发货流水</code> 里完全没有拣配记录；
              另有 {summary?.noBatchNoPhDocs ?? 0} 单有拣配、但批号 <code>批号</code> 全空。
              后者能追到库位（如「初始-N」），追不到批号，质量追溯到这里会断。
            </dd>
          </dl>
          {note && <p className="subtle">{note}</p>}
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ShippingLedgerPage;
