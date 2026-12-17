// 履约风险与岗位交接（N07 / SAL-06）纯展示视图。
// 数据全部由容器从真实端点读取后传入；本组件不发请求、不落库、不编默认值。
import React from 'react';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import Pager from '../../../components/visualShared/Pager';
import type { HandoffItem, HandoffListResponse, RiskMetric, RiskOverviewResponse } from './salesHandoffApi';

export type SalesHandoffTab = 'risk' | 'handoff' | 'relations';
export type HandoffStatusFilter = 'all' | 'PENDING' | 'ACCEPTED' | 'DONE';

export interface SalesHandoffViewProps {
  tab: SalesHandoffTab;
  onTabChange: (tab: SalesHandoffTab) => void;
  risk: RiskOverviewResponse | null;
  handoffs: HandoffListResponse | null;
  loading: boolean;
  error: string | null;
  onReload: () => void;
  page: number;
  onPageChange: (page: number) => void;
  statusFilter: HandoffStatusFilter;
  onStatusFilterChange: (filter: HandoffStatusFilter) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  drawerOpen: boolean;
  onDrawerOpenChange: (open: boolean) => void;
  relationOrderId: string | null;
  onRelationOrderChange: (id: string) => void;
  onExport: () => void;
}

export const SAL_HANDOFF_PAGE_SIZE = 50;

export const HANDOFF_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '跟进履约风险', hint: '指标与订单清单', state: 'current', route: '/page/sales-handoff' },
  { no: 2, label: '交接发起', hint: '跟单发起交接', state: 'todo' },
  { no: 3, label: '承接', hint: '责任岗接收或退回', state: 'todo' },
  { no: 4, label: '完成', hint: '完成凭据与关闭', state: 'todo' },
];

export const RELATION_STAGES = [
  { key: 'customer-engineering', label: '客户工程确认', owner: '工程岗' },
  { key: 'engineering-pack', label: '工程包 / BOM', owner: '工程岗' },
  { key: 'quality-hold', label: '质量隔离', owner: '质量岗' },
  { key: 'planning', label: '计划排程', owner: '计划岗' },
  { key: 'shipping', label: '发运', owner: '仓储岗' },
  { key: 'settlement', label: '结算', owner: '财务岗' },
] as const;

export function handoffStatusText(status: string): string {
  switch (status) {
    case 'PENDING':
      return '待接收';
    case 'HANDED_OFF':
      return '已发起（待接收）';
    case 'ACCEPTED':
      return '已接收';
    case 'DONE':
      return '已完成';
    default:
      return status || '未知状态';
  }
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function formatMetric(id: string, metric: RiskMetric | undefined): { value: string; unit: string } {
  if (!metric) return { value: '—', unit: '' };
  if (id === 'UNDELIVERED') return { value: formatNumber(metric.value), unit: 'kg' };
  if (id === 'RETURN-RATE') return { value: `${formatNumber(metric.value)}%`, unit: '' };
  return { value: formatNumber(metric.value), unit: '' };
}

export function findMetric(risk: RiskOverviewResponse | null, id: string): RiskMetric | undefined {
  return risk?.items.find((m) => m.id === id);
}

export function filterHandoffItems(items: HandoffItem[], filter: HandoffStatusFilter): HandoffItem[] {
  if (filter === 'all') return items;
  return items.filter((it) => it.status === filter);
}

export function countByStatus(items: HandoffItem[]): Record<HandoffStatusFilter, number> {
  return {
    all: items.length,
    PENDING: items.filter((it) => it.status === 'PENDING' || it.status === 'HANDED_OFF').length,
    ACCEPTED: items.filter((it) => it.status === 'ACCEPTED').length,
    DONE: items.filter((it) => it.status === 'DONE').length,
  };
}

export const STATUS_FILTER_LABEL: Record<HandoffStatusFilter, string> = {
  all: '全部',
  PENDING: '待接收',
  ACCEPTED: '已接收',
  DONE: '已完成',
};

const CSV_HEADER = ['订单号', '客户', '原制单人（参考）', '原单金额（元）', '单据日期', '交接状态'];

export function handoffsCsv(items: HandoffItem[]): string {
  const escape = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const rows = items.map((it) =>
    [it.id, it.customerName, it.owner, it.amount.toFixed(2), it.createdAt, handoffStatusText(it.status)].map(escape).join(','),
  );
  return [CSV_HEADER.join(','), ...rows].join('\n');
}

function selectedOf(handoffs: HandoffListResponse | null, id: string | null): HandoffItem | null {
  if (!handoffs) return null;
  return handoffs.items.find((it) => it.id === id) ?? handoffs.items[0] ?? null;
}

export default function SalesHandoffWorkspaceView(props: SalesHandoffViewProps) {
  const {
    tab,
    onTabChange,
    risk,
    handoffs,
    loading,
    error,
    onReload,
    page,
    onPageChange,
    statusFilter,
    onStatusFilterChange,
    selectedId,
    onSelect,
    drawerOpen,
    onDrawerOpenChange,
    relationOrderId,
    onRelationOrderChange,
    onExport,
  } = props;

  const items = handoffs?.items ?? [];
  const filtered = filterHandoffItems(items, statusFilter);
  const counts = countByStatus(items);
  const selected = selectedOf(handoffs, selectedId);
  const relationOrder = items.find((it) => it.id === relationOrderId) ?? selected;
  const total = handoffs?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / SAL_HANDOFF_PAGE_SIZE));
  const metric = (id: string) => findMetric(risk, id);
  const undelivered = formatMetric('UNDELIVERED', metric('UNDELIVERED'));
  const returnRate = formatMetric('RETURN-RATE', metric('RETURN-RATE'));
  const orderCount = formatMetric('ORDER-COUNT', metric('ORDER-COUNT'));

  return (
    <div className="shp-page compact-stack">
      <NodeStepper
        steps={HANDOFF_NODE_STEPS}
        goal="跟进履约风险 → 交接发起 → 承接 → 完成"
        currentHint="本页办理履约风险核对与岗位交接：先看三项风险指标与交接单清单，再核对责任关系"
      />

      <header className="compact-surface compact-stack shp-head">
        <div className="compact-head">
          <div className="shp-title">
            <p className="shp-kicker">客户与需求 · SAL-06 · N07</p>
            <h1>履约风险与岗位交接</h1>
          </div>
          <div className="compact-row shp-head-actions">
            <a className="shp-link" href="#/page/sales-orders">
              订单与批次交付
            </a>
            <a className="shp-link" href="#/page/customer-engineering">
              客户工程确认
            </a>
            <a className="shp-link" href="#/page/collaboration">
              跨岗协同
            </a>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(true)}>
              口径与来源
            </button>
          </div>
        </div>
        <div className="shp-stats">
          <div className="shp-stat">
            <small>订单</small>
            <strong>{orderCount.value || '—'}</strong>
            <span>订单明细去重计数</span>
          </div>
          <div className="shp-stat">
            <small>未交付</small>
            <strong>{undelivered.value}</strong>
            <span>{undelivered.unit ? `${undelivered.unit} · 订货减实发` : '订货减实发'}</span>
          </div>
          <div className="shp-stat">
            <small>退货占比</small>
            <strong>{returnRate.value || '—'}</strong>
            <span>退货发货单 / 全部发货单</span>
          </div>
          <div className="shp-stat">
            <small>交接待办</small>
            <strong>{handoffs ? formatNumber(total) : '—'}</strong>
            <span>交接单 · 已读 {items.length} 条 {loading ? '读取中' : `待接收 ${counts.PENDING}`}</span>
          </div>
        </div>
        <p className="compact-muted">
          {risk
            ? '三项指标来自客户订单明细与销售发货单的实时聚合；交接单来自历史订单头（原制单人只作参考，不等于承接责任岗）。'
            : '正在读取履约风险指标…'}
          交接流转记录当前 0 条：发起、接收、退回与完成待服务端落库后在本页办理。
        </p>
      </header>

      <div className="compact-tabs shp-tabs" role="tablist" aria-label="履约交接分区">
        <button type="button" role="tab" aria-selected={tab === 'risk'} onClick={() => onTabChange('risk')}>
          ① 履约风险（指标 + 订单清单）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'handoff'} onClick={() => onTabChange('handoff')}>
          ② 岗位交接（接收 / 完成）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'relations'} onClick={() => onTabChange('relations')}>
          ③ 责任关系（六环节状态）
        </button>
      </div>

      {error ? (
        <section className="compact-surface shp-error" role="alert">
          <strong>履约数据读取失败</strong>
          <p>{error}</p>
          <button type="button" className="button" onClick={onReload}>
            重新读取
          </button>
        </section>
      ) : null}

      {tab === 'risk' ? (
        <div className="shp-risk-layout">
          <section className="compact-surface compact-stack" aria-label="履约风险指标">
            <div className="compact-head">
              <h3>履约风险指标</h3>
              <span className="compact-count">{risk ? `共 ${risk.total} 项` : '—'}</span>
            </div>
            <div className="shp-metrics">
              {[
                ['UNDELIVERED', '未交付量', undelivered.value, undelivered.unit, '订货量 − 实发量，按同单位聚合'],
                ['RETURN-RATE', '退货单占比', returnRate.value, '', '退货标识发货单 ÷ 全部发货单'],
                ['ORDER-COUNT', '订单数', orderCount.value, '', '订单明细去重订单号'],
              ].map(([id, label, value, unit, note]) => (
                <div className="shp-metric" key={id}>
                  <small>{label}</small>
                  <strong>
                    {value}
                    {unit ? <em> {unit}</em> : null}
                  </strong>
                  <span>{note}</span>
                </div>
              ))}
            </div>
            <p className="compact-muted">
              指标为全量聚合口径，不按客户或日期拆分；本页不计算金额敞口合计，也不把未交付量当作损失金额。各指标只读，刷新不改变业务状态。
            </p>
            <div className="compact-row shp-jump-row">
              <button type="button" className="button" onClick={() => onTabChange('handoff')}>
                去岗位交接（{items.length} 单已读）
              </button>
              <button type="button" className="button" onClick={() => onTabChange('relations')}>
                查看责任关系
              </button>
              <button type="button" className="button" onClick={onReload} disabled={loading}>
                {loading ? '读取中…' : '刷新指标与清单'}
              </button>
            </div>
          </section>

          <section className="compact-surface compact-stack" aria-label="订单与交接清单">
            <div className="compact-head">
              <h3>订单清单与交接状态</h3>
              <span className="compact-count">
                本页 {items.length} 单 · 全量 {handoffs ? formatNumber(total) : '—'} 单
              </span>
            </div>
            <div className="compact-row shp-filters">
              <span className="shp-filter-label">交接状态</span>
              {(Object.keys(STATUS_FILTER_LABEL) as HandoffStatusFilter[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`shp-chip${statusFilter === key ? ' is-active' : ''}`}
                  aria-pressed={statusFilter === key}
                  onClick={() => onStatusFilterChange(key)}
                >
                  {STATUS_FILTER_LABEL[key]}（{counts[key]}）
                </button>
              ))}
              <span className="shp-spacer" />
              <button type="button" className="button" onClick={onExport} disabled={filtered.length === 0}>
                导出本页
              </button>
              <button type="button" className="button" onClick={onReload} disabled={loading}>
                刷新
              </button>
            </div>
            {loading && items.length === 0 ? (
              <p className="shp-state">正在读取交接单清单…</p>
            ) : filtered.length === 0 ? (
              <div className="shp-empty">
                <p>
                  {items.length === 0
                    ? '尚未读到交接单：请确认订单来源已有数据，或点「刷新」重新读取。'
                    : `当前筛选「${STATUS_FILTER_LABEL[statusFilter]}」在本页 0 条；可切回「全部」查看本页 ${items.length} 单。`}
                </p>
                {statusFilter !== 'all' ? (
                  <button type="button" className="button" onClick={() => onStatusFilterChange('all')}>
                    清除筛选
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="shp-table-scroll" role="region" aria-label="订单与交接清单" tabIndex={0}>
                <table className="compact-dense" data-no-pager>
                  <thead>
                    <tr>
                      <th>订单号</th>
                      <th>客户</th>
                      <th>原制单人（参考）</th>
                      <th>原单金额（元）</th>
                      <th>单据日期</th>
                      <th>交接状态</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((it) => (
                      <tr
                        key={it.id}
                        data-selected={selected?.id === it.id ? 'true' : undefined}
                        className={selected?.id === it.id ? 'is-selected' : undefined}
                        onClick={() => onSelect(it.id)}
                      >
                        <th scope="row">{it.id}</th>
                        <td>{it.customerName || '—'}</td>
                        <td>{it.owner || '—'}</td>
                        <td className="shp-num">{it.amount.toFixed(2)}</td>
                        <td>{it.createdAt ? it.createdAt.slice(0, 10) : '—'}</td>
                        <td>
                          <span className={`shp-badge is-${it.status.toLowerCase()}`}>{handoffStatusText(it.status)}</span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelect(it.id);
                              onRelationOrderChange(it.id);
                              onTabChange('relations');
                            }}
                          >
                            查看责任
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="compact-muted">
              状态筛选作用于当前页 {items.length} 单；全量 {handoffs ? formatNumber(total) : '—'} 单按每页 {SAL_HANDOFF_PAGE_SIZE} 单分页读取。承诺批次、已发与未交分量在订单与发运工作区核对，本页先按交接单与风险指标读。
            </p>
            {handoffs && total > SAL_HANDOFF_PAGE_SIZE ? (
              <Pager page={page} pages={pages} onChange={onPageChange} total={total} unit="单" size={SAL_HANDOFF_PAGE_SIZE} label="交接单分页" />
            ) : null}
          </section>
        </div>
      ) : null}

      {tab === 'handoff' ? (
        <div className="shp-handoff-layout">
          <section className="compact-surface compact-stack" aria-label="交接单列表">
            <div className="compact-head">
              <h3>交接单列表</h3>
              <span className="compact-count">
                本页 {filtered.length} / {items.length} 单
              </span>
            </div>
            <div className="compact-row shp-filters">
              <span className="shp-filter-label">筛选</span>
              {(Object.keys(STATUS_FILTER_LABEL) as HandoffStatusFilter[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`shp-chip${statusFilter === key ? ' is-active' : ''}`}
                  aria-pressed={statusFilter === key}
                  onClick={() => onStatusFilterChange(key)}
                >
                  {STATUS_FILTER_LABEL[key]}（{counts[key]}）
                </button>
              ))}
            </div>
            {filtered.length === 0 ? (
              <div className="shp-empty">
                <p>当前筛选下 0 条：本页 {items.length} 单中没有该状态的交接单。</p>
                {statusFilter !== 'all' ? (
                  <button type="button" className="button" onClick={() => onStatusFilterChange('all')}>
                    清除筛选
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="shp-table-scroll" role="region" aria-label="交接单列表" tabIndex={0}>
                <table className="compact-dense" data-no-pager>
                  <thead>
                    <tr>
                      <th>交接单</th>
                      <th>客户</th>
                      <th>发起岗</th>
                      <th>接收岗</th>
                      <th>单据日期</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((it) => (
                      <tr
                        key={it.id}
                        data-selected={selected?.id === it.id ? 'true' : undefined}
                        className={selected?.id === it.id ? 'is-selected' : undefined}
                        onClick={() => onSelect(it.id)}
                      >
                        <th scope="row">{it.id}</th>
                        <td>{it.customerName || '—'}</td>
                        <td>{it.owner || '—'}</td>
                        <td>待指派</td>
                        <td>{it.createdAt ? it.createdAt.slice(0, 10) : '—'}</td>
                        <td>
                          <span className={`shp-badge is-${it.status.toLowerCase()}`}>{handoffStatusText(it.status)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="compact-muted">
              点选一单，在右侧查看该交接单的字段与办理边界。发起岗字段取原制单人（参考）；接收岗按业务定岗规则或指派产生，未定前显式「待指派」。
            </p>
          </section>

          <aside className="compact-surface compact-stack shp-handle" aria-label="交接办理">
            <div className="compact-head">
              <h3>交接办理</h3>
              <span className="compact-count">{selected ? `交接单 ${selected.id}` : '未选交接单'}</span>
            </div>
            {selected ? (
              <>
                <dl className="shp-fields">
                  <div>
                    <dt>订单 / 客户</dt>
                    <dd>
                      {selected.id} · {selected.customerName || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt>发起岗</dt>
                    <dd>{selected.owner || '—'}（原制单人，参考）</dd>
                  </div>
                  <div>
                    <dt>接收岗</dt>
                    <dd>待指派（定岗规则待业务确认）</dd>
                  </div>
                  <div>
                    <dt>交接内容</dt>
                    <dd>未交量、最近交期、风险说明</dd>
                  </div>
                  <div>
                    <dt>完成凭据</dt>
                    <dd>—（待流转记录落库后登记）</dd>
                  </div>
                  <div>
                    <dt>交接时限</dt>
                    <dd>无真源，留空待业务确认</dd>
                  </div>
                </dl>
                <div className="shp-flow" aria-label="交接状态机">
                  <span>发起</span>
                  <i aria-hidden="true">›</i>
                  <span className="is-current">待接收</span>
                  <i aria-hidden="true">›</i>
                  <span>已接收</span>
                  <i aria-hidden="true">›</i>
                  <span>已完成</span>
                  <i aria-hidden="true">↩</i>
                  <span>退回发起岗补正</span>
                </div>
                <div className="shp-actions">
                  <button type="button" className="button" disabled title="交接流转记录尚未落库，暂不能发起退回">
                    退回
                  </button>
                  <button type="button" className="button" disabled title="交接流转记录尚未落库，暂不能登记接收">
                    接收
                  </button>
                  <button type="button" className="button primary" disabled title="交接流转记录尚未落库，暂不能完成交接">
                    完成交接
                  </button>
                </div>
                <p className="shp-note">
                  交接流转记录当前 0 条：接收、退回与完成需要服务端校验、回执与落库，暂不能在本页办理；办理后状态与凭据会回到本页读回。
                </p>
                <div className="compact-row shp-jump-row">
                  <button type="button" className="button" onClick={() => onRelationOrderChange(selected.id)}>
                    设为责任关系订单
                  </button>
                  <button type="button" className="button" onClick={() => onTabChange('relations')}>
                    去责任关系
                  </button>
                </div>
              </>
            ) : (
              <div className="shp-empty">
                <p>先在左侧选一张交接单，这里显示字段与办理边界。</p>
              </div>
            )}
          </aside>
        </div>
      ) : null}

      {tab === 'relations' ? (
        <section className="compact-surface compact-stack" aria-label="责任关系">
          <div className="compact-head">
            <h3>责任关系 · 六环节状态</h3>
            <div className="compact-row shp-rel-controls">
              <label className="shp-select-label">
                订单
                <select
                  className="shp-select"
                  value={relationOrder?.id ?? ''}
                  onChange={(e) => onRelationOrderChange(e.target.value)}
                >
                  {items.length === 0 ? <option value="">本页无可选订单</option> : null}
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.id} · {it.customerName || '—'}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" className="button" onClick={onReload} disabled={loading}>
                刷新
              </button>
            </div>
          </div>
          <p className="compact-muted">
            {relationOrder
              ? `当前订单 ${relationOrder.id} · ${relationOrder.customerName || '—'} · 交接状态「${handoffStatusText(relationOrder.status)}」。`
              : '尚未选中订单。'}
            箭头说明接力关系，不表示已经批准或依次执行完成。
          </p>
          <div className="shp-table-scroll" role="region" aria-label="六环节状态" tabIndex={0}>
            <table className="compact-dense shp-rel-table" data-no-pager>
              <thead>
                <tr>
                  <th>环节</th>
                  <th>状态</th>
                  <th>责任岗</th>
                  <th>时间</th>
                  <th>凭据</th>
                </tr>
              </thead>
              <tbody>
                {RELATION_STAGES.map((stage) => (
                  <tr key={stage.key}>
                    <th scope="row">{stage.label}</th>
                    <td>
                      <span className="shp-badge is-unknown">待接来源</span>
                    </td>
                    <td>{stage.owner}</td>
                    <td>—</td>
                    <td>—</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="shp-note">
            六环节状态分别来自客户工程确认、工程包 / BOM、质量隔离、计划排程、发运与结算各域的原来源；本卡只接交接单与风险指标两端点，各域按订单聚合的来源未接，状态显式标「待接来源」，不以示意状态冒充。
          </p>
          <div className="compact-row shp-jump-row">
            <a className="shp-link" href="#/page/customer-engineering">
              客户工程确认
            </a>
            <a className="shp-link" href="#/page/sales-orders">
              订单与批次交付
            </a>
            <a className="shp-link" href="#/page/shipping">
              发货通知与实际出库
            </a>
            <a className="shp-link" href="#/page/collaboration">
              跨岗协同
            </a>
          </div>
        </section>
      ) : null}

      {drawerOpen ? (
        <aside className="compact-drawer shp-drawer" aria-label="口径与来源">
          <header>
            <strong>口径与来源</strong>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(false)}>
              关闭
            </button>
          </header>
          <div className="compact-stack">
            <section>
              <h4>履约风险指标</h4>
              <ul className="shp-list">
                <li>未交付量：{undelivered.value} {undelivered.unit}（订货量 − 实发量，全量聚合）</li>
                <li>退货单占比：{returnRate.value || '—'}（退货标识发货单 ÷ 全部发货单）</li>
                <li>订单数：{orderCount.value || '—'}（订单明细去重订单号）</li>
              </ul>
              <p className="compact-muted">来源：客户订单明细与销售发货单；指标只读，不计算金额敞口合计。</p>
            </section>
            <section>
              <h4>交接单口径</h4>
              <ul className="shp-list">
                <li>全量 {handoffs ? formatNumber(total) : '—'} 单；每页 {SAL_HANDOFF_PAGE_SIZE} 单，本页 {items.length} 单。</li>
                <li>发起岗字段取原制单人（参考），不等于当前承接责任岗；接收岗未定前显示「待指派」。</li>
                <li>交接状态：待接收 PENDING / 已接收 ACCEPTED / 已完成 DONE；流转记录当前 0 条。</li>
                <li>交接时限无真源，留空待业务确认。</li>
              </ul>
            </section>
            <section>
              <h4>原件与历史（当前所选交接单）</h4>
              {selected ? (
                <dl className="shp-field-list">
                  <div>
                    <dt>订单号</dt>
                    <dd>{selected.id}</dd>
                  </div>
                  <div>
                    <dt>客户</dt>
                    <dd>{selected.customerName || '—'}</dd>
                  </div>
                  <div>
                    <dt>原制单人（参考）</dt>
                    <dd>{selected.owner || '—'}</dd>
                  </div>
                  <div>
                    <dt>原单金额（元）</dt>
                    <dd>{selected.amount.toFixed(2)}</dd>
                  </div>
                  <div>
                    <dt>单据日期</dt>
                    <dd>{selected.createdAt || '—'}</dd>
                  </div>
                  <div>
                    <dt>交接状态</dt>
                    <dd>{handoffStatusText(selected.status)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="compact-muted">尚未选交接单。</p>
              )}
              <p className="compact-muted">
                历史事件：暂无交接流转历史（发起、接收、退回、完成记录 0 条；待服务端状态机落库后读回）。
              </p>
            </section>
            <section>
              <h4>流程边界</h4>
              <p className="compact-muted">
                本页读履约风险与交接单；接收、退回、完成与完成凭据由交接责任岗在服务端校验后办理，办理结果回本页读回。客户工程确认、质量、计划、发运与结算分别在各自工作区办理，本页只读对照。
              </p>
            </section>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
