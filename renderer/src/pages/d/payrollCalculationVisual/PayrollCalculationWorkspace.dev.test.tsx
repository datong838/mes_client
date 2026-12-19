import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PayrollCalculationWorkspace, { PAY_NODE_STEPS, PAY_STEPPER_GOAL } from './PayrollCalculationWorkspace';
import PayrollRealityReview from './PayrollRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('PayrollCalculationWorkspace.tsx');
const REVIEW_SRC = readSource('PayrollRealityReview.tsx');
const HOOK_SRC = readSource('usePayrollReality.ts');
const CSS_SRC = readSource('calculation.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N50 HR-02 工资与提成草算（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(PAY_NODE_STEPS.length).toBe(4);
    expect(PAY_NODE_STEPS[0].state).toBe('current');
    expect(PAY_NODE_STEPS.map((s) => s.label)).toEqual(['工资来源', '草算', '差异', '工资单']);
    expect(PAY_STEPPER_GOAL).toContain('工资来源');
  });

  it('入口已挂 NodeStepper 与 PayrollRealityReview', () => {
    expect(ENTRY_SRC).toContain('NodeStepper steps={PAY_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('<PayrollRealityReview />');
    expect(ENTRY_SRC).toContain("from './PayrollRealityReview'");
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

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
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
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含节点条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(PayrollCalculationWorkspace));
    expect(html).toContain('payroll-reality-review');
    expect(html).toContain('node-stepper');
  });
});
