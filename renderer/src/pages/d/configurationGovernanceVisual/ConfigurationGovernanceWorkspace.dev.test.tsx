import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ConfigurationGovernanceWorkspace, { CG_NODE_STEPS, CG_STEPPER_GOAL, CG_BOUNDARY, CG_STEP_TABS } from './ConfigurationGovernanceWorkspace';
import ConfigurationGovernanceRealityReview from './ConfigurationGovernanceRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('ConfigurationGovernanceWorkspace.tsx');
const REVIEW_SRC = readSource('ConfigurationGovernanceRealityReview.tsx');
const HOOK_SRC = readSource('useConfigurationGovernanceReality.ts');
const CSS_SRC = readSource('configurationGovernance.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N60 ADM-03 校验审批与能力治理（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(CG_NODE_STEPS.length).toBe(4);
    expect(CG_NODE_STEPS[0].state).toBe('current');
    expect(CG_NODE_STEPS.map((s) => s.label)).toEqual(['规则与验证能力', '校验', '独立审批', '能力治理']);
    expect(CG_STEPPER_GOAL).toContain('规则与验证能力');
  });

  it('入口已挂 NodeStepper 与 ConfigurationGovernanceRealityReview', () => {
    expect(ENTRY_SRC).not.toContain('NodeStepper steps={CG_NODE_STEPS}');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    expect(ENTRY_SRC).toContain('CG_STEP_TABS');
    expect(ENTRY_SRC).toContain('aria-label="本页办理步骤"');
    expect(ENTRY_SRC).toContain('cg-step-tabs');
    expect(CG_STEP_TABS.map((t) => `${t.no}. ${t.label}`)).toEqual(['1. 规则与验证能力', '2. 校验', '3. 独立审批', '4. 能力治理']);
    expect(CG_BOUNDARY).toContain('独立审批与发布在对应治理流程办理');
    const html0 = renderToStaticMarkup(React.createElement(ConfigurationGovernanceWorkspace));
    expect(html0).not.toContain('data-node-stepper');
    expect(html0).toContain('data-testid="cg-boundary"');
    expect(html0).toContain('本页办理步骤');
    expect((html0.match(/role="tab"/g) || []).length).toBeGreaterThanOrEqual(4);
    expect((html0.match(/aria-selected="true"/g) || []).length).toBeGreaterThanOrEqual(1);
    expect(html0).toContain('1. 规则与验证能力');
    expect(html0).toContain('4. 能力治理');
    const txt0 = html0.replace(/<[^>]+>/g, ' ');
    for (const w of ['derivedChecks', 'ruleBindings', '新库几乎全 0', '真口径', '只做只读核对', '隶属主干第 6 段', '隶属第 6 段']) expect(txt0).not.toContain(w);
    expect(ENTRY_SRC).toContain('DesignTool');
    expect(ENTRY_SRC).toContain('<ConfigurationGovernanceRealityReview />');
    expect(ENTRY_SRC).toContain("from './ConfigurationGovernanceRealityReview'");
  });

  it('hook 接两个真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/configurationGovernance');
    expect(HOOK_SRC).toContain('/api/tnet/page/config-governance-summary');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 真实请求（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="configuration-governance-reality-review"');
    expect(REVIEW_SRC).toContain('校验审批与能力治理当前记录（只读查看）');
    for (const label of ['派生违规', '规则定义', '规则版本', '规则绑定', '标签模板版本', '访问策略', '信用策略', '切割策略', '提成策略', '工程参数', '导入模板']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.cg-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含节点条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(ConfigurationGovernanceWorkspace));
    expect(html).toContain('configuration-governance-reality-review');
    expect(html).not.toContain('node-stepper');
    expect(html).toContain('cg-boundary');
    expect(html).toContain('cg-step-tabs');
  });
});
