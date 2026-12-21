/**
 * EngineeringChangeWorkspace.dev.test.tsx —— P12 / N11 ENG-03 工程变更与适用范围（node 环境 renderToStaticMarkup）
 *
 * 覆盖：
 *   ① R35 甲档：4 段办理顺序改可点页签（.compact-tabs + role=tab + aria-label=本页办理步骤），无子链路 NodeStepper；
 *   ② 页头只读边界说明条；
 *   ③ 开发口径清除：业务正文零 UUID / 技术码 / ATTEMPT-A / KEY-A / 换key 等，技术标识进 DesignTool；
 *   ④ AI 入口为按钮式「先让 AI 核这次影响范围」，注明不替你预览和提交；
 *   ⑤ 演示数据标签分隔真值与演示；真值摘要与请求路径保留；
 *   ⑥ 口径与来源抽屉、紧凑基线保持不变。
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import EngineeringChangeWorkspace, {
  EC_TABS,
  ENGINEERING_CHANGE_BOUNDARY,
  EngineeringChangeDrawer,
} from './EngineeringChangeWorkspace';
import { describeEngineeringChange } from './useEngineeringChangeSummary';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'EngineeringChangeWorkspace.tsx'), 'utf-8');
const HOOK = readFileSync(join(HERE, 'useEngineeringChangeSummary.ts'), 'utf-8');
const CSS = readFileSync(join(HERE, 'engineeringChange.css'), 'utf-8');
// P12：方案 §2.4 要求演示数据标签含「演示」字样（E10），故禁词表不再含「演示」，仅保留其余占位禁词。
const BANNED = ['临时', '测试', '示例', 'mock', 'Mock'];

describe('P12 · ENG-03 工程变更：R35 甲档页签与子链路去重', () => {
  it('源码不再保留 4 节点子链路常量与 NodeStepper 引用', () => {
    expect(SRC).not.toContain('ENGINEERING_CHANGE_NODE_STEPS');
    expect(SRC).not.toContain('ENGINEERING_CHANGE_STEPPER_GOAL');
    expect(SRC).not.toContain('ENGINEERING_CHANGE_STEPPER_HINT');
    expect(SRC).not.toContain('NodeStepper');
    expect(SRC).not.toContain('ENG-03');
  });

  it('首屏无子链路节点条，改为 4 段可点页签（aria-label=本页办理步骤）', () => {
    const html = renderToStaticMarkup(<EngineeringChangeWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 1/4');
    expect(html).not.toContain('子链路');
    expect(html).toMatch(/role="tablist"[^>]*aria-label="本页办理步骤"/);
    const tabs = html.match(/<button[^>]*role="tab"/g) ?? [];
    expect(tabs).toHaveLength(4);
    expect(html).toContain('① 变更申请');
    expect(html).toContain('② 影响范围');
    expect(html).toContain('③ 替代范围');
    expect(html).toContain('④ 审批发布');
    expect(EC_TABS.map((t) => t.action)).toEqual(['preview', 'preview', 'equivalence', 'apply']);
    for (const t of EC_TABS) {
      expect(t.note.length).toBeGreaterThan(2);
      expect(t.note).not.toMatch(/ENG-0|Scope|Plan|CAS|新库|老库|真口径/);
    }
    const active = html.match(/aria-selected="true"[^>]*>[\s\S]*?<strong>([^<]+)<\/strong>/);
    expect(active?.[1]).toBe('① 变更申请');
  });

  it('页头只读边界说明条：只读预览、不改在制实物、变更记录 0 条', () => {
    const html = renderToStaticMarkup(<EngineeringChangeWorkspace />);
    expect(html).toContain('data-testid="ec-boundary"');
    expect(html).toContain(ENGINEERING_CHANGE_BOUNDARY);
    expect(ENGINEERING_CHANGE_BOUNDARY).toContain('只读预览变更影响与替代范围');
    expect(ENGINEERING_CHANGE_BOUNDARY).toContain('不直接改在制实物');
    expect(ENGINEERING_CHANGE_BOUNDARY).toContain('0 条');
    expect(html).toContain('变更计划');
  });

  it('页签选择逻辑不改 reducer：点击切换对应 action 并滚动到真实内容区', () => {
    expect(SRC).toContain('selectStep');
    expect(SRC).toContain("dispatch({type:'FIELD',key:'action',value:tab.action})");
    expect(SRC).toContain('scrollIntoView');
    expect(SRC).toContain("data-testid=\"ec-boundary\"");
  });
});

describe('P12 · 开发口径清除（本页重点）', () => {
  it('业务正文零 UUID / AV458 技术码 / ENG03 尝试与 key / 换key / NULL 直显', () => {
    const html = renderToStaticMarkup(<EngineeringChangeWorkspace />);
    expect(html).not.toMatch(/UNIT515-/);
    expect(html).not.toMatch(/AV458-/);
    expect(html).not.toContain('ENG03-2026');
    expect(html).not.toContain('ATTEMPT-A');
    expect(html).not.toContain('KEY-A');
    expect(html).not.toContain('换key');
    expect(html).not.toContain('原key');
    expect(html).not.toContain('>NULL<');
    expect(html).not.toContain('NULL / 原本没有');
    expect(html).not.toContain('本地原事实');
    expect(html).not.toContain('ENG01/ENG02');
  });

  it('技术标识移入 DesignTool 设计核查区，保留溯源', () => {
    expect(SRC).toContain('DesignTool title="工程变更动作身份核对"');
    expect(SRC).toContain('identity?.unit');
    expect(SRC).toContain('identity?.av');
    expect(SRC).toContain('本次办理动作');
    expect(SRC).not.toContain('本例不提供换key重发');
    expect(SRC).toContain('原结果仍待核时不会重复提交，也不把未知当成已完成或 0');
  });

  it('结果/范围/来源面板开发口径业务化', () => {
    const html = renderToStaticMarkup(<EngineeringChangeWorkspace />);
    expect(html).not.toContain('publicationBinding');
    expect(SRC).not.toContain('tenant');
    expect(SRC).not.toContain('137模型常量');
    expect(SRC).not.toContain('161服务许可');
    expect(SRC).not.toContain('本页未接真实数据库');
    expect(SRC).toContain('这是本页办理结果摘要');
    expect(SRC).toContain('三个办理动作与未覆盖边界');
  });

  it('表单可见选项去掉英文状态码与开发枚举（保留原 value）', () => {
    expect(SRC).not.toContain('制造替代 / manufacturing_substitution');
    expect(SRC).not.toContain('双向 / two_way');
    expect(SRC).not.toContain('单向 / one_way');
    expect(SRC).not.toContain('明确请求NULL终点');
    expect(SRC).not.toContain('原Plan CAS');
    expect(SRC).toContain('<option value="manufacturing_substitution">制造替代</option>');
    expect(SRC).toContain('<option value="two_way">双向</option>');
  });
});

describe('P12 · AI 入口从折叠说明改成核对按钮', () => {
  it('details 前置「先让 AI 核这次影响范围」按钮，并注明不替办', () => {
    const html = renderToStaticMarkup(<EngineeringChangeWorkspace />);
    expect(html).toContain('先让 AI 核这次影响范围');
    expect(html).toContain('AI 只核来源与差异、不替你预览和提交');
    expect(html).toContain('AI 辅助核对 · 变更影响');
    expect(SRC).toContain('<AiWorkspaceReview ws="change" group="engineering" role="产品工程师"/>');
    expect(SRC).toContain('onClick={open}');
    expect(SRC).toContain("d.open=true");
  });
});

describe('P12 · 演示态标注与真值保留', () => {
  it('演示数据标签分隔真值与演示，说明非真实变更记录', () => {
    const html = renderToStaticMarkup(<EngineeringChangeWorkspace />);
    expect(html).toContain('data-testid="change-demo-note"');
    expect(html).toContain('以下为办理场景演示数据（合成），非真实变更记录；上方「现有数据」为真实读数');
    expect(html).toContain('业务工作区 · 固定案例');
    expect(html).not.toContain('系统自动判断真实进度');
  });

  it('现有数据摘要业务化并保留真数（含规格版本 329,493）', () => {
    const loading = describeEngineeringChange({
      loading: true, error: '', changePlans: 0, changeTargets: 0, bundleConversions: 0, orderChanges: 0,
      specs: 0, specRevisions: 0, approvalInstances: 0, approvalBusiness: 0, routeRevisions: 0, routeSteps: 0,
    });
    expect(loading).toContain('正在核对现有工程变更记录');
    expect(loading).not.toContain('库里');
    const out = describeEngineeringChange({
      loading: false, error: '', changePlans: 0, changeTargets: 0, bundleConversions: 0, orderChanges: 0,
      specs: 10473, specRevisions: 329493, approvalInstances: 4, approvalBusiness: 2, routeRevisions: 1460, routeSteps: 16493,
    });
    expect(out).toContain('工程变更计划 0 条');
    expect(out).toContain('产品规格 10,473 条');
    expect(out).toContain('规格版本 329,493 个');
    expect(out).toContain('工艺路线版本 1,460 个');
    expect(out).toContain('工序 16,493 条');
    const html = renderToStaticMarkup(<EngineeringChangeWorkspace />);
    expect(html).toContain('data-testid="ec-boundary"');
    for (const word of BANNED) expect(html).not.toContain(word);
  });

  it('默认渲染保留紧凑根类、标题、现有数据区、口径按钮与变更任务区', () => {
    const html = renderToStaticMarkup(<EngineeringChangeWorkspace />);
    expect(html).toContain('change-workspace engineering-change-workspace change-compact');
    expect(html).toContain('工程变更、替代与适用范围');
    expect(html).toContain('产品与工程 · 工程变更');
    expect(html).toContain('现有数据工程变更记录');
    expect(html).toContain('口径与来源</button>');
    expect(html).not.toContain('data-testid="engineering-change-drawer"');
    expect(html).toContain('变更任务');
    for (const word of BANNED) expect(html).not.toContain(word);
  });
});

describe('P12 · 口径与来源抽屉、真实请求与紧凑基线（保留）', () => {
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

  it('第二十五轮：页名在页签之前、页头带上下游入口、现有数据摘要不再重复两句', () => {
    const html = renderToStaticMarkup(<EngineeringChangeWorkspace />);
    const hi = html.indexOf('change-page-heading');
    const ti = html.indexOf('ec-step-tabs');
    expect(hi).toBeGreaterThan(0);
    expect(ti).toBeGreaterThan(hi);
    expect(html).toContain('href="#/page/engineering-bundle"');
    expect(html).toContain('href="#/page/production-sources"');
    expect(html).toContain('← 上一环节：工艺路线与用料');
    expect(html).toContain('下一环节：需求齐套与生产来源 →');
    expect((html.match(/当前变更计划与变更目标均为 0 条/g) || []).length).toBe(0);
    expect(html).toContain('当前没有可展示的变更条目，不补造变更记录。');
  });
});
