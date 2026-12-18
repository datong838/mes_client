/**
 * EngineeringChangeWorkspace.dev.test.tsx —— N11 ENG-03 工程变更与适用范围（node 环境 renderToStaticMarkup，无 DOM）
 *
 * 覆盖：
 *   ① 默认渲染：紧凑根类、标题、节点条、真实口径摘要、口径按钮、抽屉默认隐藏、无禁词；
 *   ② 顶部节点条：变更申请（当前 1/4）→ 影响范围 → 替代范围 → 审批发布，前后节点不办理；
 *   ③ 口径与来源抽屉：真实端点与真表、6 步完整路线、三个动作边界、时限齐全且无禁词；
 *   ④ 真实请求路径：页面经 useEngineeringChangeSummary 读 /api/tnet/page/engineering-change-summary，无写端点；
 *   ⑤ 紧凑基线：12px/1.45、抽屉、窄屏单元格高度还原、蓝系无绿色。
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import EngineeringChangeWorkspace, {
  ENGINEERING_CHANGE_NODE_STEPS,
  ENGINEERING_CHANGE_STEPPER_GOAL,
  ENGINEERING_CHANGE_STEPPER_HINT,
  EngineeringChangeDrawer,
} from './EngineeringChangeWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'EngineeringChangeWorkspace.tsx'), 'utf-8');
const HOOK = readFileSync(join(HERE, 'useEngineeringChangeSummary.ts'), 'utf-8');
const CSS = readFileSync(join(HERE, 'engineeringChange.css'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

describe('N11 · ENG-03 工程变更与适用范围', () => {
  it('默认渲染：紧凑根类、标题、节点条、真实口径摘要、口径按钮，抽屉默认隐藏且无禁词', () => {
    const html = renderToStaticMarkup(<EngineeringChangeWorkspace />);
    expect(html).toContain('change-workspace engineering-change-workspace change-compact');
    expect(html).toContain('工程变更、替代与适用范围');
    expect(html).toContain('产品与工程 · 工程变更');
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('现有数据工程变更口径');
    expect(html).toContain('口径与来源</button>');
    expect(html).not.toContain('data-testid="engineering-change-drawer"');
    // 原页面维度保留：动作列表、影响预览/应用/规则内容、任务矩阵或上下文
    expect(html).toContain('变更任务');
    for (const word of BANNED) expect(html).not.toContain(word);
  });

  it('顶部节点条：变更申请（当前 1/4）→ 影响范围 → 替代范围 → 审批发布，前后节点不办理', () => {
    const html = renderToStaticMarkup(<EngineeringChangeWorkspace />);
    expect(ENGINEERING_CHANGE_NODE_STEPS.map((s) => s.state)).toEqual(['current', 'todo', 'todo', 'todo']);
    expect(ENGINEERING_CHANGE_NODE_STEPS.map((s) => s.label)).toEqual(['变更申请', '影响范围', '替代范围', '审批发布']);
    expect(ENGINEERING_CHANGE_STEPPER_GOAL).toBe('变更申请 → 影响范围 → 替代范围 → 审批发布');
    expect(ENGINEERING_CHANGE_STEPPER_HINT).toContain('ENG-03');
    expect(ENGINEERING_CHANGE_STEPPER_HINT).toContain('10,473');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('data-node-step="4"');
    // 本页节点都没有可跳去向，不出现「其余节点为只读跳转」说明
    expect(html).not.toContain('其余节点为只读跳转');
  });

  it('口径与来源抽屉：真实端点与真表、6 步路线、三个动作边界、时限齐全且无禁词', () => {
    const drawer = renderToStaticMarkup(<EngineeringChangeDrawer onClose={() => {}} />);
    expect(drawer).toContain('data-testid="engineering-change-drawer"');
    for (const title of ['数据来源（真实端点与真表）', '办理前完整路线（6 步）', '三个动作的边界', '时限与数据边界']) {
      expect(drawer).toContain(title);
    }
    expect(drawer).toContain('GET /api/tnet/page/engineering-change-summary');
    expect(drawer).toContain('engineering_change_plan 0');
    expect((drawer.match(/<li><strong>/g) || []).length).toBe(6);
    expect(drawer).toContain('先界定范围');
    expect(drawer).toContain('实际采用再准入');
    expect(drawer).toContain('影响预览');
    expect(drawer).toContain('独立批准与应用');
    expect(drawer).toContain('独立等价规则');
    expect(drawer).toContain('不设默认值');
    for (const word of BANNED) expect(drawer).not.toContain(word);
  });

  it('真实请求路径：页面经 useEngineeringChangeSummary 读汇总端点，无写请求', () => {
    expect(SRC).toContain('useEngineeringChangeSummary()');
    expect(SRC).toContain('describeEngineeringChange(real)');
    expect(SRC).toContain('<EcRealSummary/>');
    expect(HOOK).toContain("fetch('/api/tnet/page/engineering-change-summary'");
    expect(SRC).not.toContain('method:');
    // 后端无变更写端点：页面不出现 fetch / api/tnet 的其他调用
    expect(SRC).not.toContain('fetch(');
  });

  it('紧凑基线与窄屏修复：12px/1.45、抽屉、窄屏单元格高度还原、蓝系无绿色', () => {
    expect(CSS).toContain('.change-compact{padding:0 18px 24px;max-width:none;font-size:12px;line-height:1.45;color:#14213d}');
    expect(CSS).toContain('.change-drawer{position:fixed;top:0;right:0;bottom:0;');
    expect(CSS).toContain('@media(max-width:820px)');
    expect(CSS).toContain('.change-compact table tbody td{height:auto!important}');
    expect(CSS).toContain('#27489c');
    expect(CSS).toContain('#e8eefb');
    expect(CSS).toContain('#cfdcf2');
    const appended = CSS.slice(CSS.indexOf('N11 · ENG-03'));
    expect(appended).not.toMatch(/green/i);
  });
});
