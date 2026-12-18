import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import ShippingWorkspace, {
  SHIPPING_NODE_STEPS, SHIPPING_STEPPER_GOAL, SHIPPING_STEPPER_HINT,
} from './ShippingWorkspace';

// 入口用 useWorkspaceReducer（SSR 安全，N61 已验证同款）；本卡不改入口逻辑。
// 真 model 导出直接用于渲染，保证入口所有计算字段齐全。

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ShippingWorkspace.tsx'), 'utf-8');
const DOC_SRC = readFileSync(join(HERE, 'useShippingDocuments.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'ShippingDocumentReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N31 · WH-04 发货通知与实际出库（#/page/shipping）
describe('N31 顶部节点条（发货四节点，当前=发货通知）', () => {
  it('节点定义：当前第 1 节点，后继只读展示', () => {
    expect(SHIPPING_NODE_STEPS.map(s => s.label)).toEqual(['发货通知', '拣配准备', '实际出库', '运输结算']);
    expect(SHIPPING_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(SHIPPING_STEPPER_GOAL).toBe('发货通知 → 拣配准备 → 实际出库 → 运输结算');
    expect(SHIPPING_STEPPER_HINT).toContain('7,359');
    expect(SHIPPING_STEPPER_HINT).toContain('20,823');
    expect(SHIPPING_STEPPER_HINT).toContain('0');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<ShippingWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
    // 本页节点都没有可跳去向，不出现「其余节点为只读跳转」说明
    expect(html).not.toContain('其余节点为只读跳转');
  });
});

describe('N31 真发货对象区（读真端点，不拿合成会话当发货结果）', () => {
  it('渲染真发货核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<ShippingWorkspace />);
    expect(html).toContain('data-testid="shipping-document-review"');
    expect(html).toContain('发货对象');
    expect(html).toContain('正在核对真实发货单与发货通知底数');
    expect(html).toContain('装车实发单');
    expect(html).toContain('发货通知层');
  });

  it('保留原办理能力：入口仍挂 heading/review/heading 与原端点 hook', () => {
    expect(ENTRY_SRC).toContain('shipping-heading');
    expect(ENTRY_SRC).toContain('ship-review');
    expect(ENTRY_SRC).toContain('useShippingReality');
    expect(ENTRY_SRC).toContain("'./shipping.css'");
    const html = renderToStaticMarkup(<ShippingWorkspace />);
    expect(html).toContain('发货通知与实际出库');
    expect(html).toContain('发货通知与出库明细');
  });
});

describe('N31 源码接线：两真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在发货目录调真实请求', () => {
    expect(DOC_SRC).toContain('/api/tnet/page/shipping');
    expect(DOC_SRC).toContain('/api/tnet/page/shipping/notices');
    expect(DOC_SRC).toContain('Accept');
  });

  it('核对面板只读：无 fetch/POST、不登记发运', () => {
    expect(PANEL_SRC).not.toContain('fetch(');
    expect(PANEL_SRC).not.toContain('POST');
    expect(PANEL_SRC).not.toMatch(/shipmentCreate|createShipping|inventoryTxn/);
  });

  it('新增文件无 DRILL 样张、无禁词', () => {
    for (const src of [DOC_SRC, PANEL_SRC]) {
      expect(src).not.toContain('DRILL-');
      for (const w of BANNED) expect(src).not.toContain(w);
    }
  });
});
