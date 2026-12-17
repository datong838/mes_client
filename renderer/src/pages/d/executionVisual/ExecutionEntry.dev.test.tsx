import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import ExecutionEntry, {
  EXECUTION_NODE_STEPS, EXECUTION_STEPPER_GOAL, EXECUTION_STEPPER_HINT,
} from './ExecutionEntry';

// 原办理区是重型组件（SSR 下读 window.location），本卡不改它；用 stub 隔离，
// 单测只验证 N17 增量部分（节点条 + 真作业核对区）与入口接线。
vi.mock('./ExecutionWorkspace', () => ({
  default: () => React.createElement('section', { 'data-testid': 'execution-workspace-stub' }, '现场办理区'),
}));
vi.mock('./ReworkDispositionIntake', () => ({
  default: () => React.createElement('section', null, '返工接手区'),
}));

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ExecutionEntry.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useShopFloorWork.ts'), 'utf-8');
const LIST_SRC = readFileSync(join(HERE, 'ShopFloorWorklist.tsx'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

// N17 · SHOP-01 现场执行与占用（#/page/production）
// 真读数：work_operation 69,322 / shop-floor/tasks 643 / 执行四层全 0（迁移快照，非页面 bug）。
describe('N17 顶部节点条（现场执行四节点，当前=实际执行）', () => {
  it('节点定义：当前第 3 节点，前后为只读跳转', () => {
    expect(EXECUTION_NODE_STEPS.map(s => s.label)).toEqual(['派工任务', '扫码开工', '实际执行', '报工']);
    expect(EXECUTION_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([3]);
    expect(EXECUTION_NODE_STEPS[0].state).toBe('done');
    expect(EXECUTION_NODE_STEPS[0].route).toBe('/page/dispatch-commitments');
    expect(EXECUTION_NODE_STEPS[3].route).toBe('/page/reporting');
    expect(EXECUTION_STEPPER_GOAL).toBe('派工任务 → 扫码开工 → 实际执行 → 报工');
    expect(EXECUTION_STEPPER_HINT).toContain('69,322');
    expect(EXECUTION_STEPPER_HINT).toContain('643');
    expect(EXECUTION_STEPPER_HINT).toContain('0');
  });

  it('首屏渲染节点条：当前节点 3/4、只读说明、相邻只读跳转', () => {
    const html = renderToStaticMarkup(<ExecutionEntry />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 3/4');
    expect(html).toContain('aria-current="step"');
    // 共享 NodeStepper：只有相邻前/后节点生成只读跳转，非相邻第 1 节点只读展示不给链接
    expect(html).toContain('href="#/page/production"');
    expect(html).toContain('href="#/page/reporting"');
    expect(html).not.toContain('href="#/page/dispatch-commitments"');
    expect(html).toContain('前后节点为只读跳转');
  });
});

describe('N17 真作业核对区（读真端点，不拿合成案例充当现场任务）', () => {
  it('渲染真作业面板并给出加载口径（SSR 首屏为读取态，不断言真数）', () => {
    const html = renderToStaticMarkup(<ExecutionEntry />);
    expect(html).toContain('data-testid="shop-floor-worklist"');
    expect(html).toContain('现场作业对象');
    expect(html).toContain('正在核对现场作业与老库任务底数');
    expect(html).toContain('工序作业（work_operation）');
    expect(html).toContain('老库');
  });

  it('无本地合成样张编号、无禁词', () => {
    const html = renderToStaticMarkup(<ExecutionEntry />);
    expect(html).not.toContain('DRILL-EXEC');
    expect(html).not.toContain('DRILL-HOLD');
    for (const w of BANNED) expect(html).not.toContain(w);
  });

  it('保留原办理能力：入口仍挂 ExecutionWorkspace 与返工分支', () => {
    expect(ENTRY_SRC).toContain('ExecutionWorkspace');
    expect(ENTRY_SRC).toContain('ReworkDispositionIntake');
    expect(ENTRY_SRC).toContain('production.entry.mode');
    expect(ENTRY_SRC).toContain('useExecutionSummary');
    const html = renderToStaticMarkup(<ExecutionEntry />);
    expect(html).toContain('data-testid="execution-workspace-stub"');
  });
});

describe('N17 源码接线：真端点已接、端点目录无禁词', () => {
  it('方案指定两端点已在执行目录调真实请求', () => {
    expect(HOOK_SRC).toContain("fetch('/api/tnet/page/shop-floor'");
    expect(HOOK_SRC).toContain("fetch('/api/tnet/shop-floor/tasks'");
    expect(HOOK_SRC).toContain('Accept');
    for (const src of [ENTRY_SRC, HOOK_SRC, LIST_SRC]) {
      for (const w of BANNED) expect(src).not.toContain(w);
    }
  });

  it('真作业面板不新增写端点、不改状态链（本卡只做只读核对）', () => {
    expect(LIST_SRC).not.toContain('fetch(');
    expect(LIST_SRC).not.toContain('POST');
    expect(LIST_SRC).not.toMatch(/production\.(startExecution|finishExecution)/);
  });
});
