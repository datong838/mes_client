import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import QualityScopeWorkspace, {
  QS_NODE_STEPS, QS_STEPPER_GOAL, QS_STEPPER_HINT, QS_BOUNDARY, QS_STEP_TABS,
} from './QualityScopeWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'QualityScopeWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useQualityScope.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'QualityScopeReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// P37 · 免检与件质量（#/page/quality-scope）
// R35 判甲档：4 节点死子链路改可点 4 段步骤条（序号+名称+括注，1/3 切页签、2/4 切资料说明段）；
// 域号 QLT-03 / 新库 / 真口径 / 字段名业务化；页内页签与真实空态保留。
describe('P37 R35 甲档 4 段可点步骤条（免检页）', () => {
  it('步骤常量四段：序号+名称+括注；原节点常量保留供测试', () => {
    expect(QS_STEP_TABS.map(t => `${t.no}. ${t.label}`)).toEqual(['1. 免检范围', '2. 免检依据', '3. 件质量', '4. 观察与尝试']);
    expect(QS_STEP_TABS.map(t => t.note).join('|')).toContain('检查项依据版本与使用');
    expect(QS_NODE_STEPS.map(s => s.label)).toEqual(['免检范围', '免检依据', '件质量', '观察与尝试']);
    expect(QS_STEPPER_GOAL).toBe('免检范围 → 免检依据 → 件质量 → 观察与尝试');
    expect(QS_STEPPER_HINT).toContain('187');
  });

  it('首屏不再渲染死节点条，渲染 role=tablist 4 段可点步骤条（默认 1 段选中）', () => {
    const html = renderToStaticMarkup(<QualityScopeWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 1/4');
    expect(html).toContain('aria-label="本页办理步骤"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('compact-tabs qs-step-tabs');
    expect((html.match(/role="tab"/g) || []).length).toBe(4);
    expect((html.match(/aria-selected="true"/g) || []).length).toBe(1);
    expect(html).toContain('1. 免检范围');
    expect(html).toContain('2. 免检依据');
    expect(html).toContain('3. 件质量');
    expect(html).toContain('4. 观察与尝试');
    // 2/4 段资料说明段默认不在（step=basis 才渲染），1 段默认展示免检范围
    expect(html).toContain('data-testid="qs-boundary"');
    expect(QS_BOUNDARY).toContain('办理到检验工作区');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    expect(ENTRY_SRC).not.toContain('import NodeStepper,');
    expect(ENTRY_SRC).toContain('QS_STEP_TEXT');
    expect(ENTRY_SRC).toContain('qs-step-note');
  });

  it('可见正文无域编号 QLT-03 / 新库 / 真口径 / 字段名（只留设计核查区）', () => {
    const html = renderToStaticMarkup(<QualityScopeWorkspace />).replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['QLT-03', '新库', '真口径', '/ _use', '免检基础版本', '是是真的']) {
      expect(txt).not.toContain(w);
    }
    expect(ENTRY_SRC).toContain('DesignTool');
    expect(ENTRY_SRC).toContain('质量与处置 · 免检与件质量');
    expect(ENTRY_SRC).not.toContain('质量工作台 / 范围与质量记录');
  });

  it('页内页签、填写免检范围、检验工作区跳转与真实空态保留', () => {
    expect(ENTRY_SRC).toContain('ScopeDraft');
    expect(ENTRY_SRC).toContain('免检范围');
    expect(ENTRY_SRC).toContain('进入检验工作区');
    expect(ENTRY_SRC).toContain('href="#inspection"');
    const html = renderToStaticMarkup(<QualityScopeWorkspace />);
    expect(html).toContain('免检与件质量');
    expect(html).toContain('免检范围');
    expect(html).toContain('件质量记录');
    expect(html).toContain('可核对资料');
  });

  it('免检与件质量记录核对区（原真数据面板删「真数据」自述）', () => {
    const html = renderToStaticMarkup(<QualityScopeWorkspace />);
    expect(html).toContain('data-testid="quality-scope-review"');
    expect(html).toContain('免检与件质量记录（真实底数）');
    expect(html).toContain('正在核对免检与件质量记录');
  });
});

describe('N36 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在免检目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/quality-scope-reality');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('quality-scope-reality');
  });

  it('核对面板只读：无写端点、不登记免检/件质量', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/exemption\/create|scope\/create|quality-scope\/create/);
    expect(PANEL_SRC).not.toContain('POST');
  });

  it('新增文件无 DRILL 样张、无禁词', () => {
    expect(HOOK_SRC).not.toContain('DRILL-');
    expect(PANEL_SRC).not.toContain('DRILL-');
    for (const w of BANNED) {
      expect(HOOK_SRC).not.toContain(w);
      expect(PANEL_SRC).not.toContain(w);
    }
  });
});
