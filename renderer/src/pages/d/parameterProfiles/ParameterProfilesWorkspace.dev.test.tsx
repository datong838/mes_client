/**
 * ParameterProfilesWorkspace.dev.test.tsx —— N10 ENG-02 工序参数清单（node 环境 renderToStaticMarkup，无 DOM）
 *
 * 覆盖：
 *   ① 默认渲染：紧凑根类、标题、节点条、三步定位条、参数集真实来源卡、口径按钮、抽屉默认隐藏、无禁词；
 *   ② 顶部节点条：路线与用料编制 → 工序参数清单（当前 2/4）→ 整包组包与独立审核 → 排程与现场填值，前后只读跳转；
 *   ③ 参数集（定义库）来源卡：真实计数 0/0/0、工序类型 91、路线样本 50、当前路线 24 道工序与参数定义 0 行空态；
 *   ④ 口径与来源抽屉：真实端点、6 步路线、本页边界与时限齐全且无禁词；
 *   ⑤ 真实请求路径与紧凑基线：目录内接 /api/tnet/page/engineering-route-source，页面无写端点，蓝系无绿色。
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import ParameterProfilesWorkspace, {
  PARAMETER_PROFILE_NODE_STEPS,
  PARAMETER_PROFILE_STEPPER_GOAL,
  PARAMETER_PROFILE_STEPPER_HINT,
  PARAMETER_PROFILE_STAGES,
  ParameterStageStrip,
  ParameterSourceBoard,
  ParameterProfilesDrawer,
} from './ParameterProfilesWorkspace';
import { EMPTY_PARAMETER_SOURCE, PARAMETER_SOURCE_API } from './useParameterSource';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'ParameterProfilesWorkspace.tsx'), 'utf-8');
const HOOK = readFileSync(join(HERE, 'useParameterSource.ts'), 'utf-8');
const CSS = readFileSync(join(HERE, 'parameterProfiles.css'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

const READY = {
  state: 'ready' as const,
  operationTypes: Array.from({ length: 91 }, (_, i) => ({ id: 'OT-' + i, code: 'OP-' + i, name: '工序' + (i + 1) })),
  routes: Array.from({ length: 50 }, (_, i) => ({ code: 'XD-01-0436#' + i, stepCount: 24 })),
  route: {
    code: 'XD-01-0436#0104A',
    steps: Array.from({ length: 24 }, (_, i) => ({ stepNo: i + 1, operationCode: 'OP-' + i, operationName: '工序' + (i + 1) })),
  },
  params: { definitions: 0, profileRevisions: 0, values: 0 },
  note: '标准工时本库全空；参数定义与参数清单实体 0 行。',
};

describe('N10 · ENG-02 工序参数清单', () => {
  it('默认渲染：紧凑根类、标题、节点条、三步条、真实来源卡、口径按钮，抽屉默认隐藏且无禁词', () => {
    const html = renderToStaticMarkup(<ParameterProfilesWorkspace />);
    expect(html).toContain('ppr-workspace ppr-compact');
    expect(html).toContain('工序参数清单');
    expect(html).toContain('产品工程 · 路线与物料清单子模块');
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('ppr-stage-strip');
    expect(html).toContain('当前停留：工艺清单');
    expect(html).toContain('data-testid="parameter-source-board"');
    expect(html).toContain('口径与来源</button>');
    expect(html).not.toContain('data-testid="parameter-profiles-drawer"');
    // 原六步路线整块已收进抽屉，不再平铺在主区
    expect(html).not.toContain('办这件事的完整路线');
    for (const word of BANNED) expect(html).not.toContain(word);
  });

  it('顶部节点条：路线与用料编制 → 工序参数清单（当前 2/4）→ 整包组包与独立审核 → 排程与现场填值，前后只读跳转', () => {
    const html = renderToStaticMarkup(<ParameterProfilesWorkspace />);
    expect(PARAMETER_PROFILE_NODE_STEPS.map((s) => s.state)).toEqual(['done', 'current', 'todo', 'todo']);
    expect(PARAMETER_PROFILE_NODE_STEPS.map((s) => s.label)).toEqual([
      '编路线与用料', '维护工序参数', '整包组包与独立审核', '排程与现场填值',
    ]);
    expect(PARAMETER_PROFILE_STEPPER_GOAL).toBe('编路线与用料 → 维护工序参数 → 整包组包与独立审核 → 排程与现场填值');
    expect(PARAMETER_PROFILE_STEPPER_HINT).toContain('ENG-02');
    expect(html).toContain('当前节点 2/4');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('href="#/page/engineering-bundle"');
    expect(html).toContain('只读跳转，不可办理');
    expect(html).toContain('data-node-step="4"');
  });

  it('三步定位条：参数集 → 工艺清单 → 现场填值，active 对应高亮且只定位不办理', () => {
    expect(PARAMETER_PROFILE_STAGES).toEqual(['参数集', '工艺清单', '现场填值']);
    for (const [i, label] of PARAMETER_PROFILE_STAGES.entries()) {
      const html = renderToStaticMarkup(<ParameterStageStrip active={i} />);
      expect(html).toContain(`当前停留：${label}`);
      expect((html.match(/aria-current="step"/g) || []).length).toBe(1);
      expect(html).toContain('只做定位，不办理');
    }
    expect(renderToStaticMarkup(<ParameterStageStrip active={9} />)).toContain('当前停留：现场填值');
  });

  it('参数集（定义库）来源卡：真实计数 0/0/0、91 工序类型、50 路线样本、24 道工序与空态去向', () => {
    const html = renderToStaticMarkup(<ParameterSourceBoard source={READY} />);
    expect(html).toContain('data-testid="parameter-source-board"');
    expect(html).toContain('参数集（定义库）');
    expect(html).toContain('真实来源已读');
    expect(html).toContain('0 行');
    expect(html).toContain('91 条');
    expect(html).toContain('50 条');
    expect(html).toContain('XD-01-0436#0104A · 24 道工序');
    expect(html).toContain('engineering_parameter_definition');
    expect(html).toContain('去哪建');
    expect(html).toContain('工序类型真实读数（前 8 条）：工序1、工序2');
    // 加载态不展示定义行
    const loading = renderToStaticMarkup(<ParameterSourceBoard source={EMPTY_PARAMETER_SOURCE} />);
    expect(loading).toContain('正在读取真实来源…');
    expect(loading).not.toContain('去哪建');
    // 错误态如实报错
    const err = renderToStaticMarkup(<ParameterSourceBoard source={{ ...EMPTY_PARAMETER_SOURCE, state: 'error', error: 'HTTP 500' }} />);
    expect(err).toContain('来源读取失败：HTTP 500');
    for (const word of BANNED) expect(html).not.toContain(word);
  });

  it('口径与来源抽屉：真实端点、6 步路线、边界与时限齐全且无禁词', () => {
    const drawer = renderToStaticMarkup(<ParameterProfilesDrawer onClose={() => {}} />);
    expect(drawer).toContain('data-testid="parameter-profiles-drawer"');
    for (const title of ['数据来源（真实端点与真表）', '办这件事的完整路线（6 步）', '本页能办什么与边界', '时限与数据边界']) {
      expect(drawer).toContain(title);
    }
    expect(drawer).toContain('GET /api/tnet/page/engineering-route-source');
    expect((drawer.match(/<li><strong>/g) || []).length).toBe(6);
    expect(drawer).toContain('选准用途与原版');
    expect(drawer).toContain('后续工程另行采用');
    expect(drawer).toContain('降低默认必填');
    expect(drawer).toContain('不设默认值');
    expect(drawer).toContain('1,460');
    for (const word of BANNED) expect(drawer).not.toContain(word);
  });

  it('真实请求路径与紧凑基线：目录接真实来源端点、无写端点、12px/1.45、抽屉、窄屏高度还原、蓝系无绿色', () => {
    expect(PARAMETER_SOURCE_API).toBe('/api/tnet/page/engineering-route-source');
    expect(HOOK).toContain("const API = '/api/tnet/page/engineering-route-source'");
    expect(SRC).toContain('useParameterSource()');
    expect(SRC).toContain('source={paramSource}');
    expect(SRC).not.toContain('method:');
    expect(CSS).toContain('.ppr-compact{display:grid;gap:10px;font-size:12px;line-height:1.45;color:#14213d}');
    expect(CSS).toContain('.ppr-drawer{position:fixed;top:0;right:0;bottom:0;');
    expect(CSS).toContain('@media(max-width:820px)');
    expect(CSS).toContain('.ppr-compact table tbody td{height:auto!important}');
    expect(CSS).toContain('#27489c');
    expect(CSS).toContain('#e8eefb');
    expect(CSS).toContain('#cfdcf2');
    const appended = CSS.slice(CSS.indexOf('N10 · ENG-02'));
    expect(appended).not.toMatch(/green/i);
  });
});
