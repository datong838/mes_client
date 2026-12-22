import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PurchaseOrderWorkspace, { PO_NODE_STEPS, PO_STEPPER_GOAL, PO_STEPPER_HINT, PO_BOUNDARY, PO_STEP_TABS } from './PurchaseOrderWorkspace';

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

  it('P58 甲档：无死节点子链路，改 4 段可点步骤条 + 边界句，页内 5 步路线保留', () => {
    const html = renderToStaticMarkup(<PurchaseOrderWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).toContain('po-step-tabs');
    expect(html).toContain('po-boundary');
    expect(html).toContain('po-stages');
    expect((html.match(/role="tab"/g) || []).length).toBeGreaterThanOrEqual(4);
  });

  it('P58 口径业务化：边界句 + 无开发口径 + 缺价口径说明 + AI 折叠块', () => {
    expect(PO_BOUNDARY).toContain('四步');
    expect(PO_STEP_TABS.map((t) => t.label)).toEqual(['需求核准', '招标', '签发', '跟进']);
    expect(PO_STEPPER_HINT).toContain('4,069');
    const html = renderToStaticMarkup(<PurchaseOrderWorkspace />);
    const txt = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const w of ['actionIds', 'AV458', 'formalObjectsCreated', '/result/businessResult', 'clientAllocationKey', 'NULL（', '本地UI完整摘要', 'inventoryEffectCreated', 'supplierMessageSent', 'per_weight', 'priceEvidence', 'createDraft 创建', 'reviseDraft']) {
      expect(txt).not.toContain(w);
    }
    // 政策编号只允许出现在折叠详情的 <details> 内，标题/正文不裸露
    for (const w of ['QDEC-2026-01', 'QREV-2026-v1', 'COM-2026-v4', 'RLP-2026-v3', 'SCH-2026-v1', 'DOC-2026-v1', 'QUO-2026-008', 'DRP-2026-v2', 'RND-2026-v2', 'CONV-2026-v2', 'EVC-2026-v1']) {
      const idx = html.indexOf(w);
      if (idx >= 0) {
        const before = html.slice(0, idx);
        const lastDetails = before.lastIndexOf('<details');
        const lastClose = before.lastIndexOf('</details>');
        expect(lastDetails).toBeGreaterThan(lastClose);
      }
    }
    expect(html).toContain('待定价行');
    expect(html).toContain('AI 辅助核对');
    expect(html).toContain('采购编制岗');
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
