import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import InspectionRoot, { QLT2_NODE_STEPS, QLT2_STEPPER_GOAL, QLT2_STEPPER_HINT } from './InspectionRoot';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'InspectionRoot.tsx'), 'utf-8');
const REALITY_SRC = readFileSync(join(HERE, 'useInspectionReality.ts'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N34 · QLT-02 采样、原值与检验结果（#/page/inspection）
describe('N34 顶部节点条（检验四节点，当前=采样）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(QLT2_NODE_STEPS.map(s => s.label)).toEqual(['采样', '测量尝试', '观察原值', '检验结果']);
    expect(QLT2_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(QLT2_STEPPER_GOAL).toBe('采样 → 测量尝试 → 观察原值 → 检验结果');
    expect(QLT2_STEPPER_HINT).toContain('4,610');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<InspectionRoot />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N34 真数底口径与办理能力保留', () => {
  it('真数底 hook 已接（inspection-samples-reality）', () => {
    expect(REALITY_SRC).toContain('/api/tnet/page/inspection-samples-reality');
    expect(ENTRY_SRC).toContain('InspectionIndicator');
  });

  it('保留原多来源分支（已发布标准/生产批次采样/独立采样）', () => {
    const html = renderToStaticMarkup(<InspectionRoot />);
    expect(html).toContain('本次采样与测量来源');
    expect(html).toContain('独立采样、物理测量与原值案例');
  });
});

describe('N34 源码接线：真端点、只读、无禁词样张', () => {
  it('页面目录接真实请求（共享 hook 走 /api/tnet/）', () => {
    expect(REALITY_SRC).toContain('/api/tnet/');
    expect(REALITY_SRC).toContain('Accept');
  });

  it('无写端点、不登记采样/结果', () => {
    expect(ENTRY_SRC).not.toContain('POST');
    expect(REALITY_SRC).not.toContain('POST');
    expect(ENTRY_SRC).not.toMatch(/sampling\/create|result\/create|inspection\/open/);
  });

  it('入口无 DRILL 样张、无禁词', () => {
    expect(ENTRY_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(ENTRY_SRC).not.toContain(w);
  });
});
