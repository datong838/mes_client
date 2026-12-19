import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import ReportingWorkspace, { REPORTING_BOUNDARY } from './ReportingWorkspace';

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
// P23 方案 §2.3 要求保留「本地办理演示」边界标注，演示/示例 不再作禁词；
// 其余禁词（临时/测试/mock）继续守住。
const BANNED = ['临时', '测试', 'mock', 'Mock'];

// P23 · SHOP-02 人工自动报工与纠正（#/page/reporting）
// 子链路 4 节点整条不画；域编号/技术词业务化；真数 vs 演示边界集中；三办理页签保留。
describe('P23 子链路去重与本地演示边界（报工页）', () => {
  it('首屏不再渲染子链路节点条，也不出现只读跳转说明', () => {
    const html = renderToStaticMarkup(<ReportingWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).not.toContain('子链路');
    expect(html).toContain('data-testid="reporting-boundary"');
    expect(REPORTING_BOUNDARY).toContain('报表');
  });

  it('可见正文无域编号 SHOP-02 / SHOP-01 与老库口径；技术词清零', () => {
    const html = renderToStaticMarkup(<ReportingWorkspace />).replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['SHOP-02', 'SHOP-01', '老库', 'birth4', 'body2', 'canonical', 'DocRef', 'source.captureEvent']) {
      expect(txt).not.toContain(w);
    }
    // 仅源码注释/设计核查区保留域编号
    expect(ENTRY_SRC).toContain('SHOP-02');
    expect(ENTRY_SRC).toContain('DesignTool');
  });

  it('真数区与本地办理演示区各有边界说明', () => {
    const html = renderToStaticMarkup(<ReportingWorkspace />);
    expect(html).toContain('data-testid="reporting-demo-boundary"');
    expect(html).toContain('上方为真实报工记录');
    expect(html).toContain('下方为本地办理演示');
    expect(html).toContain('不提交正式报工');
  });

  it('本页办理三页签保留在入口，不因删子链路改动办理路线', () => {
    const html = renderToStaticMarkup(<ReportingWorkspace />);
    expect(html).toContain('生产单实际报工');
    expect(html).toContain('编制报工草稿');
    expect(html).toContain('原报告更正');
    expect(ENTRY_SRC).not.toContain('REPORTING_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
  });
});

describe('N18 真报工核对区（读真端点，不拿合成案例充当报工结果）', () => {
  it('渲染真报工面板并给出加载口径（SSR 首屏为读取态，不断言真数）', () => {
    const html = renderToStaticMarkup(<ReportingWorkspace />);
    expect(html).toContain('data-testid="reporting-worklist"');
    expect(html).toContain('报工对象');
    expect(html).toContain('正在核对报工明细与产出批次真数');
    expect(html).toContain('产出批次');
    expect(html).toContain('报工明细（按工序汇总）');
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
