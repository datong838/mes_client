import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LedgerWorkspace, LEDGER_SEGMENTS } from './LedgerWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROUTER_SRC = readFileSync(join(HERE, '..', 'router.tsx'), 'utf-8');

/**
 * G-WH-1 方向 A · 仓储账表合并页（用户 2026-12-20 拍板）
 * 六本账表合并为一页，页内 6 段按库存链顺序切内容不跳页；旧路由直达各分段；不再各排一套跨页页签/库存链。
 */
describe('G-WH-1 方向 A · 仓储账表合并页', () => {
  it('六本账表按库存链顺序：收 → 统计 → 平衡 → 领料 → 用料 → 盘点', () => {
    expect(LEDGER_SEGMENTS.map((s) => s.label)).toEqual([
      '材料入库台账',
      '物料收发统计',
      '物料收发平衡',
      '现场领料与材料出库',
      '现场用料',
      '盘点差异',
    ]);
    expect(LEDGER_SEGMENTS.map((s) => s.path)).toEqual([
      '/stock/receipts',
      '/stock/material-flow',
      '/stock/flow-balance',
      '/more/shop-material-pick',
      '/more/shop-material-use',
      '/more/stocktake-variance',
    ]);
    // 每个分段都有小字说明，供页内 tab 与主链三段式共用（不各写一套）
    expect(LEDGER_SEGMENTS.every((s) => s.note.length > 0)).toBe(true);
  });

  it('渲染 6 个分段按钮（role=tab，仅当前分段选中），不再渲染旧跨页页签条与各页自写库存链', () => {
    const html = renderToStaticMarkup(<LedgerWorkspace initial="/stock/receipts" />);
    expect(html).toContain('role="tablist"');
    expect((html.match(/role="tab"/g) ?? []).length).toBe(6);
    expect((html.match(/aria-selected="true"/g) ?? []).length).toBe(1);
    expect(html).toContain('aria-label="仓储账表内容"');
    expect(html).toContain('材料入库台账');
    // 与库存作业页同款：序号 + 名称 + 一句话说明的页内 tab，不是按钮组
    expect(html).toContain('① 材料入库台账');
    expect(html).toContain('谁送的、进了哪个仓、多少量多少钱');
    expect(html).toContain('class="ledger-step-note"');
    expect(html).toContain('本页从库存作业页 ④ 库存账 进入；完成后到「物料收发统计」。');
    // 旧跨页页签条（.workspace-sections 锚点）与各页自写的「库存链」小链已撤，页内只留一条分段条
    expect(html).not.toContain('workspace-sections');
    expect(html).not.toContain('journey-hint');
  });

  it('从其他账表路由进入时初始分段跟随路由（旧链接/收藏照常落到对应账表）', () => {
    const html = renderToStaticMarkup(<LedgerWorkspace initial="/more/shop-material-pick" />);
    expect(html).toContain('data-ledger-active="/more/shop-material-pick"');
    expect((html.match(/aria-selected="true"/g) ?? []).length).toBe(1);
    expect(html).toContain('现场领料与材料出库');
  });

  it('路由表把 6 条账表路由都接到合并页，旧路由可达', () => {
    for (const seg of LEDGER_SEGMENTS) {
      expect(ROUTER_SRC).toContain(`<LedgerWorkspace initial="${seg.path}" />`);
    }
  });

  it('6 个账表组件都支持 embedded：合并页内不再自渲染旧跨页页签（避免同页两套分段）', () => {
    const files = [
      'pages/d/inventory/inventory.tsx',
      'pages/d/materialStats/materialStats.tsx',
      'pages/d/productFlowBalance/productFlowBalance.tsx',
      'pages/h/shopMaterialPickDraft/shopMaterialPickDraft.tsx',
      'pages/h/shopMaterialUse/shopMaterialUse.tsx',
      'pages/d/stocktakeVariance/stocktakeVariance.tsx',
    ];
    for (const rel of files) {
      const src = readFileSync(join(HERE, '..', rel), 'utf-8');
      expect(src, rel).toMatch(/embedded/);
      // tabs 只在未 embedded（独立渲染）时传入；合并页内由 LedgerWorkspace 统一下发分段条
      expect(src, rel).toMatch(/tabs=\{(?:props\.)?embedded \? undefined : \[/);
      // 各页自写「库存链」steps 提示已撤（前后关系只在顶部主链路一处）
      expect(src, rel).not.toMatch(/stepLabel=\{\{\s*title:\s*'库存链'/);
    }
  });
});
