import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EquipmentQualificationWorkspace, { EQ3_NODE_STEPS, EQ3_STEPPER_GOAL, EQ3_STEPPER_HINT, EQ3_BOUNDARY } from './EquipmentQualificationWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'EquipmentQualificationWorkspace.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// P34 · 独立复验与有限恢复（#/page/equipment-qualification）
// 4 节点死子链路（全无 route、复述主链与页内四段）整条不画；域号/字段名/Scope/空值业务化；页内四段与资格空态保留。
describe('P34 子链路去重与资格空态业务化（复验页）', () => {
  it('首屏不再渲染子链路节点条，边界句在页；常量导出保留供测试', () => {
    const html = renderToStaticMarkup(<EquipmentQualificationWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).toContain('data-testid="qual-boundary"');
    expect(EQ3_BOUNDARY).toContain('不产生验收、恢复或停机记录');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    // R21：原 4 段（复验/验收/投用/资格恢复）与页内工作面不是一套口径，改为与 4 个工作面一一对应；页内第二排页签已删
    expect(EQ3_NODE_STEPS.map(s => s.label)).toEqual(['实际检查与双类验收', '有限范围与停机结束', '当前效力与限制', '原结果与测试映射']);
    expect(html).not.toContain('qual-tabs');
    expect(EQ3_STEPPER_HINT).toContain('102 台');
  });

  it('可见正文无域编号/字段名/Scope/空值英文字面量', () => {
    const html = renderToStaticMarkup(<EquipmentQualificationWorkspace />).replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['EQ-03', 'EQ-02', 'qualificationAvailable', 'Scope', 'NULL', '新库', '真口径']) {
      expect(txt).not.toContain(w);
    }
    expect(ENTRY_SRC).toContain('哪一类范围在何时有效');
    expect(ENTRY_SRC).toContain('null');
  });

  it('页内四段、AI 核对入口与真底数保留', () => {
    const html = renderToStaticMarkup(<EquipmentQualificationWorkspace />);
    expect((html.match(/role="tablist"/g) || []).length).toBe(1);
    expect(html).toContain('设备复验与资格恢复');
    expect(html).toContain('实际检查与双类验收');
    expect(html).toContain('有限范围与停机结束');
    expect(html).toContain('当前效力与限制');
    expect(html).toContain('原结果与测试映射');
    expect(html).toContain('qual-workspace');
    expect(ENTRY_SRC).toContain('useEnergyQualificationReality');
    expect(ENTRY_SRC).toContain('qual-ai');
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
