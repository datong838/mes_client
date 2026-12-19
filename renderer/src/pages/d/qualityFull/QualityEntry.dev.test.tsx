import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import QualityEntry, { QLT3_NODE_STEPS, QLT3_STEPPER_GOAL, QLT3_STEPPER_HINT, QLT3_BOUNDARY } from './QualityEntry';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'QualityEntry.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useQualityDisposition.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'QualityDispositionReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N35 · QLT-03 隔离品用途与处置（#/page/quality）
describe('N35 顶部节点条（处置四节点，当前=隔离品）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(QLT3_NODE_STEPS.map(s => s.label)).toEqual(['隔离品', '处置决定', '独立审阅', '用途放行']);
    expect(QLT3_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(QLT3_STEPPER_GOAL).toBe('隔离品 → 处置决定 → 独立审阅 → 用途放行');
    expect(QLT3_STEPPER_HINT).toContain('6,413');
  });

  it('R35「不动」：死子链路不再渲染，页内四步（ExecutionStepper）保留，边界句在页；可见正文无域号/新旧库口径', () => {
    const html = renderToStaticMarkup(<QualityEntry />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 1/4');
    expect(html).toContain('data-testid="qlt3-boundary"');
    expect(QLT3_BOUNDARY).toContain('处置决定不等于放行');
    expect(html).toContain('不合格处置与放行');
    expect(html).toContain('本页只办不合格处置与放行');
    const txt = html.replace(/<(?:class|data-testid|aria-label)="[^"]*"/g, '').replace(/<[^>]+>/g, ' ');
    for (const w of ['QLT-03', '新库', '老库', '锚点', 'caseAvailable', '0/1/2', '真口径', '质量工作区', 'material_lot']) expect(txt).not.toContain(w);
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    // 常量保留导出（不渲染）
    expect(QLT3_NODE_STEPS.map(s => s.label)).toEqual(['隔离品', '处置决定', '独立审阅', '用途放行']);
    expect(QLT3_STEPPER_HINT).toContain('caseAvailable');
  });
});

describe('N35 隔离品与处置真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<QualityEntry />);
    expect(html).toContain('data-testid="quality-disposition-review"');
    expect(html).toContain('隔离品与处置记录（真实底数）');
    expect(html).toContain('正在核对隔离品与处置记录');
  });

  it('保留原真口径与办理能力（QualityWorkspace + 处置来源切换）', () => {
    expect(ENTRY_SRC).toContain('QualityWorkspace');
    expect(ENTRY_SRC).toContain('本次质量处置来源');
    const html = renderToStaticMarkup(<QualityEntry />);
    expect(html).toContain('隔离品与不合格处置');
  });
});

describe('N35 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在质量目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/quality-disposition-reality');
    expect(HOOK_SRC).toContain('/api/tnet/page/quality-reality-summary');
    expect(HOOK_SRC).toContain('Accept');
  });

  it('核对面板只读：无写端点、不登记处置/放行', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/disposition\/create|release\/create|nonconformance\/create/);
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
