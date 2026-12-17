import React from 'react';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import SalesHandoffWorkspace from './SalesHandoffWorkspace';
import SalesHandoffWorkspaceView, {
  countByStatus,
  filterHandoffItems,
  formatMetric,
  handoffsCsv,
  handoffStatusText,
  findMetric,
  type SalesHandoffViewProps,
} from './SalesHandoffWorkspaceView';
import {
  fetchHandoffList,
  fetchRiskOverview,
  withQuery,
  type HandoffItem,
  type HandoffListResponse,
  type JsonFetcher,
  type RiskOverviewResponse,
} from './salesHandoffApi';

// 以下样本取自 2026-12-17 真实接口返回：
// GET /api/tnet/page/salesRiskOverview → 未交付量(kg)=1,333,819.36 / 退货单占比(%)=11.01 / 订单数=11,149
// GET /api/tnet/d/page/salesHandoff?pageSize=5 → total=11,149；首条 2026110831 昆山誉球模塑有限公司 owner=230210014 status=PENDING
const RISK: RiskOverviewResponse = {
  items: [
    { id: 'UNDELIVERED', metric: '未交付量(kg)', value: 1333819.36, level: 'normal' },
    { id: 'RETURN-RATE', metric: '退货单占比(%)', value: 11.01, level: 'normal' },
    { id: 'ORDER-COUNT', metric: '订单数', value: 11149, level: 'normal' },
  ],
  total: 3,
  page: 1,
  pageSize: 20,
  source: ['legacy.full.khddnr', 'legacy.full.xsfhdml'],
};

const ITEMS: HandoffItem[] = [
  { id: '2026110831', customerName: '昆山誉球模塑有限公司', owner: '230210014', amount: 0, status: 'PENDING', createdAt: '2026-11-26 0:00:00' },
  { id: '2026110968', customerName: '昆山皇田汽车配件工业有限公司', owner: '231204059', amount: 0, status: 'PENDING', createdAt: '2026-11-26 0:00:00' },
];

const HANDOFFS: HandoffListResponse = { items: ITEMS, total: 11149, page: 1, pageSize: 50 };

function makeProps(overrides: Partial<SalesHandoffViewProps> = {}): SalesHandoffViewProps {
  return {
    tab: 'risk',
    onTabChange: () => {},
    risk: RISK,
    handoffs: HANDOFFS,
    loading: false,
    error: null,
    onReload: () => {},
    page: 1,
    onPageChange: () => {},
    statusFilter: 'all',
    onStatusFilterChange: () => {},
    selectedId: '2026110831',
    onSelect: () => {},
    drawerOpen: false,
    onDrawerOpenChange: () => {},
    relationOrderId: '2026110831',
    onRelationOrderChange: () => {},
    onExport: () => {},
    ...overrides,
  };
}

describe('N07 履约风险与岗位交接页面（SAL-06）', () => {
  it('默认首屏：读取态 + 顶部节点条当前高亮 + 三个页签 + 无禁词', () => {
    const html = renderToStaticMarkup(<SalesHandoffWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('正在读取履约风险指标');
    expect(html).toContain('① 履约风险（指标 + 订单清单）');
    expect(html).toContain('② 岗位交接（接收 / 完成）');
    expect(html).toContain('③ 责任关系（六环节状态）');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('真实数据渲染：三项指标、交接单清单、原制单人（参考）措辞与紧凑表', () => {
    const html = renderToStaticMarkup(<SalesHandoffWorkspaceView {...makeProps()} />);
    // 指标（真实值）
    expect(html).toContain('1,333,819.36');
    expect(html).toContain('11.01%');
    expect(html).toContain('11,149');
    expect(html).toContain('未交付量');
    expect(html).toContain('退货单占比');
    // 清单
    expect(html).toContain('2026110831');
    expect(html).toContain('昆山誉球模塑有限公司');
    expect(html).toContain('230210014');
    expect(html).toContain('待接收');
    expect(html).toContain('原制单人（参考）');
    expect(html).toContain('待接收（2）');
    expect(html).toContain('compact-dense');
    // 不暴露内部表名/字段名
    expect(html).not.toContain('legacy.full');
    expect(html).not.toContain('khddml');
    expect(html).not.toContain('zdrdm');
  });

  it('顶部节点条：本节点高亮，后续节点无页面不做死链，当前节点不是链接', () => {
    const html = renderToStaticMarkup(<SalesHandoffWorkspaceView {...makeProps()} />);
    expect(html).toContain('data-role="current"');
    expect(html).toContain('<strong>跟进履约风险</strong>');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('跟进履约风险 → 交接发起 → 承接 → 完成');
    expect(html).not.toMatch(/<a\b[^>]*data-role=/);
  });

  it('状态筛选与空态：已完成 0 条给业务空态与清除筛选', () => {
    const done = renderToStaticMarkup(<SalesHandoffWorkspaceView {...makeProps({ statusFilter: 'DONE' })} />);
    expect(done).toContain('当前筛选「已完成」在本页 0 条');
    expect(done).toContain('清除筛选');
    expect(done).toContain('已完成（0）');
    expect(countByStatus(ITEMS)).toEqual({ all: 2, PENDING: 2, ACCEPTED: 0, DONE: 0 });
    expect(filterHandoffItems(ITEMS, 'PENDING')).toHaveLength(2);
    expect(handoffStatusText('ACCEPTED')).toBe('已接收');
    expect(formatMetric('UNDELIVERED', findMetric(RISK, 'UNDELIVERED'))).toEqual({ value: '1,333,819.36', unit: 'kg' });
  });

  it('岗位交接页签：状态机、字段与禁用办理按钮；责任关系页签：六环节待接来源', () => {
    const handoff = renderToStaticMarkup(<SalesHandoffWorkspaceView {...makeProps({ tab: 'handoff' })} />);
    expect(handoff).toContain('交接办理');
    expect(handoff).toContain('交接单 2026110831');
    expect(handoff).toContain('待指派（定岗规则待业务确认）');
    expect(handoff).toContain('无真源，留空待业务确认');
    expect(handoff).toContain('交接流转记录当前 0 条');
    expect(handoff).toMatch(/<button[^>]*disabled=""[^>]*>退回<\/button>/);
    expect(handoff).toMatch(/<button[^>]*disabled=""[^>]*>接收<\/button>/);
    expect(handoff).toMatch(/<button[^>]*disabled=""[^>]*>完成交接<\/button>/);

    const rel = renderToStaticMarkup(<SalesHandoffWorkspaceView {...makeProps({ tab: 'relations' })} />);
    for (const stage of ['客户工程确认', '工程包 / BOM', '质量隔离', '计划排程', '发运', '结算']) {
      expect(rel).toContain(stage);
    }
    expect((rel.match(/待接来源/g) || []).length).toBeGreaterThanOrEqual(6);
    expect(rel).toContain('当前订单 2026110831');
    expect(rel).toContain('待接来源');
    expect(rel).not.toContain('演示');
  });

  it('口径抽屉：指标口径、交接单口径、原件字段与历史空态', () => {
    const html = renderToStaticMarkup(<SalesHandoffWorkspaceView {...makeProps({ drawerOpen: true })} />);
    expect(html).toContain('compact-drawer');
    expect(html).toContain('口径与来源');
    expect(html).toContain('未交付量：1,333,819.36 kg');
    expect(html).toContain('发起岗字段取原制单人（参考）');
    expect(html).toContain('流转记录当前 0 条');
    expect(html).toContain('原件与历史（当前所选交接单）');
    expect(html).toContain('暂无交接流转历史');
  });

  it('真实请求路径：拉指标、拉交接单分页、错误降级文案、CSV 行', async () => {
    const calls: string[] = [];
    const stub: JsonFetcher = async (url) => {
      calls.push(url);
      if (url.startsWith('/api/tnet/page/salesRiskOverview')) {
        return { ok: true, status: 200, json: async () => RISK };
      }
      return { ok: true, status: 200, json: async () => HANDOFFS };
    };
    const risk = await fetchRiskOverview(stub);
    expect(risk.items).toHaveLength(3);
    expect(risk.items[0].value).toBe(1333819.36);
    const list = await fetchHandoffList({ page: 2, pageSize: 50 }, stub);
    expect(list.total).toBe(11149);
    expect(list.items[0].id).toBe('2026110831');
    expect(calls).toEqual([
      '/api/tnet/page/salesRiskOverview',
      '/api/tnet/d/page/salesHandoff?page=2&pageSize=50',
    ]);
    expect(withQuery('/x', { a: 1, b: '', c: 'k' })).toBe('/x?a=1&c=k');

    const fail503: JsonFetcher = async () => ({ ok: false, status: 503, json: async () => ({}) });
    await expect(fetchRiskOverview(fail503)).rejects.toThrow('服务暂时不可用（HTTP 503）');
    const fail404: JsonFetcher = async () => ({ ok: false, status: 404, json: async () => ({}) });
    await expect(fetchHandoffList({}, fail404)).rejects.toThrow('未找到对应记录');

    const csv = handoffsCsv(ITEMS);
    expect(csv.split('\n')[0]).toBe('订单号,客户,原制单人（参考）,原单金额（元）,单据日期,交接状态');
    expect(csv.split('\n')[1]).toBe('2026110831,昆山誉球模塑有限公司,230210014,0.00,2026-11-26 0:00:00,待接收');

    // 页面源文件已接入两端点，且无本地样张残留
    const dir = join(fileURLToPath(new URL('.', import.meta.url)));
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx)$/.test(f) && !f.includes('.test.'));
    const prod = files.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    expect(prod).toContain('/api/tnet/d/page/salesHandoff');
    expect(prod).toContain('/api/tnet/page/salesRiskOverview');
    expect(prod).not.toMatch(/张伟|rev:7/);
    expect(files).toContain('SalesHandoffWorkspace.tsx');
  });
});
