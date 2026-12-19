/**
 * ParameterProfilesWorkspace.dev.test.tsx —— P11 / N10 ENG-02 工序参数清单（node 环境 renderToStaticMarkup）
 *
 * 覆盖：
 *   ① 子链路去重：无 NodeStepper / 跨域节点；页头只读边界说明条；
 *   ② 三步定位条降级为一行只读分区说明；
 *   ③ 本岗任务重排：3 步主线 + 异常命中才显 + 其它折叠，21 项任务一项不少；
 *   ④ 演示进度标注；任务区顶部标注「演示进度」；
 *   ⑤ 数据说明业务化（去接口名/字段名/未接入）；
 *   ⑥ 真实请求路径与紧凑基线保持不变。
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import ParameterProfilesWorkspace, {
  PARAMETER_PROFILE_BOUNDARY,
  PARAMETER_PROFILE_STAGES,
  PARAMETER_MAIN_TASKS,
  PARAMETER_ANOMALY_TASKS,
  PARAMETER_OTHER_TASKS,
  ParameterStageStrip,
  ParameterSourceBoard,
  ParameterProfilesDrawer,
  parameterAnomalyHit,
} from './ParameterProfilesWorkspace';
import { EMPTY_PARAMETER_SOURCE, PARAMETER_SOURCE_API } from './useParameterSource';
import { initialProfileState, tasks } from './profileModel';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'ParameterProfilesWorkspace.tsx'), 'utf-8');
const HOOK = readFileSync(join(HERE, 'useParameterSource.ts'), 'utf-8');
const CSS = readFileSync(join(HERE, 'parameterProfiles.css'), 'utf-8');
const BANNED = ['临时', '测试', '示例', 'mock', 'Mock'];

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

describe('P11 · ENG-02 工序参数清单：子链路去重（R8/R11/R9）', () => {
  it('源码不再保留四节点定义、步进目标与 NodeStepper 引用', () => {
    expect(SRC).not.toContain('PARAMETER_PROFILE_NODE_STEPS');
    expect(SRC).not.toContain('PARAMETER_PROFILE_STEPPER_GOAL');
    expect(SRC).not.toContain('PARAMETER_PROFILE_STEPPER_HINT');
    expect(SRC).not.toContain('NodeStepper');
    expect(SRC).not.toContain('排程与现场填值');
  });

  it('首屏无子链路节点条、无跨域假节点，页头可读到本页边界', () => {
    const html = renderToStaticMarkup(<ParameterProfilesWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 2/4');
    expect(html).not.toContain('子链路');
    expect(html).toContain('data-testid="ppr-boundary"');
    expect(html).toContain(PARAMETER_PROFILE_BOUNDARY);
    expect(PARAMETER_PROFILE_BOUNDARY).toContain('本页只办工序参数清单');
    expect(PARAMETER_PROFILE_BOUNDARY).toContain('不补默认值');
    expect(PARAMETER_PROFILE_BOUNDARY).toContain('清单不自动更新旧路线');
    expect(html).toContain('产品工程 · 路线与物料清单子模块');
    expect(html).toContain('口径与来源</button>');
    expect(html).not.toContain('data-testid="parameter-profiles-drawer"');
    expect(html).not.toContain('办这件事的完整路线');
  });
});

describe('P11 · 「办理三步」降级为只读分区说明', () => {
  it('不再有圆点/箭头办理形态（无 ol/li/aria-current/ppr-stage-no）', () => {
    expect(PARAMETER_PROFILE_STAGES).toEqual(['参数集', '工艺清单', '现场填值']);
    for (const [i] of PARAMETER_PROFILE_STAGES.entries()) {
      const html = renderToStaticMarkup(<ParameterStageStrip active={i} />);
      expect(html).toContain('data-readonly="true"');
      expect(html).toContain('参数集 · 工艺清单 · 现场填值（本页编制参数清单，实际填值在作业现场）');
      expect(html).not.toContain('<ol');
      expect(html).not.toContain('<li');
      expect(html).not.toContain('aria-current');
      expect(html).not.toMatch(/class="ppr-stage-no"/);
      expect(html).not.toContain('只做定位，不办理');
    }
    expect(CSS).not.toMatch(/\.ppr-stage-no\b/);
  });

  it('主区不再出现「办理三步 / 当前停留」旧步骤条文案', () => {
    const html = renderToStaticMarkup(<ParameterProfilesWorkspace />);
    expect(html).not.toContain('办理三步');
    expect(html).not.toContain('当前停留');
    expect(html).toContain('参数集 · 工艺清单 · 现场填值（本页编制参数清单，实际填值在作业现场）');
  });
});

describe('P11 · 本岗任务重排：3 步主线 + 异常命中才显 + 其它折叠', () => {
  it('主线 3 步：编制新清单 → 修订草稿 → 发布已审查清单，默认选中第一项、后续标待前一步', () => {
    expect(PARAMETER_MAIN_TASKS).toEqual(['create', 'revise', 'publish']);
    const html = renderToStaticMarkup(<ParameterProfilesWorkspace />);
    expect(html).toContain('ppr-task-main');
    expect((html.match(/ppr-main-step/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect((html.match(/class="ppr-task[^"]*ppr-active/g) ?? []).length).toBe(1);
    expect(html).toMatch(/class="ppr-task[^"]*ppr-active[^"]*"[^>]*>[\s\S]*?编制一份新清单/);
    expect(html).toContain('待前一步');
    // 主线有明确序号
    for (const no of ['1', '2', '3']) expect(html).toContain(`ppr-step-no">${no}<`);
  });

  it('异常分组：仅命中状态才显；命中判断按各案例真实状态得出', () => {
    expect(PARAMETER_ANOMALY_TASKS).toEqual([
      'emptyDenied', 'duplicate', 'wrongScope', 'staleDraft', 'submitted', 'partial',
      'revoked', 'expired', 'unknown', 'baseChanged', 'definitionChanged', 'missing', 'wrongBinding',
    ]);
    const st = initialProfileState();
    expect(parameterAnomalyHit('duplicate', st.cases.duplicate)).toBe(true);
    expect(parameterAnomalyHit('wrongScope', st.cases.wrongScope)).toBe(true);
    expect(parameterAnomalyHit('staleDraft', st.cases.staleDraft)).toBe(true);
    expect(parameterAnomalyHit('submitted', st.cases.submitted)).toBe(true);
    expect(parameterAnomalyHit('partial', st.cases.partial)).toBe(true);
    expect(parameterAnomalyHit('revoked', st.cases.revoked)).toBe(true);
    expect(parameterAnomalyHit('expired', st.cases.expired)).toBe(true);
    expect(parameterAnomalyHit('unknown', st.cases.unknown)).toBe(true);
    expect(parameterAnomalyHit('emptyDenied', st.cases.emptyDenied)).toBe(true);
    expect(parameterAnomalyHit('baseChanged', st.cases.baseChanged)).toBe(true);
    expect(parameterAnomalyHit('definitionChanged', st.cases.definitionChanged)).toBe(true);
    expect(parameterAnomalyHit('missing', st.cases.missing)).toBe(true);
    expect(parameterAnomalyHit('wrongBinding', st.cases.wrongBinding)).toBe(true);
    // 未命中该状态的案例不显示
    expect(parameterAnomalyHit('duplicate', st.cases.create)).toBe(false);
    expect(parameterAnomalyHit('unknown', st.cases.create)).toBe(false);
    expect(parameterAnomalyHit('partial', st.cases.create)).toBe(false);
    const html = renderToStaticMarkup(<ParameterProfilesWorkspace />);
    expect(html).toContain('ppr-task-anomaly');
    expect(html).toContain('命中异常');
    expect(html).toContain('空清单受政策阻断');
    expect(html).toContain('原发布尝试结果未知');
  });

  it('其它办理场景收进折叠区，21 项任务全部保留不丢', () => {
    expect(PARAMETER_OTHER_TASKS).toEqual(['first', 'limited', 'empty', 'inheritMismatch', 'forbidden']);
    const html = renderToStaticMarkup(<ParameterProfilesWorkspace />);
    expect(html).toContain('ppr-task-other');
    expect(html).toContain('其它办理场景（5 项）');
    for (const title of ['发布经审查的初版', '发布已获限定降低批准的清单', '保存结构空草稿', '继承政策下保留降低原值', '禁止降低的显式清单']) {
      expect(html).toContain(title);
    }
    // 21 项任务（主线 3 + 异常 13 + 其它 5）全在，顺序按任务定义不丢
    expect(tasks).toHaveLength(21);
    expect(PARAMETER_MAIN_TASKS.length + PARAMETER_ANOMALY_TASKS.length + PARAMETER_OTHER_TASKS.length).toBe(tasks.length);
    expect((html.match(/<button class="ppr-task/g) ?? []).length).toBe(21);
    for (const t of tasks) expect(html).toContain(t.title);
  });

  it('任务区顶部有「演示进度」标注（E10）', () => {
    const html = renderToStaticMarkup(<ParameterProfilesWorkspace />);
    expect(html).toContain('演示进度：以下为办理场景演示，不代表真实业务当前状态');
    expect(html).not.toContain('系统自动判断真实进度');
    for (const word of BANNED) expect(html).not.toContain(word);
  });
});

describe('P11 · 数据说明去接口名/字段名/开发口径', () => {
  it('参数集来源卡业务化：来源已读、0/0/0 空态与 91/50/24 真数保留、无表名/端点/落库', () => {
    const html = renderToStaticMarkup(<ParameterSourceBoard source={READY} />);
    expect(html).toContain('data-testid="parameter-source-board"');
    expect(html).toContain('参数集（定义库）');
    expect(html).toContain('来源已读');
    expect(html).not.toContain('真实来源已读');
    expect(html).toContain('0 行');
    expect(html).toContain('91 条');
    expect(html).toContain('50 条');
    expect(html).toContain('XD-01-0436#0104A · 24 道工序');
    expect(html).toContain('去哪建');
    expect(html).toContain('工序类型记录（前 8 条）：工序1、工序2');
    expect(html).not.toContain('engineering_parameter_definition');
    expect(html).not.toContain('engineering-route-source');
    expect(html).not.toContain('operationTypes');
    expect(html).not.toContain('profileRevisions');
    expect(html).not.toContain('端点');
    expect(html).not.toContain('落库');
    // 加载态不展示定义行
    const loading = renderToStaticMarkup(<ParameterSourceBoard source={EMPTY_PARAMETER_SOURCE} />);
    expect(loading).toContain('正在读取来源记录…');
    expect(loading).not.toContain('去哪建');
    // 错误态如实报错
    const err = renderToStaticMarkup(<ParameterSourceBoard source={{ ...EMPTY_PARAMETER_SOURCE, state: 'error', error: 'HTTP 500' }} />);
    expect(err).toContain('来源读取失败：HTTP 500');
    for (const word of BANNED) expect(html).not.toContain(word);
  });

  it('主区正文无「主体（未接入）」、ENG 编码与开发口径字面量', () => {
    const html = renderToStaticMarkup(<ParameterProfilesWorkspace />);
    expect(html).not.toContain('未接入');
    expect(html).not.toContain('主体（未接入）');
    expect(html).toContain('本主体');
    expect(html).not.toContain('ENG-02');
    expect(html).not.toContain('真实来源已读');
    expect(html).not.toContain('真实来源只读');
  });

  it('口径与来源抽屉：默认业务话，接口明细/表名收进折叠「数据出处（技术核对）」', () => {
    const drawer = renderToStaticMarkup(<ParameterProfilesDrawer onClose={() => {}} />);
    expect(drawer).toContain('data-testid="parameter-profiles-drawer"');
    expect(drawer).toContain('数据来源');
    expect(drawer).toContain('路线来源（工序类型 91 条 / 路线样本 50 条 / 当前路线 XD-01-0436#0104A 24 道工序 / 参数定义 0 / 清单修订 0 / 参数值 0）');
    expect(drawer).toContain('办这件事的完整路线（6 步）');
    expect(drawer).toContain('本页能办什么与边界');
    expect(drawer).toContain('时限与数据边界');
    expect(drawer).toContain('<summary>数据出处（技术核对）</summary>');
    expect(drawer).toContain('GET /api/tnet/page/engineering-route-source');
    expect(drawer).toContain('engineering_parameter_definition');
    expect((drawer.match(/<li><strong>/g) || []).length).toBe(6);
    expect(drawer).toContain('选准用途与原版');
    expect(drawer).toContain('后续工程另行采用');
    expect(drawer).toContain('降低默认必填');
    expect(drawer).toContain('不设默认值');
    expect(drawer).toContain('1,460');
    // 折叠摘要前的正文不带接口名
    const beforeTech = drawer.split('<summary>数据出处（技术核对）</summary>')[0];
    expect(beforeTech).not.toContain('engineering-route-source');
    expect(beforeTech).not.toContain('operationTypes');
    expect(beforeTech).not.toContain('engineering_parameter_definition');
    for (const word of BANNED) expect(drawer).not.toContain(word);
  });
});

describe('P11 · 真实请求路径与紧凑基线（保持不变）', () => {
  it('目录接真实来源端点、无写端点、12px/1.45、抽屉、窄屏高度还原、蓝系无绿色', () => {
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
