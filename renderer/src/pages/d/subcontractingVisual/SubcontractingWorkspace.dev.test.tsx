import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import SubcontractingWorkspace, { SUB_NODE_STEPS, SUB_STEPPER_GOAL, SUB_STEPPER_HINT } from './SubcontractingWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'SubcontractingWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useSubcontractLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'SubcontractLedgerReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N40 · BUY-03 委外协议与交接（#/page/subcontracting）
describe('N40 顶部节点条（委外四节点，当前=协议）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(SUB_NODE_STEPS.map(s => s.label)).toEqual(['协议', '委托', '发出', '回收与结算']);
    expect(SUB_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(SUB_STEPPER_GOAL).toBe('协议 → 委托 → 发出 → 回收与结算');
    expect(SUB_STEPPER_HINT).toContain('1,296');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<SubcontractingWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N40 委外协议与交接真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<SubcontractingWorkspace />);
    expect(html).toContain('data-testid="subcontract-ledger-review"');
    expect(html).toContain('委外协议与交接真数据');
    expect(html).toContain('正在核对委外协议与交接真数据');
  });

  it('保留原真口径与办理能力（useSubcontractBacklog + 五工作区）', () => {
    expect(ENTRY_SRC).toContain('useSubcontractBacklog');
    expect(ENTRY_SRC).toContain('subcontract-workspace-switch');
    const html = renderToStaticMarkup(<SubcontractingWorkspace />);
    expect(html).toContain('委外协议、发出与分次回收');
  });
});

describe('N40 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在委外目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/subcontract-bill');
    expect(HOOK_SRC).toContain('/api/tnet/page/subcontract-journey');
    expect(HOOK_SRC).toContain('/api/tnet/subcontract/dispatch/list');
    expect(HOOK_SRC).toContain('Accept');
  });

  it('核对面板只读：无写端点、不登记委外/发出', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/subcontract\/create|dispatch\/create|agreement\/create/);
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
