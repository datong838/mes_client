import React from 'react';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import QuotationWorkspace from './QuotationWorkspace';
import {
  QuotationWorkspaceView,
  draftSummary,
  filterQuotationOrders,
  quotationOrdersCsv,
  REVIEW_GATES,
  type QuotationWorkspaceViewProps,
} from './QuotationWorkspaceView';
import {
  fetchPriceMasterSummary,
  fetchQuotationLines,
  fetchQuotationList,
  fetchTaxComparison,
  type JsonFetcher,
  type QuotationDetailResponse,
  type QuotationListResponse,
  type QuotationOrder,
  type QuotationSummary,
  type TaxComparisonResponse,
} from './quotationApi';

// 以下订单/明细字段取自 2026-12-17 真实接口返回样本（/api/tnet/quotation 与 /lines）。
const ORDER_DRAFT: QuotationOrder = {
  id: '2026020003',
  orderNo: '2026020003',
  customerCode: '36',
  customerName: '赛普利',
  quotedOn: '2026-02-24',
  statusRaw: '01',
  statusLabel: '草稿',
  maker: '231204059',
  auditor: '',
  auditedOn: '',
  priceFrom: '2000-01-01',
  lineCount: 1,
  productCount: 1,
  feeTotal: 5,
  lineWithRoute: 0,
  lineWithRemark: 0,
};
const ORDER_AUDITED: QuotationOrder = {
  id: '2026020002',
  orderNo: '2026020002',
  customerCode: '45',
  customerName: '瀚氏',
  quotedOn: '2026-02-06',
  statusRaw: '03',
  statusLabel: '已审核',
  maker: '231204059',
  auditor: '231204059',
  auditedOn: '2026-02-06',
  priceFrom: '2000-01-01',
  lineCount: 2,
  productCount: 2,
  feeTotal: 10.69,
  lineWithRoute: 0,
  lineWithRemark: 0,
};
const ORDERS: QuotationOrder[] = [ORDER_DRAFT, ORDER_AUDITED];
const SUMMARY: QuotationSummary = {
  orders: 13,
  lines: 74,
  customers: 11,
  feeTotal: 553.76,
  auditedLines: 72,
  linesWithRoute: 27,
  linesWithRemark: 51,
  dateRange: '2026-01-17 ~ 2026-02-24',
};
const DETAIL: QuotationDetailResponse = {
  orderNo: '2026020003',
  customerCode: '36',
  quotedOn: '2026-02-24',
  statusRaw: '01',
  maker: '231204059',
  auditor: '',
  auditedOn: '',
  feeTotal: 5,
  items: [
    {
      lineNo: '1',
      materialCode: 'XD-36-0010',
      moldNo: '',
      surface: '6063',
      color: '坯料',
      length: 1157.4,
      film: 0.15,
      unit: '支',
      fee: 5,
      taxFlag: '0',
      route: '',
      remark: '',
      priceFrom: '2000-01-01',
      priceTo: '2000-01-01',
    },
  ],
  total: 1,
};
const LIST_RESPONSE: QuotationListResponse = {
  items: ORDERS,
  total: 13,
  page: 1,
  pageSize: 200,
  summary: SUMMARY,
  customers: [
    { code: '36', name: '赛普利' },
    { code: '45', name: '瀚氏' },
  ],
};
const TAX_RESPONSE: TaxComparisonResponse = {
  items: [
    { taxFlag: '0', taxLabel: '不含税', lineCount: 26, feeTotal: 181.84, feeAvg: 6.99, feeMin: 2, feeMax: 12.07 },
    { taxFlag: '1', taxLabel: '含税', lineCount: 48, feeTotal: 371.92, feeAvg: 7.75, feeMin: 3.3, feeMax: 36.5 },
  ],
  summary: {
    lineCount: 74,
    orderCount: 13,
    customerCount: 11,
    pricePeriodSetRows: 0,
    componentFeeRows: 0,
    draftRows: 2,
  },
};

function makeProps(overrides: Partial<QuotationWorkspaceViewProps> = {}): QuotationWorkspaceViewProps {
  return {
    tab: 'ledger',
    onTabChange: () => {},
    loading: false,
    error: null,
    onReload: () => {},
    orders: ORDERS,
    summary: SUMMARY,
    customers: LIST_RESPONSE.customers,
    filters: { status: 'all', customerCode: '', keyword: '' },
    onFiltersChange: () => {},
    selectedNo: '2026020003',
    onSelectOrder: () => {},
    detail: DETAIL,
    detailLoading: false,
    detailFilter: 'all',
    onDetailFilterChange: () => {},
    priceSummary: { productPrice: 3036, approvedPrice: 15933, salePrice: 74 },
    taxSummary: TAX_RESPONSE,
    draft: { customerCode: '', lines: [] },
    onDraftChange: () => {},
    onNewQuote: () => {},
    onExport: () => {},
    ...overrides,
  };
}

describe('N03 报价编制与审价页面（SAL-02）', () => {
  it('默认首屏：读取态 + 顶部节点条当前高亮 + 三个页签 + 无禁词', () => {
    const html = renderToStaticMarkup(<QuotationWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('当前节点 2/4');
    expect(html).toContain('正在读取报价台账');
    expect(html).toContain('① 报价台账');
    expect(html).toContain('② 编制与审价（草稿 → 审价 → 发布）');
    expect(html).toContain('③ 客户采纳（采纳 / 转订单）');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('真实数据渲染：来源计数（13/74/11）、台账行、明细行与税标业务措辞', () => {
    const html = renderToStaticMarkup(<QuotationWorkspaceView {...makeProps()} />);
    // 来源计数与摘要
    expect(html).toContain('>13<');
    expect(html).toContain('>74<');
    expect(html).toContain('>11<');
    expect(html).toContain('已审核 72 行 / 共 74 行');
    expect(html).toContain('含工艺路线 27 行');
    expect(html).toContain('含议价备注 51 行');
    // 台账行
    expect(html).toContain('2026020003');
    expect(html).toContain('赛普利');
    expect(html).toContain('2026020002');
    expect(html).toContain('已审核');
    // 明细行（真实 lines 字段）
    expect(html).toContain('XD-36-0010');
    expect(html).toContain('不含税');
    expect(html).toContain('查看工艺路线（本单 0）');
    expect(html).toContain('议价备注（本单 0）');
    // 表格密度用 compact-dense（行高 28–32px 由 compact.css 保证）
    expect(html).toContain('compact-dense');
    // 来源说明不含内部字段名/英文枚举表名
    expect(html).not.toContain('sailprice');
    expect(html).not.toContain('bjdh');
  });

  it('顶部节点条：本节点高亮，其余节点都挂真实去向（需求来源 / 页内审价与采纳页签）', () => {
    const html = renderToStaticMarkup(<QuotationWorkspaceView {...makeProps()} />);
    expect(html).toMatch(/class="node-step is-current"[^>]*aria-current="step"/);
    expect(html).toContain('当前节点 2/4');
    expect(html).toContain('上一节点（只读跳转）：需求来源');
    expect(html).toContain('data-readonly="true"');
    // 需求来源 → 客户与需求页；独立审价 → 本页「编制与审价」页签；客户采纳 → 本页「客户采纳」页签
    const anchors = html.match(/<a\b[^>]*data-readonly="true"[^>]*>/g) ?? [];
    expect(anchors).toHaveLength(3);
    expect(html).toMatch(/<a\b[^>]*href="#\/page\/customer-demand"[^>]*data-role="prev"/);
    expect(html).toMatch(/<a\b[^>]*href="#\/page\/quotation\?tab=draft"[^>]*data-role="next"/);
    expect(html).toMatch(/<a\b[^>]*href="#\/page\/quotation\?tab=adoption"[^>]*data-role="other"/);
  });

  it('筛选/空态：状态与关键字筛选计数随条件变，空态给原因与清除动作', () => {
    const audited = filterQuotationOrders(ORDERS, { status: '03', customerCode: '', keyword: '' });
    expect(audited.map((o) => o.orderNo)).toEqual(['2026020002']);
    const byCustomer = filterQuotationOrders(ORDERS, { status: 'all', customerCode: '36', keyword: '' });
    expect(byCustomer.map((o) => o.orderNo)).toEqual(['2026020003']);
    const byKeyword = filterQuotationOrders(ORDERS, { status: 'all', customerCode: '', keyword: '瀚氏' });
    expect(byKeyword.map((o) => o.orderNo)).toEqual(['2026020002']);

    const publishedView = renderToStaticMarkup(
      <QuotationWorkspaceView {...makeProps({ filters: { status: 'published', customerCode: '', keyword: '' } })} />,
    );
    expect(publishedView).toContain('已发布 0 张');
    expect(publishedView).toContain('清除筛选');

    const filteredEmpty = renderToStaticMarkup(
      <QuotationWorkspaceView {...makeProps({ filters: { status: 'all', customerCode: '', keyword: '不存在客户' } })} />,
    );
    expect(filteredEmpty).toContain('没有符合条件的报价单');
    expect(filteredEmpty).toContain('清除筛选');

    const noData = renderToStaticMarkup(
      <QuotationWorkspaceView
        {...makeProps({ orders: [], summary: { ...SUMMARY, orders: 0, lines: 0, customers: 0 }, selectedNo: '', detail: null })}
      />,
    );
    expect(noData).toContain('历史销售价台账为空');
  });

  it('编制与审价 / 客户采纳页签：7 项审价门、禁用动作说明、空态原因', () => {
    const draftView = renderToStaticMarkup(<QuotationWorkspaceView {...makeProps({ tab: 'draft' })} />);
    for (const gate of REVIEW_GATES) expect(draftView).toContain(gate);
    expect(draftView).toContain('独立审价 · 7 项门');
    expect(draftView).toContain('待审价 0 张');
    expect(draftView).toContain('保存草稿');
    expect(draftView).toContain('送审价');
    expect(draftView).toContain('发布');
    expect(draftView).toContain('正式报价单、明细与版本记录尚未落库（0 张）');
    expect(draftView).toContain('disabled');

    const adoptionView = renderToStaticMarkup(<QuotationWorkspaceView {...makeProps({ tab: 'adoption' })} />);
    expect(adoptionView).toContain('客户采纳与转订单');
    expect(adoptionView).toContain('暂无客户采纳记录');
    expect(adoptionView).toContain('当前已发布 0 张');

    // 草稿明细计算：未填数量/单价不计入合计、税标未选提示
    const summary = draftSummary({
      customerCode: '36',
      lines: [
        { id: 1, sku: 'XD-36-0010', qty: '2', unitPrice: '5.5', taxFlag: '0', route: '', remark: '' },
        { id: 2, sku: 'XD-36-0011', qty: '', unitPrice: '8', taxFlag: '', route: '', remark: '' },
      ],
    });
    expect(summary.total).toBe(11);
    expect(summary.missing).toBe(1);
    expect(summary.unTaxed).toBe(1);
  });

  it('真实请求路径被调用且导出 CSV 为真实台账列', async () => {
    const calls: string[] = [];
    const fetcher: JsonFetcher = async (url) => {
      calls.push(url);
      const body = url.includes('/lines')
        ? DETAIL
        : url.includes('price-master-summary')
          ? { summary: { productPrice: 3036, approvedPrice: 15933, salePrice: 74 } }
          : url.includes('tax-comparison')
            ? TAX_RESPONSE
            : LIST_RESPONSE;
      return { ok: true, status: 200, json: async () => body };
    };

    const list = await fetchQuotationList({ page: 1, pageSize: 200 }, fetcher);
    expect(list.total).toBe(13);
    expect(calls[0]).toBe('/api/tnet/quotation?page=1&pageSize=200');

    const detail = await fetchQuotationLines('2026020003', fetcher);
    expect(detail.items[0].materialCode).toBe('XD-36-0010');
    expect(calls[1]).toBe('/api/tnet/quotation/lines?orderNo=2026020003');

    const price = await fetchPriceMasterSummary(fetcher);
    expect(price).toEqual({ productPrice: 3036, approvedPrice: 15933, salePrice: 74 });
    expect(calls[2]).toBe('/api/tnet/page/price-master-summary');

    const tax = await fetchTaxComparison(fetcher);
    expect(tax.items[0].lineCount).toBe(26);
    expect(calls[3]).toBe('/api/tnet/quotation/tax-comparison');

    const bad: JsonFetcher = async () => ({ ok: false, status: 503, json: async () => ({}) });
    await expect(fetchQuotationList({}, bad)).rejects.toThrow('服务暂时不可用');

    const csv = quotationOrdersCsv(ORDERS);
    expect(csv.split('\n')[0]).toContain('报价单号,客户,报价日期,明细行,加工价合计（元）,状态');
    expect(csv).toContain('2026020003,36 赛普利,2026-02-24,1,5.00,草稿,0,0');
  });

  it('无样张残留：生产源码不含 张伟 / rev:7，页面文案不含禁词与本地样例', () => {
    const dir = fileURLToPath(new URL('.', import.meta.url));
    const files = readdirSync(dir).filter(
      (name) => /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name),
    );
    const offenders: string[] = [];
    for (const name of files) {
      const text = readFileSync(join(dir, name), 'utf8');
      if (/张伟|rev:7/.test(text)) offenders.push(name);
    }
    expect(offenders).toEqual([]);
    // 新页面源码声明真实接口常量（真实请求路径）
    const apiSource = readFileSync(join(dir, 'quotationApi.ts'), 'utf8');
    expect(apiSource).toContain("'/api/tnet/quotation'");
    expect(apiSource).toContain("'/api/tnet/quotation/lines'");
    const viewHtml = renderToStaticMarkup(<QuotationWorkspaceView {...makeProps()} />);
    expect(viewHtml).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });
});
