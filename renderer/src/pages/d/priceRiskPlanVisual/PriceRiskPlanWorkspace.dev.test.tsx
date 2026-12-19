import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PriceRiskPlanWorkspace, { PR_NODE_STEPS, PR_STEPPER_GOAL } from './PriceRiskPlanWorkspace';
import PriceRiskPlanRealityReview from './PriceRiskPlanRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('PriceRiskPlanWorkspace.tsx');
const REVIEW_SRC = readSource('PriceRiskPlanRealityReview.tsx');
const HOOK_SRC = readSource('usePriceRiskPlanReality.ts');
const CSS_SRC = readSource('priceRiskPlan.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N64 MGT-03 价格敞口套保与资金计划（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(PR_NODE_STEPS.length).toBe(4);
    expect(PR_NODE_STEPS[0].state).toBe('current');
    expect(PR_NODE_STEPS.map((s) => s.label)).toEqual(['价格主数据', '风险计划', '套保平仓', '资金计划']);
    expect(PR_STEPPER_GOAL).toContain('价格主数据');
  });

  it('入口已挂 NodeStepper 与 PriceRiskPlanRealityReview', () => {
    expect(ENTRY_SRC).toContain('NodeStepper steps={PR_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('<PriceRiskPlanRealityReview />');
    expect(ENTRY_SRC).toContain("from './PriceRiskPlanRealityReview'");
  });

  it('hook 接三个真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/price-master-summary');
    expect(HOOK_SRC).toContain('/api/tnet/page/priceRiskPlan');
    expect(HOOK_SRC).toContain('/api/tnet/page/priceRiskPlan/plan');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 真实请求（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="price-risk-plan-reality-review"');
    expect(REVIEW_SRC).toContain('价格敞口套保与资金计划当前记录（只读查看）');
    for (const label of ['产品价', '审核通过价', '销售价', '价格风险计划', '资金计划']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.pr-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含节点条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(PriceRiskPlanWorkspace));
    expect(html).toContain('price-risk-plan-reality-review');
    expect(html).toContain('node-stepper');
  });
});
