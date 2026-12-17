import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EnergyMeteringWorkspace, { ENE_NODE_STEPS, ENE_STEPPER_GOAL, ENE_STEPPER_HINT } from './EnergyMeteringWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'EnergyMeteringWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useEnergySummary.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'EnergySummaryReview.tsx'), 'utf-8');

// N26 · ENE-01 表计与读数（#/page/energy-metering）
describe('N26 顶部节点条（计量四节点，当前=表计台账）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(ENE_NODE_STEPS.map(s => s.label)).toEqual(['表计台账', '绑定', '读数', '用量确认']);
    expect(ENE_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(ENE_STEPPER_GOAL).toBe('表计台账 → 绑定 → 读数 → 用量确认');
    expect(ENE_STEPPER_HINT).toContain('LEGACY');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明（空态分支与主分支都含）', () => {
    const html = renderToStaticMarkup(<EnergyMeteringWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N26 能源计量台账真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<EnergyMeteringWorkspace />);
    expect(html).toContain('data-testid="energy-summary-review"');
    expect(html).toContain('能源计量台账真数据');
    expect(html).toContain('正在核能源计量台账真数据');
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
