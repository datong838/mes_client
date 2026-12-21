import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import CostingWorkspace from './CostingWorkspace';
import { readFileSync as readViewSrc } from 'node:fs';
import { dirname as dirViewSrc, join as joinViewSrc } from 'node:path';
import { fileURLToPath as fileViewSrc } from 'node:url';
const VIEW_SRC = readViewSrc(joinViewSrc(dirViewSrc(fileViewSrc(import.meta.url)), 'CostingWorkspaceView.tsx'), 'utf-8');
import CostingWorkspaceView, {
  buildSourceRows,
  centsToYuan,
  COSTING_ACTIONS,
  COSTING_GROUPS,
  COSTING_NODE_STEPS,
  COSTING_BOUNDARY,
  COSTING_ROLES,
  COSTING_STEPS,
  COST_TABLES,
  formatMoney,
  formatNumber,
  periodText,
  PURPOSE_NODES,
  type CostingViewProps,
} from './CostingWorkspaceView';
import {
  COST_ALLOCATION_REALITY_ENDPOINT,
  COST_COMPARISON_REALITY_ENDPOINT,
  COST_HISTORY_ENDPOINT,
  COST_MONTHLY_ENDPOINT,
  fetchCostAllocationReality,
  fetchCostComparisonReality,
  fetchCostHistory,
  fetchCostHistoryPeriods,
  fetchCostMonthly,
  fetchFinanceCostSummary,
  fetchMoldTrialSummary,
  fetchSubcontractCost,
  FINANCE_REALITY_SUMMARY_ENDPOINT,
  MOLD_TRIAL_SUMMARY_ENDPOINT,
  SUBCONTRACT_COST_ENDPOINT,
  type CostAllocationRealityResponse,
  type CostComparisonRealityResponse,
  type CostHistoryPeriodsResponse,
  type CostHistoryResponse,
  type CostMonthlyResponse,
  type FinanceCostSummaryResponse,
  type JsonFetcher,
  type JsonResponseLike,
  type MoldTrialSummaryResponse,
  type SubcontractCostResponse,
} from './costingApi';

// 以下样本取自 2026-12-17 真实接口返回：
// GET /api/tnet/page/cost-allocation-reality → costCalculations 0 / publications 0 / productionOrders 39035 / ordersWithItem 9870 + 8 张工单
// GET /api/tnet/page/cost-comparison-reality → calculations 0；202408 2121 行 1045866 分；202407 1073 行 1205514 分
// GET /api/tnet/page/cost-monthly → labor 4577 / 77466129 分钟 / 839 人；材料成本 22513.8；单耗不可比
// GET /api/tnet/page/costHistory?list=periods → 2024-08 / 2024-07 两期
// GET /api/tnet/page/finance-reality-summary → requisitions 4328 / requisitionLines 9408
// GET /api/tnet/page/subcontract-bill?view=cost&pageSize=1 → total 156 / feeTotal 9106795.3 / productCount 115
// GET /api/tnet/page/mold-trial-summary → molds 10924 / uses 0 / lifeEvents 0
const ALLOCATION: CostAllocationRealityResponse = {
  summary: {
    costCalculations: 0,
    costContexts: 0,
    sourceAllocations: 0,
    publications: 0,
    reallocations: 0,
    productionOrders: 39035,
    ordersWithItem: 9870,
  },
  orders: [
    { orderNo: '2026111001', itemCode: 'XD-01-0368', itemName: 'F3内管', plannedQty: '389.000000', status: 'draft' },
    { orderNo: '2026111000', itemCode: 'XD-01-0425', itemName: 'G02侧窗R', plannedQty: '270.000000', status: 'draft' },
    { orderNo: '2026110999', itemCode: 'XD-01-0424', itemName: 'G02侧窗L', plannedQty: '132.000000', status: 'draft' },
    { orderNo: '2026110992', itemCode: 'XD-01-0425', itemName: 'G02侧窗R', plannedQty: '5.000000', status: 'draft' },
    { orderNo: '2026110991', itemCode: 'XD-01-0424', itemName: 'G02侧窗L', plannedQty: '283.000000', status: 'draft' },
    { orderNo: '2026110990', itemCode: 'XD-01-0433', itemName: 'K89二排滑轨 B柱R', plannedQty: '480.000000', status: 'draft' },
    { orderNo: '2026110989', itemCode: 'XD-01-0435', itemName: 'K89二排导轨 C柱R', plannedQty: '600.000000', status: 'draft' },
    { orderNo: '2026110988', itemCode: 'XD-01-0432', itemName: 'K89二排滑轨 B柱L', plannedQty: '222.000000', status: 'draft' },
  ],
};

const COMPARISON: CostComparisonRealityResponse = {
  summary: { calculations: 0, contexts: 0, publications: 0, allocations: 0 },
  periods: [
    { period: '202408', lines: 2121, cents: '1045866' },
    { period: '202407', lines: 1073, cents: '1205514' },
  ],
};

const MONTHLY_ALL: CostMonthlyResponse = {
  period: null,
  labor: { records: 4577, totalMinutes: 77466129, activeDays: 95486, workers: 839, source: 'statWorkerMonthly' },
  inputUnits: [
    { uom: '双', qty: 75747 },
    { uom: 'kg', qty: 7426316.73 },
    { uom: '个', qty: 12534692 },
  ],
  outputUnits: [{ uom: '(未换算)', qty: 234028553.5 }],
  unitConsumption: null,
  unitConsumptionNote: '投入与产出主单位不一致或缺失，单耗不可比（禁止跨单位相除）',
  outputNote: '完工产出取 produceFinishDetails.quantity，源表无统一单位字段，未做单位换算',
  costItems: [
    { key: 'material', name: '材料成本', category: '材料成本', amount: 22513.8, currency: 'CNY', source: 'clpdbnr.price×hssl' },
  ],
  costItemsNote: '材料成本来自盘点明细；人工成本/制造费用/委外加工费库内无成本核算结果表，本页不提供',
};

const PERIODS: CostHistoryPeriodsResponse = {
  periods: [
    {
      period: '2024-08',
      label: '2024 年 8 月',
      startDate: '2024-08-01',
      endDate: '2024-08-31',
      countLines: 2121,
      materialCents: 1045866,
      currency: 'CNY',
    },
    {
      period: '2024-07',
      label: '2024 年 7 月',
      startDate: '2024-07-01',
      endDate: '2024-07-31',
      countLines: 1073,
      materialCents: 1205514,
      currency: 'CNY',
    },
  ],
  note: '期间清单只列「盘点明细真有行」的期间（现有数据 clpdbnr 仅 202407/202408 两期有数据）；材料成本 = price×hssl；人工成本现有数据只有工时没有工价，不计入。',
};

const HISTORY: CostHistoryResponse = {
  period: { period: '2024-08', startDate: '2024-08-01', endDate: '2024-08-31' },
  summary: { totalCents: 1045866, currency: 'CNY', itemCount: 1 },
  items: [
    { id: 'inv-202408', name: '材料盘点金额（2121 行）', category: '材料成本', amountCents: 1045866, currency: 'CNY' },
  ],
  note: '材料成本 = 盘点明细 price×hssl（clpdbnr 实测只有 202407/202408 两期有数据）；采购支出 = 采购明细 cgsl×cgxj 按制单日期年月归属（cgzje 字段现有数据全空，不能用）；汇总只合计材料成本，采购支出仅作参考、不计入期间总成本；人工成本未计入——produceWorkers 只有工时没有单价，折算需要业务给工价。',
};

const FINANCE: FinanceCostSummaryResponse = {
  summary: { costCalcs: 0, costAllocs: 0, requisitions: 4328, requisitionLines: 9408, customers: 35 },
  note: '领料需求与财务汇总真底数。',
};

const SUBCONTRACT: SubcontractCostResponse = {
  items: [],
  total: 156,
  feeTotal: 9106795.3,
  productCount: 115,
  view: 'cost',
  note: '按「产品码 + 工序码」聚合的委外加工费（来源 outDoRkDetails，加工费 = 数量 × 结算单价）。已全量对账：1,985 张入库单数量×单价合计 9,106,795.30 与表头金额逐单差额为 0。',
};

const MOLD: MoldTrialSummaryResponse = {
  summary: {
    molds: 10924,
    byStatus: [{ status: 'pending_qualification', count: 10924 }],
    uses: 0,
    acceptances: 0,
    lifeEvents: 0,
    maintenances: 0,
  },
  note: '模具主档 10,924 副，状态全部 pending_qualification；mold_use / mold_life_event 0 行。',
};

function makeProps(overrides: Partial<CostingViewProps> = {}): CostingViewProps {
  return {
    tab: 'calc',
    onTabChange: () => {},
    loading: false,
    error: null,
    onReload: () => {},
    allocation: ALLOCATION,
    comparison: COMPARISON,
    monthlyAll: MONTHLY_ALL,
    monthly: MONTHLY_ALL,
    monthlyPeriod: '',
    onMonthlyPeriodChange: () => {},
    monthlyLoading: false,
    historyPeriods: PERIODS,
    historyPeriod: '2024-08',
    onHistoryPeriodChange: () => {},
    history: HISTORY,
    historyLoading: false,
    financeReality: FINANCE,
    subcontract: SUBCONTRACT,
    mold: MOLD,
    drawerOpen: false,
    onDrawerOpenChange: () => {},
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): JsonResponseLike {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

describe('N47 成本核算与用途链（FIN-05）', () => {
  it('P43：首屏不再渲染自指子链路节点条，边界句在页；页头相邻段链接与三页签保留；无禁词', () => {
    const html = renderToStaticMarkup(<CostingWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('aria-current="step"');
    expect(html).not.toContain('当前节点 2/3');
    expect(html).toContain('data-testid="costing-boundary"');
    expect(COSTING_BOUNDARY).toContain('冻结并发布成本版本');
    expect(html).toContain('正在读取成本核算底数、历史成本与各项成本依据…');
    expect(html).toContain('① 成本核算与发布（依据 / 版本 / 发布）');
    expect(html).toContain('② 材料用途链（原耗用 / 重归 / 反核销）');
    expect(html).toContain('③ 历史成本对照（两期盘点 / 工时 / 月度）');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('P43：子链路常量保留（自指 route 仍在常量里）但不渲染；可见正文无 FIN/N4/五源/12 表全 0/表名', () => {
    const html = renderToStaticMarkup(<CostingWorkspaceView {...makeProps()} />);
    expect(COSTING_NODE_STEPS).toHaveLength(3);
    expect(COSTING_NODE_STEPS.filter((s) => s.state === 'current')).toHaveLength(1);
    expect(COSTING_NODE_STEPS[1].route).toBe('/page/costing');
    expect(html).not.toContain('data-role="current"');
    expect(html).not.toMatch(/href="#\/page\/costing"/);
    expect(html).toContain('href="#/page/finance"');
    expect(html).toContain('href="#/page/expenses"');
    expect(html).toContain('资金核销与双币对账');
    expect(html).toContain('← 上一环节：资金核销与双币对账');
    expect(html).toContain('下一环节：费用与员工报销 →');
    for (const r of COSTING_ROLES) expect(html).toContain(r);
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['FIN-05', 'N47', 'FIN-03', 'N46', 'N48', '五源', '12 表全 0', 'cost_calculation', 'material_use_cost_reallocation', 'production_report', 'cost-comparison-reality', 'cost-monthly', 'costHistory', 'LEGACY', '锚点']) {
      expect(txt).not.toContain(w);
    }
    expect(VIEW_SRC).not.toContain('<NodeStepper');
    expect(VIEW_SRC).toContain('DesignTool');
  });

  it('成本核算与发布页签：页头四统计真值 + 五源表 5 行 + 版本空态 + 写动作禁用', () => {
    const html = renderToStaticMarkup(<CostingWorkspaceView {...makeProps()} />);
    expect(html).toContain('39,035');
    expect(html).toContain('9,870');
    expect(html).toContain('成本核算版本与相关记录暂无数据');
    expect(html).toContain('成本依据与期初检查');
    expect(html).toContain('显示 5 / 5 源');
    expect(html).toContain('领料需求 4,328 单 / 明细 9,408 行');
    expect(html).toContain('工时记录 455,534 条 · 月度成本工时 4,577 条 / 77,466,129 分钟 / 839 人');
    expect(html).toContain('能源计量与估值暂无记录（0 条）');
    expect(html).toContain('委外加工费 156 组 / 115 个产品 · 费用合计 9,106,795.30 元');
    expect(html).toContain('模具主档 10,924 副');
    expect(html).toContain('暂无核算版本（当前暂无登记记录');
    expect(html).toContain('原成本版本与发布记录为本地状态，已移除');
    expect(html).toContain('＋ 新建核算版本');
    expect(html).toContain('冻结完整草算');
    expect(html).toContain('独立复核后发布');
    expect(html).toContain('本期金额口径未定前保持「—」，不编金额');
    expect(html).toContain('材料 · 来源详情');
    expect(html).toContain('材料与成本岗');
    for (const step of COSTING_STEPS) expect(html).toContain(step.label);
  });

  it('材料用途链页签：真实空态原因 + 子页签 + 报工/重归口径 + 写动作禁用', () => {
    const html = renderToStaticMarkup(<CostingWorkspaceView {...makeProps({ tab: 'purpose' })} />);
    expect(html).toContain('材料用途链（重归 / 反核销）');
    expect(html).toContain('用途重归 0 · 报工 290,635 条均为未发布草稿');
    expect(html).toContain('暂无用途链事件（用途重归 0 行');
    expect(html).toContain('报工未确认 → 用途重挂无对象');
    expect(html).toContain('人工用途链');
    expect(html).toContain('追加用途重归');
    expect(html).toContain('撤回原用途调整');
    expect(html).toContain('只调整报工记录的成本用途份额');
    for (const n of PURPOSE_NODES) expect(html).toContain(n.label);
    expect(html).toContain('2 身份');
    expect(html).toContain('material.reverseUseCostReallocation');
    expect(html).toContain('写端点未建 · 全部口径保留');
  });

  it('历史成本对照页签：两期盘点金额按分换算为元 + 工时/成本项/主料投入 + 8 张工单', () => {
    const html = renderToStaticMarkup(<CostingWorkspaceView {...makeProps({ tab: 'history' })} />);
    expect(html).toContain('本期总成本 10,458.66 元');
    expect(html).toContain('2024-08-01 ~ 2024-08-31');
    expect(html).toContain('2024-07');
    expect(html).toContain('12,055.14');
    expect(html).toContain('2,121');
    expect(html).toContain('1,073');
    expect(html).toContain('材料盘点金额（2121 行）');
    expect(html).toContain('10,458.66');
    expect(html).toContain('工时记录 4,577 条');
    expect(html).toContain('77,466,129');
    expect(html).toContain('人数 839 人');
    expect(html).toContain('出勤天数 95,486');
    expect(html).toContain('材料成本');
    expect(html).toContain('22,513.80');
    expect(html).toContain('clpdbnr.price×hssl');
    expect(html).toContain('单耗 不可比');
    expect(html).toContain('(未换算) 234,028,553.5');
    expect(html).toContain('主料投入按单位（3 种）');
    expect(html).toContain('可核算工单 39,035 · 有物料 9,870 · 展示前 8 条');
    expect(html).toContain('2026111001');
    expect(html).toContain('K89二排导轨 C柱R');
    expect(html).toContain('600');
    expect(html).toContain('生产单 39,035 张全为未发布草稿');
  });

  it('错误态与口径与来源抽屉（6 节）', () => {
    const errHtml = renderToStaticMarkup(
      <CostingWorkspaceView {...makeProps({ error: '服务暂时不可用（HTTP 503）' })} />,
    );
    expect(errHtml).toContain('成本数据读取失败');
    expect(errHtml).toContain('服务暂时不可用（HTTP 503）');
    expect(errHtml).toContain('重新读取');

    const drawerHtml = renderToStaticMarkup(<CostingWorkspaceView {...makeProps({ drawerOpen: true })} />);
    expect(drawerHtml).toContain('口径与来源');
    expect(drawerHtml).toContain('现有数据与当前计数');
    expect(drawerHtml).toContain('各项成本依据与口径缺口');
    expect(drawerHtml).toContain('5 步路线与责任岗');
    expect(drawerHtml).toContain('用途链节点与规则');
    expect(drawerHtml).toContain('四组 4 身份与写端点边界');
    expect(drawerHtml).toContain('未知回执与缺源');
    expect(drawerHtml).not.toContain('GET /api');
    for (const a of COSTING_ACTIONS) expect(drawerHtml).toContain(a.identity);
    for (const g of COSTING_GROUPS) expect(drawerHtml).toContain(g.name);
    // 表名（COST_TABLES）在 DesignTool 设计核查区（正常模式不渲染）
    expect(COSTING_GROUPS.reduce((sum, g) => sum + g.count, 0)).toBe(4);
  });

  it('工具函数：分转元 / 千分位 / 期间文本 / 五源行构造', () => {
    expect(centsToYuan(1045866)).toBe(10458.66);
    expect(centsToYuan('1205514')).toBe(12055.14);
    expect(centsToYuan(null)).toBeNull();
    expect(formatNumber(39035)).toBe('39,035');
    expect(formatNumber(null)).toBe('—');
    expect(formatMoney(9106795.3)).toBe('9,106,795.30');
    expect(formatMoney(undefined)).toBe('—');
    expect(periodText('2024-08')).toBe('2024 年 8 月');
    expect(periodText('')).toBe('全部期间');
    const rows = buildSourceRows({ monthlyAll: MONTHLY_ALL, financeReality: FINANCE, subcontract: SUBCONTRACT, mold: MOLD });
    expect(rows).toHaveLength(5);
    expect(rows.find((r) => r.key === 'energy')?.status).toBe('无源');
    expect(rows.every((r) => r.amount === '—')).toBe(true);
    const fallback = buildSourceRows({ monthlyAll: null, financeReality: null, subcontract: null, mold: null });
    expect(fallback.find((r) => r.key === 'material')?.basis).toContain('领料需求 — 单');
  });

  it('读接口：真实端点路径与参数正确，非 2xx 转业务化错误', async () => {
    const calls: string[] = [];
    const fetcher: JsonFetcher = async (url) => {
      calls.push(url);
      return jsonResponse({});
    };
    await fetchCostAllocationReality(fetcher);
    await fetchCostComparisonReality(fetcher);
    await fetchCostMonthly(undefined, fetcher);
    await fetchCostMonthly('2024-08', fetcher);
    await fetchCostHistoryPeriods(fetcher);
    await fetchCostHistory('2024-07', fetcher);
    await fetchFinanceCostSummary(fetcher);
    await fetchSubcontractCost(fetcher);
    await fetchMoldTrialSummary(fetcher);
    expect(calls).toEqual([
      COST_ALLOCATION_REALITY_ENDPOINT,
      COST_COMPARISON_REALITY_ENDPOINT,
      COST_MONTHLY_ENDPOINT,
      `${COST_MONTHLY_ENDPOINT}?period=2024-08`,
      `${COST_HISTORY_ENDPOINT}?list=periods`,
      `${COST_HISTORY_ENDPOINT}?period=2024-07`,
      FINANCE_REALITY_SUMMARY_ENDPOINT,
      `${SUBCONTRACT_COST_ENDPOINT}?view=cost&pageSize=1`,
      MOLD_TRIAL_SUMMARY_ENDPOINT,
    ]);
    await expect(fetchCostAllocationReality(async () => jsonResponse({}, 500))).rejects.toThrow('服务暂时不可用（HTTP 500）');
    await expect(fetchCostMonthly('2024-08', async () => jsonResponse({}, 404))).rejects.toThrow('未找到对应记录');
  });

  it('生产源码：无本地 costModel 残留 / 无禁词 / 无绿色状态色 / 零请求页面已消除', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const source = readFileSync(join(here, 'CostingWorkspaceView.tsx'), 'utf8');
    const container = readFileSync(join(here, 'CostingWorkspace.tsx'), 'utf8');
    const css = readFileSync(join(here, 'costingWorkspace.css'), 'utf8');
    expect(source).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
    expect(source).not.toContain('CALC-2026-001');
    expect(source).not.toContain('PUB-2026-1');
    expect(source).not.toContain('USE-2026-1');
    expect(container).toContain("from './costingApi'");
    expect(container).toContain('fetchCostAllocationReality');
    expect(container).toContain('fetchCostHistoryPeriods');
    expect(container).not.toContain('useWorkspaceState');
    expect(container).not.toContain('costModel');
    expect(css).toContain('#27489c');
    expect(css).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
    expect(COST_TABLES).toHaveLength(12);
  });
});
