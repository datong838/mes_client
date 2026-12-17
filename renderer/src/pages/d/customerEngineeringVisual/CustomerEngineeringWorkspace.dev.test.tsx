/**
 * CustomerEngineeringWorkspace.dev.test.tsx —— N06 SAL-05 客户工程确认（node 环境 renderToStaticMarkup，无 DOM）
 *
 * 覆盖：
 *   ① 默认渲染：标题、读取初始态、右侧入口、抽屉默认隐藏、无禁词；
 *   ② 顶部节点条：客户与需求 → 报价审价 → 客户工程确认（当前 3/4）→ 订单与分批交付，只读跳转；
 *   ③ 列表口径：服务端分页 page/pageSize（每页 50 条，不再写死 pageSize=200）与 Pager 接入；
 *   ④ 真实请求路径：列表 / 时间线 / 办理动作三个真端点，10 步定义齐全；
 *   ⑤ 口径与来源抽屉：真实端点、6 个岗位、动作 10 / 路线 6 / 规则 26 与时限边界；
 *   ⑥ 紧凑基线：12px/1.45、左办理右时间线两栏、抽屉、窄屏单元格高度还原、蓝系无绿色。
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import CustomerEngineeringWorkspace, {
  CUSTOMER_ENGINEERING_NODE_STEPS,
  CUSTOMER_ENGINEERING_STEPPER_GOAL,
  CUSTOMER_ENGINEERING_STEPPER_HINT,
  CUSTOMER_ENGINEERING_PAGE_SIZE,
  CustomerEngineeringDrawer,
} from './CustomerEngineeringWorkspace';
import { labels, actionRules, actionWhys, route, rules, roles } from './engineeringFixtures';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'CustomerEngineeringWorkspace.tsx'), 'utf-8');
const HOOK = readFileSync(join(HERE, 'useEngagementChain.ts'), 'utf-8');
const CSS = readFileSync(join(HERE, 'customerEngineering.css'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

describe('N06 · SAL-05 客户工程确认', () => {
  it('默认渲染：标题、读取初始态与右侧入口，抽屉默认隐藏且无禁词', () => {
    const html = renderToStaticMarkup(<CustomerEngineeringWorkspace />);
    expect(html).toContain('ceng-workspace ceng-compact');
    expect(html).toContain('客户工程确认');
    expect(html).toContain('正在读取客户产品资料口径…');
    expect(html).toContain('正在读取客户产品资料…');
    expect(html).toContain('口径与来源</button>');
    expect(html).not.toContain('data-testid="customer-engineering-drawer"');
    for (const word of BANNED) expect(html).not.toContain(word);
  });

  it('顶部节点条：客户与需求 → 报价审价 → 客户工程确认（当前 3/4）→ 订单与分批交付，前后只读跳转', () => {
    const html = renderToStaticMarkup(<CustomerEngineeringWorkspace />);
    expect(CUSTOMER_ENGINEERING_NODE_STEPS.map((s) => s.state)).toEqual(['done', 'done', 'current', 'todo']);
    expect(CUSTOMER_ENGINEERING_NODE_STEPS[2].label).toBe('核验客户确认');
    expect(CUSTOMER_ENGINEERING_STEPPER_GOAL).toBe('核客户需求 → 核报价与审价 → 核验客户确认 → 转订单并分批');
    expect(CUSTOMER_ENGINEERING_STEPPER_HINT).toContain('SAL-05');
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 3/4');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('data-node-step="1"');
    expect(html).toContain('href="#/page/quotation"');
    expect(html).toContain('href="#/page/sales-orders"');
    expect(html).toContain('只读跳转，不可办理');
  });

  it('列表口径：服务端分页 page/pageSize 每页 20 条并接共享 Pager，不再一次拉 pageSize=200', () => {
    expect(CUSTOMER_ENGINEERING_PAGE_SIZE).toBe(20);
    expect(SRC).toContain('useEngagementOverview(page, CUSTOMER_ENGINEERING_PAGE_SIZE)');
    expect(SRC).toContain('Math.ceil((chain.total || 0) / CUSTOMER_ENGINEERING_PAGE_SIZE)');
    expect(SRC).toContain('<Pager page={page} pages={pages} total={chain.total}');
    expect(SRC).toContain("import Pager from '../../../components/visualShared/Pager'");
    expect(HOOK).toContain('/api/tnet/page/customerEngagement/list?page=${pageNo}&pageSize=${pageSize}');
    expect(HOOK).not.toContain('pageSize=200');
    expect(HOOK).toContain('total: Number(d?.total ?? items.length)');
    // 自带服务端分页：主表与抽屉 26 条规则表都显式退出全站 TableAutoPager，避免叠加第二个分页条
    expect(SRC).toContain('<table data-no-pager>');
    expect((SRC.match(/data-no-pager/g) || []).length).toBeGreaterThanOrEqual(3);
    // 原重复取数的旧清单钩子已不由本页调用
    expect(SRC).not.toContain('useConfirmDocSummary');
    expect(SRC).not.toContain('customerConfirm/confirm');
  });

  it('真实请求路径：列表 / 时间线 / 办理动作三个真端点与 10 步定义', () => {
    expect(SRC).toContain('useEngagementTimeline(chainDocId)');
    expect(SRC).toContain('postEngagementAction');
    expect(HOOK).toContain('/api/tnet/page/customerEngagement/${encodeURIComponent(docId)}/timeline');
    expect(HOOK).toContain('/api/tnet/page/customerEngagement/${encodeURIComponent(req.docId)}/action');
    expect(HOOK).toContain("method: 'POST'");
    expect(HOOK).toContain('responsibilityNote');
    expect(HOOK).toContain('FALLBACK_ACTIONS');
    expect(SRC).toContain('ceng-split');
    expect(SRC).toContain('aria-label="办理区"');
    expect(SRC).toContain('aria-label="时间线"');
  });

  it('口径与来源抽屉：真实端点、6 个岗位、10 个动作 / 6 环路线 / 26 条规则与时限边界齐全', () => {
    const drawer = renderToStaticMarkup(<CustomerEngineeringDrawer onClose={() => {}} />);
    expect(drawer).toContain('data-testid="customer-engineering-drawer"');
    for (const title of ['数据来源（真实端点）', '岗位与责任（6 个岗位）', '口径解析', '时限与数据边界']) {
      expect(drawer).toContain(title);
    }
    expect(drawer).toContain('GET /api/tnet/page/customerEngagement/list');
    expect(drawer).toContain('GET /api/tnet/page/customerEngagement/{');
    expect(drawer).toContain('POST /api/tnet/page/customerEngagement/{');
    expect(drawer).toContain('responsibilityNote');
    expect(drawer).toContain('页面不设默认时限或 SLA');
    expect(drawer).toContain('complete=true');
    expect(roles.length).toBe(6);
    for (const [, name] of roles) expect(drawer).toContain(name);
    expect(Object.keys(labels).length).toBe(10);
    for (const [key, label] of Object.entries<string>(labels)) {
      expect(drawer).toContain(label);
      expect(drawer).toContain((actionRules as Record<string, string>)[key].slice(0, 16));
      expect(drawer).toContain((actionWhys as Record<string, string>)[key].slice(0, 10));
    }
    expect(route.length).toBe(6);
    for (const [name] of route) expect(drawer).toContain(name);
    expect(rules.length).toBe(26);
    for (const [, text] of rules) expect(drawer).toContain(text);
    for (const word of BANNED) expect(drawer).not.toContain(word);
  });

  it('紧凑基线与窄屏修复：12px/1.45、两栏、抽屉、窄屏单元格高度还原、蓝系无绿色', () => {
    expect(CSS).toContain('.ceng-compact{padding:0 18px 24px;font-size:12px;line-height:1.45}');
    expect(CSS).toContain('.ceng-compact .ceng-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr)');
    expect(CSS).toContain('.ceng-drawer{position:fixed;top:0;right:0;bottom:0;');
    expect(CSS).toContain('@media(max-width:820px)');
    expect(CSS).toContain('.ceng-compact table tbody td{height:auto!important}');
    expect(CSS).toContain('#27489c');
    expect(CSS).toContain('#e8eefb');
    expect(CSS).toContain('#cfdcf2');
    const appended = CSS.slice(CSS.indexOf('N06 · SAL-05'));
    expect(appended).not.toMatch(/green/i);
  });
});
