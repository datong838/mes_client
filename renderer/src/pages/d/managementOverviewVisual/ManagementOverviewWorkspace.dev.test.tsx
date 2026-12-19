import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ManagementOverviewWorkspace, { MO_BOUNDARY } from './ManagementOverviewWorkspace';
import ManagementOverviewRealityReview from './ManagementOverviewRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('ManagementOverviewWorkspace.tsx');
const REVIEW_SRC = readSource('ManagementOverviewRealityReview.tsx');
const HOOK_SRC = readSource('useManagementOverviewReality.ts');
const CSS_SRC = readSource('managementOverview.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N62 MGT-01 经营指标与风险解释（增量改造）', () => {
  it('P15 子链路去重：源码与渲染均无 NodeStepper/MO_NODE_STEPS', () => {
    expect(ENTRY_SRC).not.toContain('MO_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('MO_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('MO_STEPPER_HINT');
    const html = renderToStaticMarkup(React.createElement(ManagementOverviewWorkspace));
    expect(html).not.toContain('node-stepper');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('当前节点 1/4');
    // RealityReview 仍挂在入口
    expect(ENTRY_SRC).toContain('<ManagementOverviewRealityReview />');
    expect(html).toContain('management-overview-reality-review');
  });

  it('页头一句话只读边界（只读什么、去哪办）', () => {
    expect(typeof MO_BOUNDARY).toBe('string');
    expect(MO_BOUNDARY).toContain('只读核对经营指标与风险解释的当前底数');
    expect(MO_BOUNDARY).toContain('改进事项、资金计划在相邻工作区办理');
    const html = renderToStaticMarkup(React.createElement(ManagementOverviewWorkspace));
    expect(html).toContain('data-testid="mo-boundary"');
    expect(html).toContain(MO_BOUNDARY);
  });

  it('hook 接真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/management-overview-reality');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 真实请求（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('面板声明只读核对与 testid，覆盖 9 项指标标签', () => {
    expect(REVIEW_SRC).toContain('data-testid="management-overview-reality-review"');
    expect(REVIEW_SRC).toContain('经营指标与风险解释当前记录（只读查看）');
    for (const label of ['客户未发量', '完工产量', '质量待处置', '库存', '客户往来余额', '成本', '能源', '停机', '风险吨']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.mo-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(ManagementOverviewWorkspace));
    expect(html).toContain('management-overview-reality-review');
  });

  it('取值状态口径业务化：渲染正文无 known/zero/源表为空/真值/表名', () => {
    const html = renderToStaticMarkup(React.createElement(ManagementOverviewWorkspace));
    // 英文取值状态断言到 class/文本两处：class 由样式控制（mgo-state-unknown 合法），正文文本不出现英文词
    const textOnly = html.replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    expect(textOnly).not.toMatch(/\bknown\b|\bzero\b/);
    expect(textOnly).not.toContain('management-overview-reality');
    expect(html).not.toContain('源表为空');
    expect(html).not.toContain('已接真值');
    expect(html).not.toContain('improvement_metric_comparison');
    expect(html).toContain('9 项指标中 3 项有当前数据、5 项暂无来源、1 项来源待齐');
  });
});
