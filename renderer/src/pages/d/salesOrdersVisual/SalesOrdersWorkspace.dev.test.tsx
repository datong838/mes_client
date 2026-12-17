/**
 * SalesOrdersWorkspace.dev.test.tsx —— N04 SAL-03 订单与分批交付（node 环境 renderToStaticMarkup，无 DOM）
 *
 * 覆盖：
 *   ① 默认渲染：标题、真实口径/底数块、在制订单清单（初始读取态）、其他办理入口、无禁词；
 *   ② 顶部节点条：需求 → 报价 → 订单确认（当前 3/5）→ 分批 → 发货，前置只读跳转；
 *   ③ 口径与来源抽屉：默认隐藏，内容含真实端点、边界、路线与命令、时限边界；
 *   ④ 真实请求路径：清单/底数钩子与源码端点；
 *   ⑤ 紧凑基线与窄屏表格高度修复（蓝系，无绿色系）。
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../lib/loginSession.js', () => ({
  readLogin: () => ({}),
  writeLogin: () => {},
  staff: [],
  loadRoster: async () => [],
  subscribeRoster: () => () => {},
}));

vi.mock('../../../components/chainNav/AiReviewLink.js', () => ({
  AiWorkspaceReview: () => null,
  aiReviewHandoff: () => {},
}));

import SalesOrdersWorkspace, {
  SALES_ORDERS_NODE_STEPS,
  SALES_ORDERS_STEPPER_GOAL,
  SALES_ORDERS_STEPPER_HINT,
  SalesOrdersDrawer,
} from './SalesOrdersWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'SalesOrdersWorkspace.tsx'), 'utf-8');
const PENDING = readFileSync(join(HERE, 'usePendingOrders.ts'), 'utf-8');
const BOOK = readFileSync(join(HERE, '../orderJourneyVisual/useOrderBookSummary.ts'), 'utf-8');
const CSS = readFileSync(join(HERE, 'salesOrders.css'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

describe('N04 · SAL-03 订单与分批交付', () => {
  it('默认渲染：标题、底数块、在制订单清单与办理入口均在，渲染文本无禁词', () => {
    const html = renderToStaticMarkup(<SalesOrdersWorkspace />);
    expect(html).toContain('sorder-workspace sorder-compact');
    expect(html).toContain('订单与分批交付');
    expect(html).toContain('订单与交付的真实底数');
    expect(html).toContain('在制订单清单');
    expect(html).toContain('正在读取未交订单…');
    expect(html).toContain('正在读取现有订单口径……');
    // 原办理入口维度全部保留
    for (const label of ['办理订单与分批', '核对订单资料', '进入订单草稿', '从草稿到分批确认', '核对形成订单的资料', '编制或修改订单草稿']) {
      expect(html).toContain(label);
    }
    // 清单列头（真实字段）
    for (const col of ['订单号', '客户', '订货量 / 已发', '批次', '最近交期', '未交量', '状态']) expect(html).toContain(col);
    expect(html).toContain('全部状态（本清单=未交）');
    for (const word of BANNED) expect(html).not.toContain(word);
    // 抽屉默认隐藏
    expect(html).not.toContain('data-testid="sales-orders-drawer"');
  });

  it('顶部节点条：需求 → 报价 → 订单确认（当前）→ 分批 → 发货，前置节点只读跳转', () => {
    const html = renderToStaticMarkup(<SalesOrdersWorkspace />);
    expect(SALES_ORDERS_NODE_STEPS.map((s) => s.state)).toEqual(['done', 'done', 'current', 'todo', 'todo']);
    expect(SALES_ORDERS_NODE_STEPS[2].label).toBe('订单确认');
    expect(SALES_ORDERS_STEPPER_GOAL).toBe('需求 → 报价 → 订单确认 → 分批 → 发货');
    expect(SALES_ORDERS_STEPPER_HINT).toContain('不冒充已确认订单');
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 3/5');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('href="#/page/quotation"');
    expect(html).toContain('data-role="prev"');
    expect(html).toContain('只读跳转，不可办理');
  });

  it('口径与来源抽屉：默认隐藏；打开后含真实端点、18 条边界、办理路线、动作命令与时限边界', () => {
    const main = renderToStaticMarkup(<SalesOrdersWorkspace />);
    expect(main).toContain('口径与来源</button>');
    expect(main).not.toContain('data-testid="sales-orders-drawer"');
    const drawer = renderToStaticMarkup(<SalesOrdersDrawer onClose={() => {}} />);
    expect(drawer).toContain('data-testid="sales-orders-drawer"');
    expect(drawer).toContain('在制订单清单与底数（真实端点）');
    expect(drawer).toContain('GET /api/tnet/page/orderSecondDelivery/list');
    expect(drawer).toContain('GET /api/tnet/page/order-lifecycle-summary');
    expect(drawer).toContain('18 条边界');
    expect(drawer).toContain('办理路线与岗位');
    expect(drawer).toContain('动作与命令');
    expect(drawer).toContain('order.confirm');
    expect(drawer).toContain('时限与数据边界');
    expect(drawer).toContain('页面不设默认时限或 SLA');
    expect(drawer).toContain('不预置任何订单行');
  });

  it('真实请求路径：清单与底数钩子仍接真实端点（源码实查）', () => {
    expect(SRC).toContain('usePendingOrders');
    expect(SRC).toContain('useOrderBookSummary');
    expect(PENDING).toContain("const API = '/api/tnet/page/orderSecondDelivery/list'");
    expect(BOOK).toContain("fetch('/api/tnet/page/order-lifecycle-summary'");
    // 页面目录仍含 /api/tnet/ 字样（门禁 7）
    expect(PENDING + BOOK).toContain('/api/tnet/');
  });

  it('紧凑基线与窄屏修复：字号/行高、抽屉、窄屏单元格高度还原、蓝系无绿色', () => {
    expect(CSS).toContain('.sorder-compact{font-size:12px;line-height:1.45}');
    expect(CSS).toContain('.sorder-drawer');
    expect(CSS).toContain('@media(max-width:820px)');
    expect(CSS).toContain('height:auto!important');
    expect(CSS).toContain('#27489c');
    expect(CSS).toContain('#e8eefb');
    const appended = CSS.slice(CSS.indexOf('N04 · SAL-03'));
    expect(appended).not.toMatch(/green/i);
  });
});
