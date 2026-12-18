import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import ReportingWorkspace, {
  REPORTING_NODE_STEPS, REPORTING_STEPPER_GOAL, REPORTING_STEPPER_HINT,
} from './ReportingWorkspace';

// 入口函数在 SSR 下读 window.location.search；原办理区又是重型组件。本卡都不改，
// 用 stub 隔离，单测只验证 N18 增量部分（节点条 + 真报工核对区）与入口接线。
vi.stubGlobal('window', { location: { search: '' } });
vi.mock('./SameOrderOutputPlan', () => ({
  default: () => React.createElement('section', { 'data-testid': 'same-order-stub' }, '同单报工办理区'),
}));
vi.mock('./DraftPanel', () => ({
  default: () => React.createElement('section', null, '报工草稿区'),
}));
vi.mock('./CorrectionPanel', () => ({
  default: () => React.createElement('section', null, '原报告更正区'),
}));

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ReportingWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useReportingWork.ts'), 'utf-8');
const LIST_SRC = readFileSync(join(HERE, 'ReportingWorklist.tsx'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

// N18 · SHOP-02 人工自动报工与纠正（#/page/reporting）
// 真读数：老库报工明细 307,199 行 / 产出批次 801 张 / 报表承接表全 0。
describe('N18 顶部节点条（报工四节点，当前=报工登记）', () => {
  it('节点定义：当前第 2 节点，前节点只读跳转', () => {
    expect(REPORTING_NODE_STEPS.map(s => s.label)).toEqual(['实际执行', '报工登记', '原报告更正', '报表与工资承接']);
    expect(REPORTING_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([2]);
    expect(REPORTING_NODE_STEPS[0].state).toBe('done');
    expect(REPORTING_NODE_STEPS[0].route).toBe('/page/production');
    expect(REPORTING_STEPPER_GOAL).toBe('实际执行 → 报工登记 → 原报告更正 → 报表与工资承接');
    expect(REPORTING_STEPPER_HINT).toContain('307,199');
    expect(REPORTING_STEPPER_HINT).toContain('801');
    expect(REPORTING_STEPPER_HINT).toContain('0');
  });

  it('首屏渲染节点条：当前节点 2/4、只读说明、相邻只读跳转', () => {
    const html = renderToStaticMarkup(<ReportingWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 2/4');
    expect(html).toContain('aria-current="step"');
    // 共享 NodeStepper：只有相邻前/后节点生成只读跳转；第 1 节点相邻且有 route
    expect(html).toContain('href="#/page/production"');
    expect(html).toContain('其余节点为只读跳转');
  });
});

describe('N18 真报工核对区（读真端点，不拿合成案例充当报工结果）', () => {
  it('渲染真报工面板并给出加载口径（SSR 首屏为读取态，不断言真数）', () => {
    const html = renderToStaticMarkup(<ReportingWorkspace />);
    expect(html).toContain('data-testid="reporting-worklist"');
    expect(html).toContain('报工对象');
    expect(html).toContain('正在核对报工明细与产出批次真数');
    expect(html).toContain('产出批次（output/jobs）');
    expect(html).toContain('报工明细（老库按工序聚合）');
  });

  it('无本地合成样张编号、无禁词', () => {
    const html = renderToStaticMarkup(<ReportingWorkspace />);
    expect(html).not.toContain('DRILL-');
    for (const w of BANNED) expect(html).not.toContain(w);
  });

  it('保留原办理能力：入口仍挂同单报工/草稿/更正三个页签', () => {
    expect(ENTRY_SRC).toContain('SameOrderOutputPlan');
    expect(ENTRY_SRC).toContain('DraftPanel');
    expect(ENTRY_SRC).toContain('CorrectionPanel');
    expect(ENTRY_SRC).toContain("'./reporting.css'");
    const html = renderToStaticMarkup(<ReportingWorkspace />);
    expect(html).toContain('data-testid="same-order-stub"');
    expect(html).toContain('生产单实际报工');
  });
});

describe('N18 源码接线：三端点已接、只读不改状态链、目录无禁词', () => {
  it('方案指定三端点已在报工目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/output/jobs');
    expect(HOOK_SRC).toContain('/api/tnet/page/reporting');
    expect(HOOK_SRC).toContain('/api/tnet/page/reporting-summary');
    expect(HOOK_SRC).toContain('Accept');
    for (const src of [ENTRY_SRC, HOOK_SRC, LIST_SRC]) {
      for (const w of BANNED) expect(src).not.toContain(w);
    }
  });

  it('真报工面板不新增写端点、不改状态链（本卡只做只读核对）', () => {
    expect(LIST_SRC).not.toContain('fetch(');
    expect(LIST_SRC).not.toContain('POST');
    expect(LIST_SRC).not.toMatch(/createJob|reportConfirm|publishReport/);
  });
});
