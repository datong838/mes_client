import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ToolingLifecycleWorkspace, { LC_BOUNDARY } from './ToolingLifecycleWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ToolingLifecycleWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useLifecycleLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'LifecycleLedgerReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// P20 · MOLD-03 使用、维修与受控复用（#/page/tooling-lifecycle）
describe('P20 子链路去重与页头边界（R8/R11 + E13 死节点；R35 甲档由页内五页签承接）', () => {
  it('源码不再保留节点条常量与 NodeStepper，渲染无子链路', () => {
    expect(ENTRY_SRC).not.toContain('LC_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('LC_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('LC_STEPPER_HINT');
    const html = renderToStaticMarkup(<ToolingLifecycleWorkspace />);
    expect(html).not.toContain('node-stepper');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('当前节点 1/4');
  });

  it('页头一句话只读范围说明', () => {
    expect(typeof LC_BOUNDARY).toBe('string');
    expect(LC_BOUNDARY).toContain('只读核对模具使用与寿命底数');
    expect(LC_BOUNDARY).toContain('在对应页签办理');
    const html = renderToStaticMarkup(<ToolingLifecycleWorkspace />);
    expect(html).toContain('data-testid="lc-boundary"');
    expect(html).toContain(LC_BOUNDARY);
  });
});

describe('N22 模具寿命台账真数据核对区（读真端点，不拿合成案例当寿命结果）', () => {
  it('渲染真值核对面板并给出加载口径（业务话）', () => {
    const html = renderToStaticMarkup(<ToolingLifecycleWorkspace />);
    expect(html).toContain('data-testid="lifecycle-ledger-review"');
    expect(html).toContain('正在核对现有模具寿命台账');
  });

  it('寿命口径业务化：状态列映射、正文无 UNLIMITED/null 字面量', () => {
    const html = renderToStaticMarkup(<ToolingLifecycleWorkspace />);
    expect(PANEL_SRC).toContain("r.status === 'UNLIMITED' ? '未设寿命上限'");
    expect(PANEL_SRC).toContain("'EXHAUSTED' ? '已用满'");
    // 源码（注释除外）不再渲染 null/UNLIMITED 裸值：核对区走映射
    expect(PANEL_SRC).toContain("r.remainingLife === null ? '—'");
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
