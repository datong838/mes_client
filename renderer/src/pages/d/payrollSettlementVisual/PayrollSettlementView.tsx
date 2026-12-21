import React from 'react';
import Pager from '../../../components/visualShared/Pager';
import type {
  PayrollAdjustmentsResponse,
  PayrollAppealsResponse,
  PayrollChecksResponse,
  PayrollDraftsResponse,
  PayrollRunItem,
  PayrollSettlementResponse,
  PayrollSummaryResponse,
  PayrollVarianceResponse,
  PayslipsResponse,
  PeopleResponse,
} from './payrollSettlementApi';

export type PayrollTab = 'duty' | 'publish' | 'settle';
export type DutyStatusFilter = '' | 'calculated' | 'published' | 'settled';

export const PEOPLE_PAGE_SIZE = 8;
export const PAYSLIP_PAGE_SIZE = 10;

export const PAYROLL_ROLES = ['薪酬经办', '复核批准岗', '申诉受理岗', '财务出纳'] as const;

export const DUTY_STATUS_FILTERS: Array<{ key: DutyStatusFilter; label: string }> = [
  { key: '', label: '全部状态' },
  { key: 'calculated', label: '草算' },
  { key: 'published', label: '已发布' },
  { key: 'settled', label: '已清偿' },
];

export const PAYROLL_TODOS: Array<{ role: string; title: string; hint: string }> = [
  { role: '薪酬经办', title: '待发布工资单', hint: '核完整草算、原劳动与原批准后发起正式发布' },
  { role: '复核批准岗', title: '待批工资单', hint: '整批工资单独立批准，个案批准不代表整批结果批准' },
  { role: '财务出纳', title: '待清偿工资', hint: '按银行成功员工分量或现金签收核实清偿' },
  { role: '申诉受理岗', title: '待办申诉', hint: '独立受理、调查、复核、结案（流程规则待业务确认）' },
];

export const PAYROLL_STEPS: Array<{ no: number; title: string; desc: string }> = [
  {
    no: 1,
    title: '核目的与原义务',
    desc: '员工、账号、往来方三者分开；同一员工同月可有不同薪酬流。先核当前经办人或本人 / 有限代办白名单。',
  },
  {
    no: 2,
    title: '核对工资单、草算与批准',
    desc: '工资单、明细、原任职、规则与期间齐全；个案批准不代表整批结果批准，缺来源不补 0。',
  },
  {
    no: 3,
    title: '分草稿与正式责任',
    desc: '调整只登记完整目标或差额草稿；独立发布才切换当前应付依据，已付款项保持原事实。',
  },
  {
    no: 4,
    title: '核真实款项与清偿',
    desc: '银行成功员工分量或现金签收、共享款项预算与原估值齐全；匹配 / 反向 / 新到账退款各有边界。',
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
    hint: '发布前需已有草算工资单与独立批准；当前没有待发布的草算工资单',
  },
  {
    key: 'reject',
    name: '退回草算',
    hint: '退回上一步重新草算；当前没有可退回的草算工资单',
  },
  {
    key: 'adjust',
    name: '登记调整草稿（正常 / 申诉两套）',
    hint: '只登记完整目标或差额草稿，不改当前依据与已付款项；待有草算工资单后再办',
  },
  {
    key: 'settle',
    name: '清偿核实',
    hint: '对已发布工资单按银行成功员工分量或现金签收核实清偿；匹配 / 反向 / 退款分支需真实支付凭证',
  },
  {
    key: 'appeal',
    name: '提交申诉',
    hint: '需员工在人事档案、期间与原因，同一员工同一期间仅一条；申诉受理、复核与结案规则待业务确认',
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

export function statusLabel(status: string | null | undefined): string {
  if (status === 'calculated') return '草算';
  if (status === 'published') return '已发布';
  if (status === 'settled') return '已清偿';
  if (status === 'open') return '待受理';
  if (!status) return '—';
  return String(status);
}

/** 现有工资单（工资结算记录）里最新一张，作为本页各处的当前工资单。 */
export function latestPayrollRun(settlement: PayrollSettlementResponse | null): PayrollRunItem | null {
  const items = settlement?.items ?? [];
  return items.length > 0 ? items[0] : null;
}

/** 待办按现有工资单状态与申诉条数派生，不写死为 0。 */
export function derivePayrollTodos(
  settlement: PayrollSettlementResponse | null,
  appealsTotal: number | null | undefined,
): { publish: number; approve: number; settle: number; appeal: number; settled: number; total: number } {
  const items = settlement?.items ?? [];
  const calculated = items.filter((r) => r.status === 'calculated').length;
  const published = items.filter((r) => r.status === 'published').length;
  const settled = items.filter((r) => r.status === 'settled').length;
  const appeal = appealsTotal ?? 0;
  return {
    publish: calculated,
    approve: calculated,
    settle: published,
    appeal,
    settled,
    total: calculated + published + appeal,
  };
}

function peoplePages(total: number): number {
  return Math.max(1, Math.ceil(total / PEOPLE_PAGE_SIZE));
}

function payslipPages(total: number): number {
  return Math.max(1, Math.ceil(total / PAYSLIP_PAGE_SIZE));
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
  payslipPage: number;
  onPayslipPageChange: (page: number) => void;
  personPayslips: PayslipsResponse | null;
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
  focusedRun: string;
  onFocusRun: (runId: string) => void;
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
    payslipPage,
    onPayslipPageChange,
    personPayslips,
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
    focusedRun,
    onFocusRun,
    drawerOpen,
    onDrawerOpenChange,
  } = props;

  const runs = summary?.summary.runs ?? null;
  const lines = summary?.summary.lines ?? null;
  const employeeCount = summary?.summary.employees ?? null;
  const laborDays = summary?.summary.laborDays ?? null;
  const adjustmentsTotal = summary?.summary.adjustments ?? null;

  const runItems = settlement?.items ?? [];
  const settlementTotal = settlement?.total ?? null;
  const latestRun = latestPayrollRun(settlement);
  const focusedRunItem = runItems.find((r) => r.runId === focusedRun) ?? null;
  const runStatusById: Record<string, string | null> = {};
  for (const r of runItems) runStatusById[r.runId] = r.status;
  const payslipTotal = payslips?.total ?? null;
  const appealTotal = appeals?.total ?? null;
  const draftTotal = drafts?.total ?? null;
  const adjustmentTotal = adjustments?.total ?? null;
  const checkTotal = checks?.total ?? null;
  const varianceTotal = variance?.total ?? null;
  const varianceItem = (variance?.items?.[0] ?? null) as Record<string, unknown> | null;

  const peopleItems = people?.items ?? [];
  const peopleTotal = people?.total ?? 0;
  const selectedPerson = peopleItems.find((p) => p.id === selectedPersonId) ?? null;
  const todos = derivePayrollTodos(settlement, appealTotal);
  const pendingTodo = todos.total;
  const pendingNote = pendingTodo
    ? `待发布 ${todos.publish}、待批准 ${todos.approve}（同一张草算工资单同时进入待发布与待批准）、待清偿 ${todos.settle}、待受理申诉 ${todos.appeal}`
    : settlementTotal
      ? '现有工资单均已清偿，当前无待办'
      : '暂无工资单，当前无待办';

  const personPayslipItems = personPayslips?.items ?? [];
  const personPayslipTotal = personPayslips?.total ?? 0;
  const personRunCount = new Set(personPayslipItems.map((l) => l.runId)).size;

  return (
    <div className="psv-page compact-stack">
      <header className="compact-surface compact-stack psv-head">
        <div className="compact-head">
          <div className="psv-title">
            <p className="psv-kicker">人事与资格</p>
            <h1>工资发布、支付核实与申诉</h1>
          </div>
          <div className="compact-row psv-head-actions">
            <a className="psv-link" href="#/page/payroll-calculation">
              ← 上一环节：工资与提成草算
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
            <small>工资单</small>
            <strong>{formatNumber(settlementTotal)}</strong>
            <span>
              {latestRun
                ? `${latestRun.period || '—'} · ${formatNumber(latestRun.employeeCount)} 人 · ${statusLabel(latestRun.status)}`
                : '暂无工资单'}
            </span>
          </div>
          <div className="psv-stat">
            <small>员工</small>
            <strong>{formatNumber(employeeCount)}</strong>
            <span>现有员工主档</span>
          </div>
          <div className="psv-stat">
            <small>日工时</small>
            <strong>{formatNumber(laborDays)}</strong>
            <span>工时记录</span>
          </div>
          <div className="psv-stat">
            <small>待办</small>
            <strong>{formatNumber(pendingTodo)}</strong>
            <span>{pendingTodo ? '待发布 / 待清偿 / 待受理申诉' : settlementTotal ? '现有工资单均已清偿' : '暂无工资单'}</span>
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
          现有工资单 {formatNumber(settlementTotal)} 张
          {latestRun
            ? `（${latestRun.runId} · ${latestRun.period || '—'} · ${formatNumber(latestRun.employeeCount)} 人 · ${statusLabel(latestRun.status)}）`
            : ''}
          ；工资条 {formatNumber(payslipTotal)} 行；工资核对 {formatNumber(checkTotal)} 项 / 偏差 {formatNumber(varianceTotal)} 项；调整草稿{' '}
          {formatNumber(draftTotal)} 条、调整单 {formatNumber(adjustmentTotal)} 条；申诉 {formatNumber(appealTotal)} 条；在册员工{' '}
          {formatNumber(employeeCount)} 人、日工时 {formatNumber(laborDays)} 行；人事档案基本工资 {formatNumber(peopleTotalAll)} 人。社保、个税、绩效、考勤扣款没有历史数据来源，本页不估算。
        </p>
        {loading ? (
          <p className="compact-muted" role="status">
            正在读取工资汇总、结算与申诉台账及人事档案基本工资…
          </p>
        ) : null}
      </header>

      <p className="compact-muted psv-boundary">本页办理工资发布、支付核实与员工申诉；草算在上一段，审阅文件在文件与审阅域。</p>

      <div className="compact-tabs psv-tabs" role="tablist" aria-label="工资发布与清偿分区">
        <button type="button" role="tab" aria-selected={tab === 'duty'} onClick={() => onTabChange('duty')}>
          ① 工资责任（责任表 / 待办 / 档案数量）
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
                  工资单 {formatNumber(settlementTotal)} 张 · 已清偿 {formatNumber(todos.settled)} 张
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
              {focusedRunItem ? (
                <p className="psv-run-focus" role="status">
                  <span>
                    当前工资单 <b>{focusedRunItem.runId}</b> · 期间 {focusedRunItem.period || '—'} ·{' '}
                    {formatNumber(focusedRunItem.employeeCount)} 人 · 应发 {formatMoney(focusedRunItem.totalGross)} · 实发{' '}
                    {formatMoney(focusedRunItem.totalNet)} · {statusLabel(focusedRunItem.status)}
                  </span>
                  <button type="button" className="button" onClick={() => onTabChange('settle')}>
                    查看该工资单工资条
                  </button>
                </p>
              ) : null}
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
                    {runItems.length > 0 ? (
                      runItems.map((r) => (
                        <tr
                          key={r.id}
                          className={`psv-run-row${r.runId === focusedRun ? ' is-selected' : ''}`}
                          onClick={() => onFocusRun(r.runId)}
                        >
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
                            ? '正在读取工资单…'
                            : `暂无工资单${statusFilter ? `（当前筛选：${statusLabel(statusFilter)}）` : ''}`}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                工资责任确认后不再改动：调整只留差异与说明，已付款项按原凭证，未结算部分经独立审批后处理。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="当前待办">
              <div className="compact-head">
                <h3>当前待办</h3>
                <span className="compact-count">
                  {formatNumber(pendingTodo)} 项 · {settlementTotal ? '按现有工资单状态派生' : '暂无工资单'}
                </span>
              </div>
              <div className="psv-todo-grid">
                {PAYROLL_TODOS.map((t) => {
                  const count =
                    t.role === '薪酬经办'
                      ? todos.publish
                      : t.role === '复核批准岗'
                        ? todos.approve
                        : t.role === '财务出纳'
                          ? todos.settle
                          : todos.appeal;
                  return (
                    <article className="psv-todo" key={t.role}>
                      <div className="psv-todo-top">
                        <strong>{t.title}</strong>
                        <span className="psv-todo-count">{formatNumber(count)}</span>
                      </div>
                      <small>{t.role}</small>
                      <p>{t.hint}</p>
                    </article>
                  );
                })}
              </div>
              <p className="compact-muted">
                {pendingNote}；时限要求暂无数据来源，不设默认值；发布前需独立审批（草算与发布分岗）。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="人事档案基本工资">
              <div className="compact-head">
                <h3>人事档案基本工资（工资来源参考）</h3>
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
                来自人事档案的只读记录（员工码 / 姓名 / 部门 / 职位 / 入职日 / 基本工资 / 在职标记）；社保、个税、绩效、考勤扣款没有历史数据来源，基本工资只作草算基数，不等于应发。
              </p>
            </section>
          </div>

          <div className="compact-stack psv-right-col">
            <section className="compact-surface compact-stack" aria-label="选中员工与工资责任">
              <div className="compact-head">
                <h3>档案与工资单</h3>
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
                        {formatNumber(personRunCount)} 张 / {formatNumber(personPayslipTotal)} 行
                      </dd>
                    </div>
                  </dl>
                  {personPayslips === null ? (
                    <p className="compact-muted">正在读取该员工工资条…</p>
                  ) : personPayslipItems.length > 0 ? (
                    <ul className="psv-list">
                      {personPayslipItems.map((l) => (
                        <li key={l.id}>
                          {l.period || '—'} · {l.runId} · 应发 {formatMoney(l.grossPay)} / 扣款 {formatMoney(l.deduction)} / 实发{' '}
                          {formatMoney(l.netPay)} · {statusLabel(runStatusById[l.runId] ?? '')}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="compact-muted">
                      该员工在现有工资单中暂无工资条；基本工资来自人事档案，只作草算基数，应发、扣款与实发以工资单为准。
                    </p>
                  )}
                  <p>
                    <a className="psv-link" href={`#/page/people?employee=${encodeURIComponent(selectedPerson.id)}`}>
                      查看该员工人事档案 →
                    </a>
                  </p>
                </>
              ) : (
                <p className="compact-muted">
                  点选左侧人事档案行的「查看」，可查看该员工的基本工资与现有工资单（现有工资单 {formatNumber(settlementTotal)} 张）。
                </p>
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
                <span className="compact-count">
                  {todos.publish ? `待发布 ${formatNumber(todos.publish)} 张` : '没有待发布工资单'}
                </span>
              </div>
              <div className="compact-row psv-actions">
                <button
                  type="button"
                  className="button primary"
                  disabled={todos.publish === 0}
                  title={todos.publish ? '需先有已草算工资单' : '没有待发布的草算工资单'}
                >
                  批准发布
                </button>
                <button
                  type="button"
                  className="button"
                  disabled={todos.publish === 0}
                  title={todos.publish ? '退回上一步重新草算' : '没有可退回的草算工资单'}
                >
                  退回草算
                </button>
              </div>
              <p className="compact-muted">
                {todos.publish
                  ? '有已草算工资单待批准发布；发布后由财务出纳按实际支付凭证核实清偿。'
                  : settlementTotal
                    ? `现有工资单（${latestRun ? latestRun.runId : '—'}）已清偿，无待发布对象；如需发布或清偿新的工资单，先在上一环节生成草算工资单。`
                    : '当前没有工资单，无对象可发布或清偿；先在上一环节生成草算工资单。'}
              </p>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'publish' ? (
        <div className="psv-two-col">
          <div className="compact-stack psv-left-col">
            <section className="compact-surface compact-stack" aria-label="工资单与发布明细">
              <div className="compact-head">
                <h3>工资单与发布明细</h3>
                <span className="compact-count">
                  工资单 {formatNumber(settlementTotal)} 张 · 工资条 {formatNumber(payslipTotal)} 行
                </span>
              </div>
              <div className="compact-row psv-filters">
                <label className="psv-filter-label" htmlFor="psv-batch">
                  工资单
                </label>
                <select
                  id="psv-batch"
                  className="psv-input"
                  value={focusedRun || latestRun?.runId || ''}
                  disabled={runItems.length === 0}
                  onChange={(e) => onFocusRun(e.target.value)}
                >
                  {runItems.length > 0 ? (
                    runItems.map((r) => (
                      <option key={r.id} value={r.runId}>
                        {`${r.runId} · ${r.period || '—'} · ${formatNumber(r.employeeCount)} 人 · ${statusLabel(r.status)}`}
                      </option>
                    ))
                  ) : (
                    <option value="">（暂无工资单）</option>
                  )}
                </select>
                <span className="psv-spacer" />
                <button
                  type="button"
                  className="button"
                  disabled={todos.publish === 0}
                  title={todos.publish ? '批准发布' : '没有待发布的草算工资单'}
                >
                  批准发布
                </button>
                <button
                  type="button"
                  className="button"
                  disabled={todos.publish === 0}
                  title={todos.publish ? '退回草算' : '没有可退回的草算工资单'}
                >
                  退回草算
                </button>
              </div>
              <div className="psv-table-scroll">
                <table className="compact-dense psv-publish-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>员工</th>
                      <th>期间</th>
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
                          <td>{l.period || '—'}</td>
                          <td>{l.position || '—'}</td>
                          <td className="psv-num">{formatMoney(l.grossPay)}</td>
                          <td className="psv-num">{formatMoney(l.deduction)}</td>
                          <td className="psv-num">{formatMoney(l.netPay)}</td>
                          <td>
                            <span className="psv-badge">{statusLabel(runStatusById[l.runId] ?? '')}</span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="psv-empty-cell">
                          {loading ? '正在读取工资条…' : '暂无工资条'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {payslips && (payslipTotal ?? 0) > PAYSLIP_PAGE_SIZE ? (
                <Pager
                  page={payslipPage}
                  pages={payslipPages(payslipTotal ?? 0)}
                  onChange={onPayslipPageChange}
                  total={payslipTotal ?? 0}
                  unit="行"
                  size={PAYSLIP_PAGE_SIZE}
                  label="工资条分页"
                />
              ) : null}
              <p className="compact-muted">
                发布明细来自现有工资单的工资条；工资单状态为「已清偿」时，发布与清偿已完成，工资单不再改动，调整只登记差额草稿。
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
                          暂无调整草稿（共 {formatNumber(draftTotal)} 条）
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
                          暂无调整单（共 {formatNumber(adjustmentTotal)} 条）
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                调整草稿只登记完整目标或差额，不改当前依据与已付款项，也不自动批准；草稿须经完整草算、独立复核后再另行发布。
              </p>
            </section>
          </div>

          <div className="compact-stack psv-right-col">
            <section className="compact-surface compact-stack" aria-label="工资单与人事基数核对">
              <div className="compact-head">
                <h3>工资单与人事基数核对</h3>
                <span className="compact-count">
                  工资核对 {formatNumber(checkTotal)} 项 · 偏差 {formatNumber(varianceTotal)} 项
                </span>
              </div>
              <dl className="psv-facts">
                <div>
                  <dt>工资核对</dt>
                  <dd>{formatNumber(checkTotal)} 项</dd>
                </div>
                <div>
                  <dt>偏差</dt>
                  <dd>{formatNumber(varianceTotal)} 项</dd>
                </div>
              </dl>
              {varianceItem ? (
                <p className="compact-muted">
                  {String(varianceItem.period ?? '—')} · {String(varianceItem.runId ?? '—')} ·{' '}
                  {formatNumber(Number(varianceItem.employeeCount ?? NaN))} 人 · 应发{' '}
                  {formatMoney(Number(varianceItem.totalGross ?? NaN))} · 实发 {formatMoney(Number(varianceItem.totalNet ?? NaN))} · 扣款{' '}
                  {formatMoney(Number(varianceItem.deductionTotal ?? NaN))} · 人均实发{' '}
                  {formatMoney(Number(varianceItem.avgNet ?? NaN))}
                </p>
              ) : null}
              <p className="compact-muted">
                {variance?.note || '工资核对按现有工资单逐人比对人事档案基本工资；当前无工资单，核对与偏差均为 0 项。'}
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
                <li>整批工资单独立批准：个案批准不代表整批结果批准；独立复核岗不由经办勾选替代。</li>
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
                <span className="compact-count">
                  工资单 {formatNumber(settlementTotal)} 张 · 已清偿 {formatNumber(todos.settled)} 张 · 申诉 {formatNumber(appealTotal)}{' '}
                  条
                </span>
              </div>
              <div className="psv-table-scroll">
                <table className="compact-dense psv-settle-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>工资单编号</th>
                      <th>期间</th>
                      <th>人数</th>
                      <th>应发合计</th>
                      <th>实发合计</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {runItems.length > 0 ? (
                      runItems.map((r) => (
                        <tr
                          key={r.id}
                          className={`psv-run-row${r.runId === focusedRun ? ' is-selected' : ''}`}
                          onClick={() => onFocusRun(r.runId)}
                        >
                          <td>{r.runId || r.id}</td>
                          <td>{r.period || '—'}</td>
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
                        <td colSpan={6} className="psv-empty-cell">
                          {loading ? '正在读取工资单…' : '暂无工资单'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                工资单状态来自现有工资单记录：已清偿表示该工资单已按记录完成支付核实。银行成功员工分量或现金签收等支付分摊明细尚未单独登记，清偿方式以资金岗实际凭证为准。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="工资条">
              <div className="compact-head">
                <h3>工资条（逐人明细）</h3>
                <span className="compact-count">{formatNumber(payslipTotal)} 行</span>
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
                      <th>状态</th>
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
                          <td>
                            <span className="psv-badge">{statusLabel(runStatusById[l.runId] ?? '')}</span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="psv-empty-cell">
                          {loading ? '正在读取工资条…' : '暂无工资条'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {payslips && (payslipTotal ?? 0) > PAYSLIP_PAGE_SIZE ? (
                <Pager
                  page={payslipPage}
                  pages={payslipPages(payslipTotal ?? 0)}
                  onChange={onPayslipPageChange}
                  total={payslipTotal ?? 0}
                  unit="行"
                  size={PAYSLIP_PAGE_SIZE}
                  label="工资条分页"
                />
              ) : null}
              <p className="compact-muted">工资条由已发布工资单逐人展开；工资单为「已清偿」时，工资条随工资单一起生效。</p>
            </section>
          </div>

          <div className="compact-stack psv-right-col">
            <section className="compact-surface compact-stack" aria-label="申诉台账">
              <div className="compact-head">
                <h3>申诉 / 调整</h3>
                <span className="compact-count">{formatNumber(appealTotal)} 条</span>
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
                          暂无申诉（共 {formatNumber(appealTotal)} 条）
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                申诉需员工在人事档案、期间与原因，同一员工同一期间仅一条；申诉的受理、调查、复核与结案规则待业务确认，本页暂不提交。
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
              <h4>现有记录与当前计数</h4>
              <ul className="psv-list">
                <li>
                  工资单 {formatNumber(settlementTotal)} 张
                  {latestRun
                    ? `（${latestRun.runId} · ${latestRun.period || '—'} · ${formatNumber(latestRun.employeeCount)} 人 · 应发 ${formatMoney(latestRun.totalGross)} · 实发 ${formatMoney(latestRun.totalNet)} · ${statusLabel(latestRun.status)}）`
                    : ''}
                  ；工资条 {formatNumber(payslipTotal)} 行；申诉 {formatNumber(appealTotal)} 条。
                </li>
                <li>
                  更正草稿 {formatNumber(draftTotal)} 条；调整单 {formatNumber(adjustmentTotal)} 条；工资调整 {formatNumber(adjustmentsTotal)} 条。
                </li>
                <li>
                  工资核对 {formatNumber(checkTotal)} 项；偏差 {formatNumber(varianceTotal)} 项。
                </li>
                <li>
                  人事档案基本工资 {formatNumber(peopleTotalAll ?? peopleTotal)} 人（含在职 / 离职标记），只读对照。
                </li>
                <li>
                  在册员工 {formatNumber(employeeCount)} 人、日工时 {formatNumber(laborDays)} 行；历史工资批次 {formatNumber(runs)} 条、历史工资行{' '}
                  {formatNumber(lines)} 行。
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
              <h4>岗位与动作边界</h4>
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
                <li>历史档案只有人事基本工资（1,026 人），历史上没有工资台账；现有工资单来自现有工资记录。</li>
                <li>社保、个税、绩效、考勤扣款没有历史数据来源，不估算；草算只按传入增减项计算。</li>
                <li>工时记录 95,486 行、在册员工 4,030 人；工资单按现有工资记录逐人展开工资条。</li>
              </ul>
            </section>

            <section>
              <h4>办理边界</h4>
              <ul className="psv-list">
                <li>发布要求工资单处于草算状态，清偿要求已发布；状态不满足时不能办理。</li>
                <li>提交申诉要求员工在人事档案且同一员工同一期间不重复；申诉的复核与结案规则待业务确认。</li>
                <li>批准发布、清偿核实与申诉均由对应岗位办理并留下回执；当前没有待办工资单，相关按钮保持禁用。</li>
                <li>本页只办理工资发布、清偿核实与申诉受理；工资草算在上一环节，实际收付款在资金域办理。</li>
              </ul>
            </section>

            <section>
              <h4>未知回执与跨页口径</h4>
              <ul className="psv-list">
                <li>原发布 / 清偿 / 申诉尝试结果未知：先按原请求号查原回执，未查到不授权重做。</li>
                <li>缺源不填 0：草算、原批准、银行凭证任一缺失时不推断、不按今日口径补齐。</li>
                <li>跨页口径：工资草算与提成在上一步「工资与提成草算」办理；真实收付款、退款与资金计划在资金域办理；文件与原档审阅在文件与审阅域办理；本页只做工资责任发布、清偿核实与申诉受理。</li>
                <li>历史档案只读对照，不改历史数据，也不冒充当前业务记录。</li>
              </ul>
            </section>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
