import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ControlledOutputWorkspace, { CO_NODE_STEPS, CO_STEPPER_GOAL } from './ControlledOutputWorkspace';
import ReportingRealityReview from './ReportingRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('ControlledOutputWorkspace.tsx');
const REVIEW_SRC = readSource('ReportingRealityReview.tsx');
const HOOK_SRC = readSource('useReportingReality.ts');
const CSS_SRC = readSource('output.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N54 DOC-03 报表模板与受控输出（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(CO_NODE_STEPS.length).toBe(4);
    expect(CO_NODE_STEPS[0].state).toBe('current');
    expect(CO_NODE_STEPS.map((s) => s.label)).toEqual(['报表模板', '数据集', '计算规则', '受控输出']);
    expect(CO_STEPPER_GOAL).toContain('报表模板');
  });

  it('入口已挂 NodeStepper 与 ReportingRealityReview', () => {
    expect(ENTRY_SRC).toContain('NodeStepper steps={CO_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('<ReportingRealityReview />');
    expect(ENTRY_SRC).toContain("from './ReportingRealityReview'");
  });

  it('hook 接三个真实只读端点（含 controlled-outputs，无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/report-templates');
    expect(HOOK_SRC).toContain('/api/tnet/controlled-outputs');
    expect(HOOK_SRC).toContain('/api/tnet/page/reporting-summary');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 与 /api/tnet/controlled-outputs（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/controlled-outputs');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="reporting-reality-review"');
    expect(REVIEW_SRC).toContain('报表模板与受控输出当前记录（只读查看）');
    for (const label of ['报表模板', '受控输出', '报表定义', '数据集', '数据快照', '受控状态', '执行绑定', '工资单']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.rep-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含节点条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(ControlledOutputWorkspace));
    expect(html).toContain('reporting-reality-review');
    expect(html).toContain('node-stepper');
  });
});
