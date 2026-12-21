import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import StocktakeWorkspace from './StocktakeWorkspace';
import StocktakeWorkspaceView, {
  OPENING_PAGE_SIZE,
  openingBatchMissing,
  STOCKTAKE_ACTIONS,
  STOCKTAKE_ROUTE_STEPS,
  STOCKTAKE_STATUS_FILTERS,
  stocktakeStatusText,
  type StocktakeViewProps,
} from './StocktakeWorkspaceView';
import {
  fetchOpeningStocktake,
  fetchStocktakeDetail,
  fetchStocktakeVariance,
  fetchStocktakes,
  OPENING_STOCKTAKE_ENDPOINT,
  STOCKTAKES_ENDPOINT,
  statusQueryOf,
  type JsonFetcher,
  type OpeningStocktakeResponse,
  type StocktakeDetail,
  type StocktakeListResponse,
  type StocktakeVarianceListResponse,
} from './stocktakeApi';

// 以下样本取自 2026-12-17 真实接口返回：
// GET /api/tnet/stocktakes → { items: [], total: 0, page: 1, pageSize: 20 }
// GET /api/tnet/stocktake-variance → { items: [], total: 0, page: 1, pageSize: 20 }
// GET /api/tnet/page/opening-stocktake?pageSize=3 →
//   total=3235；summary = rows 3235 / batches 1037 / locations 46 / totalQty 895490 / noStation 693 / unit kg
//   warehouses = 初始 1668 / 仓库1 845 / (空) 693 / 二楼 12 / 雨棚 12 / "" 5
const EMPTY_STOCKTAKES: StocktakeListResponse = { items: [], total: 0, page: 1, pageSize: 20 };
const EMPTY_VARIANCE: StocktakeVarianceListResponse = { items: [], total: 0, page: 1, pageSize: 20 };

const OPENING: OpeningStocktakeResponse = {
  items: [
    {
      id: '0#仓库1-A5#XD-01-0054#0',
      wh: '仓库1',
      loc: 'A5',
      batch: null,
      batchSuspect: true,
      material: 'SQ102A外管',
      materialCode: 'XD-01-0054',
      spec: '1016.5',
      color: '坯料',
      mat: null,
      qty: 413,
      unit: 'kg',
      price: null,
      amount: null,
      initQty: 0,
      inQty: 413,
      outQty: 0,
      weight: 301.49,
    },
    {
      id: '0#仓库1-A5#XD-01-0060#1',
      wh: '仓库1',
      loc: 'A5',
      batch: null,
      batchSuspect: true,
      material: 'SQ102H外管',
      materialCode: 'XD-01-0060',
      spec: '1012.9',
      color: '坯料',
      mat: null,
      qty: 231,
      unit: 'kg',
      price: null,
      amount: null,
      initQty: 0,
      inQty: 231,
      outQty: 0,
      weight: 187.8,
    },
  ],
  total: 3235,
  page: 1,
  pageSize: 3,
  summary: { rows: 3235, batches: 1037, locations: 46, totalQty: 895490, noStation: 693, unit: 'kg' },
  warehouses: [
    { name: '初始', rows: 1668 },
    { name: '仓库1', rows: 845 },
    { name: null, rows: 693 },
    { name: '二楼', rows: 12 },
    { name: '雨棚', rows: 12 },
    { name: '', rows: 5 },
  ],
  note: '数量取现有数据 yearInitStoreForMegerPh 的结存（lastQuantity），单位 kg；批号为空或为 "0" 的行共 316 条，station 为空的行共 693 条。本页只读：现有系统期初建账走独立窗体，无写接口。',
};

const STOCKTAKE_WITH_LINES: StocktakeListResponse = {
  items: [
    {
      stocktakeNo: 'PD-2026-001',
      periodNo: '2026-12',
      departmentCode: '生产部',
      status: 'counted',
      lineCount: 2,
      countedOn: '2026-12-17',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

const DETAIL: StocktakeDetail = {
  stocktakeNo: 'PD-2026-001',
  periodNo: '2026-12',
  departmentCode: '生产部',
  countedOn: '2026-12-17',
  status: 'counted',
  version: '2',
  lines: [
    { lineNo: 1, itemCode: 'XD-01-0054', bookQty: 413, countedQty: null },
    { lineNo: 2, itemCode: 'XD-01-0060', bookQty: 231, countedQty: 230, variance: -1 },
  ],
};

function makeProps(overrides: Partial<StocktakeViewProps> = {}): StocktakeViewProps {
  return {
    tab: 'ledger',
    onTabChange: () => {},
    loading: false,
    error: null,
    onReload: () => {},
    stocktakeTotal: 0,
    pendingRecount: 0,
    varianceTotal: 0,
    openingSummary: OPENING.summary,
    openingTotal: 3235,
    stocktakes: EMPTY_STOCKTAKES,
    statusFilter: 'all',
    onStatusFilterChange: () => {},
    ledgerPage: 1,
    onLedgerPageChange: () => {},
    selectedNo: null,
    onSelectStocktake: () => {},
    detail: null,
    detailLoading: false,
    variance: EMPTY_VARIANCE,
    variancePage: 1,
    onVariancePageChange: () => {},
    opening: OPENING,
    openingPage: 1,
    onOpeningPageChange: () => {},
    openingWarehouse: '',
    onOpeningWarehouseChange: () => {},
    openingKeyword: '',
    onOpeningKeywordChange: () => {},
    openingLoading: false,
    drawerOpen: false,
    onDrawerOpenChange: () => {},
    ...overrides,
  };
}

describe('N30 截点盘点与差异（WH-03）', () => {
  it('默认首屏：读取态 + 无重复节点条 + 三个可点页签 + 无禁词', () => {
    const html = renderToStaticMarkup(<StocktakeWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('本页办理动作');
    expect(html).not.toContain('子链路');
    expect(html).toContain('正在读取盘点单、差额与期初参考…');
    expect(html).toContain('① 盘点单（筹备 / 开盘）');
    expect(html).toContain('② 初盘与复盘（登记 / 发现 / 追加）');
    expect(html).toContain('③ 差异与过账（复核 / 批准 / 过账）');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('真实数据渲染：盘点单 0 / 期初参考 3,235 / 差异 0 / 待复盘 0；空态、筛选与 8 动作禁用', () => {
    const html = renderToStaticMarkup(<StocktakeWorkspaceView {...makeProps()} />);
    expect(html).toContain('3,235');
    expect(html).toContain('期初库存参考 · 只读，不混入盘点流程');
    expect(html).toContain('暂无盘点单；先由盘点筹备岗保存草稿并开盘固定截点，固定截点后才有逐行明细。');
    expect(html).toContain('现有盘点单记录');
    expect(html).toContain('现有差异记录');
    expect(html).toContain('期初参考量 3,235 条，先固定范围再开盘；本页数据来自真实盘点记录，期初库存参考只读、不混入盘点办理。');
    expect(html).not.toMatch(/WH-03|N30|真口径|真数据样板/);
    expect(html).toContain('盘点筹备岗');
    expect(html).toContain('独立审核岗');
    expect(html).toContain('存草稿');
    expect(html).toContain('开盘固定截点');
    expect(html).toContain('盘点动作（8 项）');
    expect(html).toContain('整批差额过账');
    // 筛选 chips 全部 7 项
    for (const f of STOCKTAKE_STATUS_FILTERS) expect(html).toContain(f.label);
    // 8 动作齐备且全部禁用
    for (const a of STOCKTAKE_ACTIONS) expect(html).toContain(a.name);
    const disabledButtons = html.match(/class="stp-action"[^>]*disabled=""/g) ?? [];
    expect(disabledButtons.length).toBe(8);
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('子链路去重：不再渲染与 3 页签换名重复的灰节点（页签即唯一办理阶段）', () => {
    const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'StocktakeWorkspaceView.tsx'), 'utf-8');
    expect(src).not.toContain('STOCKTAKE_NODE_STEPS');
    expect(src).not.toContain('NodeStepper');
    const html = renderToStaticMarkup(<StocktakeWorkspaceView {...makeProps()} />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('data-node-step');
    expect(html).not.toContain('当前节点 1/3');
    // 三个页签照常存在且可点；保留跨页只读链接
    expect((html.match(/role="tab"/g) ?? []).length).toBe(3);
    expect(html).toContain('href="#/page/inventory"');
    expect(html).toContain('href="#/page/opening-stocktake"');
    expect(html).not.toContain('WH-03');
    expect(html).not.toContain('N30');
  });

  it('初盘与复盘页签：六步流程、9 列明细占位、规则与三按钮禁用', () => {
    const html = renderToStaticMarkup(<StocktakeWorkspaceView {...makeProps({ tab: 'count' })} />);
    expect(STOCKTAKE_ROUTE_STEPS.map((s) => s.label)).toEqual([
      '筹备',
      '开盘固定截点',
      '初盘',
      '新发现 / 复盘',
      '独立批准',
      '整批过账',
    ]);
    for (const s of STOCKTAKE_ROUTE_STEPS) expect(html).toContain(s.label);
    expect(html).toContain('登记初盘');
    expect(html).toContain('登记新发现');
    expect(html).toContain('追加复盘');
    expect(html).toContain('库位');
    expect(html).toContain('账面数');
    expect(html).toContain('实盘数');
    expect(html).toContain('初盘人');
    expect(html).toContain('复盘');
    expect(html).toContain('证据');
    expect(html).toContain('空白不当 0');
    expect(html).toContain('只有过账才改库存');
    expect(html).toContain('暂无盘点明细');
    expect(html).toContain('初盘规则与岗位分离');
    expect(html).not.toContain('盘点单明细</h3><span class="compact-count">PD-');
  });

  it('差异与过账页签：只留差异与复核批准，不再塞期初库存参考', () => {
    const html = renderToStaticMarkup(<StocktakeWorkspaceView {...makeProps({ tab: 'variance' })} />);
    expect(html).toContain('暂无差异记录');
    expect(html).toContain('退回');
    expect(html).toContain('整批过账');
    expect(html).not.toContain('期初行数');
    expect(html).not.toContain('stp-opening');
    expect(html).not.toContain('stocktake-variance total');
  });

  it('盘点单页签 + 期初库存参考（折叠）：真实 3,235 行、汇总口径、分页与空态', () => {
    const html = renderToStaticMarkup(<StocktakeWorkspaceView {...makeProps({ tab: 'ledger' })} />);
    expect(html).toContain('期初库存参考');
    expect(html).toContain('共 3,235 条 · 只读，不混入盘点流程（点开看期初明细）');
    expect(html).toContain('期初行数 3,235');
    expect(html).toContain('批次 1,037');
    expect(html).toContain('库位 46');
    expect(html).toContain('期初合计 895,490 kg');
    expect(html).toContain('库位缺失 693 条');
    expect(html).toContain('仓库1（845）');
    expect(html).toContain('SQ102A外管 · XD-01-0054 · 1016.5');
    expect(html).toContain('413 kg');
    expect(html).toContain('第 1 / 162 页');
    expect(html).toContain('共 3,235 条');
    expect(html).toContain('批号缺失 316 条');
    expect(html).toContain('库位缺失 693 条');
    expect(html).toContain('现有系统期初建账走独立窗体');
    expect(openingBatchMissing(OPENING.note)).toBe('316');
    expect(openingBatchMissing('')).toBe('—');
    expect(OPENING_PAGE_SIZE).toBe(20);
    // 期初标准：仓库/库位/物料·规格/期初量
    expect(html).toContain('<th>仓库</th><th>库位</th><th>物料 / 规格</th><th>期初量</th>');
  });

  it('行点选与明细：待复盘状态、空白实盘显示「—」不填 0', () => {
    const html = renderToStaticMarkup(
      <StocktakeWorkspaceView
        {...makeProps({
          tab: 'ledger',
          stocktakes: STOCKTAKE_WITH_LINES,
          stocktakeTotal: 1,
          selectedNo: 'PD-2026-001',
        })}
      />,
    );
    expect(html).toContain('PD-2026-001');
    expect(html).toContain('生产部');
    expect(html).toContain('待复盘');
    expect(html).toContain('共 1 条');

    const countHtml = renderToStaticMarkup(
      <StocktakeWorkspaceView
        {...makeProps({
          tab: 'count',
          stocktakes: STOCKTAKE_WITH_LINES,
          stocktakeTotal: 1,
          selectedNo: 'PD-2026-001',
          detail: DETAIL,
        })}
      />,
    );
    expect(countHtml).toContain('库存作业与领退');
    expect(countHtml).toContain('XD-01-0054');
    expect(countHtml).toContain('XD-01-0060');
    expect(countHtml).toContain('413');
    expect(countHtml).toContain('230');
    expect(countHtml).toContain('-1');
    expect(countHtml).toContain('盘点单 PD-2026-001 · 状态 待复盘 · 版本 2 · 明细 2 行');
    // 第 1 行实盘为 null → 显示 —，不得当 0
    expect(countHtml).toContain('<td class="stp-num">—</td>');
  });

  it('口径抽屉：来源计数、8 动作、6 步路线、未知/缺源、后继岗位与 8 身份边界', () => {
    const html = renderToStaticMarkup(<StocktakeWorkspaceView {...makeProps({ drawerOpen: true })} />);
    expect(html).toContain('口径与来源');
    expect(html).toContain('当前记录与计数');
    expect(html).toContain('8 动作与边界');
    expect(html).toContain('6 步路线（责任岗与完成边界）');
    expect(html).toContain('未知回执与缺源');
    expect(html).toContain('后继岗位与不能越过的责任');
    expect(html).toContain('8 身份覆盖与保留边界');
    expect(html).toContain('盘点单保存、初盘登记与整批过账办理暂未开放');
    expect(html).not.toMatch(/\/api\/|LEGACY|stock_count|GET |POST /);
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('状态筛选映射与真实请求路径', async () => {
    expect(statusQueryOf('all')).toBeUndefined();
    expect(statusQueryOf('draft')).toBe('draft');
    expect(statusQueryOf('open')).toBe('open');
    expect(statusQueryOf('counting')).toBe('counting');
    expect(statusQueryOf('recount')).toBe('counted');
    expect(statusQueryOf('reviewed')).toBe('reviewed');
    expect(statusQueryOf('posted')).toBe('posted');
    expect(stocktakeStatusText('draft')).toBe('草稿');
    expect(stocktakeStatusText('counted')).toBe('待复盘');
    expect(stocktakeStatusText('posted')).toBe('已过账');

    const urls: string[] = [];
    const fetcher: JsonFetcher = async (url) => {
      urls.push(url);
      if (url.startsWith(STOCKTAKES_ENDPOINT) && url.includes('/PD-')) {
        return { ok: true, status: 200, json: async () => ({ item: DETAIL }) };
      }
      if (url.startsWith(STOCKTAKES_ENDPOINT)) return { ok: true, status: 200, json: async () => EMPTY_STOCKTAKES };
      if (url.includes('stocktake-variance')) return { ok: true, status: 200, json: async () => EMPTY_VARIANCE };
      return { ok: true, status: 200, json: async () => OPENING };
    };

    await fetchStocktakes({ page: 2, pageSize: 20, status: 'counted' }, fetcher);
    await fetchStocktakeDetail('PD-2026-001', fetcher);
    await fetchStocktakeVariance({ page: 1, pageSize: 20 }, fetcher);
    await fetchOpeningStocktake({ page: 1, pageSize: 20, warehouse: '仓库1', keyword: 'XD' }, fetcher);

    expect(urls[0]).toBe('/api/tnet/stocktakes?page=2&pageSize=20&status=counted');
    expect(urls[1]).toBe('/api/tnet/stocktakes/PD-2026-001');
    expect(urls[2]).toBe('/api/tnet/stocktake-variance?page=1&pageSize=20');
    expect(urls[3]).toBe(
      `${OPENING_STOCKTAKE_ENDPOINT}?page=1&pageSize=20&warehouse=${encodeURIComponent('仓库1')}&keyword=XD`,
    );

    const failing: JsonFetcher = async () => ({ ok: false, status: 503, json: async () => ({}) });
    await expect(fetchStocktakes({}, failing)).rejects.toThrow('服务暂时不可用（HTTP 503）');
  });

  it('生产源码：接入真端点、无旧合成样张残留、无绿色状态色', () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const prod = ['stocktakeApi.ts', 'StocktakeWorkspace.tsx', 'StocktakeWorkspaceView.tsx'];
    const source = prod.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    expect(source).toContain('/api/tnet/stocktakes');
    expect(source).toContain('/api/tnet/stocktake-variance');
    expect(source).toContain('/api/tnet/page/opening-stocktake');
    expect(source).toContain('/api/tnet/stocktakes/draft');
    expect(source).not.toMatch(/6063|COUNT-DRAFT|CUTOFF-2026|COUNT-2026-001|useWorkspaceReducer|useWorkspaceState|张伟/);
    expect(source).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    const css = readFileSync(join(dir, 'stocktakeWorkspace.css'), 'utf8');
    expect(css).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    expect(css).toContain('stp-page');
  });
});
