import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import InspectionStandardsRoot, { QLT_NODE_STEPS, QLT_STEPPER_GOAL, QLT_STEPPER_HINT } from './InspectionStandardsRoot';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'InspectionStandardsRoot.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useQualityStandard.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'QualityStandardReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N33 · QLT-01 标准与检验准备（#/page/inspection-standards）
describe('N33 顶部节点条（质量四节点，当前=检验项类型）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(QLT_NODE_STEPS.map(s => s.label)).toEqual(['检验项类型', '标准编制', '检验准备', '待检任务']);
    expect(QLT_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(QLT_STEPPER_GOAL).toBe('检验项类型 → 标准编制 → 检验准备 → 待检任务');
    expect(QLT_STEPPER_HINT).toContain('7 个');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<InspectionStandardsRoot />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N33 检验项类型与标准真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<InspectionStandardsRoot />);
    expect(html).toContain('data-testid="quality-standard-review"');
    expect(html).toContain('检验项类型与标准真数据');
    expect(html).toContain('正在核对质量标准与检验项类型真数据');
  });

  it('保留原真口径与办理能力（useInspectionStandardSummary + 多来源分支）', () => {
    expect(ENTRY_SRC).toContain('useInspectionStandardSummary');
    expect(ENTRY_SRC).toContain('InspectionStandardsWorkspace');
    const html = renderToStaticMarkup(<InspectionStandardsRoot />);
    expect(html).toContain('质量标准与批次任务');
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
