import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import QualityPolicyMaterialsWorkspace, { QP_NODE_STEPS, QP_STEPPER_GOAL, QPM_BOUNDARY, QPM_STEP_TABS } from './QualityPolicyMaterialsWorkspace';
import QualityPolicyRealityReview from './QualityPolicyRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('QualityPolicyMaterialsWorkspace.tsx');
const REVIEW_SRC = readSource('QualityPolicyRealityReview.tsx');
const HOOK_SRC = readSource('useQualityPolicyReality.ts');
const CSS_SRC = readSource('qualityPolicyMaterials.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N57 ADM-02 质量完整材料编制（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(QP_NODE_STEPS.length).toBe(4);
    expect(QP_NODE_STEPS[0].state).toBe('current');
    expect(QP_NODE_STEPS.map((s) => s.label)).toEqual(['质量政策', '义务项', '豁免参数', '材料编制']);
    expect(QP_STEPPER_GOAL).toContain('质量政策');
  });

  it('入口已改为 4 段可点步骤条并挂 QualityPolicyRealityReview', () => {
    expect(ENTRY_SRC).toContain('qpm-step-tabs');
    expect(ENTRY_SRC).toContain('QPM_STEP_TABS');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    expect(ENTRY_SRC).toContain('<QualityPolicyRealityReview />');
    expect(ENTRY_SRC).toContain("from './QualityPolicyRealityReview'");
  });

  it('hook 接两个真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/quality-policy-materials-reality');
    expect(HOOK_SRC).toContain('/api/tnet/page/qualityPolicyMaterials');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 真实请求（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="quality-policy-reality-review"');
    expect(REVIEW_SRC).toContain('质量完整材料编制当前记录（只读查看）');
    for (const label of ['质量政策材料', '义务定义', '能力画像', '画像采纳', '发布者键', 'Schema 版', '计划项', '豁免依据', '证据策略', '计划版', '质量特性', '法人', '厂区', '工序类型', '部门']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.qpm-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含 4 段步骤条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(QualityPolicyMaterialsWorkspace));
    expect(html).toContain('quality-policy-reality-review');
    expect(html).toContain('qpm-step-tabs');
    expect(html).toContain('qpm-boundary');
    expect(html).not.toContain('node-stepper');
    expect((html.match(/role="tab"/g) || []).length).toBeGreaterThanOrEqual(4);
  });

  it('P55 口径业务化：4 段步骤条 + 边界句 + 无违规词（SSR 首屏）', () => {
    expect(QPM_BOUNDARY).toContain('只读核对');
    expect(QPM_BOUNDARY).toContain('编制');
    expect(QPM_STEP_TABS.length).toBe(4);
    expect(QPM_STEP_TABS.map((t) => t.label)).toEqual(['质量政策', '义务项', '豁免参数', '材料编制']);
    const html = renderToStaticMarkup(React.createElement(QualityPolicyMaterialsWorkspace));
    for (const w of ['准确原Schema', '真底数', '编制被阻断', '只做只读核对']) {
      expect(html).not.toContain(w);
    }
    const pre = html.slice(html.indexOf('<pre'));
    expect(pre.indexOf('prototype_local_v3')).toBeGreaterThan(-1);
    expect(html).toContain('技术明细');
  });
});
