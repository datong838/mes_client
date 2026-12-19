/**
 * ProductionSourcesWorkspace.dev.test.tsx —— N12 PLN-01 需求齐套与生产来源（node 环境 renderToStaticMarkup，无 DOM）
 *
 * 覆盖：
 *   ① 默认渲染：紧凑根类、标题、节点条、真实口径摘要、口径按钮、抽屉默认隐藏、原维度保留、设计控件已解包可见、无禁词；
 *   ② 顶部节点条：订单确认 → 需求齐套（当前 2/4）→ 生产来源 → 发布接收，前后节点只读不办理；
 *   ③ 口径与来源抽屉：真实端点与真表、6 步完整路线、三个动作边界、时限与数据边界齐全且无禁词；
 *   ④ 真实请求路径：页面经两个真实读 hook 读 production-sources-summary / production-source-reality，无写请求；
 *   ⑤ 紧凑基线：12px/1.45、抽屉、窄屏单栏与单元格高度还原、蓝系无绿色。
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import ProductionSourcesWorkspace, {
  PRODUCTION_SOURCES_NODE_STEPS, PRODUCTION_SOURCES_BOUNDARY,
  PRODUCTION_SOURCES_STEPPER_GOAL,
  PRODUCTION_SOURCES_STEPPER_HINT,
  ProductionSourcesDrawer,
} from './ProductionSourcesWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'ProductionSourcesWorkspace.tsx'), 'utf-8');
const HOOK_SUMMARY = readFileSync(join(HERE, 'useProductionSourcesSummary.ts'), 'utf-8');
const HOOK_REALITY = readFileSync(join(HERE, 'useProductionSourceReality.ts'), 'utf-8');
const CSS = readFileSync(join(HERE, 'productionSources.css'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

describe('N12 · PLN-01 需求齐套与生产来源', () => {
  it('默认渲染：紧凑根类、标题、节点条、真实口径摘要、口径按钮，抽屉默认隐藏且无禁词', () => {
    const html = renderToStaticMarkup(<ProductionSourcesWorkspace />);
    expect(html).toContain('sources-workspace source-authoring-workspace sources-compact');
    expect(html).toContain('计划编制岗位 · 需求齐套与生产来源');
    expect(html).toContain('需求齐套与生产来源');
    expect(html).not.toContain('data-node-stepper');
    expect(html).toContain('data-testid="ps-boundary"');
    expect(html).toContain('现有数据需求与生产来源口径');
    expect(html).toContain('口径与来源</button>');
    expect(html).not.toContain('data-testid="production-sources-drawer"');
    // 原页面维度保留：生产工单明细、核对订单与工程资料、办理前路线、草稿编制、齐套与后继责任、原稿与历史
    expect(html).toContain('生产工单明细');
    expect(html).toContain('打开生产需求草稿');
    expect(html).toContain('核对订单与工程资料');
    expect(html).toContain('办理前看完整路线');
    expect(html).toContain('编制生产来源草稿');
    expect(html).toContain('齐套与后继责任');
    expect(html).toContain('原稿与办理历史');
    // 原先被 DesignTool 吞掉的设计说明与办理任务控件，解包后直接可见
    expect(html).toContain('本页生产工单来自现有数据');
    expect(html).toContain('办理任务');
    expect(html).toContain('查看当前条件与权限');
    for (const word of BANNED) expect(html).not.toContain(word);
  });

  it('不再渲染 4 节点子链路，页头边界句在页；常量导出保留供测试', () => {
    const html = renderToStaticMarkup(<ProductionSourcesWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).toContain('data-testid="ps-boundary"');
    expect(PRODUCTION_SOURCES_BOUNDARY).toContain('只办需求齐套与生产来源');
    expect(PRODUCTION_SOURCES_BOUNDARY).toContain('前置订单确认、后置排程接收分别在其他页办理');
    expect(SRC).not.toContain('<NodeStepper steps={PRODUCTION_SOURCES_NODE_STEPS}');
    // 常量导出保留（不渲染）
    expect(PRODUCTION_SOURCES_NODE_STEPS.map((s) => s.label)).toEqual(['订单确认', '需求齐套', '生产来源', '发布接收']);
    expect(PRODUCTION_SOURCES_STEPPER_HINT).toContain('39,037');
  });

  it('口径与来源抽屉：数据从哪来/办理前完整路线/三个动作的边界/时限与数据边界；接口表名进技术折叠', () => {
    const drawer = renderToStaticMarkup(<ProductionSourcesDrawer onClose={() => {}} />);
    expect(drawer).toContain('data-testid="production-sources-drawer"');
    for (const title of ['数据从哪来', '办理前完整路线（6 步）', '三个动作的边界', '时限与数据边界']) {
      expect(drawer).toContain(title);
    }
    // 第一层业务话：无接口/表名
    const visible = drawer.replace(/<details class="sources-original-tech">[\s\S]*?<\/details>/g, '').replace(/<[^>]+>/g, ' ');
    expect(visible).not.toContain('/api/');
    expect(visible).not.toContain('production_order');
    expect(visible).not.toContain('production_source_origin');
    expect(visible).not.toContain('salesOrders');
    expect(visible).toContain('生产工单 39,037 张');
    expect(visible).toContain('来源追溯 4 条');
    expect(visible).toContain('销售订单 31,734 张');
    // 原标识在折叠内可查
    expect(drawer).toContain('sources-original-tech');
    expect(drawer).toContain('GET /api/tnet/page/production-sources-summary');
    expect(drawer).toContain('production_order 39,037');
    expect(drawer).toContain('production_source_origin 4');
    expect((drawer.match(/<li><strong>/g) || []).length).toBe(6);
    for (const step of ['核对原需求', '编制完整来源', '保存和复核', '独立批准整单', '发布并核原回执', '交给后继岗位']) {
      expect(drawer).toContain(step);
    }
    for (const action of ['新建来源草稿', '完整修订草稿', '发布正式生产来源']) {
      expect(drawer).toContain(action);
    }
    expect(drawer).toContain('不设默认值');
    expect(drawer).toContain('不做缺口试算');
    for (const word of BANNED) expect(drawer).not.toContain(word);
  });

  it('页内说明去字段名（来源追溯 / 用料版本空 / 未发布），真数口径保留', () => {
    expect(SRC).not.toContain('production_source_origin {');
    expect(SRC).not.toContain('bom_revision_id {');
    expect(SRC).toContain('来源追溯 {Number(realFacts.summary?.sourceOrigins');
    expect(SRC).toContain('用料版本空 {Number(realFacts.summary?.bomMissing');
    expect(SRC).toContain('未发布工单 {Number(realFacts.summary?.draftOrders');
  });

  it('真实请求路径：页面经两个真实读 hook 读汇总与工单底数端点，无写请求、无 DesignTool 包裹', () => {
    expect(SRC).toContain('useProductionSourcesSummary()');
    expect(SRC).toContain('useProductionSourceReality()');
    expect(SRC).toContain('<PsRealSummary/>');
    expect(HOOK_SUMMARY).toContain("fetch('/api/tnet/page/production-sources-summary'");
    expect(HOOK_REALITY).toContain("fetch('/api/tnet/page/production-source-reality'");
    expect(SRC).not.toContain('method:');
    expect(SRC).not.toContain('fetch(');
    expect(SRC).not.toContain('DesignTool');
  });

  it('紧凑基线与窄屏修复：12px/1.45、抽屉、窄屏单栏与单元格高度还原、蓝系无绿色', () => {
    expect(CSS).toContain('.sources-compact{padding:0 18px 24px;max-width:none;font-size:12px;line-height:1.45;color:#14213d}');
    expect(CSS).toContain('.sources-drawer{position:fixed;top:0;right:0;bottom:0;');
    expect(CSS).toContain('@media(max-width:820px)');
    expect(CSS).toContain('.sources-compact table tbody td{height:auto!important}');
    expect(CSS).toContain('#27489c');
    expect(CSS).toContain('#e8eefb');
    expect(CSS).toContain('#cfdcf2');
    const appended = CSS.slice(CSS.indexOf('N12 · PLN-01'));
    expect(appended).not.toMatch(/green/i);
  });
});
