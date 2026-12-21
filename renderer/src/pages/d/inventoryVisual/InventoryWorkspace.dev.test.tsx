import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import InventoryWorkspace, { INV_TABS } from './InventoryWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'InventoryWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useInventoryLots.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'InventoryLotReview.tsx'), 'utf-8');
const SUMMARY_SRC = readFileSync(join(HERE, '..', 'shared', 'useTodaySummaries.ts'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];
const stripComments = (src: string) => src.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');

/**
 * P06 · WH-02 库存作业与领退（#/page/inventory）
 * 方案 2026-12-19 R35 补注 → 甲档 4 段可点页签（①库存批次 ②移位 ③领退 ④库存账）；口径业务化/真值下沉折叠/占位说明照旧。
 */
describe('P06 · R35 甲档 4 段页签（替代全死节点条）', () => {
  it('页签常量：4 段带序号与括注，括注无开发口径', () => {
    expect(INV_TABS).toHaveLength(4);
    expect(INV_TABS.map((t) => t.label)).toEqual(['① 库存批次', '② 移位', '③ 领退', '④ 库存账']);
    for (const t of INV_TABS) {
      expect(t.note).not.toMatch(/新库|老库|真口径|LEGACY|inventory_balance|6,413|8,482/);
    }
  });

  it('首屏渲染 4 个页签按钮（role=tab + aria-selected 默认 ①），不再渲染节点条', () => {
    const html = renderToStaticMarkup(<InventoryWorkspace />);
    expect(html).toMatch(/role="tablist"[^>]*aria-label="本页办理步骤"/);
    const i = html.indexOf('aria-label="本页办理步骤"');
    const seg = html.slice(i, html.indexOf('</div>', i));
    expect((seg.match(/role="tab"/g) ?? [])).toHaveLength(4);
    const sel = seg.match(/aria-selected="true"[^>]*>[\s\S]*?<strong>([^<]+)<\/strong>/);
    expect(sel?.[1]).toBe('① 库存批次');
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('本页办理动作');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).toContain('当前可查到真实库存批次与历史出库记录；本页按批次核对实物，移位、领退与库存账分别按各自记录办理。');
    expect(html).not.toMatch(/LEGACY|inventory_balance|真口径|老库/);
  });

  it('四段落点：① 批次面板 / ② 移位（move）/ ③ 领退（二级办理区 + AI 块）/ ④ 库存账', () => {
    expect(ENTRY_SRC).toContain('presetAction="move"');
    expect(ENTRY_SRC).toContain('presetAction="issue"');
    const batchHtml = renderToStaticMarkup(<InventoryWorkspace />);
    expect(batchHtml).not.toContain('data-testid="inventory-lot-review"');
    expect(batchHtml).toContain('库存批次档案');
    const moveHtml = renderToStaticMarkup(<InventoryWorkspace initialStep="move" />);
    expect(moveHtml).toContain('当前库存任务');
    expect(moveHtml).toContain('库存作业与领退');
    const issueHtml = renderToStaticMarkup(<InventoryWorkspace initialStep="issue" />);
    expect(issueHtml).toContain('生产单余料退库');
    expect(issueHtml).toContain('库存移位、领退与定义');
    expect(issueHtml).toContain('按生产单核余料与退库');
    expect(issueHtml).toContain('按真实库位与预约办理移位、领退、保管接力');
    expect(issueHtml).toContain('AI 辅助核对 · 同单退料');
    const accHtml = renderToStaticMarkup(<InventoryWorkspace initialStep="account" />);
    expect(accHtml).toContain('数据说明');
    expect(accHtml).toContain('库存余额记录');
    expect(accHtml).toContain('历史记录');
    expect(accHtml).toContain('预约 0');
  });
});

describe('P06 库存批次真数据核对区（真值下沉折叠、口径业务化）', () => {
  it('R23：页签①只留一份批次档案（重复的只读小表已删），给出批次口径', () => {
    const html = renderToStaticMarkup(<InventoryWorkspace />);
    expect(html).not.toContain('data-testid="inventory-lot-review"');
    expect(html).toContain('库存批次档案');
    expect(html).toContain('批次档案');
  });

  it('批次表占位说明：物料名未带出、只核批次事实、不造物料名', () => {
    expect(PANEL_SRC).toContain('当前批次有真实批号与质量状态，物料名称尚未随批次带出，显示为未关联；此处只核批次事实，不补造物料信息。');
    expect(PANEL_SRC).toContain('<details');
    expect(PANEL_SRC).toContain('<summary>数据说明</summary>');
    expect(PANEL_SRC).not.toContain('默认_item');
  });

  it('底数句业务化：去掉 老库/LEGACY/表名 口径，真值 0 保留在数据说明', () => {
    const hookFnIdx = HOOK_SRC.indexOf('export function describeInventoryLots');
    const hookFn = HOOK_SRC.slice(hookFnIdx, hookFnIdx + 600);
    expect(hookFn).toContain('当前系统内可查材料批次');
    expect(hookFn).toContain('库存余额记录');
    expect(hookFn).toContain('历史记录');
    expect(hookFn).not.toMatch(/老库|真数据|LEGACY|inventory_balance/);
    const invFnIdx = SUMMARY_SRC.indexOf('export function describeInventory');
    const invFn = SUMMARY_SRC.slice(invFnIdx, invFnIdx + 500);
    expect(invFn).toContain('库存余额记录');
    expect(invFn).toContain('历史记录');
    expect(invFn).not.toMatch(/LEGACY|真口径/);
    const entryNoComments = stripComments(ENTRY_SRC);
    expect(entryNoComments).not.toMatch(/老库|真口径/);
  });

  it('保留原办理能力：IvRealSummary + 两办理区 + 入口逻辑未删', () => {
    expect(ENTRY_SRC).toContain('useInventorySummary');
    expect(ENTRY_SRC).toContain('SameOrderMaterialReturn');
    expect(ENTRY_SRC).toContain('IndependentInventoryWorkspace');
    const issueHtml = renderToStaticMarkup(<InventoryWorkspace initialStep="issue" />);
    expect(issueHtml).toContain('生产单余料退库');
    expect(issueHtml).toContain('库存移位、领退与定义');
  });
});

describe('P06 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在库存目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/inventory-lots');
    expect(HOOK_SRC).toContain('/api/tnet/page/inventory-summary');
    expect(HOOK_SRC).toContain('Accept');
  });

  it('核对面板只读：无写端点、不登记移位/领退', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/inventory\/issue|inventory\/return|inventory\/move/);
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
