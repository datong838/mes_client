import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import TerminalGovernanceWorkspace, { TG_NODE_STEPS, TG_STEPPER_GOAL, TG_BOUNDARY, TG_STEP_TABS } from './TerminalGovernanceWorkspace';
import TerminalGovernanceRealityReview from './TerminalGovernanceRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('TerminalGovernanceWorkspace.tsx');
const REVIEW_SRC = readSource('TerminalGovernanceRealityReview.tsx');
const HOOK_SRC = readSource('useTerminalGovernanceReality.ts');
const CSS_SRC = readSource('terminalGovernance.css');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock', 'DRILL-']; // 「临时设备」= legacyDevicesTemp 业务字段，非占位词

describe('N59 ADM-02 终端设备与内部通知（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(TG_NODE_STEPS.length).toBe(4);
    expect(TG_NODE_STEPS[0].state).toBe('current');
    expect(TG_NODE_STEPS.map((s) => s.label)).toEqual(['终端身份', '设备来源', '绑定', '撤销与通知']);
    expect(TG_STEPPER_GOAL).toContain('终端身份');
  });

  it('入口已改为 4 段可点步骤条并挂 TerminalGovernanceRealityReview', () => {
    expect(ENTRY_SRC).toContain('tg-step-tabs');
    expect(ENTRY_SRC).toContain('TG_STEP_TABS');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    expect(ENTRY_SRC).toContain('<TerminalGovernanceRealityReview />');
    expect(ENTRY_SRC).toContain("from './TerminalGovernanceRealityReview'");
  });

  it('hook 接真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/terminal-governance-summary');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 真实请求（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="terminal-governance-reality-review"');
    expect(REVIEW_SRC).toContain('终端设备与内部通知当前记录（只读查看）');
    for (const label of ['终端身份', '终端实例', '设备来源身份', '设备绑定', '仪表绑定', '表计', '有效表计', '历史迁移记录', '内部通知', '账号', '设备台账', '待核设备']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.tg-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含 4 段步骤条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(TerminalGovernanceWorkspace));
    expect(html).toContain('terminal-governance-reality-review');
    expect(html).toContain('tg-step-tabs');
    expect(html).toContain('tg-boundary');
    expect(html).not.toContain('node-stepper');
    expect((html.match(/role="tab"/g) || []).length).toBeGreaterThanOrEqual(4);
  });

  it('P53 口径业务化：4 段步骤条 + 边界句 + 无违规词（SSR 首屏）', () => {
    expect(TG_BOUNDARY).toContain('只读核对');
    expect(TG_BOUNDARY).toContain('办理入口');
    expect(TG_STEP_TABS.length).toBe(4);
    expect(TG_STEP_TABS.map((t) => t.label)).toEqual(['终端身份', '设备来源', '绑定', '撤销与通知']);
    const html = renderToStaticMarkup(React.createElement(TerminalGovernanceWorkspace));
    for (const w of ['LEGACY', '六张治理真表全 0', '真底数', '真口径', '只做只读核对', '技术标识']) {
      expect(html).not.toContain(w);
    }
    expect(html).toContain('终端身份');
    expect(html).toContain('设备台账');
    for (const w of ['terminal_identity', 'source_device_identity', 'source_device_binding', 'terminal_instance', 'business_notice']) {
      expect(html).not.toContain(w);
    }
  });
});
