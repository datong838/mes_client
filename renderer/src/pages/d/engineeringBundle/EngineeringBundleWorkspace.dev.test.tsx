/**
 * EngineeringBundleWorkspace.dev.test.tsx —— N09 ENG-02 路线与用料编制（node 环境 renderToStaticMarkup，无 DOM）
 *
 * 覆盖：
 *   ① 默认渲染：紧凑根类、标题、口径与来源按钮、节点条、抽屉默认隐藏、重复说明已收进抽屉、无禁词；
 *   ② 顶部节点条：ENG-01 规格 → 路线/用料草稿（当前 2/4）→ 整包组包 → 审核发布，前后只读跳转；
 *   ③ 口径与来源抽屉：真实端点、5 环节全程、本页边界（工时待业务提供 / 良率默认标注 / 草稿不落库）与时限；
 *   ④ 真实请求路径：路线来源 hook 指向 /api/tnet/page/engineering-route-source，页面仍无写端点；
 *   ⑤ 紧凑基线：12px/1.45、抽屉、窄屏单元格高度还原、蓝系且无绿色系。
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import EngineeringBundleWorkspace, {
  ENGINEERING_BUNDLE_NODE_STEPS,
  ENGINEERING_BUNDLE_STEPPER_GOAL,
  ENGINEERING_BUNDLE_STEPPER_HINT,
  ENGINEERING_BUNDLE_ROUTE_STAGES,
  EngineeringBundleDrawer,
} from './EngineeringBundleWorkspace';
import { initialDrafts } from './draftModel';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'EngineeringBundleWorkspace.tsx'), 'utf-8');
const HOOK = readFileSync(join(HERE, 'useEngineeringRouteSource.ts'), 'utf-8');
const MODEL = readFileSync(join(HERE, 'draftModel.ts'), 'utf-8');
const CSS = readFileSync(join(HERE, 'engineeringBundle.css'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

describe('N09 · ENG-02 路线与用料编制', () => {
  it('默认渲染：紧凑根类、标题、口径按钮、节点条，抽屉默认隐藏且无禁词', () => {
    const html = renderToStaticMarkup(<EngineeringBundleWorkspace />);
    expect(html).toContain('eb-workspace eb-compact');
    expect(html).toContain('工艺路线与用料');
    expect(html).toContain('产品与工程 · 路线与用料编制');
    expect(html).toContain('口径与来源</button>');
    expect(html).toContain('data-node-stepper');
    expect(html).not.toContain('data-testid="engineering-bundle-drawer"');
    // 原「办理全程与岗位职责」面板已收进抽屉，正文不再整块平铺
    expect(html).not.toContain('aria-label="办理全程与岗位职责"');
    // 5 个页签维度完整保留
    for (const tab of ['路线草稿与保存记录', '工序类型编制', '工艺路线', '用料清单', '工程包资料']) {
      expect(html).toContain(tab);
    }
    for (const word of BANNED) expect(html).not.toContain(word);
  });

  it('顶部节点条：ENG-01 规格 → 路线/用料草稿（当前 2/4）→ 整包组包 → 审核发布，前后只读跳转', () => {
    const html = renderToStaticMarkup(<EngineeringBundleWorkspace />);
    expect(ENGINEERING_BUNDLE_NODE_STEPS.map((s) => s.state)).toEqual(['done', 'current', 'todo', 'todo']);
    expect(ENGINEERING_BUNDLE_NODE_STEPS[1].label).toBe('路线与用料草稿');
    expect(ENGINEERING_BUNDLE_NODE_STEPS.map((s) => s.label)).toEqual([
      '承接规格与参数', '路线与用料草稿', '整包组包', '审核发布',
    ]);
    expect(ENGINEERING_BUNDLE_STEPPER_GOAL).toBe('承接规格与参数 → 路线/用料草稿 → 整包组包 → 审核发布');
    expect(ENGINEERING_BUNDLE_STEPPER_HINT).toContain('ENG-02');
    expect(html).toContain('当前节点 2/4');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('href="#/page/product-specification"');
    expect(html).toContain('只读跳转，不可办理');
    // 审核发布仍为未开始节点，NodeStepper 仅给相邻有路由节点出只读链接
    expect(html).toContain('data-node-step="4"');
    expect(html).not.toContain('/page/engineering-parameters');
  });

  it('口径与来源抽屉：真实端点、5 环节全程、边界与时限齐全且无禁词', () => {
    const drawer = renderToStaticMarkup(<EngineeringBundleDrawer onClose={() => {}} />);
    expect(drawer).toContain('data-testid="engineering-bundle-drawer"');
    for (const title of ['数据来源（真实端点）', '办理全程与岗位职责（5 个环节）', '本页能办什么与边界', '时限与数据边界']) {
      expect(drawer).toContain(title);
    }
    expect(drawer).toContain('GET /api/tnet/page/engineering-route-source');
    expect(drawer).toContain('/api/tnet/engineering/bomRevision/get');
    expect(drawer).toContain('1,460');
    expect(drawer).toContain('16,493');
    expect(ENGINEERING_BUNDLE_ROUTE_STAGES.length).toBe(5);
    for (const [title, text] of ENGINEERING_BUNDLE_ROUTE_STAGES) {
      expect(drawer).toContain(title);
      expect(drawer).toContain(text);
    }
    expect(drawer).toContain('标准工时本库全空');
    expect(drawer).toContain('待业务提供');
    expect(drawer).toContain('草稿只存本机');
    expect(drawer).toContain('不设默认值');
    for (const word of BANNED) expect(drawer).not.toContain(word);
  });

  it('真实请求路径与草稿边界：只接真实路线来源，无写端点，初始草稿口径保留', () => {
    expect(SRC).toContain('useEngineeringRouteSource()');
    expect(SRC).toContain('applyRealRoute(x,routeSrc)');
    expect(HOOK).toContain("const API = '/api/tnet/page/engineering-route-source'");
    // 页面自身不发起写请求：草稿保存仍在本地模型
    expect(SRC).not.toContain('method:');
    expect(SRC).toContain("saveDraft(s,kind,revise)");
    expect(/export (async )?function saveDraft/.test(MODEL)).toBe(true);
    const init = initialDrafts() as { tab: string; steps: unknown[]; access: string };
    expect(init.tab).toBe('route');
    expect(init.access).toBe('allowed');
    expect(init.steps.length).toBeGreaterThan(0);
  });

  it('紧凑基线与窄屏修复：12px/1.45、抽屉、窄屏单元格高度还原、蓝系无绿色', () => {
    expect(CSS).toContain('.eb-compact{display:grid;gap:10px;font-size:12px;line-height:1.45;color:#14213d}');
    expect(CSS).toContain('.eb-drawer{position:fixed;top:0;right:0;bottom:0;');
    expect(CSS).toContain('@media(max-width:820px)');
    expect(CSS).toContain('.eb-compact table tbody td{height:auto!important}');
    expect(CSS).toContain('#27489c');
    expect(CSS).toContain('#e8eefb');
    expect(CSS).toContain('#cfdcf2');
    const appended = CSS.slice(CSS.indexOf('N09 · ENG-02'));
    expect(appended).not.toMatch(/green/i);
  });
});
