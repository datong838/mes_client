import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EquipmentMaintenanceWorkspace, { MT_NODE_STEPS, MT_STEPPER_GOAL, MT_STEPPER_HINT, MT_BOUNDARY } from './EquipmentMaintenanceWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'EquipmentMaintenanceWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useMaintenancePlans.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'MaintenancePlanReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// P33 · 报障、维修与备件（#/page/equipment-maintenance）
// 4 节点死子链路（全无 route、换名重复）整条不画；占位/空值/时间戳口径业务化；页内六步与真值保留。
describe('P33 子链路去重与占位口径清除（报障维修页）', () => {
  it('首屏不再渲染子链路节点条，边界句在页；常量导出保留供测试', () => {
    const html = renderToStaticMarkup(<EquipmentMaintenanceWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).toContain('data-testid="maint-boundary"');
    expect(MT_BOUNDARY).toContain('报障');
    expect(ENTRY_SRC).not.toContain('<NodeStepper steps={MT_NODE_STEPS}');
    expect(MT_NODE_STEPS.map(s => s.label)).toEqual(['报障', '维修派工', '备件', '完成']);
    expect(MT_STEPPER_HINT).toContain('101 台');
  });

  it('可见正文无域编号/字段名/占位口径/时间戳噪声', () => {
    const html = renderToStaticMarkup(<EquipmentMaintenanceWorkspace />).replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['EQ-02', 'ordersReal', 'LEGACY', '新库', '真口径', '0:00:00']) {
      expect(txt).not.toContain(w);
    }
    expect(PANEL_SRC).toContain(".replace(/\\s*0:00:00$/, '')");
    expect(ENTRY_SRC).toContain('现有数据没有真实维修工单');
  });

  it('保养计划核对区与办理能力保留', () => {
    const html = renderToStaticMarkup(<EquipmentMaintenanceWorkspace />);
    expect(html).toContain('data-testid="maintenance-plan-review"');
    expect(html).toContain('设备保养计划与维修记录（真实底数）');
    expect(html).toContain('正在核对设备保养计划记录');
    expect(html).toContain('维修工单与备件');
    expect(ENTRY_SRC).toContain('equipment-maintenance-reality');
    expect(ENTRY_SRC).toContain('MaintRealNote');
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
