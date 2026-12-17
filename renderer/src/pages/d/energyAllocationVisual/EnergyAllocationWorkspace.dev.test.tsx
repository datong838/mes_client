import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EnergyAllocationWorkspace, { ENA_NODE_STEPS, ENA_STEPPER_GOAL, ENA_STEPPER_HINT } from './EnergyAllocationWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'EnergyAllocationWorkspace.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N27 · ENE-02 能源分摊与估值（#/page/energy-allocation）
describe('N27 顶部节点条（分摊四节点，当前=表计读数）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(ENA_NODE_STEPS.map(s => s.label)).toEqual(['表计读数', '边界', '分摊', '估值交接']);
    expect(ENA_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(ENA_STEPPER_GOAL).toBe('表计读数 → 边界 → 分摊 → 估值交接');
    expect(ENA_STEPPER_HINT).toContain('102 台');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<EnergyAllocationWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N27 真底数口径与办理能力保留', () => {
  it('真底数 hook 已接（useEnergyQualificationReality）', () => {
    expect(ENTRY_SRC).toContain('useEnergyQualificationReality');
    expect(ENTRY_SRC).toContain('energyAllocation');
  });

  it('保留原办理区（能源分摊与估值/本部门能源用量 对照分支）', () => {
    const html = renderToStaticMarkup(<EnergyAllocationWorkspace />);
    expect(html).toContain('能源分摊与估值');
    expect(html).toContain('能源承接 / ENE-02');
  });
});

describe('N27 源码接线：真端点、只读、无禁词样张', () => {
  it('页面目录接真实请求（共享 hook 走 /api/tnet/）', () => {
    expect(ENTRY_SRC).toContain('useEnergyQualificationReality');
  });

  it('无写端点、不登记分摊/估值', () => {
    expect(ENTRY_SRC).not.toContain('POST');
    expect(ENTRY_SRC).not.toMatch(/allocation\/create|valuation\/create|energy-sharing\/create/);
  });

  it('入口无 DRILL 样张、无禁词（业务词已核）', () => {
    expect(ENTRY_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(ENTRY_SRC).not.toContain(w);
  });
});
