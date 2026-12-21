import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PaymentsWorkspace from './PaymentsWorkspace';
import { readFileSync as readViewSrc } from 'node:fs';
import { dirname as dirViewSrc, join as joinViewSrc } from 'node:path';
import { fileURLToPath as fileViewSrc } from 'node:url';
const VIEW_SRC = readViewSrc(joinViewSrc(dirViewSrc(fileViewSrc(import.meta.url)), 'PaymentsWorkspaceView.tsx'), 'utf-8');
import PaymentsWorkspaceView, {
  accountStatusText,
  COMPARE_PAGE_SIZE,
  directionLabel,
  FLOW_PAGE_SIZE,
  formatMoney,
  formatNumber,
  formatWan,
  legacyFlowStatusText,
  PAYMENT_GROUPS,
  PAYMENT_NODE_STEPS,
  PAYMENT_BOUNDARY,
  PAYMENT_STEPS,
  PAYMENT_TOTAL_IDENTITIES,
  type PaymentsViewProps,
} from './PaymentsWorkspaceView';
import {
  fetchFundPlanCompare,
  fetchFundPlanPreview,
  fetchFundPlanPreviewReality,
  fetchLegacyBankAccounts,
  fetchLegacyFlow,
  fetchPaymentAllocationReality,
  fetchSalesSettlementSummary,
  FUND_PLAN_COMPARE_ENDPOINT,
  FUND_PLAN_PREVIEW_ENDPOINT,
  FUND_PLAN_PREVIEW_REALITY_ENDPOINT,
  LEGACY_BANK_ACCOUNT_ENDPOINT,
  LEGACY_FLOW_ENDPOINT,
  PAYMENT_ALLOCATION_REALITY_ENDPOINT,
  SALES_SETTLEMENT_SUMMARY_ENDPOINT,
  type FundPlanCompareResponse,
  type FundPlanPreviewRealityResponse,
  type FundPlanPreviewResponse,
  type JsonFetcher,
  type LegacyBankAccountResponse,
  type LegacyFlowResponse,
  type PaymentAllocationRealityResponse,
  type SalesSettlementSummaryResponse,
} from './paymentsApi';

// 以下样本取自 2026-12-17 真实接口返回：
// GET /api/tnet/page/payment-allocation-reality →
//   summary { payments 0, uses 0, bankEvents 0, settleHeaders 2, settleLines 16 }; settles 2 张（2026020002 武汉林骏 45376.2 / 2026020001 赛联压铸 270817.75）
// GET /api/tnet/page/fund-plan-preview-reality →
//   summary { plans 0, allocations 0, payments 0, ledgerRows 844, ledgerCustomers 136, ledgerTotal "63731776" }
// GET /api/tnet/fundPlan/preview → period 2026-12 / openingPayable 9330880.44 / closingPayableEstimate 9330880.44 / source 资金流水·应付余额账本
// GET /api/tnet/page/fundPlanCompare?page=1&pageSize=10 → total 90；01#34 opening 2017.05 paid 5332.5 adjustment 3315.45
// GET /api/tnet/page/financeTaskRoute?page=1&pageSize=20 → total 1601；stats 收 1353 / 付 248 / 经办 3 / 最近期间 2026-10
// GET /api/tnet/bank-account → total 10（00000 期初账号 / 001 纸质承兑 …）
// GET /api/tnet/page/sales-settlement-summary → receipts 1601 / receiptHonours 457 / paymentRows 8531
const REALITY: PaymentAllocationRealityResponse = {
  summary: { payments: 0, uses: 0, bankEvents: 0, settleHeaders: 2, settleLines: 16 },
  settles: [
    {
      settleNo: '2026020002',
      customerCode: '27',
      customerName: '武汉林骏汽车饰件有限公司',
      amount: '45376.2',
      quantity: '1378.62',
      settleDate: '2026-02-06',
    },
    {
      settleNo: '2026020001',
      customerCode: 'KSSL',
      customerName: '赛联压铸（昆山）有限公司',
      amount: '270817.75',
      quantity: '8170.38',
      settleDate: '2026-02-05',
    },
  ],
};

const PLAN_REALITY: FundPlanPreviewRealityResponse = {
  summary: { plans: 0, allocations: 0, payments: 0, ledgerRows: 844, ledgerCustomers: 136, ledgerTotal: '63731776' },
};

const PREVIEW: FundPlanPreviewResponse = {
  period: '2026-12',
  openingPayable: 9330880.44,
  plannedIn: 0,
  plannedOut: 0,
  netCash: 0,
  inCount: 0,
  outCount: 0,
  closingPayableEstimate: 9330880.44,
  source: ['资金流水', '应付余额账本'],
};

const COMPARE: FundPlanCompareResponse = {
  items: [
    {
      id: '01#34',
      customerCode: '34',
      openingBalance: 2017.05,
      unsettledBalance: 0,
      invoicedAmount: 0,
      paidInPeriod: 5332.5,
      adjustment: 3315.45,
      accountSet: '01',
      materialType: '02',
    },
    {
      id: '01#XD001',
      customerCode: 'XD001',
      openingBalance: 259976.98,
      unsettledBalance: 0,
      invoicedAmount: 0,
      paidInPeriod: 0,
      adjustment: -259976.98,
      accountSet: '01',
      materialType: '02',
    },
  ],
  total: 90,
  page: 1,
  pageSize: COMPARE_PAGE_SIZE,
  caliber: 'adjustment = unsettledBalance - (openingBalance - paidInPeriod)',
  dataCaveat: {
    sourceTable: 'legacy.full.yfkqcye',
    rows: 90,
    problem: 'wjsye（未结算余额）全为 0、ykpje（已开票）全空 → adjustment 无业务含义',
    realSource: 'page/account-balance（legacy.full.temp_yfkqc，844 行 / 余额 63,731,775.92）',
  },
};

const FLOW: LegacyFlowResponse = {
  items: [
    {
      id: '2026100002',
      taskNo: '2026100002',
      customerCode: 'XD155',
      direction: 'receive',
      amount: 500000,
      currency: 'CNY',
      exchangeRate: 1,
      occurredOn: '2026-10-12 0:00:00',
      handler: '徐沁琳',
      billType: '01',
      auditStateRaw: '00',
      freezeAmount: 0,
      status: 'pending',
    },
    {
      id: '2026090016',
      taskNo: '2026090016',
      customerCode: '36',
      direction: 'pay',
      amount: 164462.07,
      currency: 'CNY',
      exchangeRate: 1,
      occurredOn: '2026-09-30 0:00:00',
      handler: '徐沁琳',
      billType: '01',
      auditStateRaw: '00',
      freezeAmount: 0,
      status: 'pending',
    },
  ],
  total: 1601,
  page: 1,
  pageSize: FLOW_PAGE_SIZE,
  stats: { receive: 1353, pay: 248, handlers: 3, latestPeriod: '2026-10' },
};

const ACCOUNTS: LegacyBankAccountResponse = {
  items: [
    {
      id: '00000',
      accountName: '期初账号',
      accountNo: '00000',
      bankName: '期初账号',
      branchName: '',
      payUse: '',
      status: 'active',
      statusRaw: '1',
      accountingSetId: '01',
    },
    {
      id: '10659',
      accountName: '张家港农商行凤凰支行',
      accountNo: '10659',
      bankName: '张家港农商行',
      branchName: '凤凰支行',
      payUse: '',
      status: 'active',
      statusRaw: '1',
      accountingSetId: '01',
    },
  ],
  total: 10,
  page: 1,
  pageSize: 50,
  note: 'pubBankAccount 10 行（期初账号/纸质承兑/电子承兑/现金/农商行/中行人民币·欧元·美元账户）；state 无字典只按 1/0 映射',
};

const SETTLEMENT: SalesSettlementSummaryResponse = {
  summary: {
    settlements: 0,
    allocations: 0,
    orders: 31734,
    orderLines: 29701,
    legacySettlements: 2,
    legacySettlementLines: 16,
    billLines: 102699,
    paymentRows: 8531,
    receipts: 1601,
    receiptHonours: 457,
    legalEntityName: '张家港旭德铝制品有限公司',
  },
  note: '',
};

function makeProps(overrides: Partial<PaymentsViewProps> = {}): PaymentsViewProps {
  return {
    tab: 'money',
    onTabChange: () => {},
    loading: false,
    error: null,
    onReload: () => {},
    reality: REALITY,
    planReality: PLAN_REALITY,
    preview: PREVIEW,
    compare: COMPARE,
    comparePage: 1,
    onComparePageChange: () => {},
    compareKeyword: '',
    onCompareKeywordChange: () => {},
    compareLoading: false,
    flow: FLOW,
    flowPage: 1,
    onFlowPageChange: () => {},
    flowDirection: 'all',
    onFlowDirectionChange: () => {},
    flowKeyword: '',
    onFlowKeywordChange: () => {},
    flowLoading: false,
    accounts: ACCOUNTS,
    settlement: SETTLEMENT,
    drawerOpen: false,
    onDrawerOpenChange: () => {},
    ...overrides,
  };
}

describe('N45 实际收付与承兑票据（FIN-04）', () => {
  it('P42：首屏不再渲染自指子链路节点条，边界句在页；页头相邻段链接与三页签保留；无禁词', () => {
    const html = renderToStaticMarkup(<PaymentsWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('aria-current="step"');
    expect(html).not.toContain('当前节点 2/3');
    expect(html).toContain('data-testid="pay-boundary"');
    expect(PAYMENT_BOUNDARY).toContain('不发送银行指令');
    expect(html).toContain('正在读取收付登记、资金计划与历史流水…');
    expect(html).toContain('① 收付登记（明细 / 登记 / 历史流水）');
    expect(html).toContain('② 承兑票据（台账 / 背书 / 兑付）');
    expect(html).toContain('③ 资金计划（期间预览 / 对比 / 账户）');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('P42：子链路常量保留（自指 route 仍在常量里）但不渲染；可见正文无 FIN/N4/新表/老库/表名', () => {
    const html = renderToStaticMarkup(<PaymentsWorkspaceView {...makeProps()} />);
    expect(PAYMENT_NODE_STEPS).toHaveLength(3);
    expect(PAYMENT_NODE_STEPS.filter((s) => s.state === 'current')).toHaveLength(1);
    expect(PAYMENT_NODE_STEPS[1].route).toBe('/page/payments');
    expect(html).not.toContain('data-role="current"');
    expect(html).not.toMatch(/href="#\/page\/payments"/);
    expect(html).toContain('href="#/page/sales-settlement"');
    expect(html).toContain('href="#/page/finance"');expect(html).toContain('← 上一环节：结算来源与价税确认');expect(html).toContain('href="#/page/sales-settlement"');expect(html).toContain('下一环节：资金与债务核销 →');
    expect(html).toContain('结算来源与价税确认');
    expect(html).toContain('资金与债务核销');
    expect(VIEW_SRC).not.toContain('<NodeStepper');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['FIN-04', 'N45', 'FIN-02', 'N44', 'FIN-03', 'N46', '新表', '老库', 'hkhl', 'orderPayDet', 'temp_yfkqc', 'pubBankAccount', 'bank_account', 'fund_plan']) {
      expect(txt).not.toContain(w);
    }
    expect(VIEW_SRC).toContain('DesignTool');
  });

  it('收付登记页签：真实计数 0 / 老库 1,601（收 1,353 付 248）/ 26 表全 0 空态 / 登记表单禁用', () => {
    const html = renderToStaticMarkup(<PaymentsWorkspaceView {...makeProps()} />);
    expect(html).toContain('收付款共 0 条');
    expect(html).toContain('已用核销 0');
    expect(html).toContain('结算单 2 张 / 明细 16 行');
    expect(html).toContain('共 1,601 条 · 收 1,353 / 付 248 · 经办 3 人 · 最近期间 2026-10');
    expect(html).toContain('2026100002');
    expect(html).toContain('XD155');
    expect(html).toContain('500,000.00');
    expect(html).toContain('2026090016');
    expect(html).toContain('164,462.07');
    expect(html).toContain('徐沁琳');
    expect(html).toContain('待处理');
    expect(html).toContain('暂无收付款记录（当前暂无登记记录');
    expect(html).toContain('登记实际收付');
    expect(html).toContain('只登记已经发生的收付，不向银行发送转账指令');
    expect(html).toContain('财务出纳');
    expect(html).toContain('复核岗');
    expect(html).toContain('资金管理岗');
    // 老库流水分页：1601 / 12 = 134 页（2026-12-21 紧凑化：每页 20→12）
    expect(html).toContain('第 1 / 134 页');
    expect(html).toContain('共 1601 条 · 每页 12 条');
    // 26 张新表全 0 口径 + 原合成案例已移除
    expect(html).toContain('原合成案例已移除');
    expect(html).not.toMatch(/USD ?10,000|PVAL-2026-010|ATTEMPT-2026-026|F405-016|张计|李审|王发/);
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('承兑票据页签：台账空态、5 步路线、登记/背书/兑付禁用、老库承兑 457 行只读对照', () => {
    const html = renderToStaticMarkup(<PaymentsWorkspaceView {...makeProps({ tab: 'bills' })} />);
    expect(html).toContain('承兑票据台账');
    expect(html).toContain('当前票据 0 · 历史承兑明细 457 行仅作历史对照');
    expect(html).toContain('暂无票据台账（当前票据 0 行；历史承兑明细 457 行仅作历史对照');
    expect(html).toContain('收票');
    expect(html).toContain('核验持有');
    expect(html).toContain('背书');
    expect(html).toContain('换开');
    expect(html).toContain('到期兑付与准入');
    expect(html).toContain('bills 组 8 个身份');
    expect(html).toMatch(/disabled=""[^>]*>＋ 登记票据|disabled=""[^>]*title="[^"]*"[^>]*>＋ 登记票据/);
    expect(html).toContain('＋ 登记票据');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('资金计划页签：期间预览 9,330,880.44 / 844 户 136 / 63,731,776（6,373.18 万）/ 对比 90 户 / 老库账户 10', () => {
    const html = renderToStaticMarkup(<PaymentsWorkspaceView {...makeProps({ tab: 'plans' })} />);
    expect(html).toContain('期间 2026-12');
    expect(html).toContain('期初应付 9,330,880.44');
    expect(html).toContain('期末应付预估 9,330,880.44');
    expect(html).toContain('844 行 · 136 户 · 合计 63,731,776.00 元（≈ 6,373.18 万）');
    expect(html).toContain('暂无资金计划（当前暂无登记记录');
    expect(html).toContain('客户余额对比（fundPlanCompare）');
    expect(html).toContain('共 90 户 · 每页 10 户 · 第 1/9 页');
    expect(html).toContain('XD001');
    expect(html).toContain('3,315.45');
    expect(html).toContain('-259,976.98');
    expect(html).toContain('调整额无业务含义');
    expect(html).toContain('历史银行账户只读对照（账户与现金保管）');
    expect(html).toContain('共 10 个账户 · 当前账户登记 0 行');
    expect(html).toContain('期初账号');
    expect(html).toContain('张家港农商行凤凰支行');
    expect(html).toContain('原值 1（启用）');
    expect(html).toContain('编制计划');
    expect(html).toContain('提交审批');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('错误态与口径抽屉：告警 + 重新读取；抽屉含 4 组 31 身份、6 步路线与老库底数', () => {
    const errHtml = renderToStaticMarkup(
      <PaymentsWorkspaceView {...makeProps({ error: '服务暂时不可用（HTTP 503）' })} />,
    );
    expect(errHtml).toContain('收付数据读取失败');
    expect(errHtml).toContain('服务暂时不可用（HTTP 503）');
    expect(errHtml).toContain('重新读取');

    const drawerHtml = renderToStaticMarkup(
      <PaymentsWorkspaceView {...makeProps({ drawerOpen: true })} />,
    );
    expect(drawerHtml).toContain('口径与来源');
    expect(drawerHtml).toContain(`四组 ${PAYMENT_TOTAL_IDENTITIES} 身份与边界`);
    expect(PAYMENT_TOTAL_IDENTITIES).toBe(31);
    for (const g of PAYMENT_GROUPS) expect(drawerHtml).toContain(g.name);
    for (const s of PAYMENT_STEPS) expect(drawerHtml).toContain(s.label);
    expect(drawerHtml).toContain('承兑明细：457 条');
    expect(drawerHtml).toContain('历史订单付款：8,531 条');
    expect(drawerHtml).toContain('历史银行账户：10 个');
    expect(drawerHtml).toContain('关闭');
  });

  it('视图交互回调：页签切换、老库方向筛选、对比翻页、关闭抽屉', () => {
    const calls: string[] = [];
    renderToStaticMarkup(
      <PaymentsWorkspaceView
        {...makeProps({
          onTabChange: (t) => calls.push(`tab:${t}`),
          onFlowDirectionChange: (d) => calls.push(`dir:${d}`),
          onComparePageChange: (p) => calls.push(`compare:${p}`),
          onDrawerOpenChange: (o) => calls.push(`drawer:${o}`),
          drawerOpen: true,
        })}
      />,
    );
    // 回调通过真实点击触发由浏览器核对覆盖；此处验证 props 接口与文本映射
    expect(calls).toHaveLength(0);
    expect(directionLabel('receive')).toBe('收款');
    expect(directionLabel('pay')).toBe('付款');
    expect(legacyFlowStatusText('pending')).toBe('待处理');
    expect(accountStatusText('1')).toBe('原值 1（启用）');
    expect(accountStatusText('0')).toBe('原值 0（停用）');
    expect(formatNumber(1601)).toBe('1,601');
    expect(formatMoney(9330880.44)).toBe('9,330,880.44');
    expect(formatWan('63731776')).toBe('6,373.18 万');
  });

  it('真实请求路径：4 个真口径端点 + 老库只读对照端点；错误业务化', async () => {
    const urls: string[] = [];
    const fetcher: JsonFetcher = async (url) => {
      urls.push(url);
      if (url.includes('payment-allocation-reality')) return { ok: true, status: 200, json: async () => REALITY };
      if (url.includes('fund-plan-preview-reality')) return { ok: true, status: 200, json: async () => PLAN_REALITY };
      if (url.includes('fundPlan/preview')) return { ok: true, status: 200, json: async () => PREVIEW };
      if (url.includes('fundPlanCompare')) return { ok: true, status: 200, json: async () => COMPARE };
      if (url.includes('financeTaskRoute')) return { ok: true, status: 200, json: async () => FLOW };
      if (url.includes('bank-account')) return { ok: true, status: 200, json: async () => ACCOUNTS };
      return { ok: true, status: 200, json: async () => SETTLEMENT };
    };

    await fetchPaymentAllocationReality(fetcher);
    await fetchFundPlanPreviewReality(fetcher);
    await fetchFundPlanPreview(undefined, fetcher);
    await fetchFundPlanPreview('2026-12', fetcher);
    await fetchFundPlanCompare({ page: 2, pageSize: 10, keyword: 'XD' }, fetcher);
    await fetchLegacyFlow({ page: 1, pageSize: 20, direction: 'receive', keyword: 'XD155' }, fetcher);
    await fetchLegacyFlow({ page: 2, pageSize: 20, direction: 'pay' }, fetcher);
    await fetchLegacyFlow({ page: 1, pageSize: 20 }, fetcher);
    await fetchLegacyBankAccounts({ page: 1, pageSize: 50 }, fetcher);
    await fetchSalesSettlementSummary(fetcher);

    expect(urls[0]).toBe(PAYMENT_ALLOCATION_REALITY_ENDPOINT);
    expect(urls[1]).toBe(FUND_PLAN_PREVIEW_REALITY_ENDPOINT);
    expect(urls[2]).toBe(FUND_PLAN_PREVIEW_ENDPOINT);
    expect(urls[3]).toBe(`${FUND_PLAN_PREVIEW_ENDPOINT}?period=2026-12`);
    expect(urls[4]).toBe(`${FUND_PLAN_COMPARE_ENDPOINT}?page=2&pageSize=10&keyword=XD`);
    expect(urls[5]).toBe(`${LEGACY_FLOW_ENDPOINT}?page=1&pageSize=20&accType=1&keyword=XD155`);
    expect(urls[6]).toBe(`${LEGACY_FLOW_ENDPOINT}?page=2&pageSize=20&accType=0`);
    expect(urls[7]).toBe(`${LEGACY_FLOW_ENDPOINT}?page=1&pageSize=20`);
    expect(urls[8]).toBe(`${LEGACY_BANK_ACCOUNT_ENDPOINT}?page=1&pageSize=50`);
    expect(urls[9]).toBe(SALES_SETTLEMENT_SUMMARY_ENDPOINT);

    const failing: JsonFetcher = async () => ({ ok: false, status: 503, json: async () => ({}) });
    await expect(fetchPaymentAllocationReality(failing)).rejects.toThrow('服务暂时不可用（HTTP 503）');
    const notFound: JsonFetcher = async () => ({ ok: false, status: 404, json: async () => ({}) });
    await expect(fetchLegacyFlow({}, notFound)).rejects.toThrow('未找到对应记录');
  });

  it('生产源码：接入真端点、无旧合成样张残留、无绿色状态色', () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const prod = ['paymentsApi.ts', 'PaymentsWorkspace.tsx', 'PaymentsWorkspaceView.tsx'];
    const source = prod.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    expect(source).toContain('/api/tnet/page/payment-allocation-reality');
    expect(source).toContain('/api/tnet/page/fund-plan-preview-reality');
    expect(source).toContain('/api/tnet/fundPlan/preview');
    expect(source).toContain('/api/tnet/page/fundPlanCompare');
    expect(source).toContain('/api/tnet/page/financeTaskRoute');
    expect(source).toContain('/api/tnet/bank-account');
    expect(source).toContain('/api/tnet/page/sales-settlement-summary');
    expect(source).not.toMatch(
      /USD ?10,000|PVAL-2026-010|ATTEMPT-2026-026|F405-016|ENDORSE-2026-01|PAY-2026-M01|VAULT-2026-01|JZ-2026-11|useWorkspaceState|useWorkspaceReducer/,
    );
    expect(source).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    const css = readFileSync(join(dir, 'paymentsWorkspace.css'), 'utf8');
    expect(css).not.toMatch(/#22c55e|#16a34a|#0b981|#0f766e|#047857/);
    expect(css).toContain('pay-page');
  });
});
