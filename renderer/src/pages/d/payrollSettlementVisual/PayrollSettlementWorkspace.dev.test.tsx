import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PayrollSettlementWorkspace from './PayrollSettlementWorkspace';
import PayrollSettlementView, {
  DUTY_STATUS_FILTERS,
  PAYROLL_ACTIONS,
  PAYROLL_ROLES,
  PAYROLL_STEPS,
  PAYROLL_TODOS,
  PEOPLE_PAGE_SIZE,
  formatMoney,
  formatNumber,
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
  type PayrollSettlementResponse,
  type PayrollSummaryResponse,
  type PayrollVarianceResponse,
  type PayslipsResponse,
  type PeopleResponse,
} from './payrollSettlementApi';

// 以下样本取自 2026-12-17 真实接口返回：
// GET /api/tnet/page/payroll-summary → runs 1 / lines 1 / adjustments 0 / statements 0 / employees 4030 / laborDays 95486
// GET /api/tnet/page/payrollSettlement → total 0
// GET /api/tnet/page/payslipAppeal/payslips → total 0
// GET /api/tnet/page/payslipAppeal/appeals → total 0
// GET /api/tnet/page/payrollCorrection/drafts → total 0
// GET /api/tnet/page/payrollCalculation/adjustments → total 0
// GET /api/tnet/payroll-checks → total 0；GET /api/tnet/payroll/variance → total 0
// GET /api/tnet/people?page=1&pageSize=8 → total 1026（140101001 刘海峰 采购科 7569.35 在职 / 140201003 庞聚亚 离职中心 4320 离职）
const SUMMARY: PayrollSummaryResponse = {
  summary: { runs: 1, lines: 1, adjustments: 0, statements: 0, employees: 4030, laborDays: 95486 },
  note: '工资计算几乎没有数据：payroll_run 1 条（LEGACY 占位）、payroll_line 1 行、payroll_adjustment 0、工资单 0 份；而在册员工 4,030 人、日工时 statWorkerDaily 95,486 行。',
};

const SETTLEMENT: PayrollSettlementResponse = { items: [], total: 0, page: 1, pageSize: 20 };
const PAYSLIPS: PayslipsResponse = { items: [], total: 0, page: 1, pageSize: 20 };
const APPEALS: PayrollAppealsResponse = { items: [], total: 0, page: 1, pageSize: 20 };
const DRAFTS: PayrollDraftsResponse = { items: [], total: 0, page: 1, pageSize: 20 };
const ADJUSTMENTS: PayrollAdjustmentsResponse = { items: [], total: 0, page: 1, pageSize: 20 };
const CHECKS: PayrollChecksResponse = { items: [], total: 0, page: 1, pageSize: 20 };
const VARIANCE: PayrollVarianceResponse = {
  items: [],
  total: 0,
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
    drawerOpen: false,
    onDrawerOpenChange: () => {},
    ...overrides,
  };
}

describe('N51 工资发布、支付核实与申诉', () => {
  it('默认渲染：无子链路节点条、页头边界句、四统计真实口径、四身份、三页签与责任空态', () => {
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps()} />);
    expect(html).toContain('工资发布、支付核实与申诉');
    expect(html).toContain('人事与资格');
    // P04：子链路整条不画（自指当前节点 + 相邻段/跨域换名），页头一句话边界
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('本页办理动作');
    expect(html).not.toContain('subchain');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).toContain('本页办理工资发布、支付核实与员工申诉；草算在上一段，审阅文件在文件与审阅域。');
    expect(html).not.toMatch(/HR-0|N5[0-9]|DOC-01|老库|迁移占位|NSQ|真口径/);
    // 四统计
    expect(html).toContain('工资批次');
    expect(html).toContain('4,030');
    expect(html).toContain('95,486');
    expect(html).toContain('待办');
    // 身份
    for (const r of PAYROLL_ROLES) expect(html).toContain(r);
    // 三页签
    expect(html).toContain('① 工资责任');
    expect(html).toContain('② 发布与调整');
    expect(html).toContain('③ 清偿与申诉');
    expect(html).toContain('role="tab"');
    // 当前工资责任空态与真实计数
    expect(html).toContain('工资单 0 份 · 工资批次 1 个（历史占位）');
    expect(html).toContain('暂无工资单');
    expect(html).toContain('结算台账 0 行');
    expect(html).toContain('上游草算尚未生成传导记录');
    // 禁用写动作
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>批准发布<\/button>/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>退回草算<\/button>/);
  });

  it('未加载时不显示「undefined」，加载中提示与错误态可重读', () => {
    const loadingHtml = renderToStaticMarkup(
      <PayrollSettlementView
        {...makeProps({
          loading: true,
          summary: null,
          settlement: null,
          payslips: null,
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

  it('工资责任页签：待办四岗 0、状态筛选四态、人事档案真实行与在职标记', () => {
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps()} />);
    expect(html).toContain('当前待办');
    for (const t of PAYROLL_TODOS) {
      expect(html).toContain(t.role);
      expect(html).toContain(t.title);
    }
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
  });

  it('选中员工后右列展示档案事实与工资责任 0 张', () => {
    const html = renderToStaticMarkup(
      <PayrollSettlementView {...makeProps({ selectedPersonId: '140201003' })} />,
    );
    expect(html).toContain('庞聚亚');
    expect(html).toContain('离职中心');
    expect(html).toContain('喷涂组长');
    expect(html).toContain('4,320.00 CNY');
    expect(html).toContain('该员工暂无工资单与工资条');
    expect(html).toContain('0 张 / 0 行');
  });

  it('发布与调整页签：批次选项、发布明细空态、草稿与调整单空态、核对差异', () => {
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps({ tab: 'publish' })} />);
    expect(html).toContain('已草算批次与发布明细');
    expect(html).toContain('（暂无已草算批次）');
    expect(html).toContain('无发布明细');
    expect(html).toContain('工资条 0 行');
    expect(html).toContain('暂无调整草稿');
    expect(html).toContain('暂无调整单');
    expect(html).toContain('工资单与人事基数核对');
    expect(html).toContain('工资单来自现有工资记录');
    expect(html).toContain('发布不等于已付款');
  });

  it('清偿与申诉页签：清偿空态、工资条空态、申诉空态与边界说明', () => {
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps({ tab: 'settle' })} />);
    expect(html).toContain('清偿核实');
    expect(html).toContain('无清偿记录');
    expect(html).toContain('清偿分摊 0 行');
    expect(html).toContain('暂无工资条');
    expect(html).toContain('申诉 / 调整');
    expect(html).toContain('暂无申诉');
    expect(html).toContain('payroll_appeal* 8 表 0');
    expect(html).toContain('申诉由非结算岗独立复核');
  });

  it('抽屉 6 节：来源计数、5 步路线、5 身份动作、来源缺口、写端点边界、跨页口径', () => {
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps({ drawerOpen: true })} />);
    expect(html).toContain('口径与来源');
    expect(html).toContain('真实来源与当前计数');
    expect(html).toContain('5 步办理路线与责任岗');
    expect(html).toContain('5 身份与动作边界');
    expect(html).toContain('工资来源缺口');
    expect(html).toContain('写端点与落库边界');
    expect(html).toContain('未知回执与跨页口径');
    for (const a of PAYROLL_ACTIONS) expect(html).toContain(a.name);
    expect(html).toContain('历史档案只有人事基本工资');
    expect(html).toContain('历史档案中没有数据来源');
    expect(html).not.toMatch(/HR-0|N5[0-9]|DOC-01|老库|迁移占位|NSQ/);
    expect(html).toContain('关闭');
  });

  it('视图工具函数与筛选态：格式化、空档案无分页、状态筛选文案', () => {
    expect(formatNumber(95486)).toBe('95,486');
    expect(formatMoney(7569.35)).toBe('7,569.35');
    expect(formatMoney(4320)).toBe('4,320.00');
    expect(formatMoney(null)).toBe('—');

    const empty = renderToStaticMarkup(
      <PayrollSettlementView
        {...makeProps({
          people: { items: [], total: 0, page: 1, pageSize: PEOPLE_PAGE_SIZE },
          peopleKeyword: 'ZZZ',
          peopleTotalAll: 1026,
          statusFilter: 'calculated',
        })}
      />,
    );
    expect(empty).toContain('没有符合条件的员工（按员工码 / 姓名 / 职位筛选“ZZZ”）');
    expect(empty).toContain('筛选“ZZZ”· 0 人');
    expect(empty).not.toContain('人事档案分页');
    expect(empty).toContain('当前筛选：草算');
  });

  it('真实请求路径：9 个真读端点 + 查询参数；错误业务化', async () => {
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
    await fetchAppeals({ page: 1, pageSize: 20 }, fetcher);
    await fetchPayrollDrafts({ page: 1, pageSize: 20 }, fetcher);
    await fetchPayrollAdjustments({ page: 1, pageSize: 20 }, fetcher);
    await fetchPayrollChecks({ page: 1, pageSize: 20 }, fetcher);
    await fetchPayrollVariance(fetcher);
    await fetchPeople({ page: 2, pageSize: 8, keyword: '刘' }, fetcher);

    expect(urls[0]).toBe(PAYROLL_SUMMARY_ENDPOINT);
    expect(urls[1]).toBe(`${PAYROLL_SETTLEMENT_ENDPOINT}?page=1&pageSize=20&status=calculated`);
    expect(urls[2]).toBe(`${PAYROLL_PAYSLIPS_ENDPOINT}?page=1&pageSize=20`);
    expect(urls[3]).toBe(`${PAYROLL_APPEALS_ENDPOINT}?page=1&pageSize=20`);
    expect(urls[4]).toBe(`${PAYROLL_DRAFTS_ENDPOINT}?page=1&pageSize=20`);
    expect(urls[5]).toBe(`${PAYROLL_ADJUSTMENTS_ENDPOINT}?page=1&pageSize=20`);
    expect(urls[6]).toBe(`${PAYROLL_CHECKS_ENDPOINT}?page=1&pageSize=20`);
    expect(urls[7]).toBe(PAYROLL_VARIANCE_ENDPOINT);
    expect(urls[8]).toBe(`${PAYROLL_PEOPLE_ENDPOINT}?page=2&pageSize=8&keyword=%E5%88%98`);

    const failing: JsonFetcher = async () => ({ ok: false, status: 503, json: async () => ({}) });
    await expect(fetchPayrollSummary(failing)).rejects.toThrow('服务暂时不可用（HTTP 503）');
    const notFound: JsonFetcher = async () => ({ ok: false, status: 404, json: async () => ({}) });
    await expect(fetchPeople({}, notFound)).rejects.toThrow('未找到对应记录');
  });

  it('生产源码：接入真端点、无旧合成样张残留、无绿色状态色、无禁词', () => {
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
    const css = readFileSync(join(dir, 'payrollSettlementWorkspace.css'), 'utf8');
    expect(css).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    expect(css).toContain('psv-page');
    const html = renderToStaticMarkup(<PayrollSettlementView {...makeProps({ drawerOpen: true })} />);
    for (const w of ['临时', '测试', '演示', '示例', 'mock', 'Mock']) {
      expect(html).not.toContain(w);
    }
    expect(source).not.toContain('PAYROLL_NODE_STEPS');
    expect(source).not.toMatch(/HR-0|N5[0-9]|DOC-01|迁移占位|NSQ/);
    expect(renderToStaticMarkup(<PayrollSettlementWorkspace />)).toContain('工资发布、支付核实与申诉');
  });
});
