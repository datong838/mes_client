import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import InvoicingWorkspace, { INV2_NODE_STEPS, INV2_STEPPER_GOAL, INV2_STEPPER_HINT } from './InvoicingWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'InvoicingWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useInvoiceLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'InvoiceLedgerReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N44 · FIN-02 税票登记与期间审核（#/page/invoicing）
describe('N44 顶部节点条（税票四节点，当前=税票登记）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(INV2_NODE_STEPS.map(s => s.label)).toEqual(['税票登记', '期间审核', '开票', '期间重开/更正']);
    expect(INV2_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(INV2_STEPPER_GOAL).toBe('税票登记 → 期间审核 → 开票 → 期间重开/更正');
    expect(INV2_STEPPER_HINT).toContain('102,699');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<InvoicingWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N44 税票与期间真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<InvoicingWorkspace />);
    expect(html).toContain('data-testid="invoice-ledger-review"');
    expect(html).toContain('税票与期间真数据');
    expect(html).toContain('正在核对税票与期间真数据');
  });

  it('保留原真口径与办理能力（useInvoicingSummary + 登记/作废/期间面板）', () => {
    expect(ENTRY_SRC).toContain('useInvoicingSummary');
    expect(ENTRY_SRC).toContain('InvoicePeriodPanel');
    const html = renderToStaticMarkup(<InvoicingWorkspace />);
    expect(html).toContain('税票登记与期间审核');
  });
});

describe('N44 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在税票目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/invoicing-summary');
    expect(HOOK_SRC).toContain('/api/tnet/page/invoicing/invoices');
    expect(HOOK_SRC).toContain('/api/tnet/page/invoiceHistory');
    expect(HOOK_SRC).toContain('Accept');
  });

  it('核对面板只读：无写端点、不登记税票/期间', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/invoice\/create|registerIssued|invoice\/void/);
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
