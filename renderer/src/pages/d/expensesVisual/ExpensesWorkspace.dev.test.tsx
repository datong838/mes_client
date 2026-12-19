import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ExpensesWorkspace from './ExpensesWorkspace';
import ExpensesView, {
  APPROVAL_FLOW,
  DOC_STATUS_FILTERS,
  DRAWER_ENTRY,
  EXPENSE_COMMANDS,
  EXPENSES_NODE_STEPS,
  EXPENSES_BOUNDARY,
  EXPENSE_NATURES,
  EXPENSE_ROLES,
  EXPENSE_STEPS,
  LIFECYCLE_ACTIONS,
  LIFECYCLE_STATES,
  NATURE_FILTERS,
  QUEUE_BUCKETS,
  READ_SCOPE_CASES,
  ROSTER_PAGE_SIZE,
  VALIDATION_RULES,
  formatNumber,
  type ExpensesViewProps,
} from './ExpensesView';
import {
  EMPLOYEE_ROSTER_ENDPOINT,
  EXPENSES_SUMMARY_ENDPOINT,
  fetchEmployeeRoster,
  fetchExpensesSummary,
  withQuery,
  type EmployeeRosterResponse,
  type ExpensesSummaryResponse,
  type JsonFetcher,
} from './expensesApi';

// 以下样本取自 2026-12-17 真实接口返回：
// GET /api/tnet/page/expenses-summary → 费用域 6 表 0 / 老库 schema 探针 1+1 / employees 4030
// GET /api/tnet/page/employee-roster?status=active&limit=8 → 在岗 456 / 全量 4,030 / 部门 46
const SUMMARY: ExpensesSummaryResponse = {
  summary: {
    expenseDocuments: 0,
    lifecycleControls: 0,
    lifecycleEvents: 0,
    freightApplications: 0,
    commissionAllocations: 0,
    moldMaintenanceAllocations: 0,
    legacyFeeCatalog: 1,
    legacyFeeDetails: 1,
    employees: 4030,
  },
  note: '费用域一条数据都没有：expense_document、expense_lifecycle_control、expense_lifecycle_event、transport_freight_expense_application、commission_expense_allocation、mold_maintenance_expense_allocation 全部 0 行；现有的其他销售费用目录/明细也只有 1 行 schema 探针，没有真实费用数据被导入。',
};

const ROSTER: EmployeeRosterResponse = {
  summary: {
    employees: 4030,
    active: 456,
    left: 3574,
    departments: 46,
    accounts: 466,
    linkedAccounts: 0,
    roles: 5,
    keyword: '',
    limit: 8,
    offset: 0,
    status: 'active',
  },
  departments: [
    { name: '制造二科(加工)', active: 235 },
    { name: '制造四科(全检)', active: 115 },
    { name: '制造三科(喷涂)', active: 40 },
  ],
  rows: [
    { code: '190320005', name: '仇广霞', department: '业务科', status: 'active', positions: [{ id: 'p1', code: 'C01', name: '产销专员', department: '业务科', kind: 'primary' }] },
    { code: '230210014', name: '杨淼', department: '业务科', status: 'active', positions: [{ id: 'p2', code: 'C02', name: '行销助理', department: '业务科', kind: 'primary' }] },
    { code: '231204059', name: '王亚楠', department: '业务科', status: 'active', positions: [{ id: 'p3', code: 'C02', name: '行销助理', department: '业务科', kind: 'primary' }] },
    { code: '230501017', name: '冯达江', department: '人力资源科', status: 'active', positions: [{ id: 'p4', code: 'C03', name: '门卫', department: '人力资源科', kind: 'primary' }] },
    { code: '240126002', name: '坎梦志', department: '人力资源科', status: 'active', positions: [{ id: 'p5', code: 'C04', name: '行政助理', department: '人力资源科', kind: 'primary' }] },
    { code: '210219003', name: '翁紫依', department: '人力资源科', status: 'active', positions: [{ id: 'p6', code: 'C05', name: '人事专员', department: '人力资源科', kind: 'primary' }] },
    { code: '240401008', name: '肖德明', department: '人力资源科', status: 'active', positions: [{ id: 'p7', code: 'C03', name: '门卫', department: '人力资源科', kind: 'primary' }] },
    { code: '251226050', name: '韩明亮', department: '人力资源科', status: 'active', positions: [{ id: 'p8', code: 'C06', name: '人事助理/行政助理', department: '人力资源科', kind: 'primary' }] },
  ],
  note: '人员与部门取自 employee / department 真实表（在岗 456 / 离职 3,574）。',
};

function makeProps(overrides: Partial<ExpensesViewProps> = {}): ExpensesViewProps {
  return {
    tab: 'docs',
    onTabChange: () => {},
    loading: false,
    error: null,
    onReload: () => {},
    summary: SUMMARY,
    roster: ROSTER,
    rosterLoading: false,
    rosterKeyword: '',
    onRosterKeywordChange: () => {},
    rosterOffset: 0,
    onRosterOffsetChange: () => {},
    docStatus: 'all',
    onDocStatusChange: () => {},
    natureFilter: 'all',
    onNatureFilterChange: () => {},
    drawerOpen: false,
    onDrawerOpenChange: () => {},
    ...overrides,
  };
}

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');
const VIEW_SRC = readSource('ExpensesView.tsx');

describe('N71 费用与员工报销控制台（FIN-07）', () => {
  it('P46：首屏不再渲染自指子链路节点条，边界句在页；三个页签 + 身份条 + 无禁词', () => {
    const html = renderToStaticMarkup(<ExpensesWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('aria-current="step"');
    expect(html).not.toContain('当前节点 2/3');
    expect(html).toContain('data-testid="expenses-boundary"');
    expect(EXPENSES_BOUNDARY).toContain('费用控制不发放付款退款');
    expect(html).toContain('正在读取费用与报销口径与员工主档…');
    expect(html).toContain('① 费用单（列表 / 新建）');
    expect(html).toContain('② 报销草算与批准（草稿 / 独立批准）');
    expect(html).toContain('③ 生命周期（限制 / 恢复 / 冲销 / 替代）');
    for (const r of EXPENSE_ROLES) expect(html).toContain(r);
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('P46：子链路常量保留（自指 route 与「旁路承接」hint 仍在常量里）但不渲染；可见正文无 FIN/Nxx/旁路承接/表名', () => {
    const html = renderToStaticMarkup(<ExpensesView {...makeProps()} />);
    expect(EXPENSES_NODE_STEPS.filter((s) => s.state === 'current')).toHaveLength(1);
    expect(EXPENSES_NODE_STEPS).toHaveLength(3);
    expect(EXPENSES_NODE_STEPS[1].route).toBe('/page/expenses');
    expect(EXPENSES_NODE_STEPS[1].hint).toContain('旁路承接');
    expect(html).not.toContain('data-role="current"');
    expect(html).not.toMatch(/href="#\/page\/expenses"/);
    expect(html).toContain('href="#/page/costing"');
    expect(html).toContain('成本核算与用途链');
    expect(html).toContain('费用与员工报销控制台');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['FIN-07', 'N71', '旁路承接', 'FIN-05', 'N47', 'FIN-04', 'N45', '6 张业务记录', '6 张表', 'expense_document', 'expense_lifecycle_control']) {
      expect(txt).not.toContain(w);
    }
    expect(VIEW_SRC).not.toContain('<NodeStepper');
    expect(VIEW_SRC).toContain('DesignTool');
  });

  it('费用单页签：真口径统计、三性质与去向、筛选空态带当前筛选、原合成样张已移除', () => {
    const html = renderToStaticMarkup(<ExpensesView {...makeProps()} />);
    expect(html).toContain('费用单登记 0 张');
    expect(html).toContain('生命周期控制 0 条');
    expect(html).toContain('员工主档 · 在岗 456 / 离职 3,574');
    expect(html).toContain('expenses-summary 0 单 · 员工 4,030 人');
    expect(html).toContain('暂无费用单（费用相关记录 0 条；原本地合成费用单与草稿已移除；当前筛选：全部状态 / 全部性质）');
    expect(html).toContain('费用类别目录待业务给真源（本地只认「差旅与业务费用」）');
    expect(html).toContain('历史其他销售费用目录 1 行 / 明细 1 行仅为结构占位（未导数据）');
    // 三性质与去向
    for (const n of EXPENSE_NATURES) {
      expect(html).toContain(n.label);
      expect(html).toContain(n.debt);
    }
    expect(html).toContain('内部预提没有外部贸易债务、不走往来贸易结算');
    // 筛选 chips 齐全
    for (const f of DOC_STATUS_FILTERS) expect(html).toContain(f.label);
    for (const f of NATURE_FILTERS) expect(html).toContain(f.label);
    // 原本地合成样张/编号不得残留
    expect(html).not.toMatch(/EX-CLEAR|EX-ACTIVE|EX-MISSING|EX-MOLD|EX-CHARGE|DRAFT-READY|DRAFT-EXT-READY|APR-2026|AV458|UNIT515/);
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('费用单页签：新建表单全部禁用 + 员工主档真实行与分页 + 模具/利息维度保留', () => {
    const html = renderToStaticMarkup(<ExpensesView {...makeProps()} />);
    expect(html).toContain('草稿 · 办理尚未开放 · 表单禁用');
    expect(html).toContain('批准人 ≠ 编制人（财务复核与费用经办分离）');
    expect(html).toContain('不保存假草稿');
    expect((html.match(/<button[^>]*disabled[^>]*>\s*(存草稿|提交批准|＋ 新建费用单)\s*<\/button>/g) || []).length).toBeGreaterThanOrEqual(3);
    // 员工主档（真实在岗 8 行 + 分页 456/8=57 页）
    expect(html).toContain('在岗 456 / 全量 4,030（离职 3,574）');
    expect(html).toContain('仇广霞');
    expect(html).toContain('190320005');
    expect(html).toContain('韩明亮');
    expect(html).toContain('产销专员');
    expect(html).toContain('57');
    expect(html).toContain('来源：在岗员工主档');
    expect(ROSTER.rows).toHaveLength(ROSTER_PAGE_SIZE);
    // 模具/利息维度保留且动作禁用
    expect(html).toContain('模具费用归属与客户逐日利息');
    expect(html).toContain('办理模具费用');
    expect(html).toContain('保存逐日利息草算');
    expect(html).toContain('模具维修费用分摊 0 条');
    expect(html).toContain('不代维护验收');
    expect(html).toContain('不直接收款');
  });

  it('报销草算与批准页签：流程条、空态、7+2 命令状态表与独立批准说明', () => {
    const html = renderToStaticMarkup(<ExpensesView {...makeProps({ tab: 'approval' })} />);
    for (const x of APPROVAL_FLOW) expect(html).toContain(x);
    expect(html).toContain('办理动作尚未开放');
    expect(html).toContain('暂无草稿（费用单 0 条；费用办理尚未开放，从未写入；原本地合成草稿已移除）');
    expect(html).toContain('后续开放顺序：新建草稿、修订草稿、依原批准登记费用');
    for (const c of EXPENSE_COMMANDS) {
      expect(html).toContain(c.command);
      expect(html).toContain(c.label);
    }
    expect(EXPENSE_COMMANDS.filter((c) => c.state === '办理尚未开放')).toHaveLength(7);
    expect(EXPENSE_COMMANDS.filter((c) => c.state === '本页不办理')).toHaveLength(2);
    for (const q of QUEUE_BUCKETS) {
      expect(html).toContain(q.label);
      expect(html).toContain(q.source);
    }
    expect(html).toContain('独立批准：批准人 ≠ 编制人');
    expect(html).toContain('原尝试回执未知时保留原身份、原请求号与冻结输入，不换键重做');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('生命周期页签：四态、四动作禁用、校验规则、读取情形与入口归位 D-78', () => {
    const html = renderToStaticMarkup(<ExpensesView {...makeProps({ tab: 'lifecycle' })} />);
    expect(html).toContain('active / restricted / reversed / superseded');
    for (const st of LIFECYCLE_STATES) {
      expect(html).toContain(st.key);
      expect(html).toContain(st.label);
    }
    for (const a of LIFECYCLE_ACTIONS) expect(html).toContain(a.label);
    expect((html.match(/<button[^>]*disabled[^>]*>\s*(限制|恢复|冲销|替代)\s*<\/button>/g) || []).length).toBeGreaterThanOrEqual(4);
    expect(html).toContain('暂无生命周期记录（生命周期控制 0 条 / 生命周期事件 0 条；限制、恢复、冲销、替代办理尚未开放；原本地生命周期矩阵已移除）');
    for (const r of VALIDATION_RULES) {
      expect(html).toContain(r.name);
      expect(html).toContain(r.rule);
    }
    expect(html).toContain('内部预提');
    expect(html).toContain('无外部贸易债务');
    expect(html).toContain('只冲同法人 / 同币 / 同性质的原费用');
    expect(html).toContain('批准人 ≠ 编制人');
    for (const c of READ_SCOPE_CASES) expect(html).toContain(c.name);
    expect(html).toContain('缺源与读取权分别核对，不从页面可见推定可办理');
    expect(html).toContain('入口说明');
    expect(html).toContain('入口是否进菜单第 8 页签「费用与报销」待业务拍板');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('口径与来源抽屉：6 节齐全、含真实计数与 7 命令边界', () => {
    const html = renderToStaticMarkup(<ExpensesView {...makeProps({ tab: 'docs', drawerOpen: true })} />);
    expect(html).toContain('compact-drawer');
    expect(html).toContain('现有数据与当前计数');
    expect(html).toContain('三性质与办理分段');
    expect(html).toContain('5 步办理路线与责任岗');
    expect(html).toContain('七个办理动作与办理边界');
    expect(html).toContain('校验规则与生命周期四态');
    expect(html).toContain('入口说明与未知回执');
    expect(html).toContain('费用单 0 / 生命周期控制 0 / 生命周期事件 0 / 运费申请 0 / 提成分摊 0 / 模具维修分摊 0 条');
    expect(html).toContain('历史其他销售费用目录 1 行、明细 1 行（均为结构占位）');
    expect(html).toContain('在岗 456 / 离职 3,574 / 部门 46 个 / 账号 466（已关联员工 0）');
    for (const s of EXPENSE_STEPS) expect(html).toContain(s.label);
    for (const x of DRAWER_ENTRY) expect(html).toContain(x.k);
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('错误态与空数据态：报错可重读；摘要为 null 时显示 — 不补 0 冒充', () => {
    const errHtml = renderToStaticMarkup(
      <ExpensesView {...makeProps({ error: '服务暂时不可用（HTTP 503）' })} />,
    );
    expect(errHtml).toContain('role="alert"');
    expect(errHtml).toContain('费用与员工报销数据读取失败');
    expect(errHtml).toContain('重新读取');

    const emptyHtml = renderToStaticMarkup(
      <ExpensesView {...makeProps({ summary: null, roster: null, loading: false })} />,
    );
    expect(emptyHtml).toContain('费用单登记 — 张');
    expect(emptyHtml).toContain('正在读取员工主档…');
    expect(emptyHtml).toContain('员工主档');
    expect(formatNumber(null)).toBe('—');
    expect(formatNumber(4030)).toBe('4,030');
  });

  it('接口封装：URL 组装与失败提示可理解', async () => {
    expect(withQuery('/x', { a: 1, b: '', c: undefined, d: 'ny' })).toBe('/x?a=1&d=ny');
    const calls: string[] = [];
    const okFetcher: JsonFetcher = async (url) => {
      calls.push(url);
      return { ok: true, status: 200, json: async () => (url.includes('roster') ? ROSTER : SUMMARY) };
    };
    const s = await fetchExpensesSummary(okFetcher);
    expect(s.summary.employees).toBe(4030);
    const r = await fetchEmployeeRoster({ status: 'active', q: '刘', limit: 8, offset: 16 }, okFetcher);
    expect(r.summary.active).toBe(456);
    expect(calls[0]).toBe(EXPENSES_SUMMARY_ENDPOINT);
    expect(calls[1]).toBe(`${EMPLOYEE_ROSTER_ENDPOINT}?status=active&q=%E5%88%98&limit=8&offset=16`);
    const failFetcher: JsonFetcher = async () => ({ ok: false, status: 503, json: async () => ({}) });
    await expect(fetchExpensesSummary(failFetcher)).rejects.toThrow('服务暂时不可用（HTTP 503）');
  });

  it('源码残留检查：容器接 expensesApi、无本地会话状态与旧合成模型、样式蓝系无绿色', () => {
    const container = readSource('ExpensesWorkspace.tsx');
    expect(container).toContain("from './expensesApi'");
    expect(container).toContain('fetchExpensesSummary');
    expect(container).toContain('fetchEmployeeRoster');
    expect(container).not.toContain('useWorkspaceState');
    expect(container).not.toContain('expenseModel');
    const api = readSource('expensesApi.ts');
    expect(api).toContain('/api/tnet/page/expenses-summary');
    expect(api).toContain('/api/tnet/page/employee-roster');
    const css = readSource('expensesWorkspace.css');
    expect(css).toContain('#27489c');
    expect(css).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
    const view = readSource('ExpensesView.tsx');
    expect(view).toContain('费用与员工报销控制台');
    expect(view).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });
});

// ── N48 · FIN-05 费用、报销与用途控制：真口径核对区增量（7 用例）────────────────
describe('N48 FIN-05 费用域真口径核对区', () => {
  const REVIEW_SRC = readSource('ExpensesRealityReview.tsx');
  const HOOK_SRC = readSource('useExpensesReality.ts');
  const VIEW_SRC = readSource('ExpensesView.tsx');
  const CSS_SRC = readSource('expensesWorkspace.css');
  const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

  it('面板存在并声明只读核对与 testid', () => {
    expect(REVIEW_SRC).toContain('data-testid="expenses-reality-review"');
    expect(REVIEW_SRC).toContain('费用域当前记录（只读查看）');
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('hook 只接 /api/tnet/page/expenses-summary 只读', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/expenses-summary');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|put|del|patch/i);
  });

  it('面板渲染 6 表 + 老库目录/明细 + 员工 真口径字段', () => {
    for (const label of ['费用单', '生命周期控制', '生命周期事件', '运费费用申请', '佣金费用分摊', '模具维修费用分摊', '历史费用目录', '历史费用明细', '员工']) {
      expect(REVIEW_SRC).toContain(label);
    }
  });

  it('入口已渲染核对区（增量插入）', () => {
    expect(VIEW_SRC).toContain('ExpensesRealityReview');
    expect(VIEW_SRC).toContain("from './ExpensesRealityReview'");
  });

  it('入口 NodeStepper 保持 3 节点（原有能力不改）', () => {
    expect(VIEW_SRC).toContain('EXPENSES_NODE_STEPS');
    expect(VIEW_SRC).toContain('成本核算与用途链');
    expect(VIEW_SRC).toContain('费用与员工报销控制台');
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.exw-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含核对区容器（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(ExpensesWorkspace));
    expect(html).toContain('expenses-reality-review');
  });
});
