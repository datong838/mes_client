import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ProcurementWorkspace, { PROC_NODE_STEPS, PROC_STEPPER_GOAL, PROC_STEPPER_HINT, PROC_BOUNDARY, PROC_STEP_TABS } from './ProcurementWorkspace';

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

  it('P59 甲档：无死节点子链路，改 4 段可点步骤条 + 边界句，页内办理路线保留', () => {
    const html = renderToStaticMarkup(<ProcurementWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).toContain('buy-step-tabs');
    expect(html).toContain('proc-boundary');
    expect(html).toContain('buy-stages');
    expect((html.match(/role="tab"/g) || []).length).toBeGreaterThanOrEqual(4);
  });

  it('P59 口径业务化：边界句 + 无开发词 + AI 定位句 + 台账状态中文映射', () => {
    expect(PROC_BOUNDARY).toContain('四步');
    expect(PROC_STEP_TABS.map((t) => t.label)).toEqual(['需求申请', '询价', '报价核准', '采购签发']);
    expect(PROC_STEPPER_HINT).toContain('4,069');
    const html = renderToStaticMarkup(<ProcurementWorkspace />);
    const txt = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const w of ['purchase.approveQuantity', 'supplier.reviewQuotation', 'AV458', '/result/businessResult', '原AV', '原命令', '新库', '老库', '真口径', '只做只读核对', 'BUY-2026-QTY-UNKNOWN', 'buy-mono']) {
      expect(txt).not.toContain(w);
    }
    expect(txt).toContain('AI 核对助手');
    expect(txt).toContain('不替你核准');
    expect(PANEL_SRC).toContain('DRAFT');
    expect(PANEL_SRC).toContain('草稿');
  });
});

describe('N38 采购需求与报价真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<ProcurementWorkspace />);
    expect(html).toContain('data-testid="procurement-ledger-review"');
    expect(html).toContain('采购需求与报价真数据');
    expect(html).toContain('正在核对采购需求与报价真数据');
  });

  it('保留原真口径与办理能力（useWorkbenchFacts + 四视图 + AI 对照），且页签只有一排', () => {
    expect(ENTRY_SRC).toContain('useWorkbenchFacts');
    expect(ENTRY_SRC).not.toContain('buy-view-switch');
    const html = renderToStaticMarkup(<ProcurementWorkspace />);
    expect((html.match(/role="tablist"/g) || []).length).toBe(1);
    expect(html).toContain('采购需求与报价');
    expect(html).toContain('buy-pane-review');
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
