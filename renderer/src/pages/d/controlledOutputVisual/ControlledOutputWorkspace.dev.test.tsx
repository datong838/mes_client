import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ControlledOutputWorkspace, { CO_BOUNDARY } from './ControlledOutputWorkspace';
import ReportingRealityReview from './ReportingRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('ControlledOutputWorkspace.tsx');
const REVIEW_SRC = readSource('ReportingRealityReview.tsx');
const HOOK_SRC = readSource('useReportingReality.ts');
const CSS_SRC = readSource('output.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N54 DOC-03 报表模板与受控输出（增量改造）', () => {
  it('P19 子链路去重：源码与渲染均无 CO_NODE_STEPS/NodeStepper', () => {
    expect(ENTRY_SRC).not.toContain('CO_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('CO_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('CO_STEPPER_HINT');
    const html = renderToStaticMarkup(React.createElement(ControlledOutputWorkspace));
    expect(html).not.toContain('node-stepper');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('当前节点 1/4');
    // 两个 RealityReview 仍挂入口
    expect(ENTRY_SRC).toContain('<ReportingRealityReview />');
    expect(ENTRY_SRC).toContain('<ControlledOutputRealityReview />');
    expect(html).toContain('reporting-reality-review');
  });

  it('页头一句话只读范围说明', () => {
    expect(typeof CO_BOUNDARY).toBe('string');
    expect(CO_BOUNDARY).toContain('只读核对报表模板与数据集底数');
    expect(CO_BOUNDARY).toContain('在对应页签办理');
    const html = renderToStaticMarkup(React.createElement(ControlledOutputWorkspace));
    expect(html).toContain('data-testid="co-boundary"');
    expect(html).toContain(CO_BOUNDARY);
  });

  it('hook 接三个真实只读端点（含 controlled-outputs，无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/report-templates');
    expect(HOOK_SRC).toContain('/api/tnet/controlled-outputs');
    expect(HOOK_SRC).toContain('/api/tnet/page/reporting-summary');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 与 /api/tnet/controlled-outputs（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/controlled-outputs');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="reporting-reality-review"');
    expect(REVIEW_SRC).toContain('数据模板与受控输出 · 报表侧当前记录（只读查看）');
    for (const label of ['报表模板', '受控输出', '报表定义', '数据集', '数据快照', '受控状态', '执行绑定', '工资单']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.rep-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(ControlledOutputWorkspace));
    expect(html).toContain('reporting-reality-review');
  });

  it('口径业务化：渲染正文无表名/新库/老库/真口径', () => {
    const html = renderToStaticMarkup(React.createElement(ControlledOutputWorkspace));
    const textOnly = html.replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    for (const w of ['report_definition','report_dataset_revision','report_execution_binding','report_output_','新库','老库','真口径','只做只读核对']) {
      expect(textOnly).not.toContain(w);
    }
    // AI 页签联动脚本仍在（E12）
    expect(ENTRY_SRC).toContain('outputAiFocus');
    expect(ENTRY_SRC).toContain('outputAiHandoff');
  });
});
