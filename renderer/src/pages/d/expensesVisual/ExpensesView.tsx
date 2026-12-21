import React from 'react';
import { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import Pager from '../../../components/visualShared/Pager';
import ExpensesRealityReview from './ExpensesRealityReview';
import type {
  EmployeeRosterResponse,
  EmployeeRosterRow,
  ExpensesSummary,
  ExpensesSummaryResponse,
} from './expensesApi';

export type ExpensesTab = 'docs' | 'approval' | 'lifecycle';
export type ExpenseNature = 'external' | 'employee' | 'internal';
export type DocStatusFilter = 'all' | 'draft' | 'submitted' | 'approved' | 'restricted' | 'reversed';
export type NatureFilter = 'all' | ExpenseNature;

export const ROSTER_PAGE_SIZE = 8;

export const EXPENSES_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '核算成本与用途', hint: 'FIN-05 · N47', state: 'todo', route: '/page/costing' },
  {
    no: 2,
    label: '办理费用与员工报销',
    hint: 'FIN-07 · N71 · 旁路承接',
    state: 'current',
    route: '/page/expenses',
  },
  { no: 3, label: '安排收付票据与计划', hint: 'FIN-04 · N45 · 付款核销', state: 'todo', route: '/page/payments' },
];

export const EXPENSE_ROLES = ['费用经办', '财务复核（独立批准）', '审计（只读）'] as const;

export const DOC_STATUS_FILTERS: Array<{ key: DocStatusFilter; label: string }> = [
  { key: 'all', label: '全部状态' },
  { key: 'draft', label: '草稿' },
  { key: 'submitted', label: '待批准' },
  { key: 'approved', label: '已批准' },
  { key: 'restricted', label: '已限制' },
  { key: 'reversed', label: '已冲销' },
];

export const EXPENSE_NATURES: Array<{
  key: ExpenseNature;
  label: string;
  debt: string;
  desc: string;
}> = [
  {
    key: 'external',
    label: '外部应付',
    debt: '产生外部贸易债务',
    desc: '对合作方 / 供应商的外部应付；付款核销另在资金岗的实际收付页办理，不在本页付款。',
  },
  {
    key: 'employee',
    label: '员工报销',
    debt: '债务转换（不走往来贸易结算）',
    desc: '对内部员工的报销债务；报销受益员工取真实员工主档，不是账号或供应商。',
  },
  {
    key: 'internal',
    label: '内部预提',
    debt: '无外部贸易债务',
    desc: '内部预提只影响成本归属与期间，不产生外部债务，不进入外部结算。',
  },
];

export const NATURE_FILTERS: Array<{ key: NatureFilter; label: string }> = [
  { key: 'all', label: '全部性质' },
  { key: 'external', label: '外部应付' },
  { key: 'employee', label: '员工报销' },
  { key: 'internal', label: '内部预提' },
];

export const EXPENSE_STEPS: Array<{ no: number; label: string; owner: string; desc: string }> = [
  {
    no: 1,
    label: '费用单（填写费用）',
    owner: '费用经办岗',
    desc: '核费用性质三分类（外部应付 / 员工报销 / 内部预提）、法人币种、当事方、证据修订与依据；三性质字段条件互斥，填完存草稿。',
  },
  {
    no: 2,
    label: '报销草稿（提交 / 财务独立批准）',
    owner: '费用经办 → 财务复核岗',
    desc: '草稿只产生未批准修订；独立批准人 ≠ 编制人；批准不能从原修订迁移到新修订，新修订须重新批准。',
  },
  {
    no: 3,
    label: '生效与支付（正式费用）',
    owner: '财务复核 → 资金岗',
    desc: '依原批准登记正式费用并生成生命周期控制（active）；支付与付款核销由资金岗另办，本页不代付款。',
  },
  {
    no: 4,
    label: '生命周期（限制 / 恢复 / 冲销 / 替代）',
    owner: '财务复核岗 / 审计（只读）',
    desc: '限制未来新用途、恢复未来资格、冲销原费用、以获准新费用替代——四动作各有独立效力与门槛，不混一个作废。',
  },
  {
    no: 5,
    label: '分摊与衔接（模具费用 / 客户利息）',
    owner: '模具岗 / 成本岗 / 客户利息岗',
    desc: '模具维修费用按既有维护费用基准同币分配；客户逐日利息固定 customer 范围、只作管理观察或合同费用草算，不直接收款。',
  },
];

export const APPROVAL_FLOW = ['草稿', '提交', '财务批准（独立）', '生效', '支付（另在收付页办理）'] as const;
// P46：3 节点子链路（节点2 route=/page/expenses 自指本页 + hint「FIN-07 · N71 · 旁路承接」、节点1/3 相邻段换名、hint 全为 FIN-0x · Nxx）整条不画；
// 常量保留导出供引用。
export const EXPENSES_BOUNDARY = '本页分清外部应付、员工报销与内部预提；费用控制不发放付款退款，费用单、报销草算与批准、生命周期分见下方三页签。';

export const QUEUE_BUCKETS: Array<{ key: string; label: string; source: string }> = [
  { key: 'pending', label: '待批准', source: '已提交未批准 · 依赖费用单' },
  { key: 'approved', label: '已批准', source: '已登记正式费用 · 依赖生命周期控制' },
  { key: 'restricted', label: '已限制', source: '限制未来新用途 · 依赖生命周期控制' },
  { key: 'reversed', label: '已冲销', source: '冲销原费用 · 依赖生命周期事件' },
];

export const EXPENSE_COMMANDS: Array<{
  command: string;
  label: string;
  effect: string;
  state: '办理尚未开放' | '本页不办理';
}> = [
  { command: 'expense.createDraft', label: '建费用草稿', effect: '保存完整草稿（三性质字段条件互斥）', state: '办理尚未开放' },
  { command: 'expense.reviseDraft', label: '保存新修订', effect: '新修订使原批准失效，不改原历史', state: '办理尚未开放' },
  { command: 'expense.approvePost', label: '依原批准登记费用', effect: '独立批准人 ≠ 编制人，核对版本后登记正式费用', state: '办理尚未开放' },
  { command: 'expense.restrict', label: '限制未来新用途', effect: '仅限制后续用途，不改原费用金额', state: '办理尚未开放' },
  { command: 'expense.restoreApproved', label: '恢复未来资格', effect: '恢复后续使用资格，保留原控制事件', state: '办理尚未开放' },
  { command: 'expense.reverseApproved', label: '冲销原费用', effect: '冲销原已批准费用并留财务处置', state: '办理尚未开放' },
  { command: 'expense.replaceApproved', label: '以获准新费用替代', effect: '原费用转已被替代，新费用须另有获准', state: '办理尚未开放' },
  { command: 'mold.recordMaintenanceExpense', label: '办理模具费用', effect: '既有维护费用基准、同币分配、原反向，不代维护验收', state: '本页不办理' },
  { command: 'interest.calculateDaily', label: '保存逐日利息草算', effect: '固定 customer 范围，管理观察或合同费用草算，不直接收款', state: '本页不办理' },
];

export const LIFECYCLE_STATES: Array<{ key: string; label: string; desc: string }> = [
  { key: 'active', label: '可用于后续业务', desc: '已依原批准登记正式费用，后续用途按本状态核占用。' },
  { key: 'restricted', label: '已限制新用途', desc: '限制后续新增用途，原费用金额不因此改变。' },
  { key: 'reversed', label: '已冲销', desc: '原费用被冲销，留独立冲销回执与财务处置。' },
  { key: 'superseded', label: '已被新费用替代', desc: '由获准新费用替代，新旧各留版本与效力。' },
];

export const LIFECYCLE_ACTIONS: Array<{ key: string; label: string; hint: string }> = [
  { key: 'restrict', label: '限制', hint: '办理尚未开放' },
  { key: 'restore', label: '恢复', hint: '办理尚未开放' },
  { key: 'reverse', label: '冲销', hint: '办理尚未开放' },
  { key: 'replace', label: '替代', hint: '办理尚未开放' },
];

export const VALIDATION_RULES: Array<{ name: string; rule: string }> = [
  { name: '内部预提', rule: '无外部贸易债务：不生成外部应付，不走往来贸易结算。' },
  { name: '信用抵减', rule: '只冲同法人 / 同币 / 同性质的原费用，跨法人或跨币种不互抵。' },
  { name: '金额上限', rule: '抵减金额不得超过原费用净额；金额最多四位小数。' },
  { name: '批准人', rule: '批准人 ≠ 编制人：财务复核岗与费用经办岗分离，服务端强制。' },
  { name: '修订批准', rule: '准确修订的批准不能迁移到下一修订；新修订须重新独立批准。' },
];

export const MOLD_DIMENSION: Array<{ k: string; v: string }> = [
  { k: '办理口径', v: '既有维护的费用基准、同币分配、原反向；不代维护验收' },
  { k: '办理状态', v: '模具费用登记本页不办理（原本地模型已移除）' },
  { k: '现有记录', v: '模具维修费用分摊 0 条' },
];

export const INTEREST_DIMENSION: Array<{ k: string; v: string }> = [
  { k: '范围', v: '固定客户范围，客户逐日利息' },
  { k: '用途', v: '只作管理观察或合同费用草算，不直接收款' },
  { k: '办理状态', v: '逐日利息计算本页不办理（原本地模型已移除）' },
];

export const READ_SCOPE_CASES: Array<{ name: string; state: string; desc: string }> = [
  { name: '受准资料齐备', state: '待真实费用单', desc: '有受准来源资料夹且原件读齐才可核对费用内容。' },
  { name: '来源缺页', state: '待真实费用单', desc: '来源资料缺页时不得推定费用金额或批准结论。' },
  { name: '原件未读齐', state: '待真实费用单', desc: '原件未读齐前不展示费用明细与占用明细。' },
  { name: '实际影响期间关闭', state: '待真实费用单', desc: '影响期间已关闭时按关闭口径只读核对，不重开期间。' },
  { name: '缺当前目的读取权', state: '待真实费用单', desc: '缺本目的读取权时遮蔽费用金额、员工与收款方资料、原单据与回执。' },
];

export const DRAWER_ENTRY: Array<{ k: string; v: string }> = [
  { k: '入口说明', v: '入口是否进菜单第 8 页签「费用与报销」待业务拍板' },
  { k: '菜单现状', v: '菜单资金与核销 7 页签暂不含本页' },
  { k: '现存入口', v: '结算页分流（员工报销 / 内部预提）与岗位流程入口' },
];

export const UNKNOWN_RECEIPT_NOTES = [
  '原尝试回执未知时保留原身份、原请求号与冻结输入，不换键重做；须按原请求号向服务端对账。',
  '页面勾选只是查阅，不代审批、不代来源证明；审批与冲销须留回执。',
  '任一计数缺失时不推断、不补 0：空态写明暂无记录与办理去向。',
];

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US');
}

export interface ExpensesViewProps {
  tab: ExpensesTab;
  onTabChange: (tab: ExpensesTab) => void;
  loading: boolean;
  error: string | null;
  onReload: () => void;
  summary: ExpensesSummaryResponse | null;
  roster: EmployeeRosterResponse | null;
  rosterLoading: boolean;
  rosterKeyword: string;
  onRosterKeywordChange: (value: string) => void;
  rosterOffset: number;
  onRosterOffsetChange: (offset: number) => void;
  docStatus: DocStatusFilter;
  onDocStatusChange: (status: DocStatusFilter) => void;
  natureFilter: NatureFilter;
  onNatureFilterChange: (nature: NatureFilter) => void;
  drawerOpen: boolean;
  onDrawerOpenChange: (open: boolean) => void;
}

function sum(s: ExpensesSummary | null): ExpensesSummary | null {
  return s;
}

export default function ExpensesView(props: ExpensesViewProps) {
  const {
    tab,
    onTabChange,
    loading,
    error,
    onReload,
    summary,
    roster,
    rosterLoading,
    rosterKeyword,
    onRosterKeywordChange,
    rosterOffset,
    onRosterOffsetChange,
    docStatus,
    onDocStatusChange,
    natureFilter,
    onNatureFilterChange,
    drawerOpen,
    onDrawerOpenChange,
  } = props;

  const s = sum(summary?.summary ?? null);
  const docCount = s ? s.expenseDocuments : null;
  const controlCount = s ? s.lifecycleControls : null;
  const eventCount = s ? s.lifecycleEvents : null;
  const freightCount = s ? s.freightApplications : null;
  const commissionCount = s ? s.commissionAllocations : null;
  const moldCount = s ? s.moldMaintenanceAllocations : null;
  const legacyCatalog = s ? s.legacyFeeCatalog : null;
  const legacyDetails = s ? s.legacyFeeDetails : null;
  const employeeCount = s ? s.employees : null;

  const activeCount = roster?.summary.active ?? null;
  const leftCount = roster?.summary.left ?? null;
  const deptCount = roster?.summary.departments ?? null;

  const statusLabel = DOC_STATUS_FILTERS.find((f) => f.key === docStatus)?.label ?? '全部状态';
  const natureLabel = NATURE_FILTERS.find((f) => f.key === natureFilter)?.label ?? '全部性质';

  const hasRosterKeyword = rosterKeyword.trim() !== '';
  const rosterTotal = roster
    ? roster.summary.status === 'active'
      ? roster.summary.active
      : roster.summary.employees
    : 0;
  const rosterRows: EmployeeRosterRow[] = roster?.rows ?? [];
  const safeOffset = Math.min(Math.max(0, rosterOffset), Math.max(0, rosterTotal - 1));
  const rosterPage = Math.floor(safeOffset / ROSTER_PAGE_SIZE) + 1;
  const rosterPages = Math.max(1, Math.ceil(rosterTotal / ROSTER_PAGE_SIZE));

  const zeroDocs = docCount === 0;

  return (
    <div className="exw-page compact-stack">
      <p className="exw-boundary" data-testid="expenses-boundary">{EXPENSES_BOUNDARY}</p>
      <ExpensesRealityReview />

      <header className="compact-surface compact-stack exw-head">
        <div className="compact-head">
          <div className="exw-title">
            <p className="exw-kicker">资金与核销 · 费用与员工报销</p>
            <h1>费用与员工报销控制台</h1>
          </div>
          <div className="compact-row exw-head-actions">
            <a className="exw-link" href="#/page/costing">
              ← 上一环节：成本核算与用途链
            </a>
            <a className="exw-link" href="#/page/period-close">
              下一环节：期间结账与受控更正 →
            </a>
            <button type="button" className="button" onClick={onReload}>
              刷新
            </button>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(true)}>
              口径与来源
            </button>
          </div>
        </div>

        <div className="exw-stats">
          <div className="exw-stat">
            <small>费用单</small>
            <strong>{formatNumber(docCount)}</strong>
            <span>费用单登记 {formatNumber(docCount)} 张</span>
          </div>
          <div className="exw-stat">
            <small>草稿</small>
            <strong>{formatNumber(docCount === null ? null : 0)}</strong>
            <span>费用相关记录暂无数据 · 无未批准修订</span>
          </div>
          <div className="exw-stat">
            <small>已批准</small>
            <strong>{formatNumber(controlCount === null ? null : 0)}</strong>
            <span>生命周期控制 {formatNumber(controlCount)} 条</span>
          </div>
          <div className="exw-stat">
            <small>员工</small>
            <strong>{formatNumber(employeeCount)}</strong>
            <span>
              员工主档 · 在岗 {formatNumber(activeCount)} / 离职 {formatNumber(leftCount)}
            </span>
          </div>
        </div>

        <div className="exw-roles" aria-label="相关岗位">
          <span className="exw-role-label">身份</span>
          {EXPENSE_ROLES.map((role) => (
            <span className="exw-role" key={role}>
              {role}
            </span>
          ))}
        </div>

        <p className="compact-muted">
          本页展示费用与员工报销现有数据：费用单 {formatNumber(docCount)} · 生命周期控制{' '}
          {formatNumber(controlCount)} · 生命周期事件 {formatNumber(eventCount)} · 运费申请 {formatNumber(freightCount)} · 提成分摊 {formatNumber(commissionCount)} ·{' '}
          模具维修分摊 {formatNumber(moldCount)} 条；历史其他销售费用目录 {formatNumber(legacyCatalog)} 行 / 明细 {formatNumber(legacyDetails)} 行仅为结构占位（未导数据）；员工 {formatNumber(employeeCount)} 人（在岗 {formatNumber(activeCount)} / 离职 {formatNumber(leftCount)}，部门 {formatNumber(deptCount)} 个）。
        </p>
        {loading ? (
          <p className="compact-muted" role="status">
            正在读取费用与报销口径与员工主档…
          </p>
        ) : null}
      </header>

      <div className="compact-tabs exw-tabs" role="tablist" aria-label="费用与员工报销分区">
        <button type="button" role="tab" aria-selected={tab === 'docs'} onClick={() => onTabChange('docs')}>
          ① 费用单（列表 / 新建）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'approval'} onClick={() => onTabChange('approval')}>
          ② 报销草算与批准（草稿 / 独立批准）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'lifecycle'} onClick={() => onTabChange('lifecycle')}>
          ③ 生命周期（限制 / 恢复 / 冲销 / 替代）
        </button>
      </div>

      {error ? (
        <section className="compact-surface exw-error" role="alert">
          <strong>费用与员工报销数据读取失败</strong>
          <p>{error}</p>
          <button type="button" className="button" onClick={onReload}>
            重新读取
          </button>
        </section>
      ) : null}

      {tab === 'docs' ? (
        <div className="exw-two-col">
          <div className="compact-stack exw-left-col">
            <section className="compact-surface compact-stack" aria-label="费用单列表">
              <div className="compact-head">
                <h3>费用单</h3>
                <span className="compact-count">
                  expenses-summary {formatNumber(docCount)} 单 · 员工 {formatNumber(employeeCount)} 人
                </span>
              </div>
              <div className="compact-row exw-filters" role="group" aria-label="费用单状态筛选">
                <span className="exw-filter-label">状态</span>
                {DOC_STATUS_FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    className={`exw-chip${docStatus === f.key ? ' is-active' : ''}`}
                    aria-pressed={docStatus === f.key}
                    onClick={() => onDocStatusChange(f.key)}
                  >
                    {f.label}
                  </button>
                ))}
                <span className="exw-spacer" />
                <button
                  type="button"
                  className="button primary"
                  disabled
                  title="费用单新建等办理尚未开放，入口暂不可用"
                >
                  ＋ 新建费用单
                </button>
              </div>
              <div className="compact-row exw-filters" role="group" aria-label="费用单性质筛选">
                <span className="exw-filter-label">性质</span>
                {NATURE_FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    className={`exw-chip${natureFilter === f.key ? ' is-active' : ''}`}
                    aria-pressed={natureFilter === f.key}
                    onClick={() => onNatureFilterChange(f.key)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="exw-table-scroll">
                <table className="compact-dense exw-doc-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>单号</th>
                      <th>性质</th>
                      <th>金额 / 币种</th>
                      <th>当事方</th>
                      <th>状态</th>
                      <th>版本</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={6} className="exw-empty-cell">
                        {loading
                          ? '正在读取费用单…'
                          : zeroDocs
                            ? `暂无费用单（费用相关记录 ${formatNumber(docCount)} 条；原本地合成费用单与草稿已移除；当前筛选：${statusLabel} / ${natureLabel}）`
                            : `费用单 ${formatNumber(docCount)} 张需接写端点后列表读取；当前筛选：${statusLabel} / ${natureLabel}`}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                现有数据：费用单 {formatNumber(docCount)} 张；员工 {formatNumber(employeeCount)} 人（在岗 {formatNumber(activeCount)} / 离职{' '}
                {formatNumber(leftCount)}）；费用类别目录待业务给真源（本地只认「差旅与业务费用」）。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="费用性质与去向">
              <div className="compact-head">
                <h3>费用性质三分类与去向</h3>
                <span className="compact-count">外部应付 / 员工报销 / 内部预提 · 字段条件互斥</span>
              </div>
              <div className="exw-table-scroll">
                <table className="compact-dense exw-nature-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>费用性质</th>
                      <th>债务去向</th>
                      <th>办理说明</th>
                    </tr>
                  </thead>
                  <tbody>
                    {EXPENSE_NATURES.map((n) => (
                      <tr key={n.key}>
                        <td className="exw-strong">{n.label}</td>
                        <td>{n.debt}</td>
                        <td>{n.desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                员工报销与内部预提由结算页分流至本页：员工报销债务由费用单据转换产生，内部预提没有外部贸易债务、不走往来贸易结算。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="模具费用与客户利息">
              <div className="compact-head">
                <h3>模具费用归属与客户逐日利息</h3>
                <span className="compact-count">
                  模具维修费用分摊 {formatNumber(moldCount)} 条 · 办理尚未开放
                </span>
              </div>
              <div className="exw-split-2">
                <div className="exw-mini-card">
                  <h4>模具费用归属</h4>
                  <dl className="exw-facts">
                    {MOLD_DIMENSION.map((x) => (
                      <React.Fragment key={x.k}>
                        <dt>{x.k}</dt>
                        <dd>{x.v}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                </div>
                <div className="exw-mini-card">
                  <h4>客户逐日利息</h4>
                  <dl className="exw-facts">
                    {INTEREST_DIMENSION.map((x) => (
                      <React.Fragment key={x.k}>
                        <dt>{x.k}</dt>
                        <dd>{x.v}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                </div>
              </div>
              <div className="compact-row exw-form-actions">
                <button
                  type="button"
                  className="button"
                  disabled
                  title="模具费用办理尚未开放，按钮暂不可用"
                >
                  办理模具费用
                </button>
                <button
                  type="button"
                  className="button"
                  disabled
                  title="逐日利息草算尚未开放，按钮暂不可用"
                >
                  保存逐日利息草算
                </button>
              </div>
            </section>
          </div>

          <div className="compact-stack exw-right-col">
            <section className="compact-surface compact-stack" aria-label="新建费用单">
              <div className="compact-head">
                <h3>新建费用单</h3>
                <span className="compact-count">草稿 · 办理尚未开放 · 表单禁用</span>
              </div>
              <div className="exw-form-grid">
                <label className="exw-field">
                  <span>费用性质</span>
                  <select disabled defaultValue="external" aria-label="费用性质">
                    {EXPENSE_NATURES.map((n) => (
                      <option key={n.key} value={n.key}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="exw-field">
                  <span>受准费用类别</span>
                  <select disabled defaultValue="travel" aria-label="受准费用类别">
                    <option value="travel">差旅与业务费用（待业务建目录）</option>
                  </select>
                </label>
                <label className="exw-field">
                  <span>金额（原币）</span>
                  <input type="text" disabled placeholder="正数，最多四位小数" aria-label="费用金额" />
                </label>
                <label className="exw-field">
                  <span>币种</span>
                  <select disabled defaultValue="CNY" aria-label="币种">
                    <option value="CNY">CNY</option>
                  </select>
                </label>
                <label className="exw-field">
                  <span>当事方</span>
                  <input type="text" disabled placeholder="合作方 / 报销受益员工 / 预提依据" aria-label="当事方" />
                </label>
                <label className="exw-field">
                  <span>证据修订</span>
                  <input type="text" disabled placeholder="已完成上传且有权使用的证据修订" aria-label="证据修订" />
                </label>
                <label className="exw-field exw-field-full">
                  <span>分摊去向</span>
                  <input type="text" disabled placeholder="模具 / 成本岗分摊另办，本页只登记费用" aria-label="分摊去向" />
                </label>
              </div>
              <div className="compact-row exw-form-actions">
                <button
                  type="button"
                  className="button"
                  disabled
                  title="存草稿尚未开放"
                >
                  存草稿
                </button>
                <button
                  type="button"
                  className="button primary"
                  disabled
                  title="提交批准尚未开放"
                >
                  提交批准
                </button>
              </div>
              <p className="compact-muted">
                批准人 ≠ 编制人（财务复核与费用经办分离）；三性质字段条件互斥（普通费用不填运输上下文，运输须回原运输上下文）；表单禁用，不保存假草稿。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="报销受益员工（真实员工主档）">
              <div className="compact-head">
                <h3>报销受益员工（真实员工主档）</h3>
                <span className="compact-count">
                  {roster
                    ? `在岗 ${formatNumber(roster.summary.active)} / 全量 ${formatNumber(roster.summary.employees)}（离职 ${formatNumber(roster.summary.left)}）`
                    : '读取中…'}
                </span>
              </div>
              <div className="compact-row exw-filters">
                <label className="exw-field-inline exw-kw">
                  <span>员工</span>
                  <input
                    type="text"
                    value={rosterKeyword}
                    onChange={(e) => onRosterKeywordChange(e.target.value)}
                    placeholder="姓名 / 员工码，如 仇广霞 / 190320005"
                    aria-label="在岗员工搜索"
                  />
                </label>
                {rosterKeyword ? (
                  <button type="button" className="button" onClick={() => onRosterKeywordChange('')}>
                    清除筛选
                  </button>
                ) : null}
              </div>
              <div className="exw-table-scroll">
                <table className="compact-dense exw-roster-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>员工码</th>
                      <th>姓名</th>
                      <th>部门</th>
                      <th>在职岗位</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rosterRows.length > 0 ? (
                      rosterRows.map((r) => (
                        <tr key={`${r.code}-${r.name}`}>
                          <td>{r.code}</td>
                          <td>{r.name}</td>
                          <td>{r.department}</td>
                          <td>{r.positions.length > 0 ? r.positions.map((p) => p.name).join(' / ') : '—'}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="exw-empty-cell">
                          {rosterLoading
                            ? '正在读取员工主档…'
                            : roster
                              ? rosterKeyword
                                ? '没有符合条件的在岗员工（按姓名或员工码搜索）'
                                : '暂无在岗员工记录'
                              : '正在读取员工主档…'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {roster && !hasRosterKeyword && rosterTotal > ROSTER_PAGE_SIZE ? (
                <Pager
                  page={rosterPage}
                  pages={rosterPages}
                  onChange={(p: number) => onRosterOffsetChange(Math.max(0, (p - 1) * ROSTER_PAGE_SIZE))}
                  total={rosterTotal}
                  unit="名在岗员工"
                  size={ROSTER_PAGE_SIZE}
                  label="在岗员工分页"
                />
              ) : null}
              {roster && hasRosterKeyword ? (
                <p className="compact-muted">
                  搜索「{rosterKeyword}」命中 {rosterRows.length} 行（按姓名 / 员工码匹配，最多显示 50 行）；清除筛选可回到按页浏览。
                </p>
              ) : null}
              <p className="compact-muted">
                来源：在岗员工主档，只作报销受益员工的对照来源；员工主档部分姓名含备注、部分落在迁移兜底部门，按部门筛选后再选人；员工不是账号或供应商，不按岗位编造人员。
              </p>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'approval' ? (
        <div className="exw-two-col">
          <div className="compact-stack exw-left-col">
            <section className="compact-surface compact-stack" aria-label="报销草算与批准">
              <div className="compact-head">
                <h3>报销草算与批准</h3>
                <span className="compact-count">办理动作尚未开放</span>
              </div>
              <div className="exw-flow" aria-label="报销办理流程">
                {APPROVAL_FLOW.map((x, i) => (
                  <React.Fragment key={x}>
                    {i > 0 ? <span className="exw-arrow" aria-hidden="true">›</span> : null}
                    <span className="exw-flow-node">{x}</span>
                  </React.Fragment>
                ))}
              </div>
              <div className="exw-table-scroll">
                <table className="compact-dense exw-draft-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>单号</th>
                      <th>申请人</th>
                      <th>性质</th>
                      <th>金额</th>
                      <th>证据</th>
                      <th>状态</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={7} className="exw-empty-cell">
                        暂无草稿（费用单 {formatNumber(docCount)} 条；费用办理尚未开放，从未写入；原本地合成草稿已移除）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                后续开放顺序：新建草稿、修订草稿、依原批准登记费用（含版本核对与原请求号）；新建与修订只产生草稿，不产生正式费用或生命周期控制。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="费用办理与开放状态">
              <div className="compact-head">
                <h3>费用办理与开放状态</h3>
                <span className="compact-count">7 个办理待开放 · 2 个本页不办理</span>
              </div>
              <div className="exw-table-scroll">
                <table className="compact-dense exw-command-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>命令</th>
                      <th>动作</th>
                      <th>效力说明</th>
                      <th>服务端状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {EXPENSE_COMMANDS.map((c) => (
                      <tr key={c.command}>
                        <td className="exw-code">{c.command}</td>
                        <td>{c.label}</td>
                        <td>{c.effect}</td>
                        <td>
                          <span className={`exw-pill${c.state === '本页不办理' ? '' : ' is-accent'}`}>{c.state}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                新建草稿、修订草稿、批准入账、限制、恢复、冲销、替代七个办理动作的服务端处理尚未开放；模具费用登记与逐日利息不在本页办理。
              </p>
            </section>
          </div>

          <div className="compact-stack exw-right-col">
            <section className="compact-surface compact-stack" aria-label="草稿队列">
              <div className="compact-head">
                <h3>草稿队列</h3>
                <span className="compact-count">费用单 {formatNumber(docCount)} · 生命周期事件 {formatNumber(eventCount)}</span>
              </div>
              <div className="exw-queue-grid">
                {QUEUE_BUCKETS.map((b) => (
                  <div className="exw-queue-card" key={b.key}>
                    <small>{b.label}</small>
                    <strong>0</strong>
                    <span>{b.source}</span>
                  </div>
                ))}
              </div>
              <p className="compact-muted">
                草稿、批准、生效与支付分层：草稿只产生未批准修订；生效依原批准登记正式费用；支付由资金岗在实际收付页另办。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="批准动作">
              <div className="compact-head">
                <h3>独立批准与退回</h3>
                <span className="compact-count">办理尚未开放 · 表单禁用</span>
              </div>
              <div className="exw-form-grid">
                <label className="exw-field">
                  <span>草稿 / 修订号</span>
                  <input type="text" disabled placeholder="提交后自动生成" aria-label="草稿修订号" />
                </label>
                <label className="exw-field">
                  <span>批准说明</span>
                  <input type="text" disabled placeholder="非空依据说明" aria-label="批准说明" />
                </label>
              </div>
              <div className="compact-row exw-form-actions">
                <button
                  type="button"
                  className="button primary"
                  disabled
                  title="提交批准尚未开放"
                >
                  提交批准
                </button>
                <button
                  type="button"
                  className="button"
                  disabled
                  title="退回草稿尚未开放"
                >
                  退回草稿
                </button>
              </div>
              <ul className="exw-list">
                <li>独立批准：批准人 ≠ 编制人（财务复核岗与费用经办岗分离），服务端强制校验。</li>
                <li>准确修订的批准不能迁移到下一修订；新修订须重新审核。</li>
                <li>原尝试回执未知时保留原身份、原请求号与冻结输入，不换键重做。</li>
              </ul>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'lifecycle' ? (
        <div className="exw-two-col">
          <div className="compact-stack exw-left-col">
            <section className="compact-surface compact-stack" aria-label="费用生命周期">
              <div className="compact-head">
                <h3>生命周期</h3>
                <span className="compact-count">active / restricted / reversed / superseded</span>
              </div>
              <div className="exw-life-legend">
                {LIFECYCLE_STATES.map((st) => (
                  <span className="exw-pill is-accent" key={st.key} title={st.desc}>
                    {st.key} · {st.label}
                  </span>
                ))}
              </div>
              <div className="exw-table-scroll">
                <table className="compact-dense exw-life-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>单号</th>
                      <th>状态</th>
                      <th>净额</th>
                      <th>版本</th>
                      <th>操作人</th>
                      <th>时间</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={6} className="exw-empty-cell">
                        暂无生命周期记录（生命周期控制 {formatNumber(controlCount)} 条 / 生命周期事件 {formatNumber(eventCount)} 条；限制、恢复、冲销、替代办理尚未开放；原本地生命周期矩阵已移除）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="compact-row exw-form-actions">
                {LIFECYCLE_ACTIONS.map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    className="button"
                    disabled
                    title={`${a.hint}，动作禁用`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              <p className="compact-muted">
                四动作各有独立效力：限制只限后续新用途；恢复只恢复未来资格；冲销独立回执；替代使原费用转 superseded 且新费用须另有获准；不混一个「作废」。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="费用来源与读取情形">
              <div className="compact-head">
                <h3>费用来源与读取情形</h3>
                <span className="compact-count">受控来源资料夹（非权限开关）· 当前无真实费用单</span>
              </div>
              <div className="exw-table-scroll">
                <table className="compact-dense exw-scope-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>读取情形</th>
                      <th>当前状态</th>
                      <th>含义</th>
                    </tr>
                  </thead>
                  <tbody>
                    {READ_SCOPE_CASES.map((c) => (
                      <tr key={c.name}>
                        <td className="exw-strong">{c.name}</td>
                        <td>{c.state}</td>
                        <td>{c.desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                缺源与读取权分别核对，不从页面可见推定可办理：当前没有费用单，不对任一情形作判定；缺当前目的读取权时遮蔽费用金额、员工与收款方资料、原单据、占用明细及原回执。费用经办、本人 / 获授权代办、部门审核、财务独立复核仅为职责说明，无固定角色编号。
              </p>
            </section>
          </div>

          <div className="compact-stack exw-right-col">
            <section className="compact-surface compact-stack" aria-label="校验规则">
              <div className="compact-head">
                <h3>校验规则</h3>
                <span className="compact-count">服务端保留 · 5 条硬约束</span>
              </div>
              <dl className="exw-facts">
                {VALIDATION_RULES.map((r) => (
                  <React.Fragment key={r.name}>
                    <dt>{r.name}</dt>
                    <dd>{r.rule}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </section>

            <section className="compact-surface compact-stack" aria-label="入口归位">
              <div className="compact-head">
                <h3>入口说明</h3>
                <span className="compact-count">入口是否进菜单待业务确认</span>
              </div>
              <dl className="exw-facts">
                {DRAWER_ENTRY.map((x) => (
                  <React.Fragment key={x.k}>
                    <dt>{x.k}</dt>
                    <dd>{x.v}</dd>
                  </React.Fragment>
                ))}
              </dl>
              <p className="compact-muted">
                本页可从结算页分流进入（员工报销与内部预提）；入口是否进菜单第 8 页签待业务确认。
              </p>
            </section>
          </div>
        </div>
      ) : null}

      {drawerOpen ? (
        <aside className="compact-drawer exw-drawer" aria-label="口径与来源">
          <header>
            <strong>口径与来源</strong>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(false)}>
              关闭
            </button>
          </header>
          <div className="compact-stack">
            <section>
              <h4>现有数据与当前计数</h4>
              <ul className="exw-list">
                <li>
                  费用与报销记录：费用单 {formatNumber(docCount)} / 生命周期控制{' '}
                  {formatNumber(controlCount)} / 生命周期事件 {formatNumber(eventCount)} / 运费申请 {formatNumber(freightCount)} /
                  提成分摊 {formatNumber(commissionCount)} / 模具维修分摊 {formatNumber(moldCount)} 条；历史其他销售费用目录{' '}
                  {formatNumber(legacyCatalog)} 行、明细 {formatNumber(legacyDetails)} 行（均为结构占位）；员工 {formatNumber(employeeCount)} 人。
                </li>
                <li>
                  员工主档：在岗 {formatNumber(activeCount)} / 离职 {formatNumber(leftCount)} /
                  部门 {formatNumber(deptCount)} 个 / 账号 {formatNumber(roster?.summary.accounts ?? null)}（已关联员工{' '}
                  {formatNumber(roster?.summary.linkedAccounts ?? null)}）；仅作报销受益员工对照，库内无账号-员工映射。
                </li>
                <li>{summary?.note || '费用相关记录暂无数据；历史其他销售费用目录/明细只有结构占位，未导入费用数据。'}</li>
                <li>员工报销与内部预提由结算页分流至本页：员工报销债务由费用单据转换产生，内部预提没有外部贸易债务。</li>
              </ul>
            </section>

            <section>
              <h4>三性质与办理分段</h4>
              <ul className="exw-list">
                {EXPENSE_NATURES.map((n) => (
                  <li key={n.key}>
                    {n.label}：{n.debt} —— {n.desc}
                  </li>
                ))}
                <li>办理分段：填写费用（费用单）→ 草稿与批准（报销草算与批准）→ 正式费用与控制（生命周期）。</li>
              </ul>
            </section>

            <section>
              <h4>5 步办理路线与责任岗</h4>
              <ul className="exw-list">
                {EXPENSE_STEPS.map((x) => (
                  <li key={x.no}>
                    0{x.no} {x.label}（{x.owner}）：{x.desc}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>七个办理动作与办理边界</h4>
              <ul className="exw-list">
                {EXPENSE_COMMANDS.map((c) => (
                  <li key={c.command}>
                    {c.command}（{c.label}）：{c.state} —— {c.effect}
                  </li>
                ))}
              </ul>
              <p className="compact-muted">
                写动作须经校验（防重复提交、版本核对、岗位权限与职责分离）；当前 7 个办理动作尚未开放、其余 2 个本页不办理，本页写动作全部禁用并保留口径，不伪造状态。
              </p>
            </section>

            <section>
              <h4>校验规则与生命周期四态</h4>
              <ul className="exw-list">
                {VALIDATION_RULES.map((r) => (
                  <li key={r.name}>
                    {r.name}：{r.rule}
                  </li>
                ))}
                {LIFECYCLE_STATES.map((st) => (
                  <li key={st.key}>
                    {st.key}（{st.label}）：{st.desc}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>入口说明与未知回执</h4>
              <ul className="exw-list">
                {DRAWER_ENTRY.map((x) => (
                  <li key={x.k}>
                    {x.k}：{x.v}
                  </li>
                ))}
                {UNKNOWN_RECEIPT_NOTES.map((t) => (
                  <li key={t}>{t}</li>
                ))}
                <li>模具费用归属：模具维修费用分摊 0 条；客户逐日利息：固定客户范围，不直接收款。</li>
              </ul>
            </section>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
