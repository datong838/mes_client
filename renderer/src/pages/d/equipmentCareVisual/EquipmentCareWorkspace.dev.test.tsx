import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EquipmentCareWorkspace, { EQ_NODE_STEPS, EQ_STEPPER_GOAL, EQ_STEPPER_HINT } from './EquipmentCareWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'EquipmentCareWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useDeviceLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'DeviceLedgerReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N23 · EQ-01 设备定义、能力与投用（#/page/equipment）
describe('N23 顶部节点条（设备四节点，当前=设备定义）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(EQ_NODE_STEPS.map(s => s.label)).toEqual(['设备定义', '能力与容量', '投用', '维修保养']);
    expect(EQ_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(EQ_STEPPER_GOAL).toBe('设备定义 → 能力与容量 → 投用 → 维修保养');
    expect(EQ_STEPPER_HINT).toContain('102 台');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<EquipmentCareWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N23 设备台账真数据核对区（读真端点，不拿合成案例当设备结果）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<EquipmentCareWorkspace />);
    expect(html).toContain('data-testid="device-ledger-review"');
    expect(html).toContain('设备台账与能力真数据');
    expect(html).toContain('正在核对设备台账真数据');
  });

  it('保留原真口径与办理能力（CareRealNote + Queue/任务）', () => {
    expect(ENTRY_SRC).toContain('equipment-care-reality');
    expect(ENTRY_SRC).toContain('CareRealNote');
    const html = renderToStaticMarkup(<EquipmentCareWorkspace />);
    expect(html).toContain('设备工作区');
    expect(ENTRY_SRC).toContain('CareRealNote');
  });
});

describe('N23 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在设备目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/equipment/devices');
    expect(HOOK_SRC).toContain('/api/tnet/page/equipment-care-reality');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('equipment-care-reality');
  });

  it('核对面板只读：无写端点、不登记投用/验收', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/equipment\/accept|\/commissioning|equipment\/create/);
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
