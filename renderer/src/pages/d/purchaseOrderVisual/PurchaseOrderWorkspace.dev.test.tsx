import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PurchaseOrderWorkspace, { PO_NODE_STEPS, PO_STEPPER_GOAL, PO_STEPPER_HINT } from './PurchaseOrderWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'PurchaseOrderWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'usePurchaseOrderLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'PurchaseOrderLedgerReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N39 · BUY-02 采购单编制与签发（#/page/purchase-order）
describe('N39 顶部节点条（采购单四节点，当前=需求核准）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(PO_NODE_STEPS.map(s => s.label)).toEqual(['需求核准', '招标', '签发', '跟进']);
    expect(PO_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(PO_STEPPER_GOAL).toBe('需求核准 → 招标 → 签发 → 跟进');
    expect(PO_STEPPER_HINT).toContain('4,069');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<PurchaseOrderWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N39 采购单真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<PurchaseOrderWorkspace />);
    expect(html).toContain('data-testid="purchase-order-ledger-review"');
    expect(html).toContain('采购单真数据');
    expect(html).toContain('正在核对采购单真数据');
  });

  it('保留原真口径与办理能力（采购单真实单据/草稿/签发）', () => {
    expect(ENTRY_SRC).toContain('purchase-orders');
    expect(ENTRY_SRC).toContain('po-anchor-demand');
    const html = renderToStaticMarkup(<PurchaseOrderWorkspace />);
    expect(html).toContain('采购单编制与签发');
  });
});

describe('N39 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在采购单目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/purchase-orders');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('purchase-orders');
  });

  it('核对面板只读：无写端点、不登记采购单/签发', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/purchase-order\/create|release\/create|issue\/create/);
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
