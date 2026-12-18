/**
 * OrderLifecycleWorkspace.dev.test.tsx —— N05 SAL-04 订单变更与生命周期（node 环境 renderToStaticMarkup，无 DOM）
 *
 * 覆盖：
 *   ① 默认渲染：标题、全库口径初始态、左选单（变更记录）/右对照（订单明细）两块、无禁词；
 *   ② 顶部节点条：订单 → 变更申请（当前 2/5）→ 影响评估 → 批准 → 执行，前置只读跳转；
 *   ③ 口径与来源抽屉：默认隐藏，打开后含真实端点、5 个动作边界、5 步路线、26 条规则与时限边界；
 *   ④ 真实请求路径：三个数据钩子与端点源码实查；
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

import OrderLifecycleWorkspace, {
  ORDER_LIFECYCLE_NODE_STEPS,
  ORDER_LIFECYCLE_STEPPER_GOAL,
  ORDER_LIFECYCLE_STEPPER_HINT,
  OrderLifecycleDrawer,
} from './OrderLifecycleWorkspace';
import { rules, labels, actionRules, route } from './lifecycleFixtures';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'OrderLifecycleWorkspace.tsx'), 'utf-8');
const CHANGES = readFileSync(join(HERE, 'useOrderChangeRecords.ts'), 'utf-8');
const LINES = readFileSync(join(HERE, 'useOrderLines.ts'), 'utf-8');
const SUMMARY = readFileSync(join(HERE, 'useOrderLifecycleSummary.ts'), 'utf-8');
const CSS = readFileSync(join(HERE, 'orderLifecycle.css'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

describe('N05 · SAL-04 订单变更与生命周期', () => {
  it('默认渲染：标题、口径初始态、左选单/右对照两块与无禁词，抽屉默认隐藏', () => {
    const html = renderToStaticMarkup(<OrderLifecycleWorkspace />);
    expect(html).toContain('olife-workspace olife-compact');
    expect(html).toContain('变更影响与生命周期');
    expect(html).toContain('正在读取订单全库口径…');
    expect(html).toContain('变更 / 关闭 / 重开记录');
    expect(html).toContain('订单明细与变更对照');
    expect(html).toContain('正在读取变更记录…');
    expect(html).toContain('现有数据没有可对照的订单号（变更记录为空）。');
    expect(html).toContain('olife-split');
    expect(html).toContain('口径与来源</button>');
    expect(html).not.toContain('data-testid="order-lifecycle-drawer"');
    for (const word of BANNED) expect(html).not.toContain(word);
  });

  it('子链路只留本页三步：变更申请（当前）→ 影响评估 → 批准，不再复述主链订单与下一段交接', () => {
    const html = renderToStaticMarkup(<OrderLifecycleWorkspace />);
    expect(ORDER_LIFECYCLE_NODE_STEPS.map((s) => s.state)).toEqual(['current', 'todo', 'todo']);
    expect(ORDER_LIFECYCLE_NODE_STEPS.map((s) => s.label)).toEqual(['变更申请', '影响评估', '批准']);
    expect(ORDER_LIFECYCLE_STEPPER_GOAL).toBe('变更申请 → 影响评估 → 批准');
    expect(ORDER_LIFECYCLE_STEPPER_HINT).toContain('当前 0 行');
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/3');
    expect(html).toContain('aria-current="step"');
    expect(html).not.toContain('href="#/page/sales-orders"');
    expect(html).not.toContain('href="#/page/sales-handoff"');
    expect(html).not.toMatch(/<a\b[^>]*data-readonly="true"[^>]*data-role=/);
  });

  it('口径与来源抽屉：真实端点、5 个动作边界、5 步路线、26 条规则与时限边界齐全', () => {
    const drawer = renderToStaticMarkup(<OrderLifecycleDrawer onClose={() => {}} />);
    expect(drawer).toContain('data-testid="order-lifecycle-drawer"');
    for (const title of ['数据来源（真实端点）', '五个动作各自的边界', '整件事怎样从头办到尾', '26 条边界规则', '时限与数据边界']) {
      expect(drawer).toContain(title);
    }
    expect(drawer).toContain('GET /api/tnet/page/orderChangeScope');
    expect(drawer).toContain('GET /api/tnet/page/orderBatchPlanning/orderLines');
    expect(drawer).toContain('GET /api/tnet/page/order-lifecycle-summary');
    expect(rules.length).toBe(26);
    expect(Object.keys(labels).length).toBe(5);
    for (const [key, label] of Object.entries<string>(labels)) {
      expect(drawer).toContain(label);
      expect(drawer).toContain((actionRules as Record<string, string>)[key].slice(0, 16));
    }
    expect(route.length).toBe(6);
    for (const [name] of route) expect(drawer).toContain(name);
    // 26 条规则逐条在抽屉中
    for (const [, text] of rules) expect(drawer).toContain(text);
    expect(drawer).toContain('页面不设默认时限或 SLA');
  });

  it('真实请求路径：三个数据钩子仍接真实端点（源码实查）', () => {
    expect(SRC).toContain('useOrderLifecycleSummary');
    expect(SRC).toContain('useOrderChangeRecords');
    expect(SRC).toContain('useOrderLines');
    expect(CHANGES).toContain("fetch('/api/tnet/page/orderChangeScope'");
    expect(LINES).toContain('/api/tnet/page/orderBatchPlanning/orderLines');
    expect(SUMMARY).toContain("const API = '/api/tnet/page/order-lifecycle-summary'");
  });

  it('紧凑基线与窄屏修复：字号/行高、抽屉、窄屏单元格高度还原、蓝系无绿色', () => {
    expect(CSS).toContain('.olife-compact{font-size:12px;line-height:1.45}');
    expect(CSS).toContain('.olife-drawer');
    expect(CSS).toContain('@media(max-width:820px)');
    expect(CSS).toContain('height:auto!important');
    expect(CSS).toContain('#27489c');
    expect(CSS).toContain('#e8eefb');
    const appended = CSS.slice(CSS.indexOf('N05 · SAL-04'));
    expect(appended).not.toMatch(/green/i);
  });
});
