import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EnergyMeteringWorkspace, { ENE_NODE_STEPS, ENE_STEPPER_GOAL, ENE_STEPPER_HINT, ENE_BOUNDARY } from './EnergyMeteringWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'EnergyMeteringWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useEnergySummary.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'EnergySummaryReview.tsx'), 'utf-8');

// P27 · 表计与读数（#/page/energy-metering）
// 四节点死子链路（全无 route）整条不画；域号/字段名/数据库路径/空值字面量业务化；页内办理区空表保留。
describe('P27 子链路去重与占位空表业务化（表计与读数页）', () => {
  it('首屏不再渲染子链路节点条；导出常量保留供测试但不渲染', () => {
    const html = renderToStaticMarkup(<EnergyMeteringWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).not.toContain('本页真口径');
    expect(html).toContain('data-testid="emeter-boundary"');
    expect(ENE_BOUNDARY).toContain('表计');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    expect(ENE_NODE_STEPS.map(s => s.label)).toEqual(['表计台账', '绑定', '读数', '用量确认']);
    expect(ENE_STEPPER_HINT).toContain('LEGACY');
  });

  it('可见正文无域编号/字段名/数据库路径/空值字面量', () => {
    const html = renderToStaticMarkup(<EnergyMeteringWorkspace />).replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['ENE-01', 'energy_meter', 'LEGACY', 'Depart', 'Recorder', '新库', '真数据']) {
      expect(txt).not.toContain(w);
    }
    expect(ENTRY_SRC).not.toContain("import NodeStepper,");
    expect(HOOK_SRC).not.toContain('LEGACY');
    expect(PANEL_SRC).not.toContain('LEGACY');
  });

  it('办理区空表与边界句保留', () => {
    const html = renderToStaticMarkup(<EnergyMeteringWorkspace />);
    expect(html).toContain('表计读数与用量确认');
    expect(html).toContain('具体计量任务');
    expect(html).toContain('emeter-boundary');
    expect(ENE_BOUNDARY).toContain('台账未建立时不预置表号与用量');
  });
});

describe('N26 能源计量台账真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<EnergyMeteringWorkspace />);
    expect(html).toContain('data-testid="energy-summary-review"');
    expect(html).toContain('能源计量台账记录（真实底数）');
    expect(html).toContain('正在核对能源计量台账记录');
  });

  it('保留原计量口径与办理能力（空态说明/计量任务）', () => {
    expect(ENTRY_SRC).toContain('energy-metering');
    expect(ENTRY_SRC).toContain('现有数据没有计量任务');
    const html = renderToStaticMarkup(<EnergyMeteringWorkspace />);
    expect(html).toContain('表计读数与用量确认');
  });
});

describe('N26 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在计量目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/energy-summary');
    expect(HOOK_SRC).toContain('/api/tnet/energy/usage-drafts');
    expect(HOOK_SRC).toContain('/api/tnet/energy-sharing/shares');
    expect(HOOK_SRC).toContain('Accept');
  });

  it('核对面板只读：无写端点、不登记读数/用量', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/energy\/reading|usage-drafts\/create|confirmReading/);
    expect(PANEL_SRC).not.toContain('POST');
  });

  it('新增文件无 DRILL 样张、无禁词', () => {
    expect(HOOK_SRC).not.toContain('DRILL-');
    expect(PANEL_SRC).not.toContain('DRILL-');
    expect(HOOK_SRC).not.toContain('示例');
    expect(PANEL_SRC).not.toContain('示例');
  });
});
