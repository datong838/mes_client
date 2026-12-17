/**
 * CustomerDemandWorkspace.dev.test.tsx —— N02 SAL-01 客户与需求（node 环境 renderToStaticMarkup，无 DOM）
 *
 * 覆盖：
 *   ① 默认渲染：标题/分段页签/节点条（当前节点 1/4 + 下游只读跳转）/无禁词；
 *   ② 顶部节点条：需求登记为当前，报价编制与审价为只读链接；
 *   ③ 老库订单聚合标记与折叠块（口径说明 / 筛选与查找）；
 *   ④ 过滤与空态：未派工表初始加载态、分页与筛选按钮齐全；
 *   ⑤ 真实请求路径（源码实查：4 个读端点 + 命令端点）；
 *   ⑥ 紧凑基线与窄屏表格高度修复（蓝系、无绿色系状态色）。
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../lib/loginSession.js', () => ({
  readLogin: () => ({ person: '刘海峰', factory: '旭德铝制品', role: 'ROLE-06', roleName: '计划员', employeeCode: '140101001' }),
  writeLogin: () => {},
  staff: [],
  loadRoster: async () => [],
  subscribeRoster: () => () => {},
}));

vi.mock('../../../components/chainNav/reviewDecisions.js', () => ({
  readDecision: () => null,
  saveDecision: () => {},
  clearDecision: () => {},
  readChoice: () => null,
  saveChoice: () => {},
  clearChoice: () => {},
}));

vi.mock('../../../components/chainNav/AiReviewLink.js', () => ({
  aiReviewHandoff: () => {},
}));

import CustomerDemandWorkspace, {
  CUSTOMER_DEMAND_NODE_STEPS,
  CUSTOMER_DEMAND_STEPPER_GOAL,
  CUSTOMER_DEMAND_STEPPER_HINT,
} from './CustomerDemandWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'CustomerDemandWorkspace.tsx'), 'utf-8');
const CSS = readFileSync(join(HERE, 'customerDemand.css'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

describe('N02 · SAL-01 客户与需求', () => {
  it('默认渲染：页头、三个分段页签与顶部节点条均在，渲染文本无禁词', () => {
    const html = renderToStaticMarkup(<CustomerDemandWorkspace />);
    expect(html).toContain('cdemand-workspace cdemand-compact');
    expect(html).toContain('客户需求');
    expect(html).toContain('本岗具体任务');
    expect(html).toContain('订单未派工');
    expect(html).toContain('核对资料与办理全程');
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('aria-current="step"');
    for (const word of BANNED) expect(html).not.toContain(word);
  });

  it('顶部节点条：需求登记为当前节点，报价编制与审价为只读跳转', () => {
    const html = renderToStaticMarkup(<CustomerDemandWorkspace />);
    expect(CUSTOMER_DEMAND_NODE_STEPS.map((s) => s.state)).toEqual(['current', 'todo', 'todo', 'todo']);
    expect(CUSTOMER_DEMAND_NODE_STEPS[0].label).toBe('需求登记');
    expect(CUSTOMER_DEMAND_NODE_STEPS[1].route).toBe('/page/quotation');
    expect(CUSTOMER_DEMAND_STEPPER_GOAL).toContain('需求登记');
    expect(CUSTOMER_DEMAND_STEPPER_GOAL).toContain('派工');
    expect(CUSTOMER_DEMAND_STEPPER_HINT).toContain('老库订单聚合');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('data-role="current"');
    expect(html).toContain('href="#/page/quotation"');
    expect(html).toContain('只读跳转，不可办理');
  });

  it('老库订单聚合标记与折叠块：口径说明默认折叠，筛选块可折叠并显示当前条件', () => {
    const html = renderToStaticMarkup(<CustomerDemandWorkspace />);
    expect(html).toContain('data-testid="demand-legacy-tag"');
    expect(html).toContain('老库订单聚合 · 非正式需求单');
    expect(html).toContain('口径说明（老库订单聚合 ≠ 正式需求单）');
    expect(html).toContain('demand_request 表当前 0 行');
    expect(html).toContain('cdemand-fold cdemand-filter-fold');
    expect(html).toContain('筛选与查找（当前：全部）');
    // 原筛选维度逐项保留
    for (const label of ['全部', '未派工', '已派工', '逾期']) expect(html).toContain(`>${label}</button>`);
    expect(html).toContain('客户订单号');
    expect(html).toContain('查找需求');
    // 列表初始加载态如实显示，不预填行
    expect(html).toContain('加载中…');
    expect(html).not.toContain('cdemand-demand-table');
  });

  it('办理区与核对资料维度保留：三页签内容与二级页签均在', () => {
    const html = renderToStaticMarkup(<CustomerDemandWorkspace />);
    for (const label of ['本次办理', '来源与净额度', '原结果与后继']) expect(html).toContain(label);
    expect(html).toContain('五项核对资料');
    expect(html).toContain('客户确认单');
    expect(html).toContain('办理全程与岗位职责');
    // 需求详情里的报价入口在选中行后渲染；源码与路由锚点保留
    expect(SRC).toContain('查看报价工作区');
    expect(SRC).toContain('href="#quotation"');
    expect(html).toContain('本岗具体任务');
    expect(html).toContain('读取系统待办…');
  });

  it('真实请求路径：源码仍接 4 个读端点与命令端点', () => {
    for (const path of [
      '/api/tnet/production/demands',
      '/api/tnet/demand-conversion/list',
      '/api/tnet/page/customerConfirm/list',
      '/api/tnet/page/partner-list',
      '/api/cmd/',
    ]) {
      expect(SRC).toContain(path);
    }
    for (const cmd of ['demand.createDraft', 'demand.reviseDraft', 'demand.importPreview', 'demand.authorizeDraft', 'demand.convertToOrder']) {
      expect(SRC).toContain(cmd);
    }
  });

  it('紧凑基线与窄屏修复：字号/行高/蓝系，窄屏显式还原单元格高度', () => {
    expect(CSS).toContain('.cdemand-compact{font-size:12px;line-height:1.45}');
    expect(CSS).toContain('.cdemand-legacy-tag');
    expect(CSS).toContain('.cdemand-fold');
    expect(CSS).toContain('@media(max-width:820px)');
    expect(CSS).toContain('height:auto!important');
    // 状态色仅蓝系（#27489c / #e8eefb / #cfdcf2）；新追加段不引入 green 关键字
    expect(CSS).toContain('#27489c');
    expect(CSS).toContain('#e8eefb');
    const appended = CSS.slice(CSS.indexOf('N02 · SAL-01'));
    expect(appended).not.toMatch(/green/i);
  });
});
