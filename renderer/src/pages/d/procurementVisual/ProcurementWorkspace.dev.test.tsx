import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ProcurementWorkspace, { PROC_NODE_STEPS, PROC_STEPPER_GOAL, PROC_STEPPER_HINT } from './ProcurementWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ProcurementWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useProcurementLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'ProcurementLedgerReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N38 · BUY-01 需求与报价核准（#/page/procurement）
describe('N38 顶部节点条（采购四节点，当前=需求申请）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(PROC_NODE_STEPS.map(s => s.label)).toEqual(['需求申请', '询价', '报价核准', '采购签发']);
    expect(PROC_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(PROC_STEPPER_GOAL).toBe('需求申请 → 询价 → 报价核准 → 采购签发');
    expect(PROC_STEPPER_HINT).toContain('4,069');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<ProcurementWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N38 采购需求与报价真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<ProcurementWorkspace />);
    expect(html).toContain('data-testid="procurement-ledger-review"');
    expect(html).toContain('采购需求与报价真数据');
    expect(html).toContain('正在核对采购需求与报价真数据');
  });

  it('保留原真口径与办理能力（useWorkbenchFacts + 四视图 + AI 对照）', () => {
    expect(ENTRY_SRC).toContain('useWorkbenchFacts');
    expect(ENTRY_SRC).toContain('buy-view-switch');
    const html = renderToStaticMarkup(<ProcurementWorkspace />);
    expect(html).toContain('采购需求与报价');
  });
});

describe('N38 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在采购目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/procurement/requests');
    expect(HOOK_SRC).toContain('/api/tnet/procurement/lines');
    expect(HOOK_SRC).toContain('Accept');
  });

  it('核对面板只读：无写端点、不登记采购申请/报价', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/procurement\/create|quotation\/create|request\/create/);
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
