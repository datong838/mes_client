import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PayrollCalculationWorkspace, { PAY_TABS, PayrollStatementReadonly } from './PayrollCalculationWorkspace';
import PayrollRealityReview from './PayrollRealityReview';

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

/**
 * P03 · HR-02 工资与提成草算（方案 2026-12-19 R35 补注 → 甲档 4 段可点页签 + 口径业务化）
 * 原节点条（N50 时代 PAY_NODE_STEPS/PAY_STEPPER_*）按 R35 §3 第 40 行改为 .compact-tabs 页签。
 * ①工资来源/②草算/③差异 控工资草算分段（detail/compile/rules），④工资单为只读视图（双写只读）。
 */
describe('P03 · HR-02 工资与提成草算（4 段页签与口径业务化，R35 甲档）', () => {
  it('页签常量：4 段带序号与括注，④ 工资单只读，括注无开发口径', () => {
    expect(PAY_TABS).toHaveLength(4);
    expect(PAY_TABS.map((t) => t.label)).toEqual(['① 工资来源', '② 草算', '③ 差异', '④ 工资单']);
    expect(PAY_TABS.map((t) => t.sectab)).toEqual(['detail', 'compile', 'rules', 'statement']);
    expect(PAY_TABS[3].readonly).toBe(true);
    expect(PAY_TABS[3].note).toContain('只读');
    expect(PAY_TABS[0].note).toContain('4,030');
    expect(PAY_TABS[0].note).toContain('95,486');
    expect(PAY_TABS[0].note).toContain('历史占位');
    expect(PAY_TABS[1].note).toContain('尚未核算');
    expect(PAY_TABS[2].note).toContain('工资检查 0');
    for (const t of PAY_TABS) {
      expect(t.note).not.toMatch(/真口径|LEGACY|DATA-JOIN|G11|净口径|HR-0|尚未真实核算|只读跳转/);
    }
  });

  it('首屏渲染 4 个页签按钮（role=tab + aria-selected 默认 ①），不再渲染子链路 node-stepper', () => {
    const html = renderToStaticMarkup(<PayrollCalculationWorkspace />);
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
    expect(html).toContain('本页核对工资来源、草算与差异底数；提成另见任务切换。');
  });

  it('四段页签各自落到真实内容区：①②③ 控工资草算分段，④ 工资单只读视图双写', () => {
    expect(ENTRY_SRC).toContain('sectab={');
    expect(ENTRY_SRC).toContain('onSectabChange');
    expect(PANEL_SRC).toContain('onSectabChange');
    expect(ENTRY_SRC).toContain('PayrollStatementReadonly');
    const ro = renderToStaticMarkup(<PayrollStatementReadonly />);
    expect(ro).toContain('data-testid="payroll-statement-readonly"');
    expect(ro).toContain('工资单（只读）');
    expect(ro).toContain('只读视图');
    expect(ro).toContain('0 份');
    expect(ro).toContain('不生成工资单');
    expect(ro).toContain('#/page/payroll-settlement');
    expect(ro).not.toContain('<button');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('PAY_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('PAY_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('PAY_STEPPER_HINT');
  });

  it('口径业务化：真口径/LEGACY/占位/尚未真实核算/DATA-JOIN/G11/净口径/HR-0 归零（历史占位除外）', () => {
    expect(ENTRY_SRC).not.toMatch(/真口径|LEGACY|尚未真实核算|DATA-JOIN|G11|净口径|HR-0/);
    expect(ENTRY_SRC).toContain('早期版本仅作历史追溯，以当前版本与来源为准');
    expect(PANEL_SRC).not.toContain('HR-02');
    expect(COMM_SRC).not.toContain('HR-02');
    expect(LEGACY_SRC).not.toContain('HR-02');
    const payrollFnIdx = SUMMARY_SRC.indexOf('export function describePayroll');
    expect(payrollFnIdx).toBeGreaterThan(0);
    const payrollFn = SUMMARY_SRC.slice(payrollFnIdx, payrollFnIdx + 420);
    expect(payrollFn).toContain('（历史占位）');
    expect(payrollFn).not.toContain('LEGACY 占位');
    const html = renderToStaticMarkup(<PayrollCalculationWorkspace />);
    expect(html).not.toContain('HR-02');
    expect(html).not.toContain('LEGACY');
    expect(html).not.toContain('真口径');
    expect(html).not.toContain('尚未真实核算');
    expect(html).not.toContain('净口径');
  });

  it('hook 接三个真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/payroll-summary');
    expect(HOOK_SRC).toContain('/api/tnet/payroll-checks');
    expect(HOOK_SRC).toContain('/api/tnet/payroll/variance');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|put|del|patch/i);
  });

  it('页面目录含 /api/tnet/ 真实请求（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('面板声明只读核对与 testid，覆盖真数格（工资批次/工资行/工资调整/工资单/员工/日工时/工资检查/工资偏差）', () => {
    expect(REVIEW_SRC).toContain('data-testid="payroll-reality-review"');
    expect(REVIEW_SRC).toContain('工资与提成当前记录（只读查看）');
    for (const label of ['工资批次', '工资行', '工资调整', '工资单', '员工', '日工时', '工资检查', '工资偏差']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.pay-reality-review');
    expect(CSS_SRC).toContain('.pay-step-tabs');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含 4 页签与核对区（SSR 首屏），不再含节点条', () => {
    const html = renderToStaticMarkup(React.createElement(PayrollCalculationWorkspace));
    expect(html).toContain('payroll-reality-review');
    expect(html).toContain('role="tablist"');
    expect(html).not.toContain('node-stepper');
  });
});
