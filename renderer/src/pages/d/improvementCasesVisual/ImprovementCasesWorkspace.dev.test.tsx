import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ImprovementCasesWorkspace, { IC_NODE_STEPS, IC_STEPPER_GOAL } from './ImprovementCasesWorkspace';
import ImprovementCasesRealityReview from './ImprovementCasesRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('ImprovementCasesWorkspace.tsx');
const REVIEW_SRC = readSource('ImprovementCasesRealityReview.tsx');
const HOOK_SRC = readSource('useImprovementCasesReality.ts');
const CSS_SRC = readSource('improvementCases.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N63 MGT-02 跨部门决策与改进闭环（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(IC_NODE_STEPS.length).toBe(4);
    expect(IC_NODE_STEPS[0].state).toBe('current');
    expect(IC_NODE_STEPS.map((s) => s.label)).toEqual(['改进事项', '计划', '措施与验证', '关闭闭环']);
    expect(IC_STEPPER_GOAL).toContain('改进事项');
  });

  it('入口已挂 NodeStepper 与 ImprovementCasesRealityReview', () => {
    expect(ENTRY_SRC).toContain('NodeStepper steps={IC_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('<ImprovementCasesRealityReview />');
    expect(ENTRY_SRC).toContain("from './ImprovementCasesRealityReview'");
  });

  it('hook 接两个真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/improvement-summary');
    expect(HOOK_SRC).toContain('/api/tnet/page/improvement-journey');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 真实请求（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="improvement-cases-reality-review"');
    expect(REVIEW_SRC).toContain('跨部门决策与改进闭环当前记录（只读查看）');
    for (const label of ['跟进台账', '改进事件', '事项', '计划修订', '措施', '措施结果', '责任接收', '验证', '指标对比', '领域结果关联', '车次台账']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.ic-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含节点条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(ImprovementCasesWorkspace));
    expect(html).toContain('improvement-cases-reality-review');
    expect(html).toContain('node-stepper');
  });
});
