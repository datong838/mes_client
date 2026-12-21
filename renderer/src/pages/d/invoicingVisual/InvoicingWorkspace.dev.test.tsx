import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import InvoicingWorkspace, { INV_TABS } from './InvoicingWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'InvoicingWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useInvoiceLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'InvoiceLedgerReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

/**
 * P45 · 税票登记页 4 段页内分段页签（R35 修订补注：用户 2026-12-19 拍板可点页签替代整条删除）
 * ①税票登记（可办）②期间审核（只读）③开票（只读台账）④期间重开/更正（只读）——三段如实标只读。
 * 真数 0/102,699/1/10,174 全保留（§2.3）；LEGACY/真列表/真口径/FIN-02 域编号清出可见正文（§2.2）。
 */

describe('P45 · 税票登记 4 段页签（R35 甲档）', () => {
  it('页签常量：4 段带序号，②③④ 标只读（R35 补注）', () => {
    expect(INV_TABS).toHaveLength(4);
    expect(INV_TABS.map((t) => t.label)).toEqual(['① 税票登记', '② 期间审核', '③ 开票', '④ 期间重开/更正']);
    expect(INV_TABS[0].note).not.toContain('只读');
    expect(INV_TABS[1].note).toContain('只读');
    expect(INV_TABS[2].note).toContain('只读');
    expect(INV_TABS[3].note).toContain('只读');
  });

  it('页签括注无开发口径（LEGACY/真列表/真口径/覆盖控制——§2.2）', () => {
    for (const t of INV_TABS) {
      expect(t.note).not.toMatch(/LEGACY|真列表|真口径|覆盖控制|老库|新库/);
    }
  });

  it('首屏渲染 4 个页签按钮（role=tab，默认① aria-selected）', () => {
    const html = renderToStaticMarkup(<InvoicingWorkspace />);
    expect(html).toMatch(/role="tablist"[^>]*aria-label="本页办理步骤"/);
    // 2026-12-21：全页 role=tab 不止本页办理步骤 4 个（invoice-tabs 也已补语义），
    // 断言限定在「本页办理步骤」tablist 内的 4 个
    const stepBlock = html.match(/role="tablist"[^>]*aria-label="本页办理步骤"[\s\S]*?<\/div>/)?.[0] ?? '';
    const tabs = stepBlock.match(/<button[^>]*role="tab"/g) ?? [];
    expect(tabs).toHaveLength(4);
    const sel = html.match(/<button[^>]*aria-selected="true"[^>]*>[\s\S]*?<strong>([^<]+)<\/strong>/);
    expect(sel?.[1]).toBe('① 税票登记');
  });

  it('不再渲染子链路节点条（R35 取代初版整条删除：删节点条换页签）', () => {
    const html = renderToStaticMarkup(<InvoicingWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 1/4');
    expect(html).not.toContain('其余节点为只读跳转');
  });

  it('页头一句话说清本页只读边界（§2.1）', () => {
    const html = renderToStaticMarkup(<InvoicingWorkspace />);
    expect(html).toContain('本页只读核对外开税票与原债务分量');
  });
});

describe('P45 税票与期间真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<InvoicingWorkspace />);
    expect(html).toContain('data-testid="invoice-ledger-review"');
    expect(html).toContain('税票与期间真数据');
  });

  it('保留原真口径与办理能力（useInvoicingSummary + 登记/作废/期间面板）', () => {
    expect(ENTRY_SRC).toContain('useInvoicingSummary');
    expect(ENTRY_SRC).toContain('InvoicePeriodPanel');
    const html = renderToStaticMarkup(<InvoicingWorkspace />);
    expect(html).toContain('税票登记与期间审核');
  });

  it('真数口径句保留 102,699/10,174（§2.3 数字不动——真数 hook 与核对面板仍取这些数）', () => {
    const HOOK2_SRC = readFileSync(join(HERE, 'useInvoicingSummary.ts'), 'utf-8');
    expect(HOOK2_SRC).toContain('102,699');
    expect(PANEL_SRC).toContain('102,699');
    expect(PANEL_SRC).toContain('10,174');
  });
});

describe('P45 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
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

  it('可见正文无 LEGACY/真列表/真口径/覆盖控制/FIN-02 域编号（§6 验收点 2，设计核查折叠除外）', () => {
    const html = renderToStaticMarkup(<InvoicingWorkspace />);
    // kicker 域编号 FIN-02 应已移除
    expect(html).not.toContain('FIN-02');
    expect(html).not.toContain('真口径');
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
