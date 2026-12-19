import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ManagementOverviewWorkspace, { MO_NODE_STEPS, MO_STEPPER_GOAL } from './ManagementOverviewWorkspace';
import ManagementOverviewRealityReview from './ManagementOverviewRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('ManagementOverviewWorkspace.tsx');
const REVIEW_SRC = readSource('ManagementOverviewRealityReview.tsx');
const HOOK_SRC = readSource('useManagementOverviewReality.ts');
const CSS_SRC = readSource('managementOverview.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N62 MGT-01 经营指标与风险解释（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(MO_NODE_STEPS.length).toBe(4);
    expect(MO_NODE_STEPS[0].state).toBe('current');
    expect(MO_NODE_STEPS.map((s) => s.label)).toEqual(['经营指标总览', '指标口径', '风险解释', '报告来源']);
    expect(MO_STEPPER_GOAL).toContain('经营指标总览');
  });

  it('入口已挂 NodeStepper 与 ManagementOverviewRealityReview', () => {
    expect(ENTRY_SRC).toContain('NodeStepper steps={MO_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('<ManagementOverviewRealityReview />');
    expect(ENTRY_SRC).toContain("from './ManagementOverviewRealityReview'");
  });

  it('hook 接真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/management-overview-reality');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 真实请求（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('面板声明只读核对与 testid，覆盖 9 项指标标签', () => {
    expect(REVIEW_SRC).toContain('data-testid="management-overview-reality-review"');
    expect(REVIEW_SRC).toContain('经营指标与风险解释当前记录（只读查看）');
    for (const label of ['客户未发量', '完工产量', '质量待处置', '库存', '客户往来余额', '成本', '能源', '停机', '风险吨']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.mo-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含节点条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(ManagementOverviewWorkspace));
    expect(html).toContain('management-overview-reality-review');
    expect(html).toContain('node-stepper');
  });
});
