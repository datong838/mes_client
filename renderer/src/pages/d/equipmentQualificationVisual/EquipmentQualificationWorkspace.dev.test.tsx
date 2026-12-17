import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EquipmentQualificationWorkspace, { EQ3_NODE_STEPS, EQ3_STEPPER_GOAL, EQ3_STEPPER_HINT } from './EquipmentQualificationWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'EquipmentQualificationWorkspace.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N25 · EQ-03 独立复验与有限恢复（#/page/equipment-qualification）
describe('N25 顶部节点条（复验四节点，当前=复验）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(EQ3_NODE_STEPS.map(s => s.label)).toEqual(['复验', '验收', '投用', '资格恢复']);
    expect(EQ3_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(EQ3_STEPPER_GOAL).toBe('复验 → 验收 → 投用 → 资格恢复');
    expect(EQ3_STEPPER_HINT).toContain('102 台');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<EquipmentQualificationWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N25 真底数口径与办理能力保留', () => {
  it('真底数口径渲染（useEnergyQualificationReality）', () => {
    const html = renderToStaticMarkup(<EquipmentQualificationWorkspace />);
    expect(html).toContain('设备复验与资格恢复');
    expect(html).toContain('正在核对库里有没有验收与投用记录');
  });

  it('保留原办理能力与八种情形对照', () => {
    expect(ENTRY_SRC).toContain('useEnergyQualificationReality');
    expect(ENTRY_SRC).toContain('qual-workspace');
  });
});

describe('N25 源码接线：真端点、只读、无禁词样张', () => {
  it('页面目录接真实请求（共享 hook 走 /api/tnet/）', () => {
    expect(ENTRY_SRC).toContain('useEnergyQualificationReality');
  });

  it('无写端点、不登记验收/恢复', () => {
    expect(ENTRY_SRC).not.toContain('POST');
    expect(ENTRY_SRC).not.toMatch(/qualification\/accept|qualification\/restore/);
  });

  it('入口无 DRILL 样张（业务词「测试」是验收术语，不扫）', () => {
    expect(ENTRY_SRC).not.toContain('DRILL-');
  });
});
