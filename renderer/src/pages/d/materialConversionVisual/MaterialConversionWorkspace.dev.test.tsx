import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import MaterialConversionWorkspace, { CONV_NODE_STEPS, CONV_STEPPER_GOAL, CONV_STEPPER_HINT, CONV_BOUNDARY, CONV_STEP_TABS } from './MaterialConversionWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'MaterialConversionWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useMaterialFlow.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'ConversionFlowReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N41 · BUY-03 废铝换棒与转换（#/page/material-conversion）
describe('N41 顶部节点条（转换四节点，当前=原物料）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(CONV_NODE_STEPS.map(s => s.label)).toEqual(['原物料', '转换单', '投入产出', '平衡与归属']);
    expect(CONV_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(CONV_STEPPER_GOAL).toBe('原物料 → 转换单 → 投入产出 → 平衡与归属');
    expect(CONV_STEPPER_HINT).toContain('8,482');
  });

  it('P57 甲档：无 NodeStepper，改 4 段可点步骤条 + 边界句', () => {
    const html = renderToStaticMarkup(<MaterialConversionWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).toContain('conversion-step-tabs');
    expect(html).toContain('conversion-boundary');
    expect((html.match(/role="tab"/g) || []).length).toBeGreaterThanOrEqual(4);
  });

  it('P57 口径业务化：边界句 + 无违规词 + 平衡口径折叠 + AI 折叠块', () => {
    expect(CONV_BOUNDARY).toContain('六组');
    expect(CONV_STEP_TABS.map((t) => t.label)).toEqual(['原物料', '转换单', '投入产出', '平衡与归属']);
    expect(CONV_STEPPER_HINT).toContain('8,482');
    const html = renderToStaticMarkup(<MaterialConversionWorkspace />);
    const txt = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const w of ['work_operation', 'create_actual', 'bind_existing', 'release_unprocessed_input', 'reverse_attribution', 'void_batch', 'native_only', 'owner预约', 'stock40kg', 'NULL / 本次无此项', 'SHA-256', 'nativeResultInstancePointer', '准确原命令', 'material_conversion_feedstock', 'record_loss', 'processing receipt', 'resolutionKind', 'sourceEligibility']) {
      expect(txt).not.toContain(w);
    }
    expect(ENTRY_SRC).toContain('投入来源');
    expect(ENTRY_SRC).toContain('平衡口径说明');
    expect(txt).toContain('AI 辅助核对');
    expect(txt).toContain('材料转换跟单岗');
  });
});

describe('N41 原物料流转真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<MaterialConversionWorkspace />);
    expect(html).toContain('data-testid="conversion-flow-review"');
    expect(html).toContain('原物料流转真数据');
    expect(html).toContain('正在核对原物料流转真数据');
  });

  it('保留原真口径与办理能力（useMaterialFlowBacklog + 三工作区）', () => {
    expect(ENTRY_SRC).toContain('useMaterialFlowBacklog');
    expect(ENTRY_SRC).toContain('ConversionBatchSourceWorkspace');
    const html = renderToStaticMarkup(<MaterialConversionWorkspace />);
    expect(html).toContain('废铝换棒与独立材料转换');
  });
});

describe('N41 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在转换目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/material-outbound-list');
    expect(HOOK_SRC).toContain('/api/tnet/page/material-inbound-list');
    expect(HOOK_SRC).toContain('/api/tnet/material-requisition/list');
    expect(HOOK_SRC).toContain('Accept');
  });

  it('核对面板只读：无写端点、不登记转换/归属', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/conversion\/create|attribution\/create|batch\/create/);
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
