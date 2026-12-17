import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ReceivingWorkspace, { RC_NODE_STEPS, RC_STEPPER_GOAL, RC_STEPPER_HINT } from './ReceivingWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ReceivingWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useReceivingLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'ReceivingLedgerReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N28 · WH-01 暂收实收与计价（#/page/warehouse）
describe('N28 顶部节点条（收货四节点，当前=到货）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(RC_NODE_STEPS.map(s => s.label)).toEqual(['到货', '实收登记', '确认与计价', '质量检验']);
    expect(RC_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(RC_STEPPER_GOAL).toBe('到货 → 实收登记 → 确认与计价 → 质量检验');
    expect(RC_STEPPER_HINT).toContain('4,610');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<ReceivingWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N28 收货与入库真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<ReceivingWorkspace />);
    expect(html).toContain('data-testid="receiving-ledger-review"');
    expect(html).toContain('收货与入库真数据');
    expect(html).toContain('正在核对收货真数据');
  });

  it('保留原真口径与办理能力（RcRealSummary + 5 动作/缺价队列）', () => {
    expect(ENTRY_SRC).toContain('useReceivingSummary');
    expect(ENTRY_SRC).toContain('RcRealSummary');
    expect(ENTRY_SRC).toContain('receiving-stages');
    const html = renderToStaticMarkup(<ReceivingWorkspace />);
    expect(html).toContain('收货、实收与计价');
    expect(html).toContain('办理全程与岗位职责');
  });
});

describe('N28 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在收货目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/receiving-summary');
    expect(HOOK_SRC).toContain('/api/tnet/page/material-inbound-list');
    expect(HOOK_SRC).toContain('Accept');
  });

  it('核对面板只读：无写端点、不登记收货/计价', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/receiving\/create|inbound\/create|price\/confirm/);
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
