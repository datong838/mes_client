import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import InspectionStandardsRoot, { QLT_NODE_STEPS, QLT_STEPPER_GOAL, QLT_STEPPER_HINT, QLT_BOUNDARY } from './InspectionStandardsRoot';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'InspectionStandardsRoot.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useQualityStandard.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'QualityStandardReview.tsx'), 'utf-8');
const WS_SRC = readFileSync(join(HERE, 'InspectionStandardsWorkspace.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N33 · QLT-01 标准与检验准备（#/page/inspection-standards）
describe('N33 顶部节点条（质量四节点，当前=检验项类型）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(QLT_NODE_STEPS.map(s => s.label)).toEqual(['检验项类型', '标准编制', '检验准备', '待检任务']);
    expect(QLT_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(QLT_STEPPER_GOAL).toBe('检验项类型 → 标准编制 → 检验准备 → 待检任务');
    expect(QLT_STEPPER_HINT).toContain('7 个');
  });

  it('R35 甲档：首屏不再渲染死节点条，渲染 4 段可点步骤条 + 边界句；常量保留', () => {
    const html = renderToStaticMarkup(<InspectionStandardsRoot />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 1/4');
    expect(html).toContain('data-testid="qlt-boundary"');
    expect(QLT_BOUNDARY).toContain('检验准备');
    expect(QLT_BOUNDARY).toContain('检验工作区');
    expect(html).toContain('aria-label="本页办理步骤"');
    expect(html).toContain('compact-tabs qs-step-tabs');
    for (const t of ['1. 检验项类型', '2. 标准编制', '3. 检验准备', '4. 待检任务']) expect(html).toContain(t);
    expect((html.match(/role="tab"/g) || []).length).toBeGreaterThanOrEqual(4);
    expect((html.match(/aria-selected="true"/g) || []).length).toBeGreaterThanOrEqual(1);
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    // 域编号/自述词不出现
    const txt = html.replace(/<(?:class|data-testid|aria-label)="[^"]*"/g, '');
    for (const w of ['QLT-01', '新库', '真口径', 'SPEC-v5', 'ROUTE-v2', '受权子任务']) expect(txt).not.toContain(w);
    expect(WS_SRC).toContain('质量与处置 · 标准与检验准备');
  });
});

describe('N33 检验项类型与标准真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<InspectionStandardsRoot />);
    expect(html).toContain('data-testid="quality-standard-review"');
    expect(html).toContain('检验项类型与标准记录（真实底数）');
    expect(html).toContain('正在核对质量标准与检验项类型记录');
  });

  it('保留原真口径与办理能力（useInspectionStandardSummary + 多来源分支）', () => {
    expect(ENTRY_SRC).toContain('useInspectionStandardSummary');
    expect(ENTRY_SRC).toContain('InspectionStandardsWorkspace');
    const html = renderToStaticMarkup(<InspectionStandardsRoot />);
    // R20：第二排「质量标准与批次任务」按钮与 4 段步骤条重复，已并入步骤条 → 页面只剩一排 tablist
    expect(html).not.toContain('质量标准与批次任务');
    expect(html).not.toContain('aria-label="质量标准与批次任务"');
  });
});

describe('N33 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在质量标准目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/inspectionStandards');
    expect(HOOK_SRC).toContain('/api/tnet/page/qualityStandards');
    expect(HOOK_SRC).toContain('Accept');
  });

  it('核对面板只读：无写端点、不登记标准/检验', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/inspection\/create|quality\/standard\/create|plan\/create/);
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
