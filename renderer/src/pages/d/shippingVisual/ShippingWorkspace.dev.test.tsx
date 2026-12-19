import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ShippingWorkspace from './ShippingWorkspace';

// 入口用 useWorkspaceReducer（SSR 安全，N61 已验证同款）；本卡不改入口逻辑。
// 真 model 导出直接用于渲染，保证入口所有计算字段齐全。

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ShippingWorkspace.tsx'), 'utf-8');
const DOC_SRC = readFileSync(join(HERE, 'useShippingDocuments.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'ShippingDocumentReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

/**
 * P05 · WH-04 发货通知与实际出库（#/page/shipping）
 * 子链路 4 节点（第 1 步跨域换名 sales-handoff）整条不画；说明/真值表口径业务化，真值下沉折叠数据说明。
 */
describe('P05 子链路去重：跨域假节点整条不画，页头一句话边界', () => {
  it('源码无 SHIPPING_NODE_STEPS / SHIPPING_STEPPER_* / NodeStepper / sales-handoff 残留', () => {
    expect(ENTRY_SRC).not.toContain('SHIPPING_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('SHIPPING_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('SHIPPING_STEPPER_HINT');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('/page/sales-handoff');
  });

  it('首屏不渲染节点条，页头有「签收与结算另办」边界句', () => {
    const html = renderToStaticMarkup(<ShippingWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 1/4');
    expect(html).not.toContain('本页办理动作');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).toContain('客户签收与结算另办');
    expect(html).toContain('可查到真实发货单与通知记录；本页按原通知核对实际拣配与出库，关闭余量不返库存，客户签收与结算另办。');
  });
});

describe('P05 真发货对象区（说明与真值表口径业务化，真值下沉折叠数据说明）', () => {
  it('渲染待核发货对象面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<ShippingWorkspace />);
    expect(html).toContain('data-testid="shipping-document-review"');
    expect(html).toContain('待核发货对象');
    expect(html).toContain('正在核对真实发货单与发货通知底数');
    expect(html).toContain('装车实发单');
    expect(html).toContain('发货通知层');
  });

  it('真表数字与底数句收进折叠「数据说明」，措辞业务化（无真发货单/真对象核对/表名）', () => {
    expect(PANEL_SRC).toContain('<details');
    expect(PANEL_SRC).toContain('<summary>数据说明</summary>');
    expect(PANEL_SRC).not.toMatch(/xsfhdml|fhdml|fhdnr/);
    const fnIdx = DOC_SRC.indexOf('export function describeShippingDocuments');
    expect(fnIdx).toBeGreaterThan(0);
    const describeFn = DOC_SRC.slice(fnIdx, fnIdx + 600);
    expect(describeFn).toContain('当前系统内可查发货单');
    expect(describeFn).toContain('通知');
    expect(describeFn).not.toContain('真发货单');
    expect(describeFn).not.toContain('真对象核对');
    expect(describeFn).not.toMatch(/xsfhdml|fhdml|fhdnr/);
    for (const w of ['真口径', '真对象核对']) {
      expect(PANEL_SRC).not.toContain(w);
    }
  });

  it('保留原办理能力：入口仍挂 heading/review 与原端点 hook', () => {
    expect(ENTRY_SRC).toContain('shipping-heading');
    expect(ENTRY_SRC).toContain('ship-review');
    expect(ENTRY_SRC).toContain('useShippingReality');
    expect(ENTRY_SRC).toContain("'./shipping.css'");
    const html = renderToStaticMarkup(<ShippingWorkspace />);
    expect(html).toContain('发货通知与实际出库');
    expect(html).toContain('发货通知与出库明细');
  });
});

describe('P05 内部字段词与源码接线', () => {
  it('未知面板的「原code/准确AV」改业务话并收进折叠数据出处', () => {
    expect(ENTRY_SRC).not.toContain('原code');
    expect(ENTRY_SRC).not.toContain('准确AV');
    expect(ENTRY_SRC).toContain('数据出处');
  });

  it('可见正文无「通知链 0 行」等统计口径（折叠数据说明除外）', () => {
    // 正文里的旧统计串改写为业务话
    expect(ENTRY_SRC).not.toContain('（通知链 0 行）');
    expect(ENTRY_SRC).not.toContain('发货通知链 0 行（delivery_notice');
    expect(ENTRY_SRC).not.toContain('现有批次 6,413 个、余额 1 行 0 量、预约 0 行）');
  });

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
