import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ProductionRemainderWorkspace, { PL_NODE_STEPS, PL_STEPPER_GOAL, PL_STEPPER_HINT } from './ProductionRemainderWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ProductionRemainderWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useRemainderReality.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'RemainderRealityReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N16 · PLN-04 余量重排、关闭与重开（#/page/production-remainder）
describe('N16 顶部节点条（余量四节点，当前=余量核对）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(PL_NODE_STEPS.map(s => s.label)).toEqual(['余量核对', '余量重排', '关闭/恢复', '现场交接']);
    expect(PL_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(PL_STEPPER_GOAL).toBe('余量核对 → 重排 → 关闭/恢复 → 现场交接');
    expect(PL_STEPPER_HINT).toContain('11,149');
    expect(PL_STEPPER_HINT).toContain('6,924,064');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<ProductionRemainderWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N16 余量处理明细当前记录核对区（读真端点，不拿合成案例当余量结果）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<ProductionRemainderWorkspace />);
    expect(html).toContain('data-testid="remainder-reality-review"');
    expect(html).toContain('余量处理明细当前记录');
    expect(html).toContain('正在核对余量处理明细口径');
  });

  it('保留原真口径与办理能力（余量明细/backlog/四动作页签）', () => {
    expect(ENTRY_SRC).toContain('useRemainderBacklog');
    expect(ENTRY_SRC).toContain('remain-review');
    const html = renderToStaticMarkup(<ProductionRemainderWorkspace />);
    expect(html).toContain('余量重排、关闭与重开');
    expect(html).toContain('剩余量重新安排');
  });
});

describe('N16 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在余量目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/production-remainder-reality');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('useRemainderBacklog');
  });

  it('核对面板只读：无写端点、不登记重排/关闭', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/changeRemainder|closeRemainder|reopenRemainder/);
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
