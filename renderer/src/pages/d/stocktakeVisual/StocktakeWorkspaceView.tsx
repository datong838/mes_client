import React from 'react';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import Pager from '../../../components/visualShared/Pager';
import type {
  OpeningStocktakeResponse,
  OpeningStocktakeSummary,
  StocktakeDetail,
  StocktakeListResponse,
  StocktakeStatusFilter,
  StocktakeVarianceListResponse,
} from './stocktakeApi';

export type StocktakeTab = 'ledger' | 'count' | 'variance';

export const STOCKTAKE_PAGE_SIZE = 20;
export const STOCKTAKE_VARIANCE_PAGE_SIZE = 20;
export const OPENING_PAGE_SIZE = 20;

export const STOCKTAKE_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '盘点单', hint: '筹备 / 开盘', state: 'current', route: '/page/stocktake' },
  { no: 2, label: '初盘与复盘', hint: '登记 / 发现 / 追加', state: 'todo' },
  { no: 3, label: '差异过账', hint: '复核 / 批准 / 过账', state: 'todo' },
];

export const STOCKTAKE_ROLES = [
  '盘点筹备岗',
  '有权开盘岗',
  '测量员 / 代录岗',
  '独立审核岗',
  '过账岗',
  '质量与财务',
] as const;

export const STOCKTAKE_STATUS_FILTERS: Array<{ key: StocktakeStatusFilter; label: string }> = [
  { key: 'all', label: '全部状态' },
  { key: 'draft', label: '草稿' },
  { key: 'open', label: '已开盘' },
  { key: 'counting', label: '初盘中' },
  { key: 'recount', label: '待复盘' },
  { key: 'reviewed', label: '已复核' },
  { key: 'posted', label: '已过账' },
];

export interface StocktakeActionDef {
  key: string;
  name: string;
  hint: string;
  desc: string;
}

export const STOCKTAKE_ACTIONS: StocktakeActionDef[] = [
  { key: 'create', name: '筹备草稿', hint: '保存范围 · 不开盘', desc: '只保存有身份的范围草稿，不开盘不调账。' },
  { key: 'revise', name: '修订范围', hint: '完整修订 · 保原版本', desc: '完整修订替代范围并保留原版本，不碰库存。' },
  { key: 'open', name: '开盘固定截点', hint: '固定截点 · 不调库存', desc: '固定真实截点与完整基线，不接客户端新截点，不调库存。' },
  { key: 'observe', name: '登记初盘', hint: '实际测量 · 追加原观察', desc: '逐行测量数、单位、员工、时点、原证追加不可变观察；空白不当 0。' },
  { key: 'discover', name: '登记新发现', hint: '保真实发现 · 不自动盘盈', desc: '新发现须完整 absence 与归组认可，不把新分组账面 0 当盘盈。' },
  { key: 'recount', name: '追加复盘', hint: '引用前序 · 不覆盖初盘', desc: '复盘引用原前序观察并追加记录，不覆盖初盘与既有事实。' },
  { key: 'approve', name: '独立批准', hint: '独立复核 · 不调库存', desc: '独立审核岗批准每行唯一最终观察；复核后新增观察需重批。' },
  { key: 'post', name: '整批差额过账', hint: '重核原批准 · 整批调整', desc: '同截点 / 复核 / 观察整批重核后过账；只有过账才改库存，零差不造分录。' },
];

export interface StocktakeRouteStep {
  no: number;
  label: string;
  full: string;
  owner: string;
  before: string;
  boundary: string;
}

export const STOCKTAKE_ROUTE_STEPS: StocktakeRouteStep[] = [
  {
    no: 1,
    label: '筹备',
    full: '准备完整范围',
    owner: '盘点筹备岗',
    before: '仓库 / 库位、计划时刻、真实团队与 count 政策；保存有身份草稿。',
    boundary: '范围修订完整替代；不碰库存。',
  },
  {
    no: 2,
    label: '开盘固定截点',
    full: '开盘固定基线',
    owner: '有权开盘岗',
    before: '采用原草稿版 / 摘要与完整 baseline 捕获，不接客户端新 cut-off。',
    boundary: '真实盘点单 / 修订 / 截点及完整维度范围固定，未调账。',
  },
  {
    no: 3,
    label: '初盘',
    full: '实盘、发现与复盘',
    owner: '实际测量员工 / 代录岗分开',
    before: '逐行测量数 / 单位 / 员工 / 时点 / 原证与测量上下文；复盘指原 previous。',
    boundary: '追加不可变观察；未决可留证，空白不当 0，发现不等盘盈。',
  },
  {
    no: 4,
    label: '新发现 / 复盘',
    full: '折回三基准',
    owner: '查看解释，无新增写命令',
    before: 'C0 = Cm − M0m；D = C0 − B0；今天拟 after = current + D。',
    boundary: '真实移动去重，预约不是移动；未知测量基准不能比较。',
  },
  {
    no: 5,
    label: '独立批准',
    full: '独立批准整份选择',
    owner: '有权独立审核岗',
    before: '必要每行恰一最终母观察 / 完整子集；原证和规则适用。',
    boundary: 'review 不调库存；后来新观察不能套旧 review。',
  },
  {
    no: 6,
    label: '整批过账',
    full: '当前重核再整批过账',
    owner: '有权过账岗',
    before: '同截点 / 复核 / 观察，当前 targets / hold / 质量 / 期间与全部移动重核。',
    boundary: '实际差额才调整；no_change 不造库存分录；估值 / 质量另办。',
  },
];

export const STOCKTAKE_RULES: Array<{ title: string; body: string }> = [
  { title: '空白不当 0', body: '空白是未观察，不按 0 计入账面或实盘，也不当盘盈。' },
  { title: '发现须完整认可', body: '新发现须完整 absence 与合法归组认可，不自动盘盈。' },
  { title: '复核后新增需重批', body: '独立批准后新增观察影响旧 review，须重新批准。' },
  { title: '过账才改库存', body: '计数与复核不替实际库存调整；零差不造库存分录；质量与财务另办。' },
];

export const STOCKTAKE_HANDOFF: Array<{ role: string; duty: string }> = [
  { role: '实盘 / 复盘员', duty: '分别签真实测量员工、时点、原件及基准；代录不冒实测人。' },
  { role: '独立审核岗', duty: '核必要每行唯一最终观察和完整原集合；新增观测影响旧 review 需重批。' },
  { role: '过账岗', duty: '当前 targets / hold / 期间 / 质量 / 完整移动再核；计数和 review 不替实际库存调整。' },
  { role: '质量与财务', duty: '盘点数量不完成质量放行 / 会计估值；实际差额与后续各自产生真实事实。' },
];

export interface StocktakeViewProps {
  tab: StocktakeTab;
  onTabChange: (tab: StocktakeTab) => void;
  loading: boolean;
  error: string | null;
  onReload: () => void;
  stocktakeTotal: number | null;
  pendingRecount: number | null;
  varianceTotal: number | null;
  openingSummary: OpeningStocktakeSummary | null;
  openingTotal: number | null;
  stocktakes: StocktakeListResponse | null;
  statusFilter: StocktakeStatusFilter;
  onStatusFilterChange: (filter: StocktakeStatusFilter) => void;
  ledgerPage: number;
  onLedgerPageChange: (page: number) => void;
  selectedNo: string | null;
  onSelectStocktake: (stocktakeNo: string) => void;
  detail: StocktakeDetail | null;
  detailLoading: boolean;
  variance: StocktakeVarianceListResponse | null;
  variancePage: number;
  onVariancePageChange: (page: number) => void;
  opening: OpeningStocktakeResponse | null;
  openingPage: number;
  onOpeningPageChange: (page: number) => void;
  openingWarehouse: string;
  onOpeningWarehouseChange: (warehouse: string) => void;
  openingKeyword: string;
  onOpeningKeywordChange: (keyword: string) => void;
  openingLoading: boolean;
  drawerOpen: boolean;
  onDrawerOpenChange: (open: boolean) => void;
}

const STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  open: '已开盘',
  opened: '已开盘',
  counting: '初盘中',
  counted: '待复盘',
  recount: '待复盘',
  reviewed: '已复核',
  approved: '已复核',
  posted: '已过账',
};

export function stocktakeStatusText(raw: string): string {
  return STATUS_TEXT[String(raw || '').toLowerCase()] ?? (raw || '—');
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US');
}

export function formatQty(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function openingBatchMissing(note: string | undefined): string {
  const m = String(note ?? '').match(/批号为空或为\s*"?0"?\s*的行共\s*(\d+)\s*条/);
  return m ? m[1] : '—';
}

export function warehouseName(name: string | null | undefined): string {
  const v = String(name ?? '').trim();
  return v || '库位缺失';
}

function stocktakePages(total: number): number {
  return Math.max(1, Math.ceil(total / STOCKTAKE_PAGE_SIZE));
}

function variancePages(total: number): number {
  return Math.max(1, Math.ceil(total / STOCKTAKE_VARIANCE_PAGE_SIZE));
}

function openingPages(total: number): number {
  return Math.max(1, Math.ceil(total / OPENING_PAGE_SIZE));
}

export default function StocktakeWorkspaceView(props: StocktakeViewProps) {
  const {
    tab,
    onTabChange,
    loading,
    error,
    onReload,
    stocktakeTotal,
    pendingRecount,
    varianceTotal,
    openingSummary,
    openingTotal,
    stocktakes,
    statusFilter,
    onStatusFilterChange,
    ledgerPage,
    onLedgerPageChange,
    selectedNo,
    onSelectStocktake,
    detail,
    detailLoading,
    variance,
    variancePage,
    onVariancePageChange,
    opening,
    openingPage,
    onOpeningPageChange,
    openingWarehouse,
    onOpeningWarehouseChange,
    openingKeyword,
    onOpeningKeywordChange,
    openingLoading,
    drawerOpen,
    onDrawerOpenChange,
  } = props;

  const ledgerItems = stocktakes?.items ?? [];
  const ledgerTotal = stocktakes?.total ?? 0;
  const ledgerAllCount = stocktakeTotal ?? (stocktakes ? stocktakes.total : null);
  const openingRows = openingSummary?.rows ?? openingTotal ?? null;
  const varianceItems = variance?.items ?? [];
  const openingItems = opening?.items ?? [];
  const warehouseOptions = (opening?.warehouses ?? []).filter((w) => String(w.name ?? '').trim() !== '');
  const openingSummaryNow = opening?.summary ?? openingSummary;

  return (
    <div className="stp-page compact-stack">
      <NodeStepper
        steps={STOCKTAKE_NODE_STEPS}
        goal="盘点单（筹备 / 开盘）→ 初盘与复盘（登记 / 发现 / 追加）→ 差异过账（复核 / 批准 / 过账）"
        currentHint="本页办理截点盘点与差异：先看盘点单筹备与开盘口径，再看初盘与复盘登记，最后看差异复核与整批过账"
      />

      <header className="compact-surface compact-stack stp-head">
        <div className="compact-head">
          <div className="stp-title">
            <p className="stp-kicker">物料与仓储 · WH-03 · N30</p>
            <h1>截点盘点与差异</h1>
          </div>
          <div className="compact-row stp-head-actions">
            <a className="stp-link" href="#/page/inventory">
              库存作业与领退
            </a>
            <a className="stp-link" href="#/page/opening-stocktake">
              期初库存（只读）
            </a>
            <button type="button" className="button" onClick={onReload}>
              刷新
            </button>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(true)}>
              口径与来源
            </button>
          </div>
        </div>

        <div className="stp-stats">
          <div className="stp-stat">
            <small>盘点单</small>
            <strong>{formatNumber(ledgerAllCount)}</strong>
            <span>stocktakes total {formatNumber(stocktakeTotal)}</span>
          </div>
          <div className="stp-stat">
            <small>期初参考</small>
            <strong>{formatNumber(openingRows)}</strong>
            <span>opening-stocktake 只读 · 不混入盘点流程</span>
          </div>
          <div className="stp-stat">
            <small>差异</small>
            <strong>{formatNumber(varianceTotal)}</strong>
            <span>stocktake-variance total {formatNumber(varianceTotal)}</span>
          </div>
          <div className="stp-stat">
            <small>待复盘</small>
            <strong>{formatNumber(pendingRecount)}</strong>
            <span>服务端 counted 待独立复核</span>
          </div>
        </div>

        <div className="stp-roles" aria-label="相关岗位">
          <span className="stp-role-label">身份</span>
          {STOCKTAKE_ROLES.map((role) => (
            <span className="stp-role" key={role}>
              {role}
            </span>
          ))}
        </div>

        <p className="compact-muted">
          盘点相关表（stock_count 之外 12 张）当前 0 行，stock_count 仅 1 条 LEGACY 占位；stocktakes 与 stocktake-variance
          均返回 0 条。期初库存参考来自 opening-stocktake {formatNumber(openingRows)} 行，只读且不混入盘点办理；原合成对照案例已移除，本页数字全部来自真实端点。
        </p>
        {loading && !stocktakes ? (
          <p className="compact-muted" role="status">
            正在读取盘点单、差额与期初参考…
          </p>
        ) : null}
      </header>

      <div className="compact-tabs stp-tabs" role="tablist" aria-label="截点盘点分区">
        <button type="button" role="tab" aria-selected={tab === 'ledger'} onClick={() => onTabChange('ledger')}>
          ① 盘点单（筹备 / 开盘）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'count'} onClick={() => onTabChange('count')}>
          ② 初盘与复盘（登记 / 发现 / 追加）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'variance'} onClick={() => onTabChange('variance')}>
          ③ 差异与过账（复核 / 批准 / 过账）
        </button>
      </div>

      {error ? (
        <section className="compact-surface stp-error" role="alert">
          <strong>盘点数据读取失败</strong>
          <p>{error}</p>
          <button type="button" className="button" onClick={onReload}>
            重新读取
          </button>
        </section>
      ) : null}

      {tab === 'ledger' ? (
        <div className="stp-two-col">
          <section className="compact-surface compact-stack" aria-label="盘点单">
            <div className="compact-head">
              <h3>盘点单</h3>
              <span className="compact-count">
                {stocktakes ? `共 ${formatNumber(ledgerTotal)} 条 · stocktakes total ${formatNumber(ledgerTotal)}` : '读取中…'}
              </span>
            </div>
            <div className="compact-row stp-filters">
              {STOCKTAKE_STATUS_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`stp-chip${statusFilter === f.key ? ' is-active' : ''}`}
                  aria-pressed={statusFilter === f.key}
                  onClick={() => onStatusFilterChange(f.key)}
                >
                  {f.label}
                </button>
              ))}
              <span className="stp-spacer" />
              <button type="button" className="button" onClick={() => onTabChange('count')}>
                ＋ 新建盘点
              </button>
            </div>
            <div className="stp-table-scroll">
              <table className="compact-dense" data-no-pager>
                <thead>
                  <tr>
                    <th>盘点单号</th>
                    <th>部门 / 仓库</th>
                    <th>范围</th>
                    <th>截点</th>
                    <th>负责人</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerItems.length > 0 ? (
                    ledgerItems.map((it) => (
                      <tr key={it.stocktakeNo} data-selected={selectedNo === it.stocktakeNo ? 'true' : undefined}>
                        <td>
                          <button
                            type="button"
                            className="stp-row-link"
                            onClick={() => onSelectStocktake(it.stocktakeNo)}
                          >
                            {it.stocktakeNo}
                          </button>
                        </td>
                        <td>{it.departmentCode || '未记录'}</td>
                        <td>
                          期间 {it.periodNo || '—'} · 明细 {formatNumber(it.lineCount)} 行
                        </td>
                        <td>{it.countedOn || '—'}</td>
                        <td>未记录</td>
                        <td>
                          <span className="stp-badge">{stocktakeStatusText(it.status)}</span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="stp-empty-cell">
                        {stocktakes
                          ? '暂无盘点单（stock_count 仅 1 条 LEGACY 占位锚点、其余 12 张盘点表 0；先由盘点筹备岗保存草稿并开盘固定截点）'
                          : '正在读取盘点单…'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {stocktakes && ledgerTotal > STOCKTAKE_PAGE_SIZE ? (
              <Pager
                page={ledgerPage}
                pages={stocktakePages(ledgerTotal)}
                onChange={onLedgerPageChange}
                total={ledgerTotal}
                unit="条"
                size={STOCKTAKE_PAGE_SIZE}
                label="盘点单分页"
              />
            ) : null}
            <p className="compact-muted">
              8 动作：筹备草稿 / 修订范围 / 开盘固定截点 / 登记初盘 / 登记新发现 / 追加复盘 / 独立批准 / 整批差额过账。服务端当前盘点单字段为盘点单号、部门、期间、截点、状态与行数；负责人与库位待写端点补齐，本页按「未记录」显示，不填默认值。
            </p>
          </section>

          <div className="compact-stack stp-right-col">
            <section className="compact-surface compact-stack" aria-label="盘点单头">
              <div className="compact-head">
                <h3>盘点单头</h3>
                <span className="compact-count">{selectedNo ? `当前单 ${selectedNo}` : '新建'}</span>
              </div>
              <div className="stp-form-grid">
                <label className="stp-field">
                  <span>盘点号</span>
                  <input type="text" disabled placeholder={selectedNo || '保存草稿后生成'} />
                </label>
                <label className="stp-field">
                  <span>仓库 / 库位</span>
                  <select disabled>
                    <option>选择仓库（来源待补）</option>
                  </select>
                </label>
                <label className="stp-field stp-field-wide">
                  <span>范围</span>
                  <input type="text" disabled placeholder="仓库 / 库位、期间与 count 政策完整范围" />
                </label>
                <label className="stp-field">
                  <span>截点时间</span>
                  <input type="datetime-local" disabled />
                </label>
                <label className="stp-field">
                  <span>负责人</span>
                  <input type="text" disabled placeholder="盘点筹备岗（人员待业务指定）" />
                </label>
              </div>
              <div className="compact-row stp-form-actions">
                <button type="button" className="button" disabled title="写端点未接线落库，本页不保存草稿">
                  存草稿
                </button>
                <button type="button" className="button primary" disabled title="写端点未接线落库，本页不伪造开盘状态">
                  开盘固定截点
                </button>
              </div>
              <p className="compact-muted">
                写端点 stocktakes/draft 等已存在，但盘点单、范围与截点的落库及状态机另立卡对齐；本页不保存草稿、不伪造开盘状态。期初库存参考 opening-stocktake{' '}
                {formatNumber(openingRows)} 只读，不混入盘点流程。
                <button type="button" className="stp-inline-link" onClick={() => onTabChange('variance')}>
                  查看期初库存参考 →
                </button>
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="盘点八个动作">
              <div className="compact-head">
                <h3>盘点动作（8 项）</h3>
                <span className="compact-count">写端点未落库 · 全部禁用</span>
              </div>
              <div className="stp-actions-grid">
                {STOCKTAKE_ACTIONS.map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    className="stp-action"
                    disabled
                    title={`${a.name}：${a.desc}`}
                  >
                    <strong>{a.name}</strong>
                    <small>{a.hint}</small>
                  </button>
                ))}
              </div>
              <p className="compact-muted">
                8 个动作均须服务端校验（幂等键 + 版本 CAS + 岗位权限）并同事务写事件与回执；当前盘点表全空，动作只展示口径，不产生半成品。
              </p>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'count' ? (
        <div className="stp-two-col">
          <section className="compact-surface compact-stack" aria-label="盘点单明细">
            <div className="compact-head">
              <h3>盘点单明细</h3>
              <span className="compact-count">{selectedNo ? selectedNo : '（暂无盘点单）'}</span>
            </div>
            <div className="compact-row stp-filters">
              <span className="stp-filter-label">库位</span>
              <span className="stp-chip is-active" aria-pressed="true">
                全部库位
              </span>
              <span className="stp-spacer" />
              <button type="button" className="button" disabled title="需先开盘固定截点，写端点落库另立卡">
                登记初盘
              </button>
              <button type="button" className="button" disabled title="发现须完整 absence / 归组认可，写端点落库另立卡">
                登记新发现
              </button>
              <button type="button" className="button" disabled title="复盘引用前序观察追加记录，写端点落库另立卡">
                追加复盘
              </button>
            </div>
            <div className="stp-flow" aria-label="盘点六步路线">
              {STOCKTAKE_ROUTE_STEPS.map((s, idx) => (
                <React.Fragment key={s.no}>
                  {idx > 0 ? (
                    <span className="stp-flow-arrow" aria-hidden="true">
                      ›
                    </span>
                  ) : null}
                  <span className="stp-flow-step" title={`${s.full} · ${s.owner}`}>
                    <i aria-hidden="true">{s.no}</i>
                    {s.label}
                  </span>
                </React.Fragment>
              ))}
            </div>
            <div className="stp-table-scroll">
              <table className="compact-dense stp-detail-table" data-no-pager>
                <thead>
                  <tr>
                    <th>库位</th>
                    <th>物料</th>
                    <th>规格</th>
                    <th>账面数</th>
                    <th>实盘数</th>
                    <th>差异</th>
                    <th>初盘人</th>
                    <th>复盘</th>
                    <th>证据</th>
                  </tr>
                </thead>
                <tbody>
                  {detail && detail.lines.length > 0 ? (
                    detail.lines.map((line) => (
                      <tr key={line.lineNo}>
                        <td>未记录</td>
                        <td>{line.itemCode}</td>
                        <td>—</td>
                        <td className="stp-num">{formatQty(line.bookQty)}</td>
                        <td className="stp-num">{line.countedQty === null ? '—' : formatQty(line.countedQty)}</td>
                        <td className="stp-num">{line.variance === undefined ? '—' : formatQty(line.variance)}</td>
                        <td>未记录</td>
                        <td>{line.remark || '—'}</td>
                        <td>—</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="stp-rules">规则：空白不当 0；发现须完整 absence / 归组认可；复核后新增观察需重批；只有过账才改库存。</p>
            <p className="compact-muted">
              {detailLoading
                ? '正在读取盘点单明细…'
                : detail && detail.lines.length > 0
                  ? `盘点单 ${detail.stocktakeNo} · 状态 ${stocktakeStatusText(detail.status)} · 版本 ${detail.version} · 明细 ${formatNumber(detail.lines.length)} 行`
                  : '暂无盘点明细：当前无真实盘点单（stock_count 仅 1 条 LEGACY 占位）；先由盘点筹备岗保存草稿、有权开盘岗固定截点后才有逐行 baseline 与观察。'}
            </p>
          </section>

          <div className="compact-stack stp-right-col">
            <section className="compact-surface compact-stack" aria-label="初盘规则与岗位">
              <div className="compact-head">
                <h3>初盘规则与岗位分离</h3>
              </div>
              <dl className="stp-facts">
                {STOCKTAKE_RULES.map((r) => (
                  <React.Fragment key={r.title}>
                    <dt>{r.title}</dt>
                    <dd>{r.body}</dd>
                  </React.Fragment>
                ))}
              </dl>
              <div className="stp-handoff">
                {STOCKTAKE_HANDOFF.map((h) => (
                  <div key={h.role} className="stp-handoff-item">
                    <strong>{h.role}</strong>
                    <span>{h.duty}</span>
                  </div>
                ))}
              </div>
              <p className="compact-muted">
                登记初盘、登记新发现、追加复盘均须先有真实开盘截点；本页不伪造观察记录，写端点落库另立卡。
              </p>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'variance' ? (
        <>
          <div className="stp-two-col">
            <section className="compact-surface compact-stack" aria-label="差异与过账">
              <div className="compact-head">
                <h3>差异与过账</h3>
                <span className="compact-count">
                  {variance ? `共 ${formatNumber(variance.total)} 条 · stocktake-variance total ${formatNumber(variance.total)}` : '读取中…'}
                </span>
              </div>
              <div className="stp-table-scroll">
                <table className="compact-dense" data-no-pager>
                  <thead>
                    <tr>
                      <th>物料</th>
                      <th>账面</th>
                      <th>实盘</th>
                      <th>差异</th>
                      <th>处理</th>
                    </tr>
                  </thead>
                  <tbody>
                    {varianceItems.length > 0 ? (
                      varianceItems.flatMap((it) =>
                        it.lines.length > 0
                          ? it.lines.map((line, idx) => (
                              <tr key={`${it.stocktakeNo}-${line.sku}-${idx}`}>
                                <td>{line.sku || '未记录'}</td>
                                <td className="stp-num">{formatQty(line.bookQty)}</td>
                                <td className="stp-num">{formatQty(line.countedQty)}</td>
                                <td className="stp-num">{formatQty(line.difference)}</td>
                                <td>
                                  <span className="stp-badge">{stocktakeStatusText(it.status)}</span>
                                </td>
                              </tr>
                            ))
                          : [
                              <tr key={`${it.stocktakeNo}-none`}>
                                <td>{it.stocktakeNo}</td>
                                <td>—</td>
                                <td>—</td>
                                <td className="stp-num">0</td>
                                <td>
                                  <span className="stp-badge">{stocktakeStatusText(it.status)}</span>
                                </td>
                              </tr>,
                            ],
                      )
                    ) : (
                      <tr>
                        <td colSpan={5} className="stp-empty-cell">
                          {variance
                            ? `暂无差异记录（stocktake-variance total ${formatNumber(variance.total)}）`
                            : '正在读取差异记录…'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {variance && variance.total > STOCKTAKE_VARIANCE_PAGE_SIZE ? (
                <Pager
                  page={variancePage}
                  pages={variancePages(variance.total)}
                  onChange={onVariancePageChange}
                  total={variance.total}
                  unit="条"
                  size={STOCKTAKE_VARIANCE_PAGE_SIZE}
                  label="差异记录分页"
                />
              ) : null}
              <p className="compact-muted">
                差异 = 实盘 − 账面；只有独立批准且整批过账后才调整库存，零差不造库存分录。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="复核与批准">
              <div className="compact-head">
                <h3>复核 / 批准</h3>
                <span className="compact-count">独立审核岗</span>
              </div>
              <dl className="stp-facts">
                <dt>独立审核岗</dt>
                <dd>批准每行唯一最终观察与完整原集合；不能由测量人兼。</dd>
                <dt>退回</dt>
                <dd>证据不足或观察不完整时退回补证；补证用追加复盘，不改旧事实。</dd>
                <dt>整批过账</dt>
                <dd>过账岗在同截点 / 复核 / 观察下重核 targets、hold、质量、期间与全部移动后整批调整。</dd>
              </dl>
              <div className="compact-row stp-form-actions">
                <button type="button" className="button" disabled title="当前无待复核盘点单，写端点落库另立卡">
                  退回
                </button>
                <button type="button" className="button primary" disabled title="当前无待过账盘点单，写端点落库另立卡">
                  整批过账
                </button>
              </div>
              <p className="compact-muted">
                当前无待复核 / 待过账盘点单（stock_count 仅 1 条 LEGACY 占位），两个动作待写端点落库后办理；本页不伪造复核或过账状态。
              </p>
            </section>
          </div>

          <section className="compact-surface compact-stack" aria-label="期初库存参考">
            <div className="compact-head">
              <h3>期初库存参考</h3>
              <span className="compact-count">
                opening-stocktake 共 {opening ? formatNumber(opening.total) : formatNumber(openingTotal)} 条 · 只读，不混入盘点流程
              </span>
            </div>
            <div className="compact-row stp-opening-filters">
              <label className="stp-field-inline">
                <span>仓库</span>
                <select
                  value={openingWarehouse}
                  onChange={(e) => onOpeningWarehouseChange(e.target.value)}
                  aria-label="期初库存仓库筛选"
                >
                  <option value="">全部仓库</option>
                  {warehouseOptions.map((w) => (
                    <option key={String(w.name)} value={String(w.name)}>
                      {w.name}（{formatNumber(w.rows)}）
                    </option>
                  ))}
                </select>
              </label>
              <label className="stp-field-inline stp-opening-kw">
                <span>关键字</span>
                <input
                  type="text"
                  value={openingKeyword}
                  onChange={(e) => onOpeningKeywordChange(e.target.value)}
                  placeholder="物料 / 规格 / 物料码 / 库位"
                  aria-label="期初库存关键字"
                />
              </label>
              {openingWarehouse || openingKeyword ? (
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    onOpeningWarehouseChange('');
                    onOpeningKeywordChange('');
                  }}
                >
                  清除筛选
                </button>
              ) : null}
              <span className="stp-spacer" />
              <button type="button" className="button" onClick={onReload}>
                刷新
              </button>
            </div>
            <div className="compact-row stp-opening-summary" aria-label="期初库存汇总">
              <span className="stp-sum-chip">期初行数 {formatNumber(openingSummaryNow?.rows ?? null)}</span>
              <span className="stp-sum-chip">批次 {formatNumber(openingSummaryNow?.batches ?? null)}</span>
              <span className="stp-sum-chip">库位 {formatNumber(openingSummaryNow?.locations ?? null)}</span>
              <span className="stp-sum-chip">
                期初合计 {formatQty(openingSummaryNow?.totalQty ?? null)} {openingSummaryNow?.unit ?? 'kg'}
              </span>
              <span className="stp-sum-chip">库位缺失 {formatNumber(openingSummaryNow?.noStation ?? null)} 条</span>
              {openingLoading ? (
                <span className="compact-muted" role="status">
                  正在读取期初库存…
                </span>
              ) : null}
            </div>
            <div className="stp-table-scroll">
              <table className="compact-dense stp-opening-table" data-no-pager>
                <thead>
                  <tr>
                    <th>仓库</th>
                    <th>库位</th>
                    <th>物料 / 规格</th>
                    <th>期初量</th>
                  </tr>
                </thead>
                <tbody>
                  {openingItems.length > 0 ? (
                    openingItems.map((it) => (
                      <tr key={it.id}>
                        <td>{warehouseName(it.wh)}</td>
                        <td>{it.loc || '未记录'}</td>
                        <td>
                          {it.material || '未记录'}
                          {it.materialCode ? ` · ${it.materialCode}` : ''}
                          {it.spec ? ` · ${it.spec}` : ''}
                        </td>
                        <td className="stp-num">
                          {formatQty(it.qty)} {it.unit}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="stp-empty-cell">
                        {opening ? '暂无期初库存记录' : '正在读取期初库存参考…'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {opening && opening.total > OPENING_PAGE_SIZE ? (
              <Pager
                page={openingPage}
                pages={openingPages(opening.total)}
                onChange={onOpeningPageChange}
                total={opening.total}
                unit="条"
                size={OPENING_PAGE_SIZE}
                label="期初库存分页"
              />
            ) : null}
            <p className="compact-muted">
              注：期初数量取现有结存（lastQuantity），单位 kg；材质与金额两列现有数据没有来源，按「来源缺失」显示、不填 0；批号缺失{' '}
              {openingBatchMissing(opening?.note)} 条、库位缺失 {formatNumber(openingSummaryNow?.noStation ?? null)}{' '}
              条。现有系统期初建账走独立窗体，与盘点办理不是同一流程；期初参考只读，不混入盘点单与差额过账。
            </p>
          </section>
        </>
      ) : null}

      {drawerOpen ? (
        <aside className="compact-drawer stp-drawer" aria-label="口径与来源">
          <header>
            <strong>口径与来源</strong>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(false)}>
              关闭
            </button>
          </header>
          <div className="compact-stack">
            <section>
              <h4>真实来源与当前计数</h4>
              <ul className="stp-list">
                <li>
                  盘点单（GET /api/tnet/stocktakes）：{formatNumber(stocktakeTotal)} 条；盘点差额（GET /api/tnet/stocktake-variance）：
                  {formatNumber(varianceTotal)} 条；待复盘（counted）：{formatNumber(pendingRecount)} 条。
                </li>
                <li>
                  盘点相关表 stock_count 仅 1 条 LEGACY 占位（status=draft），stock_count_line / observation / review / adjustment 等其余 12 张表 0 行。
                </li>
                <li>
                  期初库存参考（GET /api/tnet/page/opening-stocktake）：{formatNumber(openingRows)} 行，批次 {formatNumber(openingSummaryNow?.batches ?? null)}、库位{' '}
                  {formatNumber(openingSummaryNow?.locations ?? null)}、合计 {formatQty(openingSummaryNow?.totalQty ?? null)} kg、库位缺失{' '}
                  {formatNumber(openingSummaryNow?.noStation ?? null)} 条；只读，不混入盘点办理。
                </li>
                <li>
                  写端点 POST /api/tnet/stocktakes/draft、/{'{no}'}/count、/{'{no}'}/post 已存在；盘点表落库、8 动作状态机与 12 表业务数据另立卡，本页只展示口径与真实空态，不伪造状态。
                </li>
              </ul>
            </section>

            <section>
              <h4>8 动作与边界</h4>
              <ul className="stp-list">
                {STOCKTAKE_ACTIONS.map((a) => (
                  <li key={a.key}>
                    {a.name}：{a.desc}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>6 步路线（责任岗与完成边界）</h4>
              <ul className="stp-list">
                {STOCKTAKE_ROUTE_STEPS.map((s) => (
                  <li key={s.no}>
                    0{s.no} {s.full}（{s.owner}）：开始前 {s.before}；边界 {s.boundary}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>未知回执与缺源</h4>
              <ul className="stp-list">
                <li>原结果未知：不重做盘盈或差额调整；保留原提交编号和内容，未查到也不能再次调整库存。</li>
                <li>
                  缺项：范围 / 完整 baseline、逐行原测量依据、合法移动或发现认可，分别找原责任岗；允许留真实观察但不批准 / 不过账；补证用追加复盘，不改旧事实。
                </li>
                <li>空白不当 0：空白是未观察，不按 0 计入账面或实盘，也不当盘盈。</li>
              </ul>
            </section>

            <section>
              <h4>后继岗位与不能越过的责任</h4>
              <ul className="stp-list">
                {STOCKTAKE_HANDOFF.map((h) => (
                  <li key={h.role}>
                    {h.role}：{h.duty}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>8 身份覆盖与保留边界</h4>
              <p className="compact-muted">
                本页按 8 个动作口径展示：筹备草稿、修订范围、开盘固定截点、登记初盘、登记新发现、追加复盘、独立批准、整批差额过账，对应服务端 8 个盘点命令。边界：只做盘点单必要维度与截点后追有据移动；多行汇总、发现认可归组、真实审批 / ACL 未实现，不宣称盘点全能力或六端完成。
              </p>
            </section>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
