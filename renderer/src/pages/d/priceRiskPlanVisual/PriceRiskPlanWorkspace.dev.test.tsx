import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PriceRiskPlanWorkspace, { PR_TABS, PR_BOUNDARY } from './PriceRiskPlanWorkspace';
import PriceRiskPlanRealityReview from './PriceRiskPlanRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('PriceRiskPlanWorkspace.tsx');
const REVIEW_SRC = readSource('PriceRiskPlanRealityReview.tsx');
const HOOK_SRC = readSource('usePriceRiskPlanReality.ts');
const CSS_SRC = readSource('priceRiskPlan.css');
const BANNED = ['临时', '测试', '示例', 'mock', 'Mock', 'DRILL-'];

describe('P14 MGT-03 价格敞口套保与资金计划（R35 甲档页签 + 实现状态口径清除）', () => {
  it('子链路整条不画：源码与渲染均无 NodeStepper/PR_NODE_STEPS', () => {
    expect(ENTRY_SRC).not.toContain('PR_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('PR_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('PR_STEPPER_HINT');
    const html = renderToStaticMarkup(React.createElement(PriceRiskPlanWorkspace));
    expect(html).not.toContain('node-stepper');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('当前节点 1/4');
  });

  it('R35 甲档：4 段可点页签（价格主数据/风险计划/套保平仓/资金计划→页内既有任务区）', () => {
    expect(PR_TABS).toHaveLength(4);
    expect(PR_TABS.map((t) => t.label)).toEqual([
      '① 价格主数据',
      '② 风险计划',
      '③ 套保平仓',
      '④ 资金计划',
    ]);
    for (const t of PR_TABS) expect(t.note.length).toBeGreaterThan(4);
    const html = renderToStaticMarkup(React.createElement(PriceRiskPlanWorkspace));
    expect(html).toMatch(/role="tablist"[^>]*aria-label="本页办理步骤"/);
    const i = html.indexOf('aria-label="本页办理步骤"');
    const seg = html.slice(i, html.indexOf('</div>', i));
    expect((seg.match(/role="tab"/g) ?? [])).toHaveLength(4);
    // 默认① 价格主数据（对应默认任务 price）
    expect(seg).toMatch(/aria-selected="true"[^>]*>[\s\S]*?<strong>① 价格主数据<\/strong>/);
    // 页内既有任务导航仍在
    expect(html).toContain('aria-label="经营风险任务"');
  });

  it('页头一句话只读边界（写动作未开放的业务边界话）', () => {
    expect(typeof PR_BOUNDARY).toBe('string');
    expect(PR_BOUNDARY).toContain('只读对照价格、敞口与资金计划');
    expect(PR_BOUNDARY).toContain('本页不发送交易或付款指令');
    const html = renderToStaticMarkup(React.createElement(PriceRiskPlanWorkspace));
    expect(html).toContain('data-testid="pr-boundary"');
    expect(html).toContain(PR_BOUNDARY);
  });

  it('实现状态口径清除：渲染正文无 handler/未注册/21 表/命令码/真口径/无客户报价单表', () => {
    const html = renderToStaticMarkup(React.createElement(PriceRiskPlanWorkspace));
    expect(html).not.toContain('handler');
    expect(html).not.toContain('未注册');
    expect(html).not.toContain('21 表');
    expect(html).not.toContain('price.approveObservation');
    expect(html).not.toContain('exposure.publishSnapshot');
    expect(html).not.toContain('hedge.recordTrade');
    expect(html).not.toContain('hedge.approveTrade');
    expect(html).not.toContain('hedge.allocateCloseLegs');
    expect(html).not.toContain('真口径');
    expect(html).not.toContain('无客户报价单表');
    // 命令码只留在代码（run 逻辑）里，不渲染
    expect(ENTRY_SRC).toContain("command:'price.approveObservation'");
  });

  it('页头 hint 与待办说明改业务话（写动作尚未开放）', () => {
    const html = renderToStaticMarkup(React.createElement(PriceRiskPlanWorkspace));
    expect(html).toContain('套保成交、平仓与资金计划的写动作尚未开放');
    expect(html).toContain('客户报价单暂无可用来源');
    expect(html).toContain('本页按现有记录展示价格与计划对照，不代表真实价格承诺或成交');
  });

  it('hook 接三个真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/price-master-summary');
    expect(HOOK_SRC).toContain('/api/tnet/page/priceRiskPlan');
    expect(HOOK_SRC).toContain('/api/tnet/page/priceRiskPlan/plan');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('面板声明只读核对区与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="price-risk-plan-reality-review"');
    expect(REVIEW_SRC).toContain('价格敞口套保与资金计划当前记录（只读查看）');
    for (const label of ['产品价', '审核通过价', '销售价', '价格风险计划', '资金计划']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.pr-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(PriceRiskPlanWorkspace));
    expect(html).toContain('price-risk-plan-reality-review');
  });
});
