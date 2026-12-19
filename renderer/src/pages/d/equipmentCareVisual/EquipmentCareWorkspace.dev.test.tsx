import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EquipmentCareWorkspace, { EQ_NODE_STEPS, EQ_STEPPER_GOAL, EQ_STEPPER_HINT, EQ_BOUNDARY } from './EquipmentCareWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'EquipmentCareWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useDeviceLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'DeviceLedgerReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// P35 · 设备定义、能力与投用（#/page/equipment）
// 4 节点死子链路（全无 route、跨域换名）整条不画；域号/字段名/空值口径业务化；页内六页签与真值保留。
describe('P35 子链路去重与空值口径清除（设备定义页）', () => {
  it('首屏不再渲染子链路节点条，边界句在页；常量导出保留供测试', () => {
    const html = renderToStaticMarkup(<EquipmentCareWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).toContain('data-testid="care-boundary"');
    expect(EQ_BOUNDARY).toContain('不产生投用或验收记录');
    expect(ENTRY_SRC).not.toContain('<NodeStepper steps={EQ_NODE_STEPS}');
    expect(EQ_NODE_STEPS.map(s => s.label)).toEqual(['设备定义', '能力与容量', '投用', '维修保养']);
    expect(EQ_STEPPER_HINT).toContain('102 台');
  });

  it('可见正文无域编号/字段名/空值英文字面量', () => {
    const html = renderToStaticMarkup(<EquipmentCareWorkspace />).replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['EQ-01', 'capacity_per_hour', 'NULL', '新库', '真口径', 'capacity_per_hour']) {
      expect(txt).not.toContain(w);
    }
    expect(ENTRY_SRC).toContain('小时产能均未配置');
    expect(ENTRY_SRC).toContain('设备与资源 · 设备定义、能力与投用');
  });

  it('台账核对区与办理能力保留', () => {
    const html = renderToStaticMarkup(<EquipmentCareWorkspace />);
    expect(html).toContain('data-testid="device-ledger-review"');
    expect(html).toContain('设备台账与能力记录（真实底数）');
    expect(html).toContain('正在核对设备台账记录');
    expect(html).toContain('设备能力与预防维护准备');
    expect(ENTRY_SRC).toContain('equipment-care-reality');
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
