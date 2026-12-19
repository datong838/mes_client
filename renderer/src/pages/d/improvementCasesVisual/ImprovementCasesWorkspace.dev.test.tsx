import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ImprovementCasesWorkspace, { IC_BOUNDARY } from './ImprovementCasesWorkspace';
import ImprovementCasesRealityReview from './ImprovementCasesRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('ImprovementCasesWorkspace.tsx');
const REVIEW_SRC = readSource('ImprovementCasesRealityReview.tsx');
const HOOK_SRC = readSource('useImprovementCasesReality.ts');
const CSS_SRC = readSource('improvementCases.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N63 MGT-02 跨部门决策与改进闭环（增量改造）', () => {
  it('P16 子链路去重（R35 表判「不动」已有可点形态，重复 NodeStepper 删除）：源码与渲染均无 IC_NODE_STEPS', () => {
    expect(ENTRY_SRC).not.toContain('IC_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('IC_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('IC_STEPPER_HINT');
    const html = renderToStaticMarkup(React.createElement(ImprovementCasesWorkspace));
    expect(html).not.toContain('node-stepper');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('当前节点 1/4');
    // RealityReview 仍挂入口
    expect(ENTRY_SRC).toContain('<ImprovementCasesRealityReview />');
    expect(html).toContain('improvement-cases-reality-review');
  });

  it('页头一句话空态边界（当前为空、去哪办）', () => {
    expect(typeof IC_BOUNDARY).toBe('string');
    expect(IC_BOUNDARY).toContain('现有记录为空');
    expect(IC_BOUNDARY).toContain('改进闭环在对应工作区按事项办理');
    const html = renderToStaticMarkup(React.createElement(ImprovementCasesWorkspace));
    expect(html).toContain('data-testid="ic-boundary"');
    expect(html).toContain(IC_BOUNDARY);
  });

  it('hook 接两个真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/improvement-summary');
    expect(HOOK_SRC).toContain('/api/tnet/page/improvement-journey');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 真实请求（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="improvement-cases-reality-review"');
    expect(REVIEW_SRC).toContain('跨部门决策与改进闭环当前记录（只读查看）');
    for (const label of ['跟进台账', '改进事件', '事项', '计划修订', '措施', '措施结果', '责任接收', '验证', '指标对比', '领域结果关联', '车次台账']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.ic-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(ImprovementCasesWorkspace));
    expect(html).toContain('improvement-cases-reality-review');
  });

  it('表名/全0口径业务化：渲染正文无 transport_trip/九表全 0/真无源/表名', () => {
    const html = renderToStaticMarkup(React.createElement(ImprovementCasesWorkspace));
    const textOnly = html.replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    expect(textOnly).not.toContain('transport_trip');
    expect(textOnly).not.toContain('improvement_');
    expect(textOnly).not.toMatch(/九表全 0|九张表|真无源/);
    expect(textOnly).toContain('改进事项、计划、措施与验证等记录当前均为空');
  });
});
