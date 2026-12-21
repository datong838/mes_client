import React, { useRef, useState } from 'react';
import {AiPageBlock} from '../../../components/chainNav/AiPageBlock';
import type {
  CustomerOption,
  PriceMasterSummary,
  QuotationDetailResponse,
  QuotationLine,
  QuotationOrder,
  QuotationSummary,
  TaxComparisonResponse,
} from './quotationApi';
import './quotationWorkspace.css';

export type QuotationTab = 'ledger' | 'draft' | 'adoption';
export type QuotationStatusFilter = 'all' | '01' | '03' | 'published';
export type DetailFilter = 'all' | 'route' | 'remark';
export type AdoptionFilter = 'all' | 'pending' | 'accepted' | 'ordered';

export interface QuotationFilters {
  status: QuotationStatusFilter;
  customerCode: string;
  keyword: string;
}

export interface DraftLine {
  id: number;
  sku: string;
  qty: string;
  unitPrice: string;
  taxFlag: string;
  route: string;
  remark: string;
}

export interface DraftQuote {
  customerCode: string;
  lines: DraftLine[];
}

export interface QuotationWorkspaceViewProps {
  tab: QuotationTab;
  onTabChange: (tab: QuotationTab) => void;
  loading: boolean;
  error: string | null;
  onReload: () => void;
  orders: QuotationOrder[];
  summary: QuotationSummary | null;
  customers: CustomerOption[];
  filters: QuotationFilters;
  onFiltersChange: (patch: Partial<QuotationFilters>) => void;
  selectedNo: string;
  onSelectOrder: (orderNo: string) => void;
  detail: QuotationDetailResponse | null;
  detailLoading: boolean;
  detailFilter: DetailFilter;
  onDetailFilterChange: (filter: DetailFilter) => void;
  priceSummary: PriceMasterSummary | null;
  taxSummary: TaxComparisonResponse | null;
  draft: DraftQuote;
  onDraftChange: (draft: DraftQuote) => void;
  onNewQuote: () => void;
  onExport: () => void;
}

export const REVIEW_GATES = [
  '同稿版本与全部行来源',
  '获准原稿内容依据',
  '领域校验',
  '同稿冻结依赖',
  '独立审价申请',
  '同稿独立批准与范围',
  '当前权限政策价格依据',
] as const;

export function formatMoney(value: number | null | undefined, fractionDigits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('zh-CN', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

export function taxFlagLabel(value: string): string {
  if (value === '0') return '不含税';
  if (value === '1') return '含税';
  if (!value) return '—';
  return `税标原值 ${value}`;
}

export function quotationStatusText(statusRaw: string, statusLabel?: string): string {
  if (statusLabel) return statusLabel;
  if (statusRaw === '01') return '草稿';
  if (statusRaw === '03') return '已审核';
  return statusRaw ? `状态原值 ${statusRaw}` : '—';
}

export function filterQuotationOrders(orders: QuotationOrder[], filters: QuotationFilters): QuotationOrder[] {
  const keyword = filters.keyword.trim().toLowerCase();
  return orders.filter((order) => {
    if (filters.status === 'published') return false;
    if (filters.status !== 'all' && order.statusRaw !== filters.status) return false;
    if (filters.customerCode && order.customerCode !== filters.customerCode) return false;
    if (keyword) {
      const hay = `${order.orderNo} ${order.customerCode} ${order.customerName}`.toLowerCase();
      if (!hay.includes(keyword)) return false;
    }
    return true;
  });
}

export function countByStatus(orders: QuotationOrder[]): Record<'01' | '03', number> {
  return orders.reduce(
    (acc, order) => {
      if (order.statusRaw === '01') acc['01'] += 1;
      else if (order.statusRaw === '03') acc['03'] += 1;
      return acc;
    },
    { '01': 0, '03': 0 },
  );
}

export function lineAmount(line: DraftLine): number | null {
  if (!line.qty.trim() || !line.unitPrice.trim()) return null;
  const qty = Number(line.qty);
  const price = Number(line.unitPrice);
  if (!Number.isFinite(qty) || !Number.isFinite(price)) return null;
  return Math.round(qty * price * 100) / 100;
}

export function draftSummary(draft: DraftQuote): { total: number; missing: number; unTaxed: number } {
  let total = 0;
  let missing = 0;
  let unTaxed = 0;
  for (const line of draft.lines) {
    const amount = lineAmount(line);
    if (amount === null) {
      missing += 1;
    } else {
      total += amount;
    }
    if (!line.taxFlag) unTaxed += 1;
  }
  return { total: Math.round(total * 100) / 100, missing, unTaxed };
}

export function quotationOrdersCsv(orders: QuotationOrder[]): string {
  const esc = (value: unknown): string => {
    const text = String(value ?? '');
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const header = ['报价单号', '客户', '报价日期', '明细行', '加工价合计（元）', '状态', '工艺路线行', '议价备注行'];
  const rows = orders.map((order) =>
    [
      order.orderNo,
      `${order.customerCode} ${order.customerName}`.trim(),
      order.quotedOn,
      order.lineCount,
      Number(order.feeTotal).toFixed(2),
      quotationStatusText(order.statusRaw, order.statusLabel),
      order.lineWithRoute,
      order.lineWithRemark,
    ]
      .map(esc)
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

function lineSpec(line: QuotationLine): string {
  return [
    line.surface,
    line.color,
    line.length ? `长 ${line.length} mm` : '',
    line.film ? `膜厚 ${line.film}` : '',
    line.moldNo ? `型材号 ${line.moldNo}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

export function QuotationWorkspaceView({
  tab,
  onTabChange,
  loading,
  error,
  onReload,
  orders,
  summary,
  customers,
  filters,
  onFiltersChange,
  selectedNo,
  onSelectOrder,
  detail,
  detailLoading,
  detailFilter,
  onDetailFilterChange,
  priceSummary,
  taxSummary,
  draft,
  onDraftChange,
  onNewQuote,
  onExport,
}: QuotationWorkspaceViewProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adoptionFilter, setAdoptionFilter] = useState<AdoptionFilter>('all');
  const nextLineId = useRef(1);

  const visibleOrders = filterQuotationOrders(orders, filters);
  const statusCounts = countByStatus(orders);
  const activeOrder = orders.find((order) => order.orderNo === selectedNo) ?? null;
  const detailLines: QuotationLine[] = detail?.items ?? [];
  const routeCount = detailLines.filter((line) => line.route).length;
  const remarkCount = detailLines.filter((line) => line.remark).length;
  const filteredLines =
    detailFilter === 'route'
      ? detailLines.filter((line) => line.route)
      : detailFilter === 'remark'
        ? detailLines.filter((line) => line.remark)
        : detailLines;
  const draftCalc = draftSummary(draft);
  const publishedEmpty = filters.status === 'published';
  const hasFilter = filters.status !== 'all' || Boolean(filters.customerCode) || Boolean(filters.keyword.trim());

  const addDraftLine = () => {
    const line: DraftLine = {
      id: nextLineId.current++,
      sku: '',
      qty: '',
      unitPrice: '',
      taxFlag: '',
      route: '',
      remark: '',
    };
    onDraftChange({ ...draft, lines: [...draft.lines, line] });
  };
  const updateDraftLine = (id: number, patch: Partial<DraftLine>) => {
    onDraftChange({
      ...draft,
      lines: draft.lines.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    });
  };
  const removeDraftLine = (id: number) => {
    onDraftChange({ ...draft, lines: draft.lines.filter((line) => line.id !== id) });
  };
  const clearFilters = () => onFiltersChange({ status: 'all', customerCode: '', keyword: '' });

  return (
    <div className="qw-page compact-stack">
      <header className="compact-surface compact-stack qw-head">
        <div className="compact-head">
          <div className="qw-title">
            <p className="qw-kicker">客户与需求 · SAL-02 · N03</p>
            <h1>报价编制与审价</h1>
          </div>
          <div className="compact-row qw-head-actions">
            <a className="qw-link" href="#/quotation/ledger">完整台账</a>
            <a className="qw-link" href="#/quotation/tax-comparison">价税对照</a>
            <button type="button" className="button" onClick={() => setDrawerOpen(true)}>口径与来源</button>
          </div>
        </div>
        <div className="qw-stats">
          <div className="qw-stat">
            <small>报价单</small>
            <strong>{summary ? summary.orders : '—'}</strong>
            <span>历史台账（只读）</span>
          </div>
          <div className="qw-stat">
            <small>明细行</small>
            <strong>{summary ? summary.lines : '—'}</strong>
            <span>一行 = 一条报价明细</span>
          </div>
          <div className="qw-stat">
            <small>客户</small>
            <strong>{summary ? summary.customers : '—'}</strong>
            <span>报价台账覆盖</span>
          </div>
          <div className="qw-stat">
            <small>待审价</small>
            <strong>0</strong>
            <span>正式报价 0 张（尚未生成正式记录）</span>
          </div>
        </div>
        <p className="compact-muted">
          {summary
            ? `报价日期 ${summary.dateRange || '—'} · 加工价合计 ${formatMoney(summary.feeTotal)} 元 · 已审核 ${summary.auditedLines} 行 / 共 ${summary.lines} 行 · 含工艺路线 ${summary.linesWithRoute} 行 · 含议价备注 ${summary.linesWithRemark} 行。`
            : '正在汇总报价台账口径…'}
          历史台账单头字段在每行重复；含税 / 不含税两态混标，无税率表，不做税额换算。
        </p>
      </header>

      <div className="compact-tabs qw-tabs" role="tablist" aria-label="报价办理分区">
        <button type="button" role="tab" aria-selected={tab === 'ledger'} onClick={() => onTabChange('ledger')}>
          ① 报价台账（选对象 / 看 {summary ? summary.orders : 0} 单）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'draft'} onClick={() => onTabChange('draft')}>
          ② 编制与审价（草稿 → 审价 → 发布）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'adoption'} onClick={() => onTabChange('adoption')}>
          ③ 客户采纳（采纳 / 转订单）
        </button>
      </div>

      {loading && orders.length === 0 ? (
        <section className="compact-surface" aria-live="polite">
          <p className="qw-state">正在读取报价台账…</p>
        </section>
      ) : null}

      {error ? (
        <section className="compact-surface qw-error" role="alert">
          <strong>报价台账读取失败</strong>
          <p>{error}</p>
          <button type="button" className="button" onClick={onReload}>重新读取</button>
        </section>
      ) : null}

      {tab === 'ledger' && !error ? (
        <div className="qw-ledger">
          <section className="compact-surface compact-stack qw-list" aria-label="报价单台账">
            <div className="compact-row qw-toolbar">
              <label className="qw-filter">
                状态
                <select
                  value={filters.status}
                  onChange={(e) => onFiltersChange({ status: e.target.value as QuotationStatusFilter })}
                  aria-label="按状态筛选"
                >
                  <option value="all">全部状态</option>
                  <option value="01">草稿（{statusCounts['01']}）</option>
                  <option value="03">已审核（{statusCounts['03']}）</option>
                  <option value="published">已发布（0）</option>
                </select>
              </label>
              <label className="qw-filter">
                客户
                <select
                  value={filters.customerCode}
                  onChange={(e) => onFiltersChange({ customerCode: e.target.value })}
                  aria-label="按客户筛选"
                >
                  <option value="">全部客户（{customers.length || summary?.customers || 0}）</option>
                  {customers.map((customer) => (
                    <option key={customer.code} value={customer.code}>
                      {customer.code} {customer.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="qw-filter qw-filter-keyword">
                关键字
                <input
                  value={filters.keyword}
                  onChange={(e) => onFiltersChange({ keyword: e.target.value })}
                  placeholder="报价单号 / 客户"
                  aria-label="按关键字筛选"
                />
              </label>
              <div className="qw-toolbar-actions">
                <button type="button" className="button" onClick={onExport} disabled={visibleOrders.length === 0}>
                  导出
                </button>
                <button type="button" className="button primary" onClick={onNewQuote}>
                  ＋ 新建报价
                </button>
              </div>
            </div>

            <div className="compact-head">
              <h3>报价单台账</h3>
              <span className="compact-count">
                共 {visibleOrders.length} 张{hasFilter ? ` · 全部 ${orders.length} 张` : ''}
                {hasFilter ? (
                  <button type="button" className="button qw-clear-filter" onClick={clearFilters}>清除筛选</button>
                ) : null}
              </span>
            </div>
            {/* 第十六轮：客户筛选来自承接（?customer=）时给一条来源提示，用户知道当前只看谁、可一键回全部 */}
            {filters.customerCode ? (
              <p className="qw-filter-note" role="note">
                当前按客户 {filters.customerCode} 筛选；切换「全部客户」或点右上「清除筛选」看全部台账。
              </p>
            ) : null}

            {visibleOrders.length === 0 ? (
              <div className="qw-empty">
                {publishedEmpty ? (
                  <p>已发布 0 张：正式报价单尚未生成，发布后才会出现在这里；可清除筛选查看历史台账。</p>
                ) : (
                  <p>
                    没有符合条件的报价单：当前筛选下 0 张{orders.length ? `（全部 ${orders.length} 张）` : ''}。
                    {hasFilter ? '可清空条件查看全部台账。' : '历史销售价台账为空：需先在老库销售价数据中登记报价明细。'}
                  </p>
                )}
                {hasFilter ? (
                  <button type="button" className="button" onClick={clearFilters}>清除筛选</button>
                ) : null}
              </div>
            ) : (
              <div className="qw-table-scroll">
                <table className="compact-dense qw-table">
                  <thead>
                    <tr>
                      <th>报价单号</th>
                      <th>客户</th>
                      <th>报价日期</th>
                      <th>明细行</th>
                      <th>加工价合计（元）</th>
                      <th>状态</th>
                      <th>工艺 / 备注</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleOrders.map((order) => (
                      <tr
                        key={order.orderNo}
                        data-selected={order.orderNo === selectedNo ? 'true' : undefined}
                        aria-selected={order.orderNo === selectedNo}
                        onClick={() => onSelectOrder(order.orderNo)}
                      >
                        <td>
                          <button
                            type="button"
                            className="qw-rowbtn"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectOrder(order.orderNo);
                            }}
                          >
                            {order.orderNo}
                          </button>
                        </td>
                        <td>
                          {order.customerCode} {order.customerName}
                        </td>
                        <td>{order.quotedOn || '—'}</td>
                        <td className="qw-num">{order.lineCount}</td>
                        <td className="qw-num">{formatMoney(order.feeTotal)}</td>
                        <td>
                          <span className={`qw-badge is-${order.statusRaw === '03' ? 'audited' : 'draft'}`}>
                            {quotationStatusText(order.statusRaw, order.statusLabel)}
                          </span>
                        </td>
                        <td>
                          {order.lineWithRoute} 行路线 / {order.lineWithRemark} 行备注
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="compact-muted">
              来源：报价台账当前记录；点选一行，右侧读取该单明细（含工艺路线与议价备注）。行金额（加工价）不能跨单加总：不同物料的计量单位不一致。
            </p>
          </section>

          <aside className="compact-surface compact-stack qw-detail" aria-label="所选报价单明细">
            {!selectedNo ? (
              <p className="qw-empty">先在左侧选一张报价单，这里显示明细行、工艺路线与议价备注。</p>
            ) : detailLoading && !detail ? (
              <p className="qw-state">正在读取报价单明细…</p>
            ) : !detail ? (
              <p className="qw-empty">未读到该报价单明细，可重新点选或刷新台账。</p>
            ) : (
              <>
                <div className="compact-head">
                  <div>
                    <small className="compact-muted">报价单明细</small>
                    <h3>{detail.orderNo}</h3>
                  </div>
                  <span className={`qw-badge is-${detail.statusRaw === '03' ? 'audited' : 'draft'}`}>
                    {quotationStatusText(detail.statusRaw)}
                  </span>
                </div>
                <dl className="qw-kv">
                  <div>
                    <dt>客户</dt>
                    <dd>
                      {activeOrder
                        ? `${activeOrder.customerCode} ${activeOrder.customerName}`
                        : detail.customerCode || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt>报价日期</dt>
                    <dd>{detail.quotedOn || '—'}</dd>
                  </div>
                  <div>
                    <dt>编制 / 审核</dt>
                    <dd>
                      {detail.maker || '—'} / {detail.auditor || '未审核'}
                    </dd>
                  </div>
                  <div>
                    <dt>加工价合计</dt>
                    <dd>{formatMoney(detail.feeTotal)} 元</dd>
                  </div>
                </dl>

                {/* 2026-12-21 第十三轮：承接入口——按本单客户去客户与需求池（?customer=，SAL-01 按客户筛需求行） */}
                {(activeOrder?.customerCode || detail.customerCode) && (
                  <p className="compact-row qw-handoff">
                    <span>上下游承接：<strong>{activeOrder?.customerCode || detail.customerCode}</strong></span>
                    <a
                      className="qw-eng-link"
                      href={`#/page/customer-demand?customer=${encodeURIComponent(activeOrder?.customerCode || detail.customerCode || '')}`}
                      title="去客户与需求池，按本单客户看未发需求"
                    >
                      去客户与需求池 →</a>
                  </p>
                )}

                <div className="compact-row qw-detail-tabs" role="group" aria-label="明细筛选">
                  <button
                    type="button"
                    aria-pressed={detailFilter === 'all'}
                    onClick={() => onDetailFilterChange('all')}
                  >
                    明细行（{detailLines.length}）
                  </button>
                  <button
                    type="button"
                    aria-pressed={detailFilter === 'route'}
                    onClick={() => onDetailFilterChange('route')}
                  >
                    查看工艺路线（本单 {routeCount}）
                  </button>
                  <button
                    type="button"
                    aria-pressed={detailFilter === 'remark'}
                    onClick={() => onDetailFilterChange('remark')}
                  >
                    议价备注（本单 {remarkCount}）
                  </button>
                </div>

                {filteredLines.length === 0 ? (
                  <p className="qw-empty">
                    {detailFilter === 'route'
                      ? '本单没有工艺路线记录；可切回「明细行」查看全部明细。'
                      : detailFilter === 'remark'
                        ? '本单没有议价备注；可切回「明细行」查看全部明细。'
                        : '本单没有明细行记录。'}
                  </p>
                ) : (
                  <div className="qw-table-scroll">
                    <table className="compact-dense qw-table qw-detail-table">
                      <thead>
                        <tr>
                          <th>行</th>
                          <th>物料 / 规格</th>
                          <th>加工价（元）</th>
                          <th>税标</th>
                          <th>工艺路线</th>
                          <th>议价备注</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLines.map((line, index) => (
                          <tr key={`${line.lineNo}-${index}`}>
                            <td>{line.lineNo || '—'}</td>
                            <td>
                              <strong>{line.materialCode || '—'}</strong>
                              {line.materialCode && <a className="qw-eng-link" href={`#/page/customer-engineering?docId=${encodeURIComponent(line.materialCode)}`} title="去客户工程确认协同按本物料核对">去工程确认 →</a>}
                              <small>{lineSpec(line) || '—'}</small>
                            </td>
                            <td className="qw-num">{formatMoney(line.fee)}</td>
                            <td>{taxFlagLabel(line.taxFlag)}</td>
                            <td>{line.route || '—'}</td>
                            <td>{line.remark || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <p className="compact-muted">
                  税标只按原值两态显示（不含税 / 含税），原库无税率表，不做税额换算；明细行金额不跨单加总。
                </p>
              </>
            )}
          </aside>
        </div>
      ) : null}

      {tab === 'draft' ? (
        <div className="qw-draft">
          <section className="compact-surface compact-stack qw-draft-form" aria-label="报价编制草稿">
            <div className="compact-head">
              <h3>新建报价草稿</h3>
              <span className="compact-count">草稿预览 · 尚未生成正式记录</span>
            </div>
            <ol className="qw-flow" aria-label="报价办理流程">
              <li className="is-current">草稿</li>
              <li>同稿固定</li>
              <li>独立审价（7 项门）</li>
              <li>发布</li>
              <li>客户采纳 / 转订单</li>
            </ol>
            <div className="compact-row">
              <label className="qw-filter">
                客户
                <select
                  value={draft.customerCode}
                  onChange={(e) => onDraftChange({ ...draft, customerCode: e.target.value })}
                  aria-label="选择报价客户"
                >
                  <option value="">请选择客户</option>
                  {customers.map((customer) => (
                    <option key={customer.code} value={customer.code}>
                      {customer.code} {customer.name}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" className="button" onClick={addDraftLine}>
                ＋ 添加明细
              </button>
            </div>

            {draft.lines.length === 0 ? (
              <div className="qw-empty">
                <p>
                  尚未添加明细行：点「添加明细」录入物料规格、数量、单价、税标、工艺路线与议价备注。
                  正式报价单、明细与版本记录尚未生成（0 张），本区只做编制预览，不会写入任何数据。
                </p>
              </div>
            ) : (
              <div className="qw-table-scroll">
                <table className="compact-dense qw-table qw-draft-table">
                  <thead>
                    <tr>
                      <th>序号</th>
                      <th>物料 / 规格</th>
                      <th>数量</th>
                      <th>单价（元）</th>
                      <th>费用（元）</th>
                      <th>税标</th>
                      <th>工艺路线</th>
                      <th>议价备注</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {draft.lines.map((line, index) => {
                      const amount = lineAmount(line);
                      return (
                        <tr key={line.id}>
                          <td>{index + 1}</td>
                          <td>
                            <input
                              className="qw-input"
                              value={line.sku}
                              onChange={(e) => updateDraftLine(line.id, { sku: e.target.value })}
                              placeholder="物料编码 / 规格"
                              aria-label={`第 ${index + 1} 行物料规格`}
                            />
                          </td>
                          <td>
                            <input
                              className="qw-input qw-input-num"
                              inputMode="decimal"
                              value={line.qty}
                              onChange={(e) => updateDraftLine(line.id, { qty: e.target.value })}
                              aria-label={`第 ${index + 1} 行数量`}
                            />
                          </td>
                          <td>
                            <input
                              className="qw-input qw-input-num"
                              inputMode="decimal"
                              value={line.unitPrice}
                              onChange={(e) => updateDraftLine(line.id, { unitPrice: e.target.value })}
                              aria-label={`第 ${index + 1} 行单价`}
                            />
                          </td>
                          <td className="qw-num">{amount === null ? '待填写' : formatMoney(amount)}</td>
                          <td>
                            <select
                              className="qw-input"
                              value={line.taxFlag}
                              onChange={(e) => updateDraftLine(line.id, { taxFlag: e.target.value })}
                              aria-label={`第 ${index + 1} 行税标`}
                            >
                              <option value="">请选择</option>
                              <option value="0">不含税</option>
                              <option value="1">含税</option>
                            </select>
                          </td>
                          <td>
                            <input
                              className="qw-input"
                              value={line.route}
                              onChange={(e) => updateDraftLine(line.id, { route: e.target.value })}
                              placeholder="如：挤压 → 时效 → 精切"
                              aria-label={`第 ${index + 1} 行工艺路线`}
                            />
                          </td>
                          <td>
                            <input
                              className="qw-input"
                              value={line.remark}
                              onChange={(e) => updateDraftLine(line.id, { remark: e.target.value })}
                              aria-label={`第 ${index + 1} 行议价备注`}
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="qw-linkbtn"
                              onClick={() => removeDraftLine(line.id)}
                            >
                              删除
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={8}>
                        未税合计
                        {draftCalc.missing ? `（${draftCalc.missing} 行待补数量或单价）` : ''}
                        {draftCalc.unTaxed ? `（${draftCalc.unTaxed} 行税标待选）` : ''}
                      </td>
                      <td>
                        <strong>{formatMoney(draftCalc.total)}</strong>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            <div className="compact-action-bar">
              <span className="compact-action-note">
                正式报价单、明细与版本记录尚未生成（0 张）：保存草稿、送审价、发布待正式报价生成后启用；保存草稿不等于发布，改价生成新版本。
              </span>
              <button type="button" className="button" disabled title="正式报价单尚未生成，暂不能保存草稿">
                保存草稿
              </button>
              <button type="button" className="button" disabled title="正式报价单尚未生成，暂不能送审价">
                送审价
              </button>
              <button type="button" className="button primary" disabled title="正式报价单尚未生成，暂不能发布">
                发布
              </button>
            </div>
          </section>

          <aside className="compact-surface compact-stack qw-review" aria-label="独立审价门">
            <div className="compact-head">
              <h3>独立审价 · 7 项门</h3>
              <span className="compact-count">待审价 0 张</span>
            </div>
            <p className="compact-muted">审价岗：未送审件；审价结论：—；时限：无真源不编（待业务确认）。</p>
            <ol className="qw-gates">
              {REVIEW_GATES.map((gate, index) => (
                <li key={gate}>
                  <span className="qw-gate-no">{index + 1}</span>
                  <span>{gate}</span>
                  <span className="qw-gate-state">待送审</span>
                </li>
              ))}
            </ol>
            <div className="qw-note">
              <strong>参考原稿（所选历史报价）</strong>
              {activeOrder ? (
                <p>
                  {activeOrder.orderNo} · {activeOrder.customerCode} {activeOrder.customerName} ·{' '}
                  {activeOrder.quotedOn} · {activeOrder.lineCount} 行 · 加工价 {formatMoney(activeOrder.feeTotal)} 元
                  （只读对照，不直接改写历史台账）。
                </p>
              ) : (
                <p>尚未在「报价台账」选对象；选中后这里显示参考原稿摘要。</p>
              )}
            </div>
            <p className="compact-muted">
              编制口径：保存草稿不等于发布；改价生成新版本，原批准不沿用；客户采纳按订单条款或服务金额分别登记；已接受部分改价走变更流程。
            </p>
          </aside>
        </div>
      ) : null}

      {tab === 'adoption' ? (
        <section className="compact-surface compact-stack" aria-label="客户采纳与转订单">
          <div className="compact-head">
            <h3>客户采纳与转订单</h3>
            <span className="compact-count">共 0 条</span>
          </div>
          <div className="compact-row qw-adoption-bar">
            <div className="qw-chips" role="group" aria-label="采纳状态筛选">
              {(
                [
                  ['all', '全部'],
                  ['pending', '待采纳'],
                  ['accepted', '已采纳'],
                  ['ordered', '已转订单'],
                ] as Array<[AdoptionFilter, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={adoptionFilter === key}
                  onClick={() => setAdoptionFilter(key)}
                >
                  {label}（0）
                </button>
              ))}
            </div>
            <button type="button" className="button" onClick={onReload}>
              刷新
            </button>
            <a className="qw-link" href="#/page/sales-orders">
              去订单与批次交付
            </a>
          </div>
          <div className="qw-table-scroll">
            <table className="compact-dense qw-table">
              <thead>
                <tr>
                  <th>报价单号</th>
                  <th>客户</th>
                  <th>发布版本</th>
                  <th>客户采纳</th>
                  <th>转订单号</th>
                  <th>采纳时间</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={6} className="qw-empty-cell">
                    {adoptionFilter === 'all'
                      ? '暂无客户采纳记录：需先发布正式报价（当前已发布 0 张）。发布后客户采纳与转订单结果会在这里读回。'
                      : '当前筛选下 0 条：正式报价尚未发布，客户采纳与转订单记录待正式报价生成后产生。'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="compact-muted">
            客户采纳与转订单是 SAL-03 订单与批次交付的输入：发布后产出报价单编号、发布版本与订单来源引用；采纳与转订单表尚未生成（另立卡）。
          </p>
        </section>
      ) : null}

      {drawerOpen ? (
        <aside className="compact-drawer qw-drawer" aria-label="口径与来源">
          <header>
            <strong>口径与来源</strong>
            <button type="button" className="button" onClick={() => setDrawerOpen(false)}>
              关闭
            </button>
          </header>
          <div className="compact-stack">
            <section>
              <h4>报价台账（实时读取）</h4>
              <p>
                共 {summary?.orders ?? 0} 张报价单 / {summary?.lines ?? 0} 行明细 / {summary?.customers ?? 0} 家客户；
                加工价合计 {formatMoney(summary?.feeTotal)} 元；报价日期 {summary?.dateRange || '—'}。
              </p>
              <p>
                已审核 {summary?.auditedLines ?? 0} 行；含工艺路线 {summary?.linesWithRoute ?? 0} 行；含议价备注{' '}
                {summary?.linesWithRemark ?? 0} 行。
              </p>
            </section>
            <section>
              <h4>价主数据</h4>
              {priceSummary ? (
                <p>
                  产品价 {priceSummary.productPrice.toLocaleString('zh-CN')} 条 / 审核通过价{' '}
                  {priceSummary.approvedPrice.toLocaleString('zh-CN')} 条 / 销售价{' '}
                  {priceSummary.salePrice.toLocaleString('zh-CN')} 条。
                </p>
              ) : (
                <p>价主数据口径读取中或暂不可用。</p>
              )}
            </section>
            <section>
              <h4>税标与加工价</h4>
              {taxSummary ? (
                <ul className="qw-drawer-list">
                  {taxSummary.items.map((item) => (
                    <li key={item.taxFlag}>
                      {item.taxLabel || taxFlagLabel(item.taxFlag)}：{item.lineCount} 行 · 加工价合计{' '}
                      {formatMoney(item.feeTotal)} 元 · 均值 {formatMoney(item.feeAvg)} 元
                    </li>
                  ))}
                </ul>
              ) : (
                <p>税标分组读取中或暂不可用。</p>
              )}
              <p>原库只有含税 / 不含税两态，没有税率表：不做税额换算；不同物料计量单位不一致，行金额不跨单加总。</p>
            </section>
            <section>
              <h4>流程边界</h4>
              <p>
                历史销售价台账为只读对照；正式报价单、报价明细与版本记录尚未生成（0 张）。
                草稿 → 同稿固定 → 独立审价（7 项门）→ 发布 → 客户采纳 / 转订单，待正式报价生成后在同一页面办理；时限无真源不编。
              </p>
            </section>
          </div>
        </aside>
      ) : null}
      <AiPageBlock ws="quotationReview" group="customer-demand" role="报价编制岗" summary="先让 AI 核报价编制与审价"/>
    </div>
  );
}

export default QuotationWorkspaceView;
