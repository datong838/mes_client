import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import RuleDraftsWorkspace, { ADM_NODE_STEPS, ADM_STEPPER_GOAL, RD_BOUNDARY, RD_STEP_TABS } from './RuleDraftsWorkspace';
import RuleGovernanceReview from './RuleGovernanceReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('RuleDraftsWorkspace.tsx');
const REVIEW_SRC = readSource('RuleGovernanceReview.tsx');
const HOOK_SRC = readSource('useRuleGovernance.ts');
const CSS_SRC = readSource('ruleDrafts.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N56 ADM-02 规则参数编制（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(ADM_NODE_STEPS.length).toBe(4);
    expect(ADM_NODE_STEPS[0].state).toBe('current');
    expect(ADM_NODE_STEPS.map((s) => s.label)).toEqual(['规则草稿', '对比', '绑定', '生效治理']);
    expect(ADM_STEPPER_GOAL).toContain('规则草稿');
  });

  it('入口已改为 4 段可点步骤条并挂 RuleGovernanceReview', () => {
    expect(ENTRY_SRC).toContain('rd-step-tabs');
    expect(ENTRY_SRC).toContain('RD_STEP_TABS');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    expect(ENTRY_SRC).toContain('<RuleGovernanceReview />');
    expect(ENTRY_SRC).toContain("from './RuleGovernanceReview'");
  });

  it('hook 接三个真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/ruleDrafts');
    expect(HOOK_SRC).toContain('/api/tnet/page/ruleComparison');
    expect(HOOK_SRC).toContain('/api/tnet/page/config-governance-summary');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 与 ruleDrafts（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/page/ruleDrafts');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="rule-governance-review"');
    expect(REVIEW_SRC).toContain('规则参数编制当前记录（只读查看）');
    for (const label of ['规则草稿', '规则对比', '规则定义', '规则版本', '规则生效绑定', '标签模板版本', '访问策略', '信用策略', '切割策略', '提成策略', '工程参数', '导入模板']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.adm-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含 4 段步骤条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(RuleDraftsWorkspace));
    expect(html).toContain('rule-governance-review');
    expect(html).toContain('rd-step-tabs');
    expect(html).toContain('rd-boundary');
    expect(html).not.toContain('node-stepper');
    expect((html.match(/role="tab"/g) || []).length).toBeGreaterThanOrEqual(4);
  });

  it('P54 口径业务化：4 段步骤条 + 边界句 + 演示标注 + 无违规词（SSR 首屏）', () => {
    expect(RD_BOUNDARY).toContain('只读核对');
    expect(RD_BOUNDARY).toContain('草稿');
    expect(RD_STEP_TABS.length).toBe(4);
    expect(RD_STEP_TABS.map((t) => t.label)).toEqual(['规则草稿', '对比', '绑定', '生效治理']);
    const html = renderToStaticMarkup(React.createElement(RuleDraftsWorkspace));
    const txt = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const w of ['ruleKey', 'ruleComparison', 'ruleBindings', '真口径', '只做只读核对', '没有任何规则真正生效']) {
      expect(txt).not.toContain(w);
    }
    expect(txt).toContain('演示草稿');
    expect(txt).toContain('规则草稿');
  });
});
