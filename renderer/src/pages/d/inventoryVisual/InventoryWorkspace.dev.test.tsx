import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import InventoryWorkspace, { INV_NODE_STEPS, INV_STEPPER_GOAL, INV_STEPPER_HINT } from './InventoryWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'InventoryWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useInventoryLots.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'InventoryLotReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N29 · WH-02 库存作业与领退（#/page/inventory）
describe('N29 顶部节点条（库存四节点，当前=库存批次）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(INV_NODE_STEPS.map(s => s.label)).toEqual(['库存批次', '移位', '领退', '库存账']);
    expect(INV_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(INV_STEPPER_GOAL).toBe('库存批次 → 移位 → 领退 → 库存账');
    expect(INV_STEPPER_HINT).toContain('6,413');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<InventoryWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N29 库存批次真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<InventoryWorkspace />);
    expect(html).toContain('data-testid="inventory-lot-review"');
    expect(html).toContain('库存批次与库存账真数据');
    expect(html).toContain('正在核对库存批次真数据');
  });

  it('保留原真口径与办理能力（IvRealSummary + 两办理区）', () => {
    expect(ENTRY_SRC).toContain('useInventorySummary');
    expect(ENTRY_SRC).toContain('SameOrderMaterialReturn');
    expect(ENTRY_SRC).toContain('IndependentInventoryWorkspace');
    const html = renderToStaticMarkup(<InventoryWorkspace />);
    expect(html).toContain('生产单余料退库');
    expect(html).toContain('库存移位、领退与定义');
    expect(html).toContain('生产单余料退库');
  });
});

describe('N29 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在库存目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/inventory-lots');
    expect(HOOK_SRC).toContain('/api/tnet/page/inventory-summary');
    expect(HOOK_SRC).toContain('Accept');
  });

  it('核对面板只读：无写端点、不登记移位/领退', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/inventory\/issue|inventory\/return|inventory\/move/);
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
