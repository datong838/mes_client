import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PayrollSettlementWorkspace, { readSettlementIntent } from './PayrollSettlementWorkspace';
import PayrollSettlementView, {
  DUTY_STATUS_FILTERS,
  PAYROLL_ACTIONS,
  PAYROLL_ROLES,
  PAYROLL_STEPS,
  PAYROLL_TODOS,
  PAYSLIP_PAGE_SIZE,
  PEOPLE_PAGE_SIZE,
  derivePayrollTodos,
  formatMoney,
  formatNumber,
  latestPayrollRun,
  statusLabel,
  type PayrollViewProps,
} from './PayrollSettlementView';
import {
  fetchAppeals,
  fetchPayrollAdjustments,
  fetchPayrollChecks,
  fetchPayrollDrafts,
  fetchPayrollSettlement,
  fetchPayrollSummary,
  fetchPayrollVariance,
  fetchPayslips,
  fetchPeople,
  PAYROLL_ADJUSTMENTS_ENDPOINT,
  PAYROLL_APPEALS_ENDPOINT,
  PAYROLL_CHECKS_ENDPOINT,
  PAYROLL_DRAFTS_ENDPOINT,
  PAYROLL_PAYSLIPS_ENDPOINT,
  PAYROLL_PEOPLE_ENDPOINT,
  PAYROLL_SETTLEMENT_ENDPOINT,
  PAYROLL_SUMMARY_ENDPOINT,
  PAYROLL_VARIANCE_ENDPOINT,
  type JsonFetcher,
  type PayrollAdjustmentsResponse,
  type PayrollAppealsResponse,
  type PayrollChecksResponse,
  type PayrollDraftsResponse,
  type PayrollRunItem,
  type PayrollSettlementResponse,
  type PayrollSummaryResponse,
  type PayrollVarianceResponse,
  type PayslipsResponse,
  type PeopleResponse,
} from './payrollSettlementApi';

// 以下样本取自 2026-12-21 真实接口返回：
// GET /api/tnet/page/payrollSettlement → 1 张工资单 PR-2026-11-ALL（2026-11 · 454 人 · 应发 499,679.67 · 实发 363,479.67 · 已清偿）
// GET /api/tnet/page/payslipAppeal/payslips?page=1&pageSize=2 → 454 行（刘海峰 应发 8,069.35 扣款 300 实发 7,769.35）
// GET /api/tnet/page/payroll-summary → runs 1 / lines 1 / adjustments 0 / statements 0 / employees 4030 / laborDays 95486
// GET /api/tnet/payroll-checks → total 454；GET /api/tnet/payroll/variance → total 1（2026-11 · 454 人 · 扣款 136,200 · 人均实发 800.62）
// GET /api/tnet/page/payslipAppeal/appeals → total 0；drafts 0；adjustments 0
const SUMMARY: PayrollSummaryResponse = {
  summary: { runs: 1, lines: 1, adjustments: 0, statements: 0, employees: 4030, laborDays: 95486 },
  note: '工资批次 1 条（历史占位）、工资行 1 行、工资调整 0、工资单 0 份；在册员工 4,030 人、日工时 95,486 行。',
};

const RUN: PayrollRunItem = {
  id: 'PR-2026-11-ALL',
  runId: 'PR-2026-11-ALL',
  period: '2026-11',
  departmentCode: null,
  employeeCount: 454,
  totalGross: 499679.67,
  totalNet: 363479.67,
  status: 'settled',
  calculatedAt: '2026-12-01T19:34:09.525Z',
  lineCount: 454,
};

const RUN_CALCULATED: PayrollRunItem = { ...RUN, id: 'PR-2026-12-ALL', runId: 'PR-2026-12-ALL', period: '2026-12', status: 'calculated' };

const SETTLEMENT: PayrollSettlementResponse = { items: [RUN], total: 1, page: 1, pageSize: 20 };
const SETTLEMENT_EMPTY: PayrollSettlementResponse = { items: [], total: 0, page: 1, pageSize: 20 };
const SETTLEMENT_CALCULATED: PayrollSettlementResponse = { items: [RUN_CALCULATED], total: 1, page: 1, pageSize: 20 };

const PAYSLIP_1 = {
  id: 'PR-2026-11-ALL:140101001',
  runId: 'PR-2026-11-ALL',
  period: '2026-11',
  employeeCode: '140101001',
  employeeName: '刘海峰',
  departmentCode: '0105',
  position: '采购科主管',
  baseWages: 7569.35,
  allowance: 500,
  adjustment: 0,
  deduction: 300,
  grossPay: 8069.35,
  netPay: 7769.35,
};
const PAYSLIP_2 = {
  ...PAYSLIP_1,
  id: 'PR-2026-11-ALL:140201002',
  employeeCode: '140201002',
  employeeName: '肖大柱',
  position: '主任',
};

const PAYSLIPS: PayslipsResponse = { items: [PAYSLIP_1, PAYSLIP_2], total: 454, page: 1, pageSize: PAYSLIP_PAGE_SIZE };
const PERSON_PAYSLIPS: PayslipsResponse = { items: [PAYSLIP_1], total: 1, page: 1, pageSize: 20 };
const PERSON_PAYSLIPS_EMPTY: PayslipsResponse = { items: [], total: 0, page: 1, pageSize: 20 };
const APPEALS: PayrollAppealsResponse = { items: [], total: 0, page: 1, pageSize: 20 };
const DRAFTS: PayrollDraftsResponse = { items: [], total: 0, page: 1, pageSize: 20 };
const ADJUSTMENTS: PayrollAdjustmentsResponse = { items: [], total: 0, page: 1, pageSize: 20 };
const CHECKS: PayrollChecksResponse = {
  items: [
    { personId: '140101001', personName: '刘海峰', period: '2026-11', expectedAmount: 7569.35, actualAmount: 7569.35, difference: 0, status: 'MATCH' },
  ],
  total: 454,
  page: 1,
  pageSize: 20,
};
const VARIANCE: PayrollVarianceResponse = {
  items: [{ period: '2026-11', runId: 'PR-2026-11-ALL', employeeCount: 454, totalGross: 499679.67, totalNet: 363479.67, deductionTotal: 136200, avgNet: 800.62 }],
  total: 1,
  note: '工资单来自现有工资记录；现有数据中员工时薪/考勤无台账，偏差只做单内一致性',
};

const PEOPLE: PeopleResponse = {
  items: [
    { id: '140101001', name: '刘海峰', department: '采购科', position: '采购科主管', hireDate: '2014-01-01', baseSalary: 7569.35, inJob: true },
    { id: '140201002', name: '肖大柱', department: '制造科', position: '主任', hireDate: '2014-02-01', baseSalary: 7569.35, inJob: true },
    { id: '140201003', name: '庞聚亚', department: '离职中心', position: '喷涂组长', hireDate: '2014-02-01', baseSalary: 4320, inJob: false },
  ],
  total: 1026,
  page: 1,
  pageSize: PEOPLE_PAGE_SIZE,
};

function makeProps(overrides: Partial<PayrollViewProps> = {}): PayrollViewProps {
  return {
    tab: 'duty',
    onTabChange: () => {},
    loading: false,
    error: null,
    onReload: () => {},
    summary: SUMMARY,
    settlement: SETTLEMENT,
    statusFilter: '',
    onStatusFilterChange: () => {},
    payslips: PAYSLIPS,
    payslipPage: 1,
    onPayslipPageChange: () => {},
    personPayslips: null,
    appeals: APPEALS,
    drafts: DRAFTS,
    adjustments: ADJUSTMENTS,
    checks: CHECKS,
    variance: VARIANCE,
    people: PEOPLE,
    peopleTotalAll: 1026,
    peoplePage: 1,
    onPeoplePageChange: () => {},
    peopleKeyword: '',
    onPeopleKeywordChange: () => {},
    onPeopleClear: () => {},
    peopleLoading: false,
    selectedPersonId: '',
    onSelectPerson: () => {},
    focusedRun: '',
    onFocusRun: () => {},
    drawerOpen: false,
    onDrawerOpenChange: () => {},
    ...overrides,
  };
}

describe('N51 工资发布、支付核实与申诉（第二十四轮：与现有工资单同一笔数据）', () => {
  it('默认渲染：页头边界句、统计按现有工资单、三页签、当前工资责任为已清偿工资单', () => {
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps()} />);
    expect(html).toContain('工资发布、支付核实与申诉');
    expect(html).toContain('人事与资格');
    expect(html).toContain('← 上一环节：工资与提成草算');
    expect(html).toContain('href="#/page/payroll-calculation"');
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('本页办理动作');
    expect(html).not.toContain('subchain');
    expect(html).toContain('本页办理工资发布、支付核实与员工申诉；草算在上一段，审阅文件在文件与审阅域。');
    expect(html).not.toMatch(/HR-0|N5[0-9]|DOC-01|老库|迁移占位|NSQ|真口径|历史占位/);
    // 统计
    expect(html).toContain('工资单');
    expect(html).toContain('2026-11 · 454 人 · 已清偿');
    expect(html).toContain('4,030');
    expect(html).toContain('95,486');
    expect(html).toContain('待办');
    expect(html).toContain('现有工资单均已清偿');
    // 身份
    for (const r of PAYROLL_ROLES) expect(html).toContain(r);
    // 三页签
    expect(html).toContain('① 工资责任');
    expect(html).toContain('② 发布与调整');
    expect(html).toContain('③ 清偿与申诉');
    expect(html).toContain('role="tab"');
    // 当前工资责任：同一张已清偿工资单
    expect(html).toContain('工资单 1 张 · 已清偿 1 张');
    expect(html).toContain('PR-2026-11-ALL');
    expect(html).toContain('499,679.67');
    expect(html).toContain('363,479.67');
    expect(html).toContain('已清偿');
    expect(html).not.toContain('工资单 0');
    expect(html).not.toContain('暂无工资单');
    // 无待发布对象，写动作禁用
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>批准发布<\/button>/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>退回草算<\/button>/);
    expect(html).toContain('已清偿，无待发布对象');
    expect(html).toContain('现有工资单均已清偿，当前无待办');
  });

  it('未加载时不显示「undefined」，加载中提示与错误态可重读', () => {
    const loadingHtml = renderToStaticMarkup(
      <PayrollSettlementView
        {...makeProps({
          loading: true,
          summary: null,
          settlement: null,
          payslips: null,
          personPayslips: null,
          appeals: null,
          drafts: null,
          adjustments: null,
          checks: null,
          variance: null,
          people: null,
          peopleTotalAll: null,
        })}
      />,
    );
    expect(loadingHtml).toContain('正在读取工资汇总、结算与申诉台账及人事档案基本工资');
    expect(loadingHtml).not.toContain('undefined');
    expect(loadingHtml).not.toContain('NaN');

    const errHtml = renderToStaticMarkup(
      <PayrollSettlementView {...makeProps({ error: '服务暂时不可用（HTTP 503）' })} />,
    );
    expect(errHtml).toContain('工资数据读取失败');
    expect(errHtml).toContain('服务暂时不可用（HTTP 503）');
    expect(errHtml).toContain('重新读取');
  });

  it('待办与写动作按工资单状态派生，不再写死为 0', () => {
    expect(derivePayrollTodos(SETTLEMENT, 0)).toMatchObject({ publish: 0, approve: 0, settle: 0, appeal: 0, settled: 1, total: 0 });
    expect(derivePayrollTodos(SETTLEMENT_CALCULATED, 0)).toMatchObject({ publish: 1, approve: 1, settle: 0, total: 1 });
    expect(derivePayrollTodos(SETTLEMENT_EMPTY, 2)).toMatchObject({ total: 2, appeal: 2 });
    expect(latestPayrollRun(SETTLEMENT)?.runId).toBe('PR-2026-11-ALL');
    expect(latestPayrollRun(null)).toBeNull();

    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps({ settlement: SETTLEMENT_CALCULATED })} />);
    expect(html).toContain('待发布 1 张');
    expect(html).toContain('待发布 1、待批准 1');
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>批准发布<\/button>/);
    expect(html).toContain('有已草算工资单待批准发布');

    const emptyHtml = renderToStaticMarkup(
      <PayrollSettlementView {...makeProps({ settlement: SETTLEMENT_EMPTY, payslips: { items: [], total: 0, page: 1, pageSize: 10 } })} />,
    );
    expect(emptyHtml).toContain('暂无工资单');
    expect(emptyHtml).toContain('当前没有工资单，无对象可发布或清偿');
  });

  it('工资责任页签：四岗待办、状态筛选四态、人事档案真实行与在职标记', () => {
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps()} />);
    expect(html).toContain('当前待办');
    for (const t of PAYROLL_TODOS) {
      expect(html).toContain(t.role);
      expect(html).toContain(t.title);
    }
    expect(html).not.toContain('待批整');
    expect(html).toContain('整批工资单独立批准');
    for (const f of DUTY_STATUS_FILTERS) expect(html).toContain(f.label);
    expect(html).toContain('档案 1,026 人');
    expect(html).toContain('140101001');
    expect(html).toContain('刘海峰');
    expect(html).toContain('7,569.35');
    expect(html).toContain('庞聚亚');
    expect(html).toContain('4,320.00');
    expect(html).toContain('在职');
    expect(html).toContain('离职');
    expect(html).toContain('人事档案分页');
    expect(html).toContain('共 1026 人');
    for (const s of PAYROLL_STEPS) {
      expect(html).toContain(s.title);
      expect(html).toContain(s.desc);
    }
    expect(html).not.toContain('run /');
  });

  it('选中员工后右列展示档案事实与本人工资条，并可回到人事档案', () => {
    const html = renderToStaticMarkup(
      <PayrollSettlementView
        {...makeProps({ selectedPersonId: '140101001', personPayslips: PERSON_PAYSLIPS })}
      />,
    );
    expect(html).toContain('刘海峰');
    expect(html).toContain('采购科');
    expect(html).toContain('采购科主管');
    expect(html).toContain('7,569.35 CNY');
    expect(html).toContain('1 张 / 1 行');
    expect(html).toContain('2026-11 · PR-2026-11-ALL · 应发 8,069.35 / 扣款 300.00 / 实发 7,769.35 · 已清偿');
    expect(html).toContain('href="#/page/people?employee=140101001"');
    expect(html).not.toContain('该员工暂无工资单与工资条');

    const loadingHtml = renderToStaticMarkup(<PayrollSettlementView {...makeProps({ selectedPersonId: '140101001', personPayslips: null })} />);
    expect(loadingHtml).toContain('正在读取该员工工资条…');

    const noneHtml = renderToStaticMarkup(
      <PayrollSettlementView {...makeProps({ selectedPersonId: '140201003', personPayslips: PERSON_PAYSLIPS_EMPTY })} />,
    );
    expect(noneHtml).toContain('庞聚亚');
    expect(noneHtml).toContain('离职中心');
    expect(noneHtml).toContain('4,320.00 CNY');
    expect(noneHtml).toContain('0 张 / 0 行');
    expect(noneHtml).toContain('该员工在现有工资单中暂无工资条');
  });

  it('承接当前工资单：高亮所选工资单并给出工资条入口', () => {
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps({ focusedRun: 'PR-2026-11-ALL' })} />);
    expect(html).toContain('当前工资单');
    expect(html).toContain('查看该工资单工资条');
    expect(html).toContain('psv-run-row is-selected');
  });

  it('发布与调整页签：现有工资单选项、工资条分页、调整空态、工资核对与偏差', () => {
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps({ tab: 'publish' })} />);
    expect(html).toContain('工资单与发布明细');
    expect(html).toContain('PR-2026-11-ALL · 2026-11 · 454 人 · 已清偿');
    expect(html).not.toContain('暂无已草算批次');
    expect(html).toContain('工资条 454 行');
    expect(html).toContain('8,069.35');
    expect(html).toContain('7,769.35');
    expect(html).toContain('工资条分页');
    expect(html).toContain('共 454 行');
    expect(html).toContain('暂无调整草稿（共 0 条）');
    expect(html).toContain('暂无调整单（共 0 条）');
    expect(html).not.toContain('page/payrollCorrection');
    expect(html).toContain('工资单与人事基数核对');
    expect(html).toContain('工资核对');
    expect(html).toContain('454 项');
    expect(html).toContain('偏差');
    expect(html).toContain('1 项');
    expect(html).toContain('人均实发 800.62');
    expect(html).toContain('工资单来自现有工资记录');
    expect(html).not.toContain('payroll-checks');
    expect(html).not.toContain('payroll/variance');
    expect(html).toContain('发布不等于已付款');
  });

  it('清偿与申诉页签：已清偿工资单、工资条分页、申诉空态与边界说明', () => {
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps({ tab: 'settle' })} />);
    expect(html).toContain('清偿核实');
    expect(html).toContain('PR-2026-11-ALL');
    expect(html).toContain('已清偿 1 张');
    expect(html).toContain('工资条（逐人明细）');
    expect(html).toContain('454 行');
    expect(html).toContain('工资条分页');
    expect(html).toContain('申诉 / 调整');
    expect(html).toContain('暂无申诉（共 0 条）');
    expect(html).not.toContain('payroll_appeal*');
    expect(html).not.toContain('payroll_payment_allocation');
    expect(html).not.toContain('无清偿记录');
    expect(html).toContain('工资单状态来自现有工资单记录');
    expect(html).toContain('申诉由非结算岗独立复核');
  });

  it('抽屉 6 节：现有记录、5 步路线、岗位动作、来源缺口、办理边界、跨页口径，全部业务表述', () => {
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps({ drawerOpen: true })} />);
    expect(html).toContain('口径与来源');
    expect(html).toContain('现有记录与当前计数');
    expect(html).toContain('5 步办理路线与责任岗');
    expect(html).toContain('岗位与动作边界');
    expect(html).toContain('工资来源缺口');
    expect(html).toContain('办理边界');
    expect(html).toContain('未知回执与跨页口径');
    for (const a of PAYROLL_ACTIONS) expect(html).toContain(a.name);
    expect(html).toContain('历史档案只有人事基本工资');
    expect(html).toContain('没有历史数据来源，不估算');
    expect(html).toContain('PR-2026-11-ALL · 2026-11 · 454 人 · 应发 499,679.67 · 实发 363,479.67 · 已清偿');
    expect(html).not.toMatch(/HR-0|N5[0-9]|DOC-01|老库|迁移占位|NSQ/);
    expect(html).not.toMatch(/\/api\/|GET |POST |CAS|幂等|落库|事务|reconcilePayment|payslipAppeal\//);
    expect(html).toContain('关闭');
  });

  it('视图工具函数与筛选态：格式化、空档案无分页、状态筛选文案', () => {
    expect(formatNumber(95486)).toBe('95,486');
    expect(formatMoney(7569.35)).toBe('7,569.35');
    expect(formatMoney(4320)).toBe('4,320.00');
    expect(formatMoney(null)).toBe('—');
    expect(statusLabel('settled')).toBe('已清偿');
    expect(statusLabel('published')).toBe('已发布');
    expect(statusLabel('calculated')).toBe('草算');

    const empty = renderToStaticMarkup(
      <PayrollSettlementView
        {...makeProps({
          people: { items: [], total: 0, page: 1, pageSize: PEOPLE_PAGE_SIZE },
          peopleKeyword: 'ZZZ',
          peopleTotalAll: 1026,
          statusFilter: 'calculated',
          settlement: SETTLEMENT_EMPTY,
        })}
      />,
    );
    expect(empty).toContain('没有符合条件的员工（按员工码 / 姓名 / 职位筛选“ZZZ”）');
    expect(empty).toContain('筛选“ZZZ”· 0 人');
    expect(empty).not.toContain('人事档案分页');
    expect(empty).toContain('暂无工资单（当前筛选：草算）');
  });

  it('真实请求路径：9 个读端点 + 查询参数（含按员工筛工资条）；错误业务化', async () => {
    const urls: string[] = [];
    const fetcher: JsonFetcher = async (url) => {
      urls.push(url);
      if (url.includes('payroll-summary')) return { ok: true, status: 200, json: async () => SUMMARY };
      if (url.includes('payrollSettlement')) return { ok: true, status: 200, json: async () => SETTLEMENT };
      if (url.includes('payslipAppeal/payslips')) return { ok: true, status: 200, json: async () => PAYSLIPS };
      if (url.includes('payslipAppeal/appeals')) return { ok: true, status: 200, json: async () => APPEALS };
      if (url.includes('payrollCorrection/drafts')) return { ok: true, status: 200, json: async () => DRAFTS };
      if (url.includes('payrollCalculation/adjustments')) return { ok: true, status: 200, json: async () => ADJUSTMENTS };
      if (url.includes('payroll-checks')) return { ok: true, status: 200, json: async () => CHECKS };
      if (url.includes('payroll/variance')) return { ok: true, status: 200, json: async () => VARIANCE };
      return { ok: true, status: 200, json: async () => PEOPLE };
    };

    await fetchPayrollSummary(fetcher);
    await fetchPayrollSettlement({ page: 1, pageSize: 20, status: 'calculated' }, fetcher);
    await fetchPayslips({ page: 1, pageSize: 20 }, fetcher);
    await fetchPayslips({ page: 1, pageSize: 20, employeeCode: '140101001' }, fetcher);
    await fetchAppeals({ page: 1, pageSize: 20 }, fetcher);
    await fetchPayrollDrafts({ page: 1, pageSize: 20 }, fetcher);
    await fetchPayrollAdjustments({ page: 1, pageSize: 20 }, fetcher);
    await fetchPayrollChecks({ page: 1, pageSize: 20 }, fetcher);
    await fetchPayrollVariance(fetcher);
    await fetchPeople({ page: 2, pageSize: 8, keyword: '刘' }, fetcher);

    expect(urls[0]).toBe(PAYROLL_SUMMARY_ENDPOINT);
    expect(urls[1]).toBe(`${PAYROLL_SETTLEMENT_ENDPOINT}?page=1&pageSize=20&status=calculated`);
    expect(urls[2]).toBe(`${PAYROLL_PAYSLIPS_ENDPOINT}?page=1&pageSize=20`);
    expect(urls[3]).toBe(`${PAYROLL_PAYSLIPS_ENDPOINT}?page=1&pageSize=20&employeeCode=140101001`);
    expect(urls[4]).toBe(`${PAYROLL_APPEALS_ENDPOINT}?page=1&pageSize=20`);
    expect(urls[5]).toBe(`${PAYROLL_DRAFTS_ENDPOINT}?page=1&pageSize=20`);
    expect(urls[6]).toBe(`${PAYROLL_ADJUSTMENTS_ENDPOINT}?page=1&pageSize=20`);
    expect(urls[7]).toBe(`${PAYROLL_CHECKS_ENDPOINT}?page=1&pageSize=20`);
    expect(urls[8]).toBe(PAYROLL_VARIANCE_ENDPOINT);
    expect(urls[9]).toBe(`${PAYROLL_PEOPLE_ENDPOINT}?page=2&pageSize=8&keyword=%E5%88%98`);

    const failing: JsonFetcher = async () => ({ ok: false, status: 503, json: async () => ({}) });
    await expect(fetchPayrollSummary(failing)).rejects.toThrow('服务暂时不可用（HTTP 503）');
    const notFound: JsonFetcher = async () => ({ ok: false, status: 404, json: async () => ({}) });
    await expect(fetchPeople({}, notFound)).rejects.toThrow('未找到对应记录');
  });

  it('承接入口：解析 ?employee= 与 ?run=，支持 hash 变化，选中员工按员工码读本人工资条', () => {
    expect(readSettlementIntent('#/page/payroll-settlement?employee=140101001')).toEqual({ employee: '140101001', run: '' });
    expect(readSettlementIntent('#/page/payroll-settlement?run=PR-2026-11-ALL')).toEqual({ employee: '', run: 'PR-2026-11-ALL' });
    expect(readSettlementIntent('#/page/payroll-settlement')).toEqual({ employee: '', run: '' });
    expect(readSettlementIntent('')).toEqual({ employee: '', run: '' });

    const dir = dirname(fileURLToPath(import.meta.url));
    const ws = readFileSync(join(dir, 'PayrollSettlementWorkspace.tsx'), 'utf8');
    const view = readFileSync(join(dir, 'PayrollSettlementView.tsx'), 'utf8');
    expect(ws).toContain("addEventListener('hashchange'");
    expect(ws).toContain('employeeCode');
    expect(ws).toContain('loadPersonPayslips');
    expect(ws).toContain('focusedRun');
    expect(view).toContain('#/page/people?employee=');
    expect(view).toContain('#/page/payroll-calculation');
    expect(view).toContain('查看该工资单工资条');
  });

  it('生产源码：接入真端点、无旧合成样张残留、无绿色状态色、无禁词、无「历史占位」口径', () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const prod = ['payrollSettlementApi.ts', 'PayrollSettlementWorkspace.tsx', 'PayrollSettlementView.tsx'];
    const source = prod.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    for (const ep of [
      '/api/tnet/page/payroll-summary',
      '/api/tnet/page/payrollSettlement',
      '/api/tnet/page/payslipAppeal/payslips',
      '/api/tnet/page/payslipAppeal/appeals',
      '/api/tnet/page/payrollCorrection/drafts',
      '/api/tnet/page/payrollCalculation/adjustments',
      '/api/tnet/people',
      '/api/tnet/payroll-checks',
      '/api/tnet/payroll/variance',
    ]) {
      expect(source).toContain(ep);
    }
    expect(source).not.toMatch(
      /settlementModel|RUN-REPLACE-85|RUN-DELTA-5|RUN-ABSORB-90|RUN-BONUS10|RUN-APPEAL85|ADJUST-RUN-A|员工甲|LEGAL-DEMO|PAYALIAS|useWorkspaceState|useWorkspaceReducer/,
    );
    expect(source).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    expect(source).not.toContain('历史占位');
    expect(source).not.toContain('工资单 0 份');
    expect(source).not.toContain('待批整');
    const css = readFileSync(join(dir, 'payrollSettlementWorkspace.css'), 'utf8');
    expect(css).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    expect(css).toContain('psv-page');
    expect(css).toContain('psv-run-focus');
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps({ drawerOpen: true })} />);
    for (const w of ['临时', '测试', '演示', '示例', 'mock', 'Mock']) {
      expect(html).not.toContain(w);
    }
    expect(source).not.toContain('PAYROLL_NODE_STEPS');
    expect(source).not.toMatch(/HR-0|N5[0-9]|DOC-01|迁移占位|NSQ/);
    expect(renderToStaticMarkup(<PayrollSettlementWorkspace />)).toContain('工资发布、支付核实与申诉');
  });
});
