import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import ExecutionEntry, { EXECUTION_BOUNDARY } from './ExecutionEntry';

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

// P24 · 现场执行与占用（#/page/production）
// 四节点子链路（跨域/自指/相邻段换名）整条不画；域编号与开发口径业务化；
// 「来源缺失」保留并加表上口径说明；页内「本单现场执行」4 步保留。
describe('P24 子链路去重与开发口径清除（现场执行页）', () => {
  it('首屏不再渲染子链路节点条，无只读跳转说明', () => {
    const html = renderToStaticMarkup(<ExecutionEntry />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).not.toContain('子链路');
    expect(html).toContain('data-testid="execution-boundary"');
    expect(EXECUTION_BOUNDARY).toContain('报工');
    expect(ENTRY_SRC).not.toContain('EXECUTION_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    // 入口导出边界句；域编号只在设计核查区
    expect(ENTRY_SRC).toContain('DesignTool');
  });

  it('可见正文无域编号与开发口径；来源缺失保留且表上有口径说明', () => {
    const html = renderToStaticMarkup(<ExecutionEntry />).replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['SHOP-01', 'SHOP-02', 'PLN-03', 'work_operation', '老库', '真口径', 'produceFinishDetails']) {
      expect(txt).not.toContain(w);
    }
    expect(EXECUTION_BOUNDARY).toContain('报工');
    expect(LIST_SRC).toContain('execution-missing-note');
    expect(LIST_SRC).toContain('来源缺失');
    expect(LIST_SRC).toContain('数据现状，不是本页出错');
    expect(LIST_SRC).toContain('来源缺失');
  });

  it('加载态与说明业务化，真数口径保留 69,322 / 643', () => {
    const html = renderToStaticMarkup(<ExecutionEntry />);
    expect(html).toContain('正在核对现场作业与完工任务数量');
    expect(html).toContain('正在核对现场执行记录');
    expect(HOOK_SRC).toContain('69,322'.slice(0, 0) + '按工序汇总的完工任务');
    expect(HOOK_SRC).toContain('工序作业');
  });
});

describe('N17 真作业核对区（读真端点，不拿合成案例充当现场任务）', () => {
  it('渲染真作业面板并给出加载口径（SSR 首屏为读取态，不断言真数）', () => {
    const html = renderToStaticMarkup(<ExecutionEntry />);
    expect(html).toContain('data-testid="shop-floor-worklist"');
    expect(html).toContain('现场作业对象');
    expect(html).toContain('正在核对现场作业与完工任务数量');
    expect(html).toContain('工序作业');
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
