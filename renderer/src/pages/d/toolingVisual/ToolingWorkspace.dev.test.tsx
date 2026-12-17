import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ToolingWorkspace, { MOLD_NODE_STEPS, MOLD_STEPPER_GOAL, MOLD_STEPPER_HINT } from './ToolingWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ToolingWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useMoldLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'MoldLedgerReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N20 · MOLD-01 模具定义与技术验收（#/page/tooling）
describe('N20 顶部节点条（模具四节点，当前=模具定义）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(MOLD_NODE_STEPS.map(s => s.label)).toEqual(['模具定义', '试模验收', '适配', '保管']);
    expect(MOLD_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(MOLD_STEPPER_GOAL).toBe('模具定义 → 试模验收 → 适配 → 保管');
    expect(MOLD_STEPPER_HINT).toContain('10,924');
    expect(MOLD_STEPPER_HINT).toContain('6,805');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<ToolingWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N20 模具台账真数据核对区（读真端点，不拿合成案例当验收结果）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<ToolingWorkspace />);
    expect(html).toContain('data-testid="mold-ledger-review"');
    expect(html).toContain('模具台账与身份真数据');
    expect(html).toContain('正在核对模具台账真数据');
  });

  it('保留原真口径与办理能力（TwRealSummary + 模具身份/验收/适配页签）', () => {
    expect(ENTRY_SRC).toContain('useToolingLifecycleSummary');
    expect(ENTRY_SRC).toContain('ToolingWorkspace');
    const html = renderToStaticMarkup(<ToolingWorkspace />);
    expect(html).toContain('模具身份、试模验收与适配');
  });
});

describe('N20 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在模具目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/tooling');
    expect(HOOK_SRC).toContain('/api/tnet/mold/identity');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('useToolingLifecycleSummary');
  });

  it('核对面板只读：无写端点、不登记验收/适配', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/mold\/accept|mold\/adaptation|acceptance/);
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
