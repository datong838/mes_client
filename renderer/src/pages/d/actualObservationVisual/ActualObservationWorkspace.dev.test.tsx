import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ActualObservationWorkspace, { AO_NODE_STEPS, AO_STEPPER_GOAL, AO_STEPPER_HINT } from './ActualObservationWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ActualObservationWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useActualObservation.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'ActualObservationReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N19 · SHOP-03 现场观察与交接（#/page/actual-observation）
describe('N19 顶部节点条（现场观察四节点，当前=现场观察）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(AO_NODE_STEPS.map(s => s.label)).toEqual(['现场观察', '登记确认', '占用解除', '交接']);
    expect(AO_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(AO_STEPPER_GOAL).toBe('现场观察 → 登记确认 → 占用解除 → 交接');
    expect(AO_STEPPER_HINT).toContain('643 组');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<ActualObservationWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N19 现场产出观察真数据核对区（读真端点，不拿合成案例当观察结果）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<ActualObservationWorkspace />);
    expect(html).toContain('data-testid="actual-observation-review"');
    expect(html).toContain('现场产出观察真数据');
    expect(html).toContain('正在核对现场产出观察真数据');
  });

  it('保留原真口径与办理能力（AoRealSummary + 三步行/证据与审批）', () => {
    expect(ENTRY_SRC).toContain('useObservationSummary');
    expect(ENTRY_SRC).toContain('ExecutionStepper');
    const html = renderToStaticMarkup(<ActualObservationWorkspace />);
    expect(html).toContain('现场观察与班次交接');
    expect(html).toContain('查看现场观察与占用交接全程');
  });
});

describe('N19 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在现场观察目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/actual-observation');
    expect(HOOK_SRC).toContain('/api/tnet/actual-observation/list');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('useObservationSummary');
  });

  it('核对面板只读：无写端点、不登记观察/解除占用', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/reopen|clearHold|recordObservation/);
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
