import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EquipmentMaintenanceWorkspace, { MT_NODE_STEPS, MT_STEPPER_GOAL, MT_STEPPER_HINT } from './EquipmentMaintenanceWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'EquipmentMaintenanceWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useMaintenancePlans.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'MaintenancePlanReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N24 · EQ-02 报障、维修与备件（#/page/equipment-maintenance）
describe('N24 顶部节点条（维修四节点，当前=报障）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(MT_NODE_STEPS.map(s => s.label)).toEqual(['报障', '维修派工', '备件', '完成']);
    expect(MT_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(MT_STEPPER_GOAL).toBe('报障 → 维修派工 → 备件 → 完成');
    expect(MT_STEPPER_HINT).toContain('101 台');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<EquipmentMaintenanceWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N24 保养计划真数据核对区（读真端点，不拿合成案例当维修结果）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<EquipmentMaintenanceWorkspace />);
    expect(html).toContain('data-testid="maintenance-plan-review"');
    expect(html).toContain('设备保养计划与维修真数据');
    expect(html).toContain('正在核对设备保养计划真数据');
  });

  it('保留原真口径与办理能力（MaintRealNote + 任务页签）', () => {
    expect(ENTRY_SRC).toContain('equipment-maintenance-reality');
    expect(ENTRY_SRC).toContain('MaintRealNote');
    const html = renderToStaticMarkup(<EquipmentMaintenanceWorkspace />);
    expect(html).toContain('维修工单与备件');
  });
});

describe('N24 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在维修目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/equipment/maintenance-plans');
    expect(HOOK_SRC).toContain('/api/tnet/equipment/repairs');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('equipment-maintenance-reality');
  });

  it('核对面板只读：无写端点、不登记维修/领料', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/equipment\/repair\/create|part-use|maintenance\/complete/);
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
