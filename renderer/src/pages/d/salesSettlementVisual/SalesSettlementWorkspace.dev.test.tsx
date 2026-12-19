import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import SalesSettlementWorkspace, { SST_NODE_STEPS, SST_STEPPER_GOAL, SST_STEPPER_HINT, SST_BOUNDARY } from './SalesSettlementWorkspace';

// 包壳内 8 个结算案例面板是重型办理区（本卡不改它们）。SSR 下用 stub 隔离，
// 单测只验证 N43 增量部分（节点条 + 来源核对区）与包壳接线。
vi.mock('./SourcePreparationPanel', () => ({ default: () => React.createElement('section', null, '来源准备面板') }));
vi.mock('./SettlementCasePanel', () => ({ default: () => React.createElement('section', null, '结算案例面板') }));
vi.mock('./FixedTotalCasePanel', () => ({ default: () => React.createElement('section', null, '固定总额面板') }));
vi.mock('./AcceptanceCasePanel', () => ({ default: () => React.createElement('section', null, '多接受面板') }));
vi.mock('./ServiceCasePanel', () => ({ default: () => React.createElement('section', null, '服务面板') }));
vi.mock('./AcceptedQuoteCasePanel', () => ({ default: () => React.createElement('section', null, '接受报价面板') }));

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'SalesSettlementWorkspace.tsx'), 'utf-8');
const REVIEW_SRC = readFileSync(join(HERE, 'SettlementSourceReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N43 · FIN-01 销售结算与来源（#/page/sales-settlement）
describe('N43 顶部节点条（结算四节点，当前=来源准备）', () => {
  it('节点定义：当前第 1 节点', () => {
    expect(SST_NODE_STEPS.map(s => s.label)).toEqual(['来源准备', '价税确认', '结算登记', '开票收款']);
    expect(SST_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(SST_STEPPER_GOAL).toBe('来源准备 → 价税确认 → 结算登记 → 开票收款');
    expect(SST_STEPPER_HINT).toContain('31,734');
    expect(SST_STEPPER_HINT).toContain('102,699');
    expect(SST_STEPPER_HINT).toContain('0');
  });

  it('P48：跨域错链子链路不再渲染，边界句在页；可见正文无域号/表名/真口径', () => {
    const html = renderToStaticMarkup(<SalesSettlementWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 1/4');
    expect(html).not.toContain('aria-current="step"');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).toContain('data-testid="sst-boundary"');
    expect(SST_BOUNDARY).toContain('只读核对真实结算来源与价税');
    expect(SST_BOUNDARY).toContain('结算登记、开票、收款核销分别在其他页办理');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    // 常量保留导出（不渲染）
    expect(SST_NODE_STEPS[0].route).toBe('/page/transport-delivery');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['FIN-01', 'N43', 'trade_settlement', 'settlement_allocation', '本页真口径', '无承载表']) expect(txt).not.toContain(w);
    expect(ENTRY_SRC).toContain('DesignTool');
  });
});

describe('N43 结算来源真对象区（读真端点，不拿案例充当来源）', () => {
  it('渲染来源核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<SalesSettlementWorkspace />);
    expect(html).toContain('data-testid="settlement-source-review"');
    expect(html).toContain('结算来源');
    expect(html).toContain('正在核对结算来源记录');
  });

  it('保留原办理能力：8 个任务包页签与来源/案例面板入口仍在', () => {
    expect(ENTRY_SRC).toContain('settlement-package-tabs');
    expect(ENTRY_SRC).toContain('SstRealSummary');
    expect(ENTRY_SRC).toContain('useSalesSettlementSummary');
    const html = renderToStaticMarkup(<SalesSettlementWorkspace />);
    expect(html).toContain('已有销售与接受来源任务');
    expect(html).toContain('固定总额订单分批结算');
  });
});

describe('N43 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在结算目录调真实请求', () => {
    expect(REVIEW_SRC).toContain('/api/tnet/page/settlement-sources');
    expect(REVIEW_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('useSalesSettlementSummary');
  });

  it('核对面板只读：无写端点、historyComplete 如实', () => {
    expect(REVIEW_SRC).not.toContain('POST');
    expect(REVIEW_SRC).not.toMatch(/createSettlement|confirmSettlement|publishSettlement/);
    expect(REVIEW_SRC).toContain('historyComplete');
  });

  it('新增文件无 DRILL 样张、无禁词', () => {
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });
});
