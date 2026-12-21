import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PayrollCalculationWorkspace, { PAY_TABS, PayrollStatementReadonly, payTabNotes } from './PayrollCalculationWorkspace';
import PayrollRealityReview, { describePayrollReality, payrollStatusText } from './PayrollRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('PayrollCalculationWorkspace.tsx');
const PANEL_SRC = readSource('PayrollCasePanel.tsx');
const COMM_SRC = readSource('CommissionCasePanel.tsx');
const LEGACY_SRC = readSource('LegacyPayrollCalculationWorkspace.tsx');
const SUMMARY_SRC = readSource('../shared/useTodaySummaries.ts');
const REVIEW_SRC = readSource('PayrollRealityReview.tsx');
const HOOK_SRC = readSource('usePayrollReality.ts');
const CSS_SRC = readSource('calculation.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

const REALITY = {
  loading: false,
  error: null,
  summary: { runs: 1, lines: 1, adjustments: 0, statements: 0, employees: 4030, laborDays: 95486 },
  note: '',
  checksTotal: 454,
  varianceTotal: 1,
  varianceNote: '工资单来自现有工资记录；现有数据中员工时薪/考勤无台账，偏差只做单内一致性',
  settlementTotal: 1,
  settlementLatest: { runId: 'PR-2026-11-ALL', period: '2026-11', employeeCount: 454, totalGross: 499679.67, totalNet: 363479.67, status: 'settled' },
  payslipsTotal: 454,
};

/**
 * P03 · HR-02 工资与提成草算（4 段可点页签 + 口径业务化；2026-12-21 第二十四轮）
 * 第二十四轮：页签括注由现有记录派生（工资单 1 张 / 工资条 454 行 / 核对 454 项），删除页内第二排 InPageTabs
 * 与重复的顶部工资明细表，页签上方补页名与上下游入口，④ 工资单只读带工资单号去「工资发布与清偿」。
 */
describe('P03 · HR-02 工资与提成草算（4 段页签与现有工资单口径，第二十四轮）', () => {
  it('页签常量：4 段一一对应工资草算分段，④ 工资单只读；括注由现有记录派生且无开发口径', () => {
    expect(PAY_TABS).toHaveLength(4);
    expect(PAY_TABS.map((t) => t.label)).toEqual(['① 工资来源', '② 草算', '③ 差异', '④ 工资单']);
    expect(PAY_TABS.map((t) => t.sectab)).toEqual(['detail', 'compile', 'rules', 'statement']);
    expect(PAY_TABS[3].readonly).toBe(true);
    const notes = payTabNotes(REALITY);
    expect(notes.source).toContain('4,030');
    expect(notes.source).toContain('95,486');
    expect(notes.source).toContain('工资单 1 张');
    expect(notes.calc).toContain('工资单 1 张（已清偿）');
    expect(notes.calc).toContain('尚未核算');
    expect(notes.diff).toContain('工资核对 454 项');
    expect(notes.diff).toContain('偏差 1 项');
    expect(notes.statement).toContain('只读');
    expect(notes.statement).toContain('工资单 1 张');
    expect(payTabNotes(null)).toEqual({});
    for (const v of Object.values(notes)) {
      expect(String(v)).not.toMatch(/真口径|LEGACY|DATA-JOIN|G11|净口径|HR-0|尚未真实核算|历史占位/);
    }
  });

  it('首屏渲染页名 + 4 个页签（role=tab + aria-selected 默认 ①）+ 上下游入口，不再渲染节点条', () => {
    const html = renderToStaticMarkup(<PayrollCalculationWorkspace />);
    expect(html).toContain('工资与提成草算');
    expect(html).toContain('← 上一环节：人员任职与资格');
    expect(html).toContain('#/page/people');
    expect(html).toContain('下一环节：工资发布与清偿 →');
    expect(html).toContain('#/page/payroll-settlement');
    expect(html).toMatch(/role="tablist"[^>]*aria-label="本页办理步骤"/);
    const i = html.indexOf('aria-label="本页办理步骤"');
    const seg = html.slice(i, html.indexOf('</div>', i));
    expect((seg.match(/role="tab"/g) ?? [])).toHaveLength(4);
    const sel = seg.match(/aria-selected="true"[^>]*>[\s\S]*?<strong>([^<]+)<\/strong>/);
    expect(sel?.[1]).toBe('① 工资来源');
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('本页办理动作');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).toContain('本页办理工资来源、草算、差异与工资单只读；提成来源与草算在下方切换。');
  });

  it('四段页签各自落到真实内容区：①②③ 控工资草算分段，④ 工资单只读带现有工资单号', () => {
    expect(ENTRY_SRC).toContain('sectab={');
    expect(ENTRY_SRC).toContain('onSectabChange');
    expect(PANEL_SRC).toContain('onSectabChange');
    expect(ENTRY_SRC).toContain('PayrollStatementReadonly');
    const ro = renderToStaticMarkup(<PayrollStatementReadonly />);
    expect(ro).toContain('data-testid="payroll-statement-readonly"');
    expect(ro).toContain('工资单（只读）');
    expect(ro).toContain('只读视图');
    expect(ro).toContain('0 张');
    expect(ro).toContain('不生成工资单');
    expect(ro).toContain('#/page/payroll-settlement');
    expect(ro).not.toContain('<button');
    const roReal = renderToStaticMarkup(<PayrollStatementReadonly reality={REALITY as never} />);
    expect(roReal).toContain('现有工资单 1 张（2026-11 · 454 人 · 已清偿）');
    expect(roReal).toContain('工资条 454 行');
    expect(roReal).toContain('#/page/payroll-settlement?run=PR-2026-11-ALL');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('PAY_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('PAY_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('PAY_STEPPER_HINT');
  });

  it('单排导航：删除页内第二排 InPageTabs 与重复的顶部工资明细表，面板标题降为 h2', () => {
    expect(PANEL_SRC).not.toContain('InPageTabs');
    expect(PANEL_SRC).not.toContain('payroll-review');
    expect(PANEL_SRC).not.toContain('<h1>工资来源与草算</h1>');
    expect(PANEL_SRC).toContain('<h2>工资来源与草算</h2>');
    expect(PANEL_SRC).toContain('<h2>2026 年 10 月工资明细</h2>');
    expect(COMM_SRC).not.toContain('<h1>核成交、退货与费用，再编制提成草算</h1>');
    expect(ENTRY_SRC).not.toContain('InPageTabs');
  });

  it('口径业务化：旧口径（工资单 0 份 / 工资尚未核算 / 历史占位）不再出现，保留历史追溯说明', () => {
    expect(ENTRY_SRC).not.toMatch(/真口径|LEGACY|尚未真实核算|DATA-JOIN|G11|净口径|HR-0/);
    expect(ENTRY_SRC).toContain('早期版本仅作历史追溯，以当前版本与来源为准');
    expect(PANEL_SRC).not.toContain('HR-02');
    expect(COMM_SRC).not.toContain('HR-02');
    expect(LEGACY_SRC).not.toContain('HR-02');
    const payrollFnIdx = SUMMARY_SRC.indexOf('export function describePayroll');
    expect(payrollFnIdx).toBeGreaterThan(0);
    const payrollFn = SUMMARY_SRC.slice(payrollFnIdx, payrollFnIdx + 420);
    expect(payrollFn).not.toContain('（历史占位）');
    expect(payrollFn).not.toContain('工资尚未核算');
    expect(payrollFn).not.toContain('LEGACY 占位');
    const html = renderToStaticMarkup(<PayrollCalculationWorkspace />);
    expect(html).not.toContain('HR-02');
    expect(html).not.toContain('LEGACY');
    expect(html).not.toContain('真口径');
    expect(html).not.toContain('尚未真实核算');
    expect(html).not.toContain('净口径');
    expect(html).not.toContain('工资单 0 份');
  });

  it('hook 接五个真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/payroll-summary');
    expect(HOOK_SRC).toContain('/api/tnet/payroll-checks');
    expect(HOOK_SRC).toContain('/api/tnet/payroll/variance');
    expect(HOOK_SRC).toContain('/api/tnet/page/payrollSettlement');
    expect(HOOK_SRC).toContain('/api/tnet/page/payslipAppeal/payslips');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|put|del|patch/i);
  });

  it('页面目录含 /api/tnet/ 真实请求（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('核对面板声明只读核对与 testid，覆盖真数格（工资单/工资条/工资检查/工资偏差/员工/日工时/工资调整/历史迁移批次）', () => {
    expect(REVIEW_SRC).toContain('data-testid="payroll-reality-review"');
    expect(REVIEW_SRC).toContain('工资与提成当前记录（只读查看）');
    for (const label of ['工资单', '工资条', '工资检查', '工资偏差', '员工', '日工时', '工资调整', '历史迁移批次']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
    expect(payrollStatusText('settled')).toBe('已清偿');
    expect(payrollStatusText('calculated')).toBe('草算');
    expect(payrollStatusText('published')).toBe('已发布');
    const sentence = describePayrollReality(REALITY as never);
    expect(sentence).toContain('现有工资单 1 张（2026-11 · 454 人 · 已清偿）');
    expect(sentence).toContain('工资条 454 行');
    expect(sentence).toContain('工资核对 454 项（偏差 1 项）');
    expect(sentence).toContain('历史迁移工资批次 1 条、工资行 1 行');
    expect(sentence).not.toContain('尚未核算');
    const html = renderToStaticMarkup(<PayrollRealityReview />);
    expect(html).toContain('pay-reality-review');
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.pay-reality-review');
    expect(CSS_SRC).toContain('.pay-step-tabs');
    expect(CSS_SRC).toContain('.pay-head');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含 4 页签与核对区（SSR 首屏），不再含节点条', () => {
    const html = renderToStaticMarkup(React.createElement(PayrollCalculationWorkspace));
    expect(html).toContain('payroll-reality-review');
    expect(html).toContain('role="tablist"');
    expect(html).not.toContain('node-stepper');
  });
});
