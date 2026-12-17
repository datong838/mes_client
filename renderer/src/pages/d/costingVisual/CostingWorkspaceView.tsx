import React, { useState } from 'react';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import type {
  CostAllocationRealityResponse,
  CostComparisonRealityResponse,
  CostHistoryPeriodsResponse,
  CostHistoryResponse,
  CostMonthlyResponse,
  FinanceCostSummaryResponse,
  MoldTrialSummaryResponse,
  SubcontractCostResponse,
} from './costingApi';

export type CostingTab = 'calc' | 'purpose' | 'history';
export type PurposeSubTab = 'material' | 'labor';
export type SourceKey = 'material' | 'labor' | 'energy' | 'outsource' | 'overhead';

export const COSTING_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '核销资金与债务', hint: 'FIN-03 · N46', state: 'todo', route: '/page/finance' },
  { no: 2, label: '核算成本与用途', hint: 'FIN-05 · N47', state: 'current', route: '/page/costing' },
  { no: 3, label: '控制费用报销与用途', hint: 'FIN-05 · N48', state: 'todo', route: '/page/expenses' },
];

export const COSTING_ROLES = ['成本会计', '财务复核', '生产·仓储（取数）', '报表与期间岗'] as const;

export const COSTING_STEPS: Array<{ no: number; label: string; owner: string; desc: string }> = [
  { no: 1, label: '核工单与政策', owner: '成本会计', desc: '核法人、期间、成本币、真实分母与 WIP 规则。' },
  { no: 2, label: '五源与期初', owner: '材料/人工/能源/委外/费用岗', desc: '缺资料交原责任岗补证；无源不得估，不补零。' },
  { no: 3, label: '冻结一版', owner: '成本岗', desc: '完整草算保存输入/算法/结果；不完整只生成预览，无计算 ID。' },
  { no: 4, label: '独立复核后发布', owner: '财务复核岗', desc: '核真实独立批准、当前发布记录（CAS）、经济预算与期间。' },
  { no: 5, label: '交报表与期间岗', owner: '报表与期间岗', desc: '获权报表读同一冻结版；期间结账另行办理。' },
];

export const PURPOSE_NODES: Array<{ no: number; label: string; desc: string }> = [
  { no: 1, label: '报工确认', desc: 'production_report 290,635 条全 draft（N18 报工落库）。' },
  { no: 2, label: '用途归属', desc: 'material_use_cost_reallocation 0 行，报工未确认 → 用途重挂无对象。' },
  { no: 3, label: '成本冻结', desc: 'cost_calculation 0 行；用途调整不自动生成新成本版本。' },
  { no: 4, label: '独立估值', desc: '金额待成本会计独立估值，不回写原已发布成本。' },
];

export const COSTING_ACTIONS: Array<{ key: string; name: string; identity: string; hint: string }> = [
  { key: 'calculate', name: '冻结完整草算', identity: 'cost.calculateDraft', hint: '保存输入/算法/结果，不自动发布；缺源只生成预览。' },
  { key: 'publish', name: '独立复核后发布', identity: 'cost.publishApproved', hint: '核独立批准、当前发布记录（CAS）与预算；不自动过总账。' },
  { key: 'reassign', name: '追加用途重归', identity: 'material.reassignUseCost', hint: '只调报工记录用途份额，不改物量与金额。' },
  { key: 'reverse', name: '撤回原用途调整', identity: 'material.reverseUseCostReallocation', hint: '不超过原事件净余与当前持有量，方向由原事件确定。' },
];

export const COSTING_GROUPS: Array<{ key: string; name: string; scope: string; count: number }> = [
  { key: 'calc', name: '成本核算与发布', scope: '冻结一版 · 独立复核发布', count: 2 },
  { key: 'purpose', name: '材料用途链', scope: '追加用途重归 · 撤回原用途调整', count: 2 },
  { key: 'labor', name: '人工用途链（待业务）', scope: '人工重归 · 反核销（身份待业务定义）', count: 0 },
];

export const COSTING_TOTAL_IDENTITIES = COSTING_GROUPS.reduce((sum, g) => sum + g.count, 0);

export const COST_TABLES: Array<{ name: string; label: string }> = [
  { name: 'cost_calculation', label: '成本计算版本' },
  { name: 'cost_calculation_context', label: '核算上下文' },
  { name: 'cost_source_allocation', label: '来源分摊' },
  { name: 'cost_publication_event', label: '发布事件' },
  { name: 'cost_publication_scope', label: '发布范围版本' },
  { name: 'material_use_cost_reallocation', label: '用途重归' },
  { name: 'allocation_valuation_snapshot', label: '分摊估值快照' },
  { name: 'inventory_valuation_entry', label: '库存估值分录' },
  { name: 'energy_usage_valuation', label: '能源用量估值' },
  { name: 'labor_correction_cost_impact', label: '人工更正成本影响' },
  { name: 'labor_correction_cost_handling_event', label: '人工更正处理事件' },
  { name: 'process_price_piece_surcharge', label: '工序计件加价' },
];

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US');
}

export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function centsToYuan(cents: number | string | null | undefined): number | null {
  if (cents === null || cents === undefined || String(cents) === '') return null;
  const n = Number(cents);
  if (!Number.isFinite(n)) return null;
  return n / 100;
}

export function periodText(period: string | null | undefined): string {
  if (!period) return '全部期间';
  const [y, m] = period.split('-');
  if (!y || !m) return period;
  return `${y} 年 ${Number(m)} 月`;
}

export interface CostSourceRow {
  key: SourceKey;
  name: string;
  owner: string;
  basis: string;
  amount: string;
  status: '待接' | '无源';
  desc: string;
}

export function buildSourceRows(input: {
  monthlyAll: CostMonthlyResponse | null;
  financeReality: FinanceCostSummaryResponse | null;
  subcontract: SubcontractCostResponse | null;
  mold: MoldTrialSummaryResponse | null;
}): CostSourceRow[] {
  const { monthlyAll, financeReality, subcontract, mold } = input;
  const labor = monthlyAll?.labor;
  const reqs = financeReality?.summary.requisitions;
  return [
    {
      key: 'material',
      name: '材料',
      owner: '材料与成本岗',
      basis: `领料需求 ${formatNumber(reqs)} 单 / 明细 ${formatNumber(financeReality?.summary.requisitionLines)} 行 · 库存余额 1 锚点 · 物料批次 6,413`,
      amount: '—',
      status: '待接',
      desc: '按材料实际耗用和库存估值核对，避免重复计算；规范正耗用＋用途链＋实际库存估值。',
    },
    {
      key: 'labor',
      name: '人工',
      owner: '劳动归属与成本岗',
      basis: `labor_entry 455,534 条 · cost-monthly 工时 ${formatNumber(labor?.records)} 条 / ${formatNumber(labor?.totalMinutes)} 分钟 / ${formatNumber(labor?.workers)} 人`,
      amount: '—',
      status: '待接',
      desc: '按实际劳动和计价依据核对，与工资应付分开；produceWorkers 只有工时没有单价。',
    },
    {
      key: 'energy',
      name: '能源',
      owner: '能源岗',
      basis: '能源计量/估值新表未建（N26/N27 0 条）',
      amount: '—',
      status: '无源',
      desc: '按确认用量、估值及工单归属核对；缺价不得估，缺项不按 0 计入完整总额。',
    },
    {
      key: 'outsource',
      name: '委外',
      owner: '委外与成本岗',
      basis: `委外加工费 ${formatNumber(subcontract?.total)} 组 / ${formatNumber(subcontract?.productCount)} 个产品 · 费用合计 ${formatMoney(subcontract?.feeTotal)} 元（1,985 张入库单，对账差额 0）`,
      amount: '—',
      status: '待接',
      desc: '按实际接收与当前委外费用归属核对；收回侧加工费不含材料成本，发出侧不重复计。',
    },
    {
      key: 'overhead',
      name: '制造费用/模具',
      owner: '费用与成本岗',
      basis: `模具主档 ${formatNumber(mold?.summary.molds)} 副（全部待资格确认）· mold_use ${formatNumber(mold?.summary.uses)} / 寿命事件 ${formatNumber(mold?.summary.lifeEvents)}`,
      amount: '—',
      status: '待接',
      desc: '按制造费用及模具费用归属核对，直接剩余与模具净归属避免重复计算。',
    },
  ];
}

export interface CostingViewProps {
  tab: CostingTab;
  onTabChange: (tab: CostingTab) => void;
  loading: boolean;
  error: string | null;
  onReload: () => void;
  allocation: CostAllocationRealityResponse | null;
  comparison: CostComparisonRealityResponse | null;
  monthlyAll: CostMonthlyResponse | null;
  monthly: CostMonthlyResponse | null;
  monthlyPeriod: string;
  onMonthlyPeriodChange: (period: string) => void;
  monthlyLoading: boolean;
  historyPeriods: CostHistoryPeriodsResponse | null;
  historyPeriod: string;
  onHistoryPeriodChange: (period: string) => void;
  history: CostHistoryResponse | null;
  historyLoading: boolean;
  financeReality: FinanceCostSummaryResponse | null;
  subcontract: SubcontractCostResponse | null;
  mold: MoldTrialSummaryResponse | null;
  drawerOpen: boolean;
  onDrawerOpenChange: (open: boolean) => void;
}

export default function CostingWorkspaceView(props: CostingViewProps) {
  const {
    tab,
    onTabChange,
    loading,
    error,
    onReload,
    allocation,
    comparison,
    monthlyAll,
    monthly,
    monthlyPeriod,
    onMonthlyPeriodChange,
    monthlyLoading,
    historyPeriods,
    historyPeriod,
    onHistoryPeriodChange,
    history,
    historyLoading,
    financeReality,
    subcontract,
    mold,
    drawerOpen,
    onDrawerOpenChange,
  } = props;

  const [sourceFilter, setSourceFilter] = useState<'all' | SourceKey>('all');
  const [selectedSource, setSelectedSource] = useState<SourceKey>('material');
  const [purposeSub, setPurposeSub] = useState<PurposeSubTab>('material');

  const summary = allocation?.summary;
  const sourceRows = buildSourceRows({ monthlyAll, financeReality, subcontract, mold });
  const activeSource = sourceRows.find((r) => r.key === selectedSource) ?? sourceRows[0];
  const visibleSources = sourceRows.filter((r) => sourceFilter === 'all' || r.key === sourceFilter);
  const periods = historyPeriods?.periods ?? [];
  const orders = allocation?.orders ?? [];
  const comparisonPeriods = comparison?.periods ?? [];
  const historyItems = history?.items ?? [];
  const inputUnits = monthly?.inputUnits ?? [];
  const outputUnits = monthly?.outputUnits ?? [];
  const labor = monthly?.labor;

  return (
    <div className="cst-page compact-stack">
      <NodeStepper
        steps={COSTING_NODE_STEPS}
        goal="资金与债务核销 → 成本核算与用途链 → 费用、报销与用途控制"
        currentHint="本页办理成本五源取数与核算版本、材料/人工用途链：先看五源与期初，再看冻结/发布与版本，最后看历史成本对照与取数底数"
      />

      <header className="compact-surface compact-stack cst-head">
        <div className="compact-head">
          <div className="cst-title">
            <p className="cst-kicker">财务与成本 · FIN-05 · N47</p>
            <h1>成本核算与用途链</h1>
          </div>
          <div className="compact-row cst-head-actions">
            <a className="cst-link" href="#/page/finance">
              资金与债务核销
            </a>
            <a className="cst-link" href="#/page/expenses">
              费用报销与用途控制
            </a>
            <button type="button" className="button" onClick={onReload}>
              刷新
            </button>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(true)}>
              口径与来源
            </button>
          </div>
        </div>

        <div className="cst-stats">
          <div className="cst-stat">
            <small>可核算工单</small>
            <strong>{formatNumber(summary?.productionOrders)}</strong>
            <span>production_order 全部 · draft</span>
          </div>
          <div className="cst-stat">
            <small>有物料工单</small>
            <strong>{formatNumber(summary?.ordersWithItem)}</strong>
            <span>挂真物料 · 其余 LEGACY 锚点</span>
          </div>
          <div className="cst-stat">
            <small>成本版本</small>
            <strong>{formatNumber(summary?.costCalculations)}</strong>
            <span>cost_calculation 等 12 表全 0</span>
          </div>
          <div className="cst-stat">
            <small>已发布</small>
            <strong>{formatNumber(summary?.publications)}</strong>
            <span>成本发布事件 0 · 尚无冻结版</span>
          </div>
        </div>

        <div className="cst-roles" aria-label="相关岗位">
          <span className="cst-role-label">身份</span>
          {COSTING_ROLES.map((role) => (
            <span className="cst-role" key={role}>
              {role}
            </span>
          ))}
        </div>

        <p className="compact-muted">
          真实口径来自成本核算底数（page/cost-allocation-reality）、历史成本对比（page/cost-comparison-reality）、月度成本与工时（page/cost-monthly）、历史期间成本（page/costHistory），五源取数另接领料需求（page/finance-reality-summary）、委外加工费（page/subcontract-bill?view=cost）与模具主档（page/mold-trial-summary）。成本 12 表全 0、服务端无五源/冻结/发布/用途重归写端点，原本地成本模型已移除。
        </p>
        {loading ? (
          <p className="compact-muted" role="status">
            正在读取成本核算底数、历史成本与五源取数…
          </p>
        ) : null}
      </header>

      <div className="compact-tabs cst-tabs" role="tablist" aria-label="成本核算与用途链分区">
        <button type="button" role="tab" aria-selected={tab === 'calc'} onClick={() => onTabChange('calc')}>
          ① 成本核算与发布（五源 / 版本 / 发布）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'purpose'} onClick={() => onTabChange('purpose')}>
          ② 材料用途链（原耗用 / 重归 / 反核销）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'history'} onClick={() => onTabChange('history')}>
          ③ 历史成本对照（两期盘点 / 工时 / 月度）
        </button>
      </div>

      {error ? (
        <section className="compact-surface cst-error" role="alert">
          <strong>成本数据读取失败</strong>
          <p>{error}</p>
          <button type="button" className="button" onClick={onReload}>
            重新读取
          </button>
        </section>
      ) : null}

      {tab === 'calc' ? (
        <>
          <div className="cst-two-col">
            <section className="compact-surface compact-stack" aria-label="五源与期初检查">
              <div className="compact-head">
                <h3>五源与期初检查</h3>
                <span className="compact-count">五源取数口径需业务先定 · 能源/委外新表未建</span>
              </div>
              <div className="compact-row cst-filters">
                <span className="cst-filter-label">来源筛选</span>
                <button
                  type="button"
                  className={`cst-chip${sourceFilter === 'all' ? ' is-active' : ''}`}
                  aria-pressed={sourceFilter === 'all'}
                  onClick={() => setSourceFilter('all')}
                >
                  全部
                </button>
                {sourceRows.map((row) => (
                  <button
                    key={row.key}
                    type="button"
                    className={`cst-chip${sourceFilter === row.key ? ' is-active' : ''}`}
                    aria-pressed={sourceFilter === row.key}
                    onClick={() => setSourceFilter(row.key)}
                  >
                    {row.name}
                  </button>
                ))}
                <span className="cst-spacer" />
                <span className="compact-muted">
                  显示 {visibleSources.length} / {sourceRows.length} 源
                </span>
              </div>
              <div className="cst-table-scroll">
                <table className="compact-dense cst-source-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>来源</th>
                      <th>取数表与底数</th>
                      <th>本期金额</th>
                      <th>状态</th>
                      <th>明细</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleSources.map((row) => (
                      <tr key={row.key} data-selected={activeSource?.key === row.key ? 'true' : undefined}>
                        <td>
                          <strong>{row.name}</strong>
                        </td>
                        <td>{row.basis}</td>
                        <td className="cst-num">{row.amount}</td>
                        <td>
                          <span className="cst-badge">{row.status}</span>
                        </td>
                        <td>
                          <button type="button" className="cst-row-link" onClick={() => setSelectedSource(row.key)}>
                            查看
                          </button>
                        </td>
                      </tr>
                    ))}
                    {visibleSources.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="cst-empty-cell">
                          没有符合筛选条件的来源
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              <dl className="cst-facts">
                <dt>期初在制</dt>
                <dd>—（cost_calculation 0 行，无期初原档；沿原 context → closing → component 继承原经济 atom，本期承接不新生额度）</dd>
                <dt>口径约束</dt>
                <dd>无源不得估，缺项不按 0 计入完整总额；五源口径与责任表由业务确认（Q0）。</dd>
              </dl>
              <p className="compact-muted">
                五源展示为取数底数与表级计数，本期金额口径未定前保持「—」，不编金额；查看来源不会冻结或发布成本。
              </p>
            </section>

            <div className="compact-stack cst-right-col">
              <section className="compact-surface compact-stack" aria-label="冻结与发布">
                <div className="compact-head">
                  <h3>冻结与发布</h3>
                  <span className="compact-count">待建 · 成本发布事件 0</span>
                </div>
                <div className="cst-flow" aria-label="成本五步路线">
                  {COSTING_STEPS.map((s, idx) => (
                    <React.Fragment key={s.no}>
                      {idx > 0 ? (
                        <span className="cst-flow-arrow" aria-hidden="true">
                          ›
                        </span>
                      ) : null}
                      <span className="cst-flow-step" title={`${s.label}：${s.desc}`}>
                        <i aria-hidden="true">{s.no}</i>
                        {s.label}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
                <dl className="cst-facts">
                  <dt>成本币</dt>
                  <dd>CNY（原币 / 成本币一致；跨币估值规则待业务）</dd>
                  <dt>政策与分母</dt>
                  <dd>成本政策 / WIP 规则 / 分母规则待业务确认（原稿 RULE-D7 仅作口径参考）</dd>
                  <dt>版本与发布</dt>
                  <dd>
                    版本 {formatNumber(summary?.costCalculations)} · 上下文 {formatNumber(summary?.costContexts)} · 源分摊{' '}
                    {formatNumber(summary?.sourceAllocations)} · 发布 {formatNumber(summary?.publications)}
                  </dd>
                </dl>
                <div className="compact-row cst-form-actions">
                  <button
                    type="button"
                    className="button"
                    disabled
                    title="成本核算主流程写端点未建，本页不新建核算版本"
                  >
                    ＋ 新建核算版本
                  </button>
                  <button
                    type="button"
                    className="button"
                    disabled
                    title="五源与期初口径未定、写端点未建，本页不冻结草算"
                  >
                    冻结完整草算
                  </button>
                  <button
                    type="button"
                    className="button primary"
                    disabled
                    title="无冻结版本与独立批准，写端点未建，本页不发布"
                  >
                    独立复核后发布
                  </button>
                </div>
                <p className="compact-muted">
                  服务端现有 cost/calculateDraft（按出库部门 ckbmdm 材料领用归属）与 confirm 的语义是「费用归属草稿确认」，不是完整五源成本计算；是否沿用或按 12 张表建写端点待业务确认（D-54）。
                </p>
              </section>

              <section className="compact-surface compact-stack" aria-label="来源详情">
                <div className="compact-head">
                  <h3>{activeSource?.name ?? '来源'} · 来源详情</h3>
                  <span className="compact-count">{activeSource?.status ?? '—'}</span>
                </div>
                <dl className="cst-facts">
                  <dt>取数表与底数</dt>
                  <dd>{activeSource?.basis ?? '—'}</dd>
                  <dt>本期金额</dt>
                  <dd>—（金额口径待业务确认，不补零）</dd>
                  <dt>责任岗位</dt>
                  <dd>{activeSource?.owner ?? '—'}</dd>
                  <dt>核对口径</dt>
                  <dd>{activeSource?.desc ?? '—'}</dd>
                </dl>
                <p className="compact-muted">
                  下一责任：{activeSource?.owner ?? '原责任岗'} 补齐来源后，由成本岗按 5 步路线重新准备；查看不代替来源证明或批准。
                </p>
              </section>
            </div>
          </div>

          <section className="compact-surface compact-stack" aria-label="核算版本与当前发布">
            <div className="compact-head">
              <h3>核算版本与当前发布</h3>
              <span className="compact-count">
                cost_calculation {formatNumber(summary?.costCalculations)} · 上下文 {formatNumber(summary?.costContexts)} · 源分摊{' '}
                {formatNumber(summary?.sourceAllocations)} · 发布 {formatNumber(summary?.publications)} · 用途重归{' '}
                {formatNumber(summary?.reallocations)}
              </span>
            </div>
            <div className="cst-table-scroll">
              <table className="compact-dense cst-version-table" data-no-pager>
                <thead>
                  <tr>
                    <th>版本号</th>
                    <th>期间</th>
                    <th>状态</th>
                    <th>范围</th>
                    <th>核算时间</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={6} className="cst-empty-cell">
                      暂无核算版本（cost_calculation / cost_calculation_context / cost_source_allocation / cost_publication_event / cost_publication_scope 等 12 表全 0；原版本与发布记录为本地状态，已移除）
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="compact-row cst-form-actions">
              <button type="button" className="button" disabled title="成本核算主流程写端点未建">
                新建核算版本
              </button>
              <button type="button" className="button" disabled title="无可选冻结版本，写端点未建">
                冻结所选版本
              </button>
              <button type="button" className="button" disabled title="无独立批准与当前发布记录，写端点未建">
                发布所选版本
              </button>
              <span className="cst-spacer" />
              <button type="button" className="button" onClick={onReload}>
                刷新
              </button>
            </div>
            <p className="compact-muted">
              状态流转：草稿 → 冻结核算 → 发布（固定范围版本）；冻结完整草算不自动发布，发布须核独立批准、当前发布记录（CAS）与预算。原页面 5 步路线、期初在制、五源检查与下钻详情均保留在左列与右上「来源详情」卡中。
            </p>
          </section>
        </>
      ) : null}

      {tab === 'purpose' ? (
        <>
          <div className="compact-row cst-subnav" role="group" aria-label="用途链类型">
            <button
              type="button"
              className={`cst-chip${purposeSub === 'material' ? ' is-active' : ''}`}
              aria-pressed={purposeSub === 'material'}
              onClick={() => setPurposeSub('material')}
            >
              材料用途链
            </button>
            <button
              type="button"
              className={`cst-chip${purposeSub === 'labor' ? ' is-active' : ''}`}
              aria-pressed={purposeSub === 'labor'}
              onClick={() => setPurposeSub('labor')}
            >
              人工用途链
            </button>
          </div>
          <div className="cst-two-col">
            <section className="compact-surface compact-stack" aria-label="用途链办理">
              <div className="compact-head">
                <h3>{purposeSub === 'material' ? '材料用途链（重归 / 反核销）' : '人工用途链（重归 / 反核销）'}</h3>
                <span className="compact-count">
                  {purposeSub === 'material'
                    ? 'material_use_cost_reallocation 0 · production_report 290,635 全 draft'
                    : 'labor_entry 455,534 条工时 · 单价口径未定'}
                </span>
              </div>
              <div className="cst-table-scroll">
                <table className="compact-dense cst-purpose-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>报工/用料行</th>
                      <th>用途</th>
                      <th>原成本</th>
                      <th>重归后</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="cst-empty-cell">
                        {purposeSub === 'material'
                          ? '暂无用途链事件（material_use_cost_reallocation 0 行；报工 production_report 290,635 条全 draft，报工未确认 → 用途重挂无对象）'
                          : '人工用途链尚无对象（报工 N18 未落库；produceWorkers 只有工时无单价，人工成本计价口径待业务确认）'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="cst-form-grid">
                <label className="cst-field">
                  <span>办理动作</span>
                  <select disabled>
                    <option>追加用途重归</option>
                    <option>撤回原用途调整份额</option>
                  </select>
                </label>
                <label className="cst-field">
                  <span>{purposeSub === 'material' ? '当前持有报工记录' : '工时/报工记录'}</span>
                  <select disabled>
                    <option>{purposeSub === 'material' ? '待报工确认（N18）' : '待工时归属与单价确认'}</option>
                  </select>
                </label>
                <label className="cst-field">
                  <span>目标报工记录</span>
                  <select disabled>
                    <option>{purposeSub === 'material' ? '待报工确认（N18）' : '待业务定义'}</option>
                  </select>
                </label>
                <label className="cst-field">
                  <span>用途数量 kg</span>
                  <input type="text" disabled placeholder="如 60.000000（最多六位小数）" />
                </label>
                <label className="cst-field">
                  <span>原因码</span>
                  <input type="text" disabled placeholder="不超过 64 字符" />
                </label>
                <label className="cst-field">
                  <span>原用途调整记录</span>
                  <select disabled>
                    <option>无原正事件（用途链为空）</option>
                  </select>
                </label>
                <label className="cst-field cst-field-wide">
                  <span>原因说明</span>
                  <textarea disabled placeholder="说明用途重归或反核销的业务原因" />
                </label>
              </div>
              <div className="compact-row cst-form-actions">
                <button
                  type="button"
                  className="button"
                  disabled
                  title={purposeSub === 'material' ? '用途重归写端点未建，本页不追加用途事件' : '人工用途链口径与身份未定，本页不写入'}
                >
                  {purposeSub === 'material' ? '追加用途重归' : '人工用途重归'}
                </button>
                <button
                  type="button"
                  className="button"
                  disabled
                  title={purposeSub === 'material' ? '无原正事件与报工对象，反核销写端点未建' : '人工反核销口径待业务确认，本页不写入'}
                >
                  {purposeSub === 'material' ? '撤回原用途调整' : '人工反核销'}
                </button>
              </div>
              <p className="compact-muted">
                {purposeSub === 'material'
                  ? '只调整报工记录的成本用途份额；实际耗用、库存与质量保持原样，金额须另行估值。原用途事件逐笔保留，反向同时核原事件净余与当前持有量。'
                  : '人工用途链随报工确认（N18）与人工计价口径落库后定义；当前不开放写入，不伪造份额或金额。'}
              </p>
            </section>

            <div className="compact-stack cst-right-col">
              <section className="compact-surface compact-stack" aria-label="用途链节点">
                <div className="compact-head">
                  <h3>链路节点与空态原因</h3>
                  <span className="compact-count">4 节点 · 全链未启动</span>
                </div>
                <div className="cst-flow" aria-label="用途链四节点">
                  {PURPOSE_NODES.map((n, idx) => (
                    <React.Fragment key={n.no}>
                      {idx > 0 ? (
                        <span className="cst-flow-arrow" aria-hidden="true">
                          ›
                        </span>
                      ) : null}
                      <span className="cst-flow-step" title={n.desc}>
                        <i aria-hidden="true">{n.no}</i>
                        {n.label}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
                <dl className="cst-facts">
                  {PURPOSE_NODES.map((n) => (
                    <React.Fragment key={n.no}>
                      <dt>{n.label}</dt>
                      <dd>{n.desc}</dd>
                    </React.Fragment>
                  ))}
                </dl>
                <p className="compact-muted">本轮只展示链路节点与空态原因：报工未确认 → 用途重挂无对象。</p>
              </section>

              <section className="compact-surface compact-stack" aria-label="用途链动作与边界">
                <div className="compact-head">
                  <h3>用途链动作（2 身份）</h3>
                  <span className="compact-count">写端点未建 · 全部口径保留</span>
                </div>
                <dl className="cst-facts">
                  <dt>追加用途重归</dt>
                  <dd>material.reassignUseCost · 只调报工记录用途份额，不改物量与金额</dd>
                  <dt>撤回原用途调整</dt>
                  <dd>material.reverseUseCostReallocation · 不超过原事件净余与当前持有量</dd>
                  <dt>人工用途链</dt>
                  <dd>身份与计价口径待业务定义（不计入 4 身份）</dd>
                </dl>
                <p className="compact-muted">
                  用途调整不自动生成新成本版本，不回写原已发布成本；实际耗用冲销属另一受准处置链，本页无此命令。
                </p>
              </section>
            </div>
          </div>
        </>
      ) : null}

      {tab === 'history' ? (
        <>
          <div className="cst-two-col">
            <section className="compact-surface compact-stack" aria-label="老库历史成本对照">
              <div className="compact-head">
                <h3>老库历史成本对照（cost-comparison-reality）</h3>
                <span className="compact-count">共 {periods.length} 期有盘点数据 · cost_calculation 0 版</span>
              </div>
              <div className="compact-row cst-filters">
                <label className="cst-field-inline cst-kw">
                  <span>期间</span>
                  <select
                    value={historyPeriod}
                    onChange={(e) => onHistoryPeriodChange(e.target.value)}
                    aria-label="历史成本期间"
                  >
                    {periods.length === 0 ? <option value="">读取中…</option> : null}
                    {periods.map((p) => (
                      <option key={p.period} value={p.period}>
                        {p.label}（{p.period}）
                      </option>
                    ))}
                  </select>
                </label>
                {historyLoading ? <span className="compact-muted">正在读取本期成本项…</span> : null}
                <span className="cst-spacer" />
                <button type="button" className="button" onClick={onReload}>
                  刷新
                </button>
              </div>
              <div className="compact-row cst-summary-row" aria-label="历史成本汇总">
                <span className="cst-sum-chip">
                  本期总成本 {formatMoney(centsToYuan(history?.summary.totalCents))} 元
                </span>
                <span className="cst-sum-chip">期间 {history?.period.period ?? '—'}</span>
                <span className="cst-sum-chip">
                  {history?.period.startDate ?? '—'} ~ {history?.period.endDate ?? '—'}
                </span>
                <span className="cst-sum-chip">成本项 {formatNumber(history?.summary.itemCount)} 项</span>
                <span className="cst-sum-chip">
                  新系统核算版本 {formatNumber(comparison?.summary.calculations)} 版
                </span>
              </div>
              <div className="cst-table-scroll">
                <table className="compact-dense cst-history-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>期间</th>
                      <th>起止</th>
                      <th>盘点行数</th>
                      <th>材料盘点金额（元）</th>
                      <th>说明</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonPeriods.length > 0 ? (
                      comparisonPeriods.map((p) => {
                        const meta = periods.find((x) => x.period === p.period.replace(/^(\d{4})(\d{2})$/, '$1-$2'));
                        const periodKey = meta?.period ?? p.period;
                        return (
                          <tr key={p.period} data-selected={history?.period.period === periodKey ? 'true' : undefined}>
                            <td>{periodKey}</td>
                            <td>{meta ? `${meta.startDate} ~ ${meta.endDate}` : '—'}</td>
                            <td className="cst-num">{formatNumber(p.lines)}</td>
                            <td className="cst-num">{formatMoney(centsToYuan(p.cents))}</td>
                            <td>材料成本 = 盘点明细 price×hssl</td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={5} className="cst-empty-cell">
                          暂无历史盘点成本（老库 clpdbnr 仅 202407/202408 两期有数据）
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                端点 cents 按分存储，页面换算为元展示（10,458.66 元 = 1,045,866 分；12,055.14 元 = 1,205,514 分）；新系统从未算过一版成本（cost_calculation 0 / context 0 / publication 0 / allocation 0），老库历史只作对照，不冒充已发布版本。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="本期成本项明细">
              <div className="compact-head">
                <h3>{history?.period.period ?? '本期'} 成本项明细（costHistory）</h3>
                <span className="compact-count">
                  {history ? `${history.summary.currency} · ${history.summary.itemCount} 项` : '读取中…'}
                </span>
              </div>
              <div className="cst-table-scroll">
                <table className="compact-dense cst-item-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>项目</th>
                      <th>类别</th>
                      <th>金额（元）</th>
                      <th>币种</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyItems.length > 0 ? (
                      historyItems.map((it) => (
                        <tr key={it.id}>
                          <td>{it.name}</td>
                          <td>{it.category}</td>
                          <td className="cst-num">{formatMoney(centsToYuan(it.amountCents))}</td>
                          <td>{it.currency}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="cst-empty-cell">
                          {historyLoading ? '正在读取本期成本项…' : '本期暂无成本项'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                {history?.note ??
                  '材料成本 = 盘点明细 price×hssl（clpdbnr 实测只有 202407/202408 两期有数据）；采购支出仅作参考、不计入期间总成本；人工成本未计入——produceWorkers 只有工时没有单价，折算需要业务给工价。'}
              </p>
            </section>
          </div>

          <section className="compact-surface compact-stack" aria-label="月度成本与工时底数">
            <div className="compact-head">
              <h3>月度取数与工时底数（cost-monthly）</h3>
              <span className="compact-count">
                {monthly
                  ? `工时记录 ${formatNumber(labor?.records)} · ${formatNumber(labor?.totalMinutes)} 分钟 · 人数 ${formatNumber(labor?.workers)}`
                  : '读取中…'}
              </span>
            </div>
            <div className="compact-row cst-filters">
              <label className="cst-field-inline cst-kw">
                <span>月度期间</span>
                <select
                  value={monthlyPeriod}
                  onChange={(e) => onMonthlyPeriodChange(e.target.value)}
                  aria-label="月度成本期间"
                >
                  <option value="">全部期间（不限月度）</option>
                  {periods.map((p) => (
                    <option key={p.period} value={p.period}>
                      {p.label}（{p.period}）
                    </option>
                  ))}
                </select>
              </label>
              {monthlyLoading ? <span className="compact-muted">正在读取月度取数…</span> : null}
              <span className="cst-spacer" />
              <span className="compact-muted">来源 {labor?.source ?? 'statWorkerMonthly'}</span>
            </div>
            <div className="compact-row cst-summary-row" aria-label="月度工时汇总">
              <span className="cst-sum-chip">工时记录 {formatNumber(labor?.records)} 条</span>
              <span className="cst-sum-chip">总分钟 {formatNumber(labor?.totalMinutes)}</span>
              <span className="cst-sum-chip">出勤天数 {formatNumber(labor?.activeDays)}</span>
              <span className="cst-sum-chip">人数 {formatNumber(labor?.workers)} 人</span>
              <span className="cst-sum-chip">
                单耗 {monthly?.unitConsumption ? `${monthly.unitConsumption.value} ${monthly.unitConsumption.uom}` : '不可比'}
              </span>
            </div>
            <div className="cst-subgrid">
              <div className="compact-stack">
                <div className="compact-head">
                  <h4>成本项（仅材料有源）</h4>
                  <span className="compact-count">costItems</span>
                </div>
                <div className="cst-table-scroll">
                  <table className="compact-dense cst-costitem-table" data-no-pager>
                    <thead>
                      <tr>
                        <th>科目</th>
                        <th>类别</th>
                        <th>金额（元）</th>
                        <th>来源</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(monthly?.costItems ?? []).length > 0 ? (
                        (monthly?.costItems ?? []).map((c) => (
                          <tr key={c.key}>
                            <td>{c.name}</td>
                            <td>{c.category}</td>
                            <td className="cst-num">{formatMoney(c.amount)}</td>
                            <td>{c.source}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="cst-empty-cell">
                            {monthlyLoading ? '正在读取月度成本项…' : '本期无材料成本数据（源仅部分期间有盘点明细）'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="compact-muted">
                  {monthly?.costItemsNote ??
                    '材料成本来自盘点明细；人工成本/制造费用/委外加工费库内无成本核算结果表，本页不提供。'}
                </p>
              </div>
              <div className="compact-stack">
                <div className="compact-head">
                  <h4>单耗与完工产出</h4>
                  <span className="compact-count">单位未换算</span>
                </div>
                <dl className="cst-facts">
                  <dt>单耗</dt>
                  <dd>
                    {monthly?.unitConsumption
                      ? `${monthly.unitConsumption.value} ${monthly.unitConsumption.uom}`
                      : '不可比（投入与产出主单位不一致或缺失）'}
                  </dd>
                  <dt>口径说明</dt>
                  <dd>{monthly?.unitConsumptionNote ?? '投入与产出主单位一致时才可计算单耗'}</dd>
                  <dt>完工产出</dt>
                  <dd>
                    {outputUnits.length > 0
                      ? outputUnits.map((u) => `${u.uom} ${formatNumber(u.qty)}`).join('；')
                      : '—'}
                  </dd>
                  <dt>产出说明</dt>
                  <dd>
                    {monthly?.outputNote ??
                      '完工产出取 produceFinishDetails.quantity，源表无统一单位字段，未做单位换算。'}
                  </dd>
                </dl>
              </div>
            </div>
            <div className="compact-stack">
              <div className="compact-head">
                <h4>主料投入按单位（{inputUnits.length} 种）</h4>
                <span className="compact-count">legacy.full.clckdnr 按 pubclxx.jldw 聚合</span>
              </div>
              <div className="cst-units" aria-label="主料投入按单位">
                {inputUnits.length > 0 ? (
                  inputUnits.map((u) => (
                    <span className="cst-unit" key={u.uom}>
                      <b>{u.uom}</b>
                      {formatNumber(u.qty)}
                    </span>
                  ))
                ) : (
                  <span className="compact-muted">{monthlyLoading ? '正在读取主料投入…' : '暂无主料投入记录'}</span>
                )}
              </div>
            </div>
          </section>

          <section className="compact-surface compact-stack" aria-label="可核算工单样本">
            <div className="compact-head">
              <h3>可核算工单样本（page/cost-allocation-reality）</h3>
              <span className="compact-count">
                可核算工单 {formatNumber(summary?.productionOrders)} · 有物料 {formatNumber(summary?.ordersWithItem)} · 展示前{' '}
                {orders.length} 条
              </span>
            </div>
            <div className="cst-table-scroll">
              <table className="compact-dense cst-order-table" data-no-pager>
                <thead>
                  <tr>
                    <th>工单号</th>
                    <th>物料编码</th>
                    <th>物料名称</th>
                    <th>计划数量</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length > 0 ? (
                    orders.map((o) => (
                      <tr key={o.orderNo}>
                        <td>{o.orderNo}</td>
                        <td>{o.itemCode || '—'}</td>
                        <td>{o.itemName || '—'}</td>
                        <td className="cst-num">{formatNumber(Number(o.plannedQty))}</td>
                        <td>
                          <span className="cst-badge">{o.status || 'draft'}</span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="cst-empty-cell">
                        暂无可核算工单
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="compact-muted">
              生产单 39,035 张全为 draft，其中有物料 9,870 张（其余挂 LEGACY_DEFAULT_item 锚点）；工单仅作可核算对象参考，不代表已有成本版本。
            </p>
          </section>
        </>
      ) : null}

      {drawerOpen ? (
        <aside className="compact-drawer cst-drawer" aria-label="口径与来源">
          <header>
            <strong>口径与来源</strong>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(false)}>
              关闭
            </button>
          </header>
          <div className="compact-stack">
            <section>
              <h4>真实来源与当前计数</h4>
              <ul className="cst-list">
                <li>
                  成本核算底数（GET /api/tnet/page/cost-allocation-reality）：cost_calculation{' '}
                  {formatNumber(summary?.costCalculations)} / context {formatNumber(summary?.costContexts)} / 源分摊{' '}
                  {formatNumber(summary?.sourceAllocations)} / 发布 {formatNumber(summary?.publications)} / 用途重归{' '}
                  {formatNumber(summary?.reallocations)}；production_order {formatNumber(summary?.productionOrders)} 张，有物料{' '}
                  {formatNumber(summary?.ordersWithItem)} 张。
                </li>
                <li>
                  历史成本对比（GET /api/tnet/page/cost-comparison-reality）：calculations{' '}
                  {formatNumber(comparison?.summary.calculations)} / contexts {formatNumber(comparison?.summary.contexts)} /
                  publications {formatNumber(comparison?.summary.publications)} / allocations{' '}
                  {formatNumber(comparison?.summary.allocations)}；盘点期间 {comparisonPeriods.length} 期。
                </li>
                <li>
                  月度成本与工时（GET /api/tnet/page/cost-monthly）：工时 {formatNumber(labor?.records)} 条 /{' '}
                  {formatNumber(labor?.totalMinutes)} 分钟 / {formatNumber(labor?.workers)} 人；主料投入 {inputUnits.length} 种单位；成本项{' '}
                  {(monthly?.costItems ?? []).length} 项（仅材料有源）。
                </li>
                <li>
                  历史期间成本（GET /api/tnet/page/costHistory?list=periods）：有盘点数据的期间 {periods.length} 期（2024-08 / 2024-07），金额按分存、页面换算为元。
                </li>
                <li>
                  五源取数：领料需求 {formatNumber(financeReality?.summary.requisitions)} 单 / 明细{' '}
                  {formatNumber(financeReality?.summary.requisitionLines)} 行（finance-reality-summary）；委外加工费{' '}
                  {formatNumber(subcontract?.total)} 组 / {formatMoney(subcontract?.feeTotal)} 元 / {formatNumber(subcontract?.productCount)}{' '}
                  个产品（subcontract-bill?view=cost）；模具主档 {formatNumber(mold?.summary.molds)} 副 / 使用{' '}
                  {formatNumber(mold?.summary.uses)}（mold-trial-summary）。
                </li>
              </ul>
            </section>

            <section>
              <h4>五源头与口径缺口</h4>
              <ul className="cst-list">
                {sourceRows.map((row) => (
                  <li key={row.key}>
                    {row.name}（{row.status}，{row.owner}）：{row.basis}。{row.desc}
                  </li>
                ))}
              </ul>
              <p className="compact-muted">本期金额口径未定前保持「—」，无源不补零；能源/委外新表未建。</p>
            </section>

            <section>
              <h4>5 步路线与责任岗</h4>
              <ul className="cst-list">
                {COSTING_STEPS.map((s) => (
                  <li key={s.no}>
                    0{s.no} {s.label}（{s.owner}）：{s.desc}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>用途链节点与规则</h4>
              <ul className="cst-list">
                {PURPOSE_NODES.map((n) => (
                  <li key={n.no}>
                    0{n.no} {n.label}：{n.desc}
                  </li>
                ))}
                <li>用途链守恒：总份额不变，反向不超过原事件净余与当前持有量；只调报工记录用途，不改物量、库存与金额。</li>
                <li>材料用途链需 N18 正式报工落库（production_report 290,635 全 draft）；人工用途链随人工计价口径待业务定义。</li>
              </ul>
            </section>

            <section>
              <h4>四组 {COSTING_TOTAL_IDENTITIES} 身份与写端点边界</h4>
              <ul className="cst-list">
                {COSTING_GROUPS.map((g) => (
                  <li key={g.key}>
                    {g.name}（{g.count} 个身份）：{g.scope}
                  </li>
                ))}
              </ul>
              <ul className="cst-list">
                {COSTING_ACTIONS.map((a) => (
                  <li key={a.key}>
                    {a.name}（{a.identity}）：{a.hint}
                  </li>
                ))}
              </ul>
              <p className="compact-muted">
                成本 12 表全 0（{COST_TABLES.map((t) => t.name).join(' / ')}）；服务端现有 cost/calculateDraft（按出库部门 ckbmdm 归属）与 confirm 语义是费用归属草稿确认，不是完整五源成本计算；五源/冻结/发布/用途重归写端点未建，全部写动作禁用。
              </p>
            </section>

            <section>
              <h4>未知回执与缺源</h4>
              <ul className="cst-list">
                <li>缺源交原责任岗补证，缺项不按 0 计入完整总额；已知 0、未读、无读取权与不适用分开。</li>
                <li>完整才冻结版本；缺源只产生预览、无计算 ID。发布须核独立批准、当前发布记录（CAS）与预算，不自动过总账或结账。</li>
                <li>原冻结版本与发布记录始终可追溯；来源变化需重新准备新计算，不覆盖原档。</li>
              </ul>
            </section>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
