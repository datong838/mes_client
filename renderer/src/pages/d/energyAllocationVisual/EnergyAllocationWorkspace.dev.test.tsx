import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EnergyAllocationWorkspace, { ENA_NODE_STEPS, ENA_STEPPER_GOAL, ENA_STEPPER_HINT, ENA_BOUNDARY } from './EnergyAllocationWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'EnergyAllocationWorkspace.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// P26 · 能源分摊与估值（#/page/energy-allocation）
// 四节点死子链路（全无 route）整条不画；域号/字段名/空值字面量业务化；页内办理区与规则对照保留。
describe('P26 子链路去重与空值口径清除（能源分摊页）', () => {
  it('首屏不再渲染子链路节点条；导出常量保留供测试但不渲染', () => {
    const html = renderToStaticMarkup(<EnergyAllocationWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).not.toContain('本页真口径');
    expect(html).toContain('data-testid="ealloc-boundary"');
    expect(ENA_BOUNDARY).toContain('能源');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    // 常量导出保留（方案 §2.1「导出常量保留供测试引用、不再渲染」）
    expect(ENA_NODE_STEPS.map(s => s.label)).toEqual(['表计读数', '边界', '分摊', '估值交接']);
    expect(ENA_STEPPER_HINT).toContain('102 台');
  });

  it('可见正文无域编号/字段名/空值字面量', () => {
    const html = renderToStaticMarkup(<EnergyAllocationWorkspace />).replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['ENE-02', 'ENE-01', 'Available', 'LEGACY', '新库', '真口径', '真电表']) {
      expect(txt).not.toContain(w);
    }
    // import 行不应再引入 NodeStepper 渲染组件（type 引用保留）
    expect(ENTRY_SRC).not.toContain("import NodeStepper,");
  });

  it('办理区与规则对照保留，边界句明确不产生记录', () => {
    const html = renderToStaticMarkup(<EnergyAllocationWorkspace />);
    expect(html).toContain('能源分摊与估值');
    expect(html).toContain('分摊任务');
    expect(html).toContain('ealloc-boundary');
    expect(ENA_BOUNDARY).toContain('不产生边界、用量或费用记录');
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
    expect(html).toContain('设备与资源 · 能源分摊与估值');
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
