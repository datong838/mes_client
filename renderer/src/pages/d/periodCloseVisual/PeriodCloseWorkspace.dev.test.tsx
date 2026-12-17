import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PeriodCloseWorkspace, { PC_NODE_STEPS, PC_STEPPER_GOAL, PC_STEPPER_HINT } from './PeriodCloseWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'PeriodCloseWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'usePeriodReopen.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'AuditPeriodReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N42 · FIN-06 期间结账与受控更正（#/page/period-close）
describe('N42 顶部节点条（期间关账四节点，当前=期间关账）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(PC_NODE_STEPS.map(s => s.label)).toEqual(['期间关账', '预检核对', '结账', '受控更正']);
    expect(PC_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(PC_STEPPER_GOAL).toBe('期间关账 → 预检核对 → 结账 → 受控更正');
    expect(PC_STEPPER_HINT).toContain('84 个期间结账标志全 0');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<PeriodCloseWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N42 真会计期间核对区（读真端点，不拿合成演练当结账结果）', () => {
  it('渲染真会计期间核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<PeriodCloseWorkspace />);
    expect(html).toContain('data-testid="period-audit-review"');
    expect(html).toContain('现有会计期间与盘点 / 入库真数');
    expect(html).toContain('正在核对库内会计期间与盘点、入库真数');
  });

  it('保留原真口径与办理能力（PeriodRealSummary + 三动作 + 原维度）', () => {
    expect(ENTRY_SRC).toContain('PeriodRealSummary');
    expect(ENTRY_SRC).toContain('usePeriodCloseSummary');
    expect(ENTRY_SRC).toContain('DocumentFreeze');
    const html = renderToStaticMarkup(<PeriodCloseWorkspace />);
    expect(html).toContain('期间结账与受控更正');
    expect(html).toContain('查看期间任务');
  });
});

describe('N42 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在期间结账目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/periodReopen');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('usePeriodCloseSummary');
  });

  it('核对面板只读：无写端点、不登记结账/重开', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/closePeriod|reopenGrant|correctionPlan/);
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
