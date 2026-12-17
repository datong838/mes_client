import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ToolingLifecycleWorkspace, { LC_NODE_STEPS, LC_STEPPER_GOAL, LC_STEPPER_HINT } from './ToolingLifecycleWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ToolingLifecycleWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useLifecycleLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'LifecycleLedgerReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N22 · MOLD-03 使用、维修与受控复用（#/page/tooling-lifecycle）
describe('N22 顶部节点条（模具寿命四节点，当前=使用登记）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(LC_NODE_STEPS.map(s => s.label)).toEqual(['使用登记', '寿命核对', '维修', '受控复用']);
    expect(LC_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(LC_STEPPER_GOAL).toBe('使用登记 → 寿命核对 → 维修 → 受控复用');
    expect(LC_STEPPER_HINT).toContain('6,805');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<ToolingLifecycleWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N22 模具寿命台账真数据核对区（读真端点，不拿合成案例当寿命结果）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<ToolingLifecycleWorkspace />);
    expect(html).toContain('data-testid="lifecycle-ledger-review"');
    expect(html).toContain('模具寿命与设计寿命真数据');
    expect(html).toContain('正在核对模具寿命台账真数据');
  });

  it('保留原真口径与办理能力（TlRealSummary + DesignLifePanel + 任务页签）', () => {
    expect(ENTRY_SRC).toContain('useToolingLifecycleSummary');
    expect(ENTRY_SRC).toContain('DesignLifePanel');
    const html = renderToStaticMarkup(<ToolingLifecycleWorkspace />);
    expect(html).toContain('lifecycle-workspace');
  });
});

describe('N22 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在寿命目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/tooling/lifecycle');
    expect(HOOK_SRC).toContain('/api/tnet/page/tooling-design-life');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('useToolingLifecycleSummary');
  });

  it('核对面板只读：无写端点、不登记寿命/维修', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/mold\/life|\/recordLife|\/tooling\/maintenance/);
    expect(PANEL_SRC).not.toContain('POST');
  });

  it('新增文件无 DRILL 样张、无禁词', () => {
    expect(HOOK_SRC).not.toContain('DRILL-');
    expect(PANEL_SRC).not.toContain('DRILL-');
    for (const w of BANNED) {
      expect(HOOK_SRC).not.toContain(w);
      expect(PANEL_SRC).not.toContain(w);
    }
  });
});
