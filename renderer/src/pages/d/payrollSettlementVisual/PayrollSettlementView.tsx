import React from 'react';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import Pager from '../../../components/visualShared/Pager';
import type {
  PayrollAdjustmentsResponse,
  PayrollAppealsResponse,
  PayrollChecksResponse,
  PayrollDraftsResponse,
  PayrollSettlementResponse,
  PayrollSummaryResponse,
  PayrollVarianceResponse,
  PayslipsResponse,
  PeopleResponse,
} from './payrollSettlementApi';

export type PayrollTab = 'duty' | 'publish' | 'settle';
export type DutyStatusFilter = '' | 'calculated' | 'published' | 'settled';

export const PEOPLE_PAGE_SIZE = 8;

export const PAYROLL_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '核工资草算', hint: 'HR-02 · N50', state: 'todo', route: '/page/payroll-calculation' },
  { no: 2, label: '发布工资并清偿', hint: 'HR-03 · N51', state: 'current', route: '/page/payroll-settlement' },
  { no: 3, label: '文件与审阅', hint: 'DOC-01 · N52', state: 'todo', route: '/page/document-review' },
];

export const PAYROLL_ROLES = ['薪酬经办', '复核批准岗', '申诉受理岗', '财务出纳'] as const;

export const DUTY_STATUS_FILTERS: Array<{ key: DutyStatusFilter; label: string }> = [
  { key: '', label: '全部状态' },
  { key: 'calculated', label: '草算' },
  { key: 'published', label: '已发布' },
  { key: 'settled', label: '已清偿' },
];

export const PAYROLL_TODOS: Array<{ role: string; title: string; hint: string }> = [
  { role: '薪酬经办', title: '待发布工资单', hint: '核完整草算、原劳动与原批准后发起正式责任发布' },
  { role: '复核批准岗', title: '待批整 run', hint: '整 run 独立批准，个案批准不代整 run 结果批准' },
  { role: '财务出纳', title: '待清偿工资', hint: '按银行成功员工分量或现金签收核实清偿' },
  { role: '申诉受理岗', title: '待办申诉', hint: '独立受理、调查、复核、结案（流程规则待业务）' },
];

export const PAYROLL_STEPS: Array<{ no: number; title: string; desc: string }> = [
  {
    no: 1,
    title: '核目的与原义务',
    desc: '员工、账号、往来方三者分开；同一员工同月可有不同薪酬流。先核当前经办人或本人 / 有限代办白名单。',
  },
  {
    no: 2,
    title: '读原版、草算及批准',
    desc: '完整 run / 贡献 / 原任职 / 规则 / 水位齐全；个案批准不代整 run 结果批准，缺源不补 0。',
  },
  {
    no: 3,
    title: '分草稿与正式责任',
    desc: '调整只登记完整目标或差额草稿；独立发布才切换当前应付依据，已付款项保持原事实。',
  },
  {
    no: 4,
    title: '核真实款项与清偿',
    desc: '银行成功员工分量或现金签收、共享款项预算与原估值齐全；匹配 / 反向 / 新 incoming 退款各有边界。',
  },
  {
    no: 5,
    title: '签收、申诉与后继',
    desc: '按原请求号查原结果；工资成功不自动关联案件或结案，资金域保原款，本人只看已发布白名单。',
  },
];

export const PAYROLL_ACTIONS: Array<{ key: string; name: string; hint: string }> = [
  {
    key: 'publish',
    name: '批准发布（正常 / 申诉两套）',
    hint: 'POST page/payrollSettlement/{runId}/publish 要求 records_data kind=payrollRun 处于 calculated（现 0 行，待 N50 草算落库）',
  },
  {
    key: 'reject',
    name: '退回草算',
    hint: '退回 N50 重新草算；当前无已草算批次可退回',
  },
  {
    key: 'adjust',
    name: '登记调整草稿（正常 / 申诉两套）',
    hint: 'adjust 只登记完整目标或差额草稿，不改当前依据与已付款项；等待 N50 草算产出',
  },
  {
    key: 'settle',
    name: '清偿核实（reconcilePayment）',
    hint: 'POST page/payrollSettlement/{runId}/settle 要求 run 处于 published；匹配 / 反向 / 退款分支需真实支付凭证',
  },
  {
    key: 'appeal',
    name: '提交申诉（payslipAppeal/appeal）',
    hint: 'POST 需员工码（须在人事档案）、期间、原因；申诉流程规则（谁提 / 谁调查 / 谁复核 / 谁结案）待业务确认',
  },
];

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US');
}

export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  return String(value).slice(0, 10);
}

function statusLabel(status: string | null | undefined): string {
  if (status === 'calculated') return '草算';
  if (status === 'published') return '已发布';
  if (status === 'settled') return '已清偿';
  if (status === 'open') return '待受理';
  if (!status) return '—';
  return String(status);
}

function peoplePages(total: number): number {
  return Math.max(1, Math.ceil(total / PEOPLE_PAGE_SIZE));
}

export interface PayrollViewProps {
  tab: PayrollTab;
  onTabChange: (tab: PayrollTab) => void;
  loading: boolean;
  error: string | null;
  onReload: () => void;
  summary: PayrollSummaryResponse | null;
  settlement: PayrollSettlementResponse | null;
  statusFilter: DutyStatusFilter;
  onStatusFilterChange: (value: DutyStatusFilter) => void;
  payslips: PayslipsResponse | null;
  appeals: PayrollAppealsResponse | null;
  drafts: PayrollDraftsResponse | null;
  adjustments: PayrollAdjustmentsResponse | null;
  checks: PayrollChecksResponse | null;
  variance: PayrollVarianceResponse | null;
  people: PeopleResponse | null;
  peopleTotalAll: number | null;
  peoplePage: number;
  onPeoplePageChange: (page: number) => void;
  peopleKeyword: string;
  onPeopleKeywordChange: (keyword: string) => void;
  onPeopleClear: () => void;
  peopleLoading: boolean;
  selectedPersonId: string;
  onSelectPerson: (id: string) => void;
  drawerOpen: boolean;
  onDrawerOpenChange: (open: boolean) => void;
}

export default function PayrollSettlementView(props: PayrollViewProps) {
  const {
    tab,
    onTabChange,
    loading,
    error,
    onReload,
    summary,
    settlement,
    statusFilter,
    onStatusFilterChange,
    payslips,
    appeals,
    drafts,
    adjustments,
    checks,
    variance,
    people,
    peopleTotalAll,
    peoplePage,
    onPeoplePageChange,
    peopleKeyword,
    onPeopleKeywordChange,
    onPeopleClear,
    peopleLoading,
    selectedPersonId,
    onSelectPerson,
    drawerOpen,
    onDrawerOpenChange,
  } = props;

  const runs = summary?.summary.runs ?? null;
  const lines = summary?.summary.lines ?? null;
  const statements = summary?.summary.statements ?? null;
  const employeeCount = summary?.summary.employees ?? null;
  const laborDays = summary?.summary.laborDays ?? null;
  const adjustmentsTotal = summary?.summary.adjustments ?? null;

  const settlementTotal = settlement?.total ?? null;
  const payslipTotal = payslips?.total ?? null;
  const appealTotal = appeals?.total ?? null;
  const draftTotal = drafts?.total ?? null;
  const adjustmentTotal = adjustments?.total ?? null;
  const checkTotal = checks?.total ?? null;
  const varianceTotal = variance?.total ?? null;

  const peopleItems = people?.items ?? [];
  const peopleTotal = people?.total ?? 0;
  const selectedPerson = peopleItems.find((p) => p.id === selectedPersonId) ?? null;
  const pendingTodo = 0;

  return (
    <div className="psv-page compact-stack">
      <NodeStepper
        steps={PAYROLL_NODE_STEPS}
        goal="工资与提成草算 → 工资发布与清偿 → 文件与审阅"
        currentHint="本页办理工资发布、支付核实与申诉：先看工资责任与来源底数，再看发布与调整，最后看清偿与申诉"
      />

      <header className="compact-surface compact-stack psv-head">
        <div className="compact-head">
          <div className="psv-title">
            <p className="psv-kicker">人事与资格 · HR-03 · N51</p>
            <h1>工资发布、支付核实与申诉</h1>
          </div>
          <div className="compact-row psv-head-actions">
            <a className="psv-link" href="#/page/payroll-calculation">
              工资与提成草算
            </a>
            <a className="psv-link" href="#/page/document-review">
              文件与审阅
            </a>
            <button type="button" className="button" onClick={onReload}>
              刷新
            </button>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(true)}>
              口径与来源
            </button>
          </div>
        </div>

        <div className="psv-stats">
          <div className="psv-stat">
            <small>工资批次</small>
            <strong>{formatNumber(runs)}</strong>
            <span>payroll_run · 迁移占位 1 行</span>
          </div>
          <div className="psv-stat">
            <small>员工</small>
            <strong>{formatNumber(employeeCount)}</strong>
            <span>新库 employee 表</span>
          </div>
          <div className="psv-stat">
            <small>工时天</small>
            <strong>{formatNumber(laborDays)}</strong>
            <span>statWorkerDaily · 工时海量</span>
          </div>
          <div className="psv-stat">
            <small>待办</small>
            <strong>{formatNumber(pendingTodo)}</strong>
            <span>无工资期间 · 无待处理事项</span>
          </div>
        </div>

        <div className="psv-roles" aria-label="相关岗位">
          <span className="psv-role-label">身份</span>
          {PAYROLL_ROLES.map((role) => (
            <span className="psv-role" key={role}>
              {role}
            </span>
          ))}
        </div>

        <p className="compact-muted">
          真实口径来自工资真口径（page/payroll-summary：批次 {formatNumber(runs)} / 工资行 {formatNumber(lines)} /
          工资单 {formatNumber(statements)} / 调整 {formatNumber(adjustmentsTotal)} / 在册员工 {formatNumber(employeeCount)} /
          工时天 {formatNumber(laborDays)}）、工资结算（page/payrollSettlement：{formatNumber(settlementTotal)} 张）、工资条与申诉（page/payslipAppeal/payslips{' '}
          {formatNumber(payslipTotal)} 行 / appeals {formatNumber(appealTotal)} 条）、更正草稿与调整单（page/payrollCorrection/drafts{' '}
          {formatNumber(draftTotal)} / page/payrollCalculation/adjustments {formatNumber(adjustmentTotal)}）、核对差异（payroll-checks{' '}
          {formatNumber(checkTotal)} / payroll/variance {formatNumber(varianceTotal)}）与老库人事档案基本工资（people：{formatNumber(peopleTotalAll)} 人）。社保、个税、绩效、考勤扣款在老库无数据源，老系统也从未算过工资；原本地合成案例已移除。
        </p>
        {loading ? (
          <p className="compact-muted" role="status">
            正在读取工资真口径、结算与申诉台账及人事档案基本工资…
          </p>
        ) : null}
      </header>

      <div className="compact-tabs psv-tabs" role="tablist" aria-label="工资发布与清偿分区">
        <button type="button" role="tab" aria-selected={tab === 'duty'} onClick={() => onTabChange('duty')}>
          ① 工资责任（责任表 / 待办 / 档案底数）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'publish'} onClick={() => onTabChange('publish')}>
          ② 发布与调整（发布明细 / 调整草稿）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'settle'} onClick={() => onTabChange('settle')}>
          ③ 清偿与申诉（清偿核实 / 申诉台账）
        </button>
      </div>

      {error ? (
        <section className="compact-surface psv-error" role="alert">
          <strong>工资数据读取失败</strong>
          <p>{error}</p>
          <button type="button" className="button" onClick={onReload}>
            重新读取
          </button>
        </section>
      ) : null}

      {tab === 'duty' ? (
        <div className="psv-two-col">
          <div className="compact-stack psv-left-col">
            <section className="compact-surface compact-stack" aria-label="当前工资责任">
              <div className="compact-head">
                <h3>当前工资责任</h3>
                <span className="compact-count">
                  工资单 {formatNumber(statements)} 份 · payroll_run {formatNumber(runs)} 锚点
                </span>
              </div>
              <div className="compact-row psv-filters">
                <span className="psv-filter-label">状态</span>
                {DUTY_STATUS_FILTERS.map((f) => (
                  <button
                    key={f.key || 'all'}
                    type="button"
                    className={`psv-chip${statusFilter === f.key ? ' is-active' : ''}`}
                    aria-pressed={statusFilter === f.key}
                    onClick={() => onStatusFilterChange(f.key)}
                  >
                    {f.label}
                  </button>
                ))}
                <span className="psv-spacer" />
                <button type="button" className="button" onClick={onReload}>
                  刷新
                </button>
              </div>
              <div className="psv-table-scroll">
                <table className="compact-dense psv-duty-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>工资单编号</th>
                      <th>期间</th>
                      <th>部门</th>
                      <th>人数</th>
                      <th>应发合计</th>
                      <th>实发合计</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {settlement && settlement.items.length > 0 ? (
                      settlement.items.map((r) => (
                        <tr key={r.id}>
                          <td>{r.runId || r.id}</td>
                          <td>{r.period || '—'}</td>
                          <td>{r.departmentCode || '全部'}</td>
                          <td className="psv-num">{formatNumber(r.employeeCount)}</td>
                          <td className="psv-num">{formatMoney(r.totalGross)}</td>
                          <td className="psv-num">{formatMoney(r.totalNet)}</td>
                          <td>
                            <span className="psv-badge">{statusLabel(r.status)}</span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="psv-empty-cell">
                          {loading
                            ? '正在读取工资结算台账…'
                            : `暂无工资单（payroll_employee_statement ${formatNumber(statements)}；page/payrollSettlement ${formatNumber(settlementTotal)} 行；上游 N50 草算尚未产出非锚点行${statusFilter ? `；当前筛选：${statusLabel(statusFilter)}` : ''}）`}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                工资责任发布后金额不可随意改：调整只登记完整目标或差额草稿，已付款项保持原事实；未冻结草算与独立整 run 批准前不出正式责任。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="当前待办">
              <div className="compact-head">
                <h3>当前待办</h3>
                <span className="compact-count">{formatNumber(pendingTodo)} 项 · 无工资期间</span>
              </div>
              <div className="psv-todo-grid">
                {PAYROLL_TODOS.map((t) => (
                  <article className="psv-todo" key={t.role}>
                    <div className="psv-todo-top">
                      <strong>{t.title}</strong>
                      <span className="psv-todo-count">{formatNumber(pendingTodo)}</span>
                    </div>
                    <small>{t.role}</small>
                    <p>{t.hint}</p>
                  </article>
                ))}
              </div>
              <p className="compact-muted">
                待办由已草算 / 已发布 / 待清偿工资单派生，当前均为 0；时限无真源，不设默认值；发布前需独立批准（N50 / N51 分岗）。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="人事档案基本工资">
              <div className="compact-head">
                <h3>人事档案基本工资（工资来源底数）</h3>
                <span className="compact-count">
                  {peopleKeyword
                    ? `筛选“${peopleKeyword}”· ${formatNumber(peopleTotal)} 人`
                    : `档案 ${formatNumber(peopleTotalAll ?? peopleTotal)} 人`}
                </span>
              </div>
              <div className="compact-row psv-filters">
                <label className="psv-search-label" htmlFor="psv-people-keyword">
                  搜索
                </label>
                <input
                  id="psv-people-keyword"
                  className="psv-input"
                  type="search"
                  value={peopleKeyword}
                  placeholder="员工码 / 姓名 / 职位（如 刘海峰）"
                  onChange={(e) => onPeopleKeywordChange(e.target.value)}
                />
                <button type="button" className="button" onClick={onPeopleClear}>
                  清除
                </button>
                <span className="psv-spacer" />
                <span className="psv-hint">只读对照 · 基本工资不是应发或已付</span>
              </div>
              <div className="psv-table-scroll">
                <table className="compact-dense psv-people-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>员工码</th>
                      <th>姓名</th>
                      <th>部门</th>
                      <th>职位</th>
                      <th>入职日</th>
                      <th>基本工资</th>
                      <th>在职</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {peopleItems.length > 0 ? (
                      peopleItems.map((p) => (
                        <tr key={p.id} className={p.id === selectedPersonId ? 'is-selected' : ''}>
                          <td>{p.id}</td>
                          <td>{p.name}</td>
                          <td>{p.department || '—'}</td>
                          <td>{p.position || '—'}</td>
                          <td>{formatDate(p.hireDate)}</td>
                          <td className="psv-num">{formatMoney(p.baseSalary)}</td>
                          <td>
                            <span className="psv-badge">{p.inJob ? '在职' : '离职'}</span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="psv-row-btn"
                              aria-pressed={p.id === selectedPersonId}
                              onClick={() => onSelectPerson(p.id)}
                            >
                              查看
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={8} className="psv-empty-cell">
                          {peopleLoading
                            ? '正在读取人事档案…'
                            : people
                              ? `没有符合条件的员工（按员工码 / 姓名 / 职位筛选“${peopleKeyword}”）`
                              : '正在读取人事档案…'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {people && peopleTotal > PEOPLE_PAGE_SIZE ? (
                <Pager
                  page={peoplePage}
                  pages={peoplePages(peopleTotal)}
                  onChange={onPeoplePageChange}
                  total={peopleTotal}
                  unit="人"
                  size={PEOPLE_PAGE_SIZE}
                  label="人事档案分页"
                />
              ) : null}
              <p className="compact-muted">
                来自老库人事档案 pubygxx 只读底数（员工码 / 姓名 / 部门 / 职位 / 入职日 / baseWages / 在职标记）；老系统没有工资台账，社保、个税、绩效、考勤扣款无源，基本工资只能作草算基数，不能直接当应发。
              </p>
            </section>
          </div>

          <div className="compact-stack psv-right-col">
            <section className="compact-surface compact-stack" aria-label="选中员工与工资责任">
              <div className="compact-head">
                <h3>档案与工资责任</h3>
                <span className="compact-count">{selectedPerson ? selectedPerson.name : '左表点选员工'}</span>
              </div>
              {selectedPerson ? (
                <>
                  <dl className="psv-facts">
                    <div>
                      <dt>员工码</dt>
                      <dd>{selectedPerson.id}</dd>
                    </div>
                    <div>
                      <dt>姓名</dt>
                      <dd>{selectedPerson.name}</dd>
                    </div>
                    <div>
                      <dt>部门</dt>
                      <dd>{selectedPerson.department || '—'}</dd>
                    </div>
                    <div>
                      <dt>职位</dt>
                      <dd>{selectedPerson.position || '—'}</dd>
                    </div>
                    <div>
                      <dt>入职日</dt>
                      <dd>{formatDate(selectedPerson.hireDate)}</dd>
                    </div>
                    <div>
                      <dt>基本工资</dt>
                      <dd className="psv-num">{formatMoney(selectedPerson.baseSalary)} CNY</dd>
                    </div>
                    <div>
                      <dt>在职状态</dt>
                      <dd>{selectedPerson.inJob ? '在职' : '离职'}</dd>
                    </div>
                    <div>
                      <dt>工资单 / 工资条</dt>
                      <dd>
                        {formatNumber(statements)} 张 / {formatNumber(payslipTotal)} 行
                      </dd>
                    </div>
                  </dl>
                  <p className="compact-muted">
                    该员工暂无工资单与工资条；基本工资来自人事档案，只作草算基数，应发、扣款与实发须由 N50 草算与独立确认后形成。
                  </p>
                </>
              ) : (
                <p className="compact-muted">点选左侧人事档案行的「查看」，可查看该员工的基本工资与当前工资责任（当前工资单 0 张）。</p>
              )}
            </section>

            <section className="compact-surface compact-stack" aria-label="五步办理路线">
              <div className="compact-head">
                <h3>5 步办理路线</h3>
                <span className="compact-count">办理全程 · 按环节核对</span>
              </div>
              <ol className="psv-steps">
                {PAYROLL_STEPS.map((s) => (
                  <li key={s.no}>
                    <b>
                      {s.no}. {s.title}
                    </b>
                    <span>{s.desc}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="compact-surface compact-stack" aria-label="发布动作边界">
              <div className="compact-head">
                <h3>发布动作</h3>
                <span className="compact-count">写端点存在 · 无 calculated 对象</span>
              </div>
              <div className="compact-row psv-actions">
                <button type="button" className="button primary" disabled title="需先有已草算工资单（N50 草算落库）">
                  批准发布
                </button>
                <button type="button" className="button" disabled title="当前无已草算批次可退回">
                  退回草算
                </button>
              </div>
              <p className="compact-muted">
                服务端已存在 POST page/payrollSettlement/{'{runId}'}/publish（要求 status=calculated）与 /settle（要求 status=published）；当前 records_data
                kind=payrollRun 0 行，无对象可发布或清偿，按钮保持禁用；待 N50 工资草算落库后再接写动作。
              </p>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'publish' ? (
        <div className="psv-two-col">
          <div className="compact-stack psv-left-col">
            <section className="compact-surface compact-stack" aria-label="已草算批次与发布明细">
              <div className="compact-head">
                <h3>已草算批次与发布明细</h3>
                <span className="compact-count">
                  批次 {formatNumber(runs)} 锚点 · 工资条 {formatNumber(payslipTotal)} 行
                </span>
              </div>
              <div className="compact-row psv-filters">
                <label className="psv-filter-label" htmlFor="psv-batch">
                  批次
                </label>
                <select id="psv-batch" className="psv-input" disabled value="">
                  <option value="">（暂无已草算批次）</option>
                </select>
                <span className="psv-spacer" />
                <button type="button" className="button" disabled title="无已草算批次">
                  批准发布
                </button>
                <button type="button" className="button" disabled title="无已草算批次">
                  退回草算
                </button>
              </div>
              <div className="psv-table-scroll">
                <table className="compact-dense psv-publish-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>员工</th>
                      <th>岗位</th>
                      <th>应发</th>
                      <th>扣款</th>
                      <th>实发</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payslips && payslips.items.length > 0 ? (
                      payslips.items.map((l) => (
                        <tr key={l.id}>
                          <td>
                            {l.employeeName || '—'}（{l.employeeCode}）
                          </td>
                          <td>{l.position || '—'}</td>
                          <td className="psv-num">{formatMoney(l.grossPay)}</td>
                          <td className="psv-num">{formatMoney(l.deduction)}</td>
                          <td className="psv-num">{formatMoney(l.netPay)}</td>
                          <td>
                            <span className="psv-badge">—</span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="psv-empty-cell">
                          无发布明细（page/payslipAppeal/payslips {formatNumber(payslipTotal)} 行；page/payrollSettlement{' '}
                          {formatNumber(settlementTotal)} 行；payroll_line {formatNumber(lines)} 锚点）
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                发布明细来自已草算工资单的 lines；发布切换当前应付依据，不改变已付款项，也不代表已付款。待 N50 草算写入 records_data kind=payrollRun 后才有明细。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="调整草稿">
              <div className="compact-head">
                <h3>调整草稿（正常与申诉）</h3>
                <span className="compact-count">
                  草稿 {formatNumber(draftTotal)} 条 · 调整单 {formatNumber(adjustmentTotal)} 条
                </span>
              </div>
              <div className="psv-table-scroll">
                <table className="compact-dense psv-draft-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>草稿号</th>
                      <th>员工</th>
                      <th>期间</th>
                      <th>金额</th>
                      <th>原因</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {drafts && drafts.items.length > 0 ? (
                      drafts.items.map((d) => (
                        <tr key={d.id}>
                          <td>{d.id}</td>
                          <td>{d.employeeCode || '—'}</td>
                          <td>{d.period || '—'}</td>
                          <td className="psv-num">{formatMoney(d.amount)}</td>
                          <td>{d.reason || '—'}</td>
                          <td>
                            <span className="psv-badge">{d.status || '—'}</span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="psv-empty-cell">
                          暂无调整草稿（page/payrollCorrection/drafts {formatNumber(draftTotal)} 条；payroll_adjustment{' '}
                          {formatNumber(adjustmentsTotal)} 行）
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="psv-table-scroll">
                <table className="compact-dense psv-adjust-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>调整单编号</th>
                      <th>员工</th>
                      <th>期间</th>
                      <th>金额</th>
                      <th>状态</th>
                      <th>说明</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adjustments && adjustments.items.length > 0 ? (
                      adjustments.items.map((a) => (
                        <tr key={a.id}>
                          <td>{a.id}</td>
                          <td>{String(a.employeeCode ?? '—')}</td>
                          <td>{String(a.period ?? '—')}</td>
                          <td className="psv-num">{formatMoney(Number(a.amount ?? NaN))}</td>
                          <td>
                            <span className="psv-badge">{String(a.status ?? '—')}</span>
                          </td>
                          <td>{String(a.reason ?? '—') || '—'}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="psv-empty-cell">
                          暂无调整单（page/payrollCalculation/adjustments {formatNumber(adjustmentTotal)} 条）
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                adjust 只登记完整目标或差额草稿，草稿不改当前依据与已付款项，也不动态批准；草稿须交完整草算、独立结果复核后再另行发布。
              </p>
            </section>
          </div>

          <div className="compact-stack psv-right-col">
            <section className="compact-surface compact-stack" aria-label="工资单与人事基数核对">
              <div className="compact-head">
                <h3>工资单与人事基数核对</h3>
                <span className="compact-count">
                  差异 {formatNumber(checkTotal)} 行 · 偏差 {formatNumber(varianceTotal)} 行
                </span>
              </div>
              <dl className="psv-facts">
                <div>
                  <dt>payroll-checks</dt>
                  <dd>{formatNumber(checkTotal)} 行</dd>
                </div>
                <div>
                  <dt>payroll/variance</dt>
                  <dd>{formatNumber(varianceTotal)} 行</dd>
                </div>
              </dl>
              <p className="compact-muted">
                {variance?.note || '工资核对按已草算工资单逐人比对人事档案基本工资；当前无工资单，核对与偏差均为 0 行。'}
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="发布与调整规则">
              <div className="compact-head">
                <h3>发布与调整边界</h3>
                <span className="compact-count">三段分开 · 各自留据</span>
              </div>
              <ul className="psv-list">
                <li>草稿不改依据：调整草稿只登记差额或完整目标，当前责任与已付事实保持原值。</li>
                <li>发布不等于已付款：发布只切换当前应付依据；款项是否到位由资金岗按真实支付凭证核实。</li>
                <li>整 run 独立批准：个案批准不代整 run 结果批准；独立复核岗不由经办勾选替代。</li>
                <li>申诉版另需完整申诉上下文与独立复核；工资成功不自动关联案件或结案。</li>
              </ul>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'settle' ? (
        <div className="psv-two-col">
          <div className="compact-stack psv-left-col">
            <section className="compact-surface compact-stack" aria-label="清偿核实">
              <div className="compact-head">
                <h3>清偿核实</h3>
                <span className="compact-count">工资单 {formatNumber(statements)} 张 · 申诉 {formatNumber(appealTotal)} 条</span>
              </div>
              <div className="compact-row psv-filters">
                <span className="psv-filter-label">方式</span>
                <span className="psv-chip is-active">全部</span>
                <span className="psv-chip">银行代发</span>
                <span className="psv-chip">现金签收</span>
                <span className="psv-chip">部分清偿</span>
                <span className="psv-spacer" />
                <span className="psv-hint">payroll_payment_allocation 0</span>
              </div>
              <div className="psv-table-scroll">
                <table className="compact-dense psv-settle-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>员工</th>
                      <th>应发</th>
                      <th>已清偿</th>
                      <th>方式</th>
                      <th>日期</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={6} className="psv-empty-cell">
                        无清偿记录（payroll_payment_allocation 0；工资单 {formatNumber(statements)} 张，无已付可核；依赖 N50 草算与发布）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                清偿核实只登记已真实发生的款项：银行成功员工分量或现金签收、共享款项预算与原估值须齐全；反向按原分配同款恢复，退款走真实另一 incoming，不释放原款可用。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="工资条">
              <div className="compact-head">
                <h3>工资条（已发布明细）</h3>
                <span className="compact-count">{formatNumber(payslipTotal)} 行 · page/payslipAppeal/payslips</span>
              </div>
              <div className="psv-table-scroll">
                <table className="compact-dense psv-payslip-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>员工码</th>
                      <th>姓名</th>
                      <th>期间</th>
                      <th>应发</th>
                      <th>扣款</th>
                      <th>实发</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payslips && payslips.items.length > 0 ? (
                      payslips.items.map((l) => (
                        <tr key={l.id}>
                          <td>{l.employeeCode}</td>
                          <td>{l.employeeName || '—'}</td>
                          <td>{l.period || '—'}</td>
                          <td className="psv-num">{formatMoney(l.grossPay)}</td>
                          <td className="psv-num">{formatMoney(l.deduction)}</td>
                          <td className="psv-num">{formatMoney(l.netPay)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="psv-empty-cell">
                          暂无工资条（page/payslipAppeal/payslips {formatNumber(payslipTotal)} 行；由已发布工资单 lines 展开）
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <div className="compact-stack psv-right-col">
            <section className="compact-surface compact-stack" aria-label="申诉台账">
              <div className="compact-head">
                <h3>申诉 / 调整</h3>
                <span className="compact-count">{formatNumber(appealTotal)} 条 · page/payslipAppeal/appeals</span>
              </div>
              <div className="psv-table-scroll">
                <table className="compact-dense psv-appeal-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>申诉号</th>
                      <th>员工</th>
                      <th>期间</th>
                      <th>原因</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appeals && appeals.items.length > 0 ? (
                      appeals.items.map((a) => (
                        <tr key={a.id}>
                          <td>{a.appealId || a.id}</td>
                          <td>{a.employeeName || a.employeeCode || '—'}</td>
                          <td>{a.period || '—'}</td>
                          <td>{a.reason || '—'}</td>
                          <td>
                            <span className="psv-badge">{statusLabel(a.status)}</span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="psv-empty-cell">
                          暂无申诉（page/payslipAppeal/appeals {formatNumber(appealTotal)} 行；payroll_appeal* 8 表 0；申诉流程规则待业务）
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                服务端已存在 POST page/payslipAppeal/appeal（需员工码在人事档案、期间、原因；同一员工同一期间仅一条）；申诉流程规则（谁提 / 谁调查 / 谁复核 / 谁结案）待业务确认，本页不提交。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="申诉边界">
              <div className="compact-head">
                <h3>申诉与本人查询边界</h3>
                <span className="compact-count">安全白名单 · 不自动结案</span>
              </div>
              <ul className="psv-list">
                <li>本人只看已发布白名单的本人明细；受准代办另核对象、目的与时窗，结果不升级为经办原签收。</li>
                <li>按原请求号查原结果，不拿今天责任重拼；工资成功不自动关联案件或结案。</li>
                <li>申诉由非结算岗独立复核；关联失败只补关联，不重复工资动作。</li>
                <li>工资动作不发送银行付款、退款或扣薪请求；付款与退款在资金域按真实凭证登记。</li>
              </ul>
            </section>
          </div>
        </div>
      ) : null}

      {drawerOpen ? (
        <aside className="compact-drawer psv-drawer" aria-label="口径与来源">
          <header>
            <strong>口径与来源</strong>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(false)}>
              关闭
            </button>
          </header>
          <div className="compact-stack">
            <section>
              <h4>真实来源与当前计数</h4>
              <ul className="psv-list">
                <li>
                  工资真口径（GET /api/tnet/page/payroll-summary）：批次 {formatNumber(runs)} 锚点 / 工资行 {formatNumber(lines)} 锚点 / 调整{' '}
                  {formatNumber(adjustmentsTotal)} / 工资单 {formatNumber(statements)} / 在册员工 {formatNumber(employeeCount)} / 工时天{' '}
                  {formatNumber(laborDays)}。
                </li>
                <li>
                  工资结算（GET /api/tnet/page/payrollSettlement）：{formatNumber(settlementTotal)} 张；工资条（GET
                  /api/tnet/page/payslipAppeal/payslips）：{formatNumber(payslipTotal)} 行；申诉（GET /api/tnet/page/payslipAppeal/appeals）：
                  {formatNumber(appealTotal)} 条。
                </li>
                <li>
                  更正草稿（GET /api/tnet/page/payrollCorrection/drafts）：{formatNumber(draftTotal)} 条；调整单（GET
                  /api/tnet/page/payrollCalculation/adjustments）：{formatNumber(adjustmentTotal)} 条。
                </li>
                <li>
                  核对差异（GET /api/tnet/payroll-checks）：{formatNumber(checkTotal)} 行；偏差（GET /api/tnet/payroll/variance）：
                  {formatNumber(varianceTotal)} 行。
                </li>
                <li>
                  人事档案基本工资（GET /api/tnet/people）：档案 {formatNumber(peopleTotalAll ?? peopleTotal)} 人（在职 / 离职标记来自
                  yesornotinjob），只读底数。
                </li>
              </ul>
            </section>

            <section>
              <h4>5 步办理路线与责任岗</h4>
              <ul className="psv-list">
                {PAYROLL_STEPS.map((s) => (
                  <li key={s.no}>
                    0{s.no} {s.title}：{s.desc}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>5 身份与动作边界</h4>
              <ul className="psv-list">
                {PAYROLL_ACTIONS.map((a) => (
                  <li key={a.key}>
                    {a.name}：{a.hint}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>工资来源缺口</h4>
              <ul className="psv-list">
                <li>老库只有人事档案基本工资 baseWages（1,026 人，样本 7,569.35 / 4,320）；老系统没有工资台账。</li>
                <li>社保、个税、绩效、考勤扣款在老库没有数据源，服务端不估算；草算只按传入增减项计算并标注 _noLegacyTaxSource。</li>
                <li>工时 statWorkerDaily 95,486 行、新库员工 4,030 人；工时海量而工资从未算过，草算落库依赖 N50。</li>
              </ul>
            </section>

            <section>
              <h4>写端点与落库边界</h4>
              <ul className="psv-list">
                <li>records_data 新 kind payrollRun / payrollAdjustment / payslipAppeal 当前均为 0 行；payroll_run / payroll_line 各 1 行是迁移占位。</li>
                <li>POST page/payrollSettlement/{'{runId}'}/publish 要求 status=calculated；/settle 要求 status=published；状态不满足返回 409。</li>
                <li>POST page/payslipAppeal/appeal 要求员工在人事档案且同员工同期间不重复；申诉复核与结案动作尚未建模。</li>
                <li>全部写动作须服务端校验（幂等键 + 版本 CAS + 岗位权限）并同事务写事件与回执；当前无对象可办，页面按钮禁用并保留口径。</li>
              </ul>
            </section>

            <section>
              <h4>未知回执与跨页口径</h4>
              <ul className="psv-list">
                <li>原发布 / 清偿 / 申诉尝试结果未知：先按原请求号查原回执，未查到不授权重做，不更换幂等键。</li>
                <li>缺源不填 0：草算、原批准、银行凭证任一缺失时不推断、不按今日口径补齐。</li>
                <li>跨页口径：工资草算与提成归 N50；真实收付款、退款与资金计划归 N45 / N46；文件与原档审阅归 N52；本页只做工资责任发布、清偿核实与申诉受理。</li>
                <li>老库数据只读对照，不改老库、不冒充新表业务数据。</li>
              </ul>
            </section>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
