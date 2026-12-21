import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import FinanceWorkspace from './FinanceWorkspace';
import { readFileSync as readViewSrc } from 'node:fs';
import { dirname as dirViewSrc, join as joinViewSrc } from 'node:path';
import { fileURLToPath as fileViewSrc } from 'node:url';
const VIEW_SRC = readViewSrc(joinViewSrc(dirViewSrc(fileViewSrc(import.meta.url)), 'FinanceWorkspaceView.tsx'), 'utf-8');
import FinanceWorkspaceView, {
  ALLOC_CATEGORIES,
  CANDIDATE_PAGE_SIZE,
  FINANCE_ACTIONS,
  FINANCE_NODE_STEPS,
  FINANCE_BOUNDARY,
  FINANCE_ROLES,
  FINANCE_STEPS,
  formatMoney,
  formatNumber,
  type FinanceViewProps,
} from './FinanceWorkspaceView';
import {
  fetchFinanceReality,
  fetchFxMatchCandidates,
  fetchFxMatchReceipts,
  fetchPaymentAllocationReality,
  fetchSalesSettlementSummary,
  FINANCE_REALITY_ENDPOINT,
  FX_MATCH_CANDIDATES_ENDPOINT,
  FX_MATCH_RECEIPTS_ENDPOINT,
  PAYMENT_ALLOCATION_REALITY_ENDPOINT,
  SALES_SETTLEMENT_SUMMARY_ENDPOINT,
  type FinanceRealityResponse,
  type FxMatchCandidatesResponse,
  type FxMatchReceiptsResponse,
  type JsonFetcher,
  type PaymentAllocationRealityResponse,
  type SalesSettlementSummaryResponse,
} from './financeApi';

// 以下样本取自 2026-12-17 真实接口返回：
// GET /api/tnet/page/finance-reality-summary → fundPlans 0 / cashMovements 0 / payments 0 / customers 35 / requisitions 4328
// GET /api/tnet/page/payment-allocation-reality → payments 0 / uses 0 / settleHeaders 2 / settleLines 16
// GET /api/tnet/page/foreignCurrencyMatch/receipts → total 0（hkhl 汇率 100% 为 1）
// GET /api/tnet/page/foreignCurrencyMatch/candidates?page=1&pageSize=10 → total 90（01#34 2017.05 / 01#XD001 259976.98）
// GET /api/tnet/page/sales-settlement-summary → receipts 1601 / paymentRows 8531 / receiptHonours 457
const REALITY: FinanceRealityResponse = {
  summary: {
    fundPlans: 0,
    fundPlanLines: 0,
    cashMovements: 0,
    payments: 0,
    quotes: 0,
    quoteLines: 0,
    quoteRevisions: 0,
    taxDocs: 0,
    creditPolicies: 0,
    receivableRuns: 0,
    payrollRuns: 1,
    payrollLines: 1,
    payrollAdjustments: 0,
    payrollStatements: 0,
    payrollAllocations: 0,
    cashVaults: 0,
    cashCustody: 0,
    cashOpenings: 0,
    expenseDocs: 0,
    expenseEvents: 0,
    freightApps: 0,
    customers: 35,
    costCalcs: 0,
    costAllocs: 0,
    requisitions: 4328,
    requisitionLines: 9408,
    demandRequests: 0,
  },
  note: '资金计划、资金流水、付款、报价、税票、信用政策、应收计息、工资单在本库都没有业务记录（fund_plan / cash_account_movement / payment / customer_quote / tax_document / credit_policy_revision / receivable_interest_run 全 0 行；payroll_run 与 payroll_line 各 1 行是迁移占位）。真客户主数据 35 个。',
};

const ALLOCATION: PaymentAllocationRealityResponse = {
  summary: { payments: 0, uses: 0, bankEvents: 0, settleHeaders: 2, settleLines: 16 },
  settles: [
    { settleNo: '2026020002', customerCode: '27', customerName: '武汉林骏汽车饰件有限公司', amount: '45376.2', quantity: '1378.62', settleDate: '2026-02-06' },
    { settleNo: '2026020001', customerCode: 'KSSL', customerName: '赛联压铸（昆山）有限公司', amount: '270817.75', quantity: '8170.38', settleDate: '2026-02-05' },
  ],
};

const RECEIPTS: FxMatchReceiptsResponse = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 20,
  note: '现有数据 hkhl 汇率实测 100% 为 1（1,601/1,601），无外币流水；核销为新增能力',
};

const CANDIDATES: FxMatchCandidatesResponse = {
  items: [
    { id: '01#34', customerCode: '34', unsettledBalance: 0, openingBalance: 2017.05, currency: 'CNY' },
    { id: '01#XD001', customerCode: 'XD001', unsettledBalance: 0, openingBalance: 259976.98, currency: 'CNY' },
  ],
  total: 90,
  page: 1,
  pageSize: CANDIDATE_PAGE_SIZE,
};

const SETTLEMENT: SalesSettlementSummaryResponse = {
  summary: {
    settlements: 0,
    allocations: 0,
    orders: 0,
    orderLines: 0,
    legacySettlements: 2,
    legacySettlementLines: 16,
    billLines: 457,
    paymentRows: 8531,
    receipts: 1601,
    receiptHonours: 457,
    legalEntityName: '制造企业',
  },
  note: '老库回款 hkhl 与订单付款 orderPayDet 仅作只读对照。',
};

function makeProps(overrides: Partial<FinanceViewProps> = {}): FinanceViewProps {
  return {
    tab: 'source',
    onTabChange: () => {},
    loading: false,
    error: null,
    onReload: () => {},
    reality: REALITY,
    allocation: ALLOCATION,
    receipts: RECEIPTS,
    candidates: CANDIDATES,
    candidatePage: 1,
    onCandidatePageChange: () => {},
    candidateKeyword: '',
    onCandidateKeywordChange: () => {},
    candidateLoading: false,
    settlement: SETTLEMENT,
    category: 'employee',
    onCategoryChange: () => {},
    drawerOpen: false,
    onDrawerOpenChange: () => {},
    ...overrides,
  };
}

describe('N46 资金与债务核销（FIN-03）', () => {
  it('P47：首屏不再渲染自指子链路节点条，边界句在页；三个页签 + 无禁词', () => {
    const html = renderToStaticMarkup(<FinanceWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('aria-current="step"');
    expect(html).not.toContain('当前节点 2/3');
    expect(html).toContain('data-testid="finance-boundary"');
    expect(FINANCE_BOUNDARY).toContain('核销不是付款');
    expect(html).toContain('正在读取资金计划、核销数据与历史外币对照…');
    expect(html).toContain('① 原款与可核范围（原款 / 债务 / 核销分量）');
    expect(html).toContain('② 核销分配与反核销（类别 / 待办 / 记录）');
    expect(html).toContain('③ 双币对账（汇兑差额 / 外币流水 / 应收候选）');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('P47：子链路常量保留（自指 route 仍在常量里）但不渲染；可见正文无 FIN/N4/新表/老库/表名', () => {
    const html = renderToStaticMarkup(<FinanceWorkspaceView {...makeProps()} />);
    expect(FINANCE_NODE_STEPS.filter((s) => s.state === 'current')).toHaveLength(1);
    expect(FINANCE_NODE_STEPS).toHaveLength(3);
    expect(FINANCE_NODE_STEPS[1].route).toBe('/page/finance');
    expect(html).not.toContain('data-role="current"');
    expect(html).not.toMatch(/href="#\/page\/finance"/);
    expect(html).toContain('href="#/page/payments"');
    expect(html).toContain('href="#/page/costing"');
    expect(html).toContain('实际收付与承兑票据');
    expect(html).toContain('成本核算与用途链');
    expect(html).toContain('← 上一环节：实际收付与承兑票据');
    expect(html).toContain('下一环节：成本核算与用途链 →');
    for (const r of FINANCE_ROLES) expect(html).toContain(r);
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['FIN-03', 'N46', 'FIN-04', 'N45', 'FIN-05', 'N47', '新表', '老库', 'payment_use_scope', 'credit_offset', 'debt_valuation_snapshot', 'trade_settlement', 'hkhl', 'yfkqcye']) {
      expect(txt).not.toContain(w);
    }
    expect(VIEW_SRC).not.toContain('<NodeStepper');
    expect(VIEW_SRC).toContain('DesignTool');
  });

  it('原款与可核范围页签：真计数 0 / 原款与债务空态 / 核销分量禁用 / 结算单 2 张', () => {
    const html = renderToStaticMarkup(<FinanceWorkspaceView {...makeProps()} />);
    expect(html).toContain('原款 0 条 · 可用余额 0 · 已核销 0');
    expect(html).toContain('暂无原款（原款登记 0 条');
    expect(html).toContain('原本地合成案例已移除');
    expect(html).toContain('需先在收付页完成收付款登记');
    expect(html).toContain('共 0 条');
    expect(html).toContain('暂无债务（贸易结算等债务来源暂无记录');
    expect(html).toContain('需先有结算债务行');
    expect(html).toContain('核销分量');
    expect(html).toContain('预检');
    expect(html).toContain('提交核销');
    expect(html).toContain('反核销：不退款、不自动释放用途、受期间保护');
    expect(html).toContain('结算单 2 张 / 明细 16 行');
    expect(html).toContain('2026020002');
    expect(html).toContain('武汉林骏汽车饰件有限公司');
    expect(html).toContain('45,376.20');
    expect(html).toContain('赛联压铸（昆山）有限公司');
    expect(html).toContain('270,817.75');
    expect(html).toMatch(/disabled=""[^>]*>提交核销|disabled=""[^>]*title="[^"]*"[^>]*>提交核销/);
    expect(html).not.toMatch(/PAY-2026-025|DEBT-2026-031|DEBT-2026-038|LINE-2026-01|ALLOC-2026-01/);
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('核销分配页签：5 类业务类别、切换类别空态文案、待办全 0、写动作禁用', () => {
    const html = renderToStaticMarkup(<FinanceWorkspaceView {...makeProps({ tab: 'alloc' })} />);
    for (const c of ALLOC_CATEGORIES) expect(html).toContain(c.name);
    expect(html).toContain('员工款项核销 · 分配记录');
    expect(html).toContain('员工往来款与员工债务主数据未建（0 行），无真实原款或债务可核');
    expect(html).toContain('共 0 条 · 已用核销 0 · 银行事件 0');
    expect(html).toContain('待核原款');
    expect(html).toContain('待批准');
    expect(html).toContain('待核对');
    expect(html).toContain('缺证补证');
    expect(html).toContain('2 个人工主身份');
    expect(html).toContain('有界反核销');
    expect(html).toContain('补关联单据');
    expect(html).toContain('不更换原请求号');

    const other = renderToStaticMarkup(
      <FinanceWorkspaceView {...makeProps({ tab: 'alloc', category: 'supplierFx' })} />,
    );
    expect(other).toContain('供应商跨币核销 · 分配记录');
    expect(other).toContain('历史外币流水 0 条（历史汇率全为 1），且无跨币债务行');
    expect(other).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('双币对账页签：汇兑差额空态、外币流水 0 与口径、应收候选 90 户分页与真值', () => {
    const html = renderToStaticMarkup(<FinanceWorkspaceView {...makeProps({ tab: 'fx' })} />);
    expect(html).toContain('双币对账 · 汇兑差额');
    expect(html).toContain('债务估值快照 / 证据各 0 条');
    expect(html).toContain('暂无对账记录（债务估值快照 / 证据 0 条');
    expect(html).toContain('两份原估值分别保留');
    expect(html).toContain('非现金到账');
    expect(html).toContain('外币流水 0 条 · 只读');
    expect(html).toContain('暂无外币流水（历史汇率全为 1，无外币收付）');
    // 外币流水注记来自接口 note 字段（真实在线返回），SSR 首屏为空态提示
    expect(html).toContain('暂无外币流水（历史汇率全为 1，无外币收付）');
    expect(html).toContain('应收余额候选只读对照');
    expect(html).toContain('共 90 户 · 未结余额全 0');
    expect(html).toContain('<td>XD001</td>');
    expect(html).toContain('259,976.98');
    expect(html).toContain('2,017.05');
    expect(html).toContain('第 1 / 9 页');
    expect(html).toContain('共 90 户 · 每页 10 户');
    expect(html).toContain('数据边界');
    expect(html).toContain('资金计划 0');
    expect(html).toContain('资金流水 0');
    expect(html).toContain('收付款 0');
    expect(html).toContain('客户 35');
    expect(html).toContain('历史回款 1,601（对照）');
    expect(html).toContain('历史订单付款 8,531（对照）');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('错误态与口径抽屉：告警 + 重新读取；抽屉含 3 步路线、5 类类别、动作与老库底数', () => {
    const errHtml = renderToStaticMarkup(
      <FinanceWorkspaceView {...makeProps({ error: '服务暂时不可用（HTTP 503）' })} />,
    );
    expect(errHtml).toContain('核销数据读取失败');
    expect(errHtml).toContain('服务暂时不可用（HTTP 503）');
    expect(errHtml).toContain('重新读取');

    const drawerHtml = renderToStaticMarkup(
      <FinanceWorkspaceView {...makeProps({ drawerOpen: true })} />,
    );
    expect(drawerHtml).toContain('口径与来源');
    for (const s of FINANCE_STEPS) expect(drawerHtml).toContain(s.label);
    for (const c of ALLOC_CATEGORIES) expect(drawerHtml).toContain(c.name);
    for (const a of FINANCE_ACTIONS) expect(drawerHtml).toContain(a.name);
    expect(drawerHtml).toContain('回款承兑明细 457 条');
    expect(drawerHtml).toContain('历史订单付款 8,531 条');
    expect(drawerHtml).toContain('应付款期初 90 户');
    expect(drawerHtml).toContain('关闭');
  });

  it('视图工具函数与 props 回调：格式化、空候选、分页收起', () => {
    expect(formatNumber(4328)).toBe('4,328');
    expect(formatMoney(270817.75)).toBe('270,817.75');
    expect(formatMoney(0)).toBe('0.00');
    const empty = renderToStaticMarkup(
      <FinanceWorkspaceView
        {...makeProps({
          tab: 'fx',
          candidates: { items: [], total: 0, page: 1, pageSize: 10 },
          candidateKeyword: 'ZZZ',
        })}
      />,
    );
    expect(empty).toContain('没有符合条件的客户（按客户码筛选）');
    expect(empty).toContain('清除筛选');
    expect(empty).not.toContain('应收候选分页');
  });

  it('真实请求路径：5 个真读端点 + 查询参数；错误业务化', async () => {
    const urls: string[] = [];
    const fetcher: JsonFetcher = async (url) => {
      urls.push(url);
      if (url.includes('finance-reality-summary')) return { ok: true, status: 200, json: async () => REALITY };
      if (url.includes('payment-allocation-reality')) return { ok: true, status: 200, json: async () => ALLOCATION };
      if (url.includes('foreignCurrencyMatch/receipts')) return { ok: true, status: 200, json: async () => RECEIPTS };
      if (url.includes('foreignCurrencyMatch/candidates')) return { ok: true, status: 200, json: async () => CANDIDATES };
      return { ok: true, status: 200, json: async () => SETTLEMENT };
    };

    await fetchFinanceReality(fetcher);
    await fetchPaymentAllocationReality(fetcher);
    await fetchFxMatchReceipts({ page: 1, pageSize: 20 }, fetcher);
    await fetchFxMatchCandidates({ page: 2, pageSize: 10, keyword: 'XD' }, fetcher);
    await fetchSalesSettlementSummary(fetcher);

    expect(urls[0]).toBe(FINANCE_REALITY_ENDPOINT);
    expect(urls[1]).toBe(PAYMENT_ALLOCATION_REALITY_ENDPOINT);
    expect(urls[2]).toBe(`${FX_MATCH_RECEIPTS_ENDPOINT}?page=1&pageSize=20`);
    expect(urls[3]).toBe(`${FX_MATCH_CANDIDATES_ENDPOINT}?page=2&pageSize=10&keyword=XD`);
    expect(urls[4]).toBe(SALES_SETTLEMENT_SUMMARY_ENDPOINT);

    const failing: JsonFetcher = async () => ({ ok: false, status: 503, json: async () => ({}) });
    await expect(fetchFinanceReality(failing)).rejects.toThrow('服务暂时不可用（HTTP 503）');
    const notFound: JsonFetcher = async () => ({ ok: false, status: 404, json: async () => ({}) });
    await expect(fetchFxMatchCandidates({}, notFound)).rejects.toThrow('未找到对应记录');
  });

  it('生产源码：接入真端点、无旧合成样张残留、无绿色状态色', () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const prod = ['financeApi.ts', 'FinanceWorkspace.tsx', 'FinanceWorkspaceView.tsx'];
    const source = prod.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    expect(source).toContain('/api/tnet/page/finance-reality-summary');
    expect(source).toContain('/api/tnet/page/payment-allocation-reality');
    expect(source).toContain('/api/tnet/page/foreignCurrencyMatch/receipts');
    expect(source).toContain('/api/tnet/page/foreignCurrencyMatch/candidates');
    expect(source).toContain('/api/tnet/page/sales-settlement-summary');
    expect(source).not.toMatch(
      /PAY-2026-025|DEBT-2026-031|DEBT-2026-038|ALLOC-2026-01|LINE-2026-01|PVAL-2026-010|useWorkspaceState|useWorkspaceReducer/,
    );
    expect(source).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    const css = readFileSync(join(dir, 'financeWorkspace.css'), 'utf8');
    expect(css).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    expect(css).toContain('fvw-page');
  });
});
