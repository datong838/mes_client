import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ToolingWorkspace, { MOLD_BOUNDARY } from './ToolingWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ToolingWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useMoldLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'MoldLedgerReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// P22 · MOLD-01 模具定义与技术验收（#/page/tooling）
describe('P22 子链路去重与页头边界（R8/R11 + E13 死节点；R35 甲档由页内四页签承接）', () => {
  it('源码不再保留节点条常量与 NodeStepper，渲染无子链路', () => {
    expect(ENTRY_SRC).not.toContain('MOLD_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('MOLD_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('MOLD_STEPPER_HINT');
    const html = renderToStaticMarkup(<ToolingWorkspace />);
    expect(html).not.toContain('node-stepper');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('当前节点 1/4');
  });

  it('页头一句话只读范围说明', () => {
    expect(typeof MOLD_BOUNDARY).toBe('string');
    expect(MOLD_BOUNDARY).toContain('只读核对模具身份与试模资料');
    expect(MOLD_BOUNDARY).toContain('不产生验收或保管记录');
    const html = renderToStaticMarkup(<ToolingWorkspace />);
    expect(html).toContain('data-testid="mold-boundary"');
    expect(html).toContain(MOLD_BOUNDARY);
  });
});

describe('N20 模具台账真数据核对区（读真端点，不拿合成案例当验收结果）', () => {
  it('渲染真值核对面板并给出加载口径（业务话）', () => {
    const html = renderToStaticMarkup(<ToolingWorkspace />);
    expect(html).toContain('data-testid="mold-ledger-review"');
    expect(html).toContain('模具台账与身份记录');
    expect(html).toContain('正在核对模具台账');
  });

  it('状态映射/恒 0/域号口径业务化：正文无 MOLD-01/状态映射缺失/恒 0/NULL/新库/真口径', () => {
    const html = renderToStaticMarkup(<ToolingWorkspace />);
    const textOnly = html.replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    for (const w of ['MOLD-01', '状态映射缺失', '恒 0', 'NULL', '新库', '真口径']) {
      expect(textOnly).not.toContain(w);
    }
    // 状态列原始码旁有业务口径说明
    expect(PANEL_SRC).toContain('状态列显示原始代码，业务状态映射待主数据补录');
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
