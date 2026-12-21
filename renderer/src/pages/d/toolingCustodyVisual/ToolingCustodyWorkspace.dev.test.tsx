import React from 'react';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ToolingCustodyWorkspace from './ToolingCustodyWorkspace';
import ToolingCustodyWorkspaceView, {
  CUSTODY_BOUNDARY,
  combinedTaskTotal,
  countHandoffStatuses,
  legacyCsv,
  legacyStatusText,
  legacyViewCount,
  type ToolingCustodyViewProps,
} from './ToolingCustodyWorkspaceView';
import {
  fetchMoldCustody,
  fetchMoldHandoffList,
  fetchMoldTrialSummary,
  fetchToolingHandovers,
  MOLD_CUSTODY_ENDPOINT,
  withQuery,
  type HandoffListStub,
  type JsonFetcher,
  type MoldCustodyItem,
  type MoldCustodyResponse,
  type MoldTrialSummary,
} from './toolingCustodyApi';

// 以下样本取自 2026-12-17 真实接口返回：
// GET /api/tnet/mold-custody?page=1&pageSize=20 → total=169；summary = 169 条 / 138 副模具 / 4 家外协 /
//   费用 56880 / 客户 80 / 客户设变金额 32450 / 质量 10 / 4370 / 未回厂 2 / 区间 2025-03-12 ~ 2026-11-19
// GET /api/tnet/tooling/handovers → total=0；GET /api/tnet/mold/handoff/list → total=0
// GET /api/tnet/page/mold-trial-summary → molds=10924（全 pending_qualification）/ acceptances=0
const ITEMS: MoldCustodyItem[] = [
  {
    id: 'legacy-0-2026110001-XD-C71-CC-3',
    docNo: '2026110001',
    moldCode: 'XD-C71-CC-3',
    moldModel: 'XD-01-0340',
    profileName: 'C71侧窗组L',
    customerCode: '01',
    customerName: '皇田存货',
    supplierCode: 'XD386',
    supplierName: '张家港市凤凰镇福进机械厂（个体工商户）',
    reason: '更改定位方式',
    category: 'other',
    sentAt: '2026-11-19',
    finishedAt: '2026-11-19',
    isOpen: false,
    amount: 0,
    hasAmount: true,
    receiver: '141028007',
    maker: '190507006',
    source: 'legacy.full.modelInOut',
    moldName: 'C71侧窗组L',
    fromUser: '190507006',
    toUser: '141028007',
    handoverAt: '2026-11-19',
    status: 'IN',
    directionRaw: '',
  },
  {
    id: 'legacy-1-2026100007-CS-4136-4',
    docNo: '2026100007',
    moldCode: 'CS-4136-4',
    moldModel: 'XD-33-0058',
    profileName: 'X13前轨道L',
    customerCode: '33',
    customerName: '誉球',
    supplierCode: 'XD035',
    supplierName: '张家港常顺模具科技有限公司',
    reason: '尺寸不良',
    category: 'quality',
    sentAt: '2026-10-27',
    finishedAt: '2026-10-30',
    isOpen: false,
    amount: 200,
    hasAmount: true,
    receiver: '140101001',
    maker: '221114042',
    source: 'legacy.full.modelInOut',
    moldName: 'X13前轨道L',
    fromUser: '221114042',
    toUser: '140101001',
    handoverAt: '2026-10-27',
    status: 'IN',
    directionRaw: '',
  },
  {
    id: 'legacy-43-2026060004-XD-V436-BT-1',
    docNo: '2026060004',
    moldCode: 'XD-V436-BT-1',
    moldModel: 'XD-28-0009',
    profileName: 'V436边条',
    customerCode: '28',
    customerName: '致美旭',
    supplierCode: 'XD386',
    supplierName: '张家港市凤凰镇福进机械厂（个体工商户）',
    reason: '客户设变',
    category: 'customer',
    sentAt: '2026-06-23',
    finishedAt: '',
    isOpen: true,
    amount: 0,
    hasAmount: true,
    receiver: '141028007',
    maker: '190507006',
    source: 'legacy.full.modelInOut',
    moldName: 'V436边条',
    fromUser: '190507006',
    toUser: '141028007',
    handoverAt: '2026-06-23',
    status: 'OUT',
    directionRaw: '',
  },
];

const CUSTODY: MoldCustodyResponse = {
  items: ITEMS,
  total: 169,
  page: 1,
  pageSize: 20,
  summary: {
    total: 169,
    molds: 138,
    parties: 4,
    amountTotal: 56880,
    customerCount: 80,
    customerAmount: 32450,
    qualityCount: 10,
    qualityAmount: 4370,
    openCount: 2,
    noAmount: 0,
    linkedCustomers: 8,
    attributed: 169,
    unattributed: 0,
    dateRange: '2025-03-12 ~ 2026-11-19',
  },
  reasonStats: [
    { reason: '客户设变', count: 38, amount: 24000, category: 'customer' },
    { reason: '客户设变改模', count: 16, amount: 2650, category: 'customer' },
    { reason: '截面变更', count: 13, amount: 2600, category: 'other' },
  ],
  supplierStats: [{ code: 'XD035', name: '张家港常顺模具科技有限公司', count: 120, amount: 24400 }],
  customerStats: [
    { code: '01', name: '皇田存货', count: 108, amount: 41330, customerCount: 49, customerAmount: 24500, profiles: 32 },
  ],
  customerOptions: [
    { code: '01', name: '皇田存货' },
    { code: '33', name: '誉球' },
    { code: '28', name: '致美旭' },
  ],
  newHandoffs: 0,
  filters: { view: 'all', moldCode: null, customerCode: null, keyword: null },
  note: '',
};

const EMPTY_HANDOFFS: HandoffListStub = { items: [], total: 0, page: 1, pageSize: 50 };
const TRIAL: MoldTrialSummary = {
  summary: {
    molds: 10924,
    byStatus: [{ status: 'pending_qualification', count: 10924 }],
    uses: 0,
    acceptances: 0,
    lifeEvents: 0,
    maintenances: 0,
  },
  note: '',
};

function makeProps(overrides: Partial<ToolingCustodyViewProps> = {}): ToolingCustodyViewProps {
  return {
    tab: 'tasks',
    onTabChange: () => {},
    custody: CUSTODY,
    handovers: EMPTY_HANDOFFS,
    moldHandoffs: EMPTY_HANDOFFS,
    trial: TRIAL,
    loading: false,
    error: null,
    onReload: () => {},
    legacyPage: 1,
    onLegacyPageChange: () => {},
    legacyFilter: 'all',
    onLegacyFilterChange: () => {},
    legacyCustomer: '',
    onLegacyCustomerChange: () => {},
    legacyKeyword: '',
    onLegacyKeywordChange: () => {},
    selectedLegacyId: ITEMS[0].id,
    onSelectLegacy: () => {},
    onExportLegacy: () => {},
    drawerOpen: false,
    onDrawerOpenChange: () => {},
    ...overrides,
  };
}

describe('N21 模具借还与位置交接页面（MOLD-02）', () => {
  it('P21 首屏：子链路整条不画（含自指+跨域假链接全删）+ 页头只读范围句 + 三个页签 + 无禁词', () => {
    const html = renderToStaticMarkup(<ToolingCustodyWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 2/3');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('只读跳转');
    expect(html).toContain('data-testid="custody-boundary"');
    expect(html).toContain(CUSTODY_BOUNDARY);
    expect(html).toContain('正在读取保管交接任务');
    expect(html).toContain('① 保管任务（筹备 / 新建）');
    expect(html).toContain('② 发出与受领（两条实际腿）');
    expect(html).toContain('③ 位置与纠正（当前位置与历史对照）');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('真实数据渲染：模具台账 10,924 / 老库进出 169 / 汇总口径 / 行点选与空态说明', () => {
    const html = renderToStaticMarkup(<ToolingCustodyWorkspaceView {...makeProps()} />);
    expect(html).toContain('10,924');
    expect(html).toContain('验收记录 0 条');
    expect(html).toContain('169');
    expect(html).toContain('138 副模具');
    expect(html).toContain('56,880.00');
    expect(html).toContain('暂无保管交接任务');
    expect(html).toContain('模具交接');
    expect(html).toContain('交接单');
    expect(html).toContain('筹备岗');
    expect(html).toContain('存草稿');
    expect(html).toContain('提交筹备');
    expect(html).toContain('disabled');
    expect(html).not.toContain('useWorkspaceState');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);

    const records = renderToStaticMarkup(<ToolingCustodyWorkspaceView {...makeProps({ tab: 'records' })} />);
    expect(records).toContain('compact-dense');
    expect(records).toContain('客户设变（80）');
    expect(records).toContain('质量返修（10）');
    expect(records).toContain('未回厂（2）');
    expect(records).toContain('2026110001');
    expect(records).toContain('XD-C71-CC-3');
    expect(records).toContain('C71侧窗组L');
    expect(records).toContain('更改定位方式');
    expect(records).toContain('已回厂');
    expect(records).toContain('未回厂');
    expect(records).toContain('200.00');
    expect(records).toContain('所选原记录');
    expect(records).toContain('原制单人与原接收人只作历史参考');
    expect(records).not.toContain('sailprice');
    expect(records).not.toContain('bjdh');
  });

  it('子链路去重（R8/R11 + E15/E16）：源码与渲染均无 CUSTODY_NODE_STEPS/NodeStepper，页头保留跨页只读链接', () => {
    const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'ToolingCustodyWorkspaceView.tsx'), 'utf-8');
    expect(src).not.toContain('CUSTODY_NODE_STEPS');
    expect(src).not.toContain('NodeStepper');
    const html = renderToStaticMarkup(<ToolingCustodyWorkspaceView {...makeProps()} />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('data-role="current"');
    expect(html).not.toContain('其余节点为只读跳转');
    // 页头仍有两个跨页链接（前/后一段）
    expect(html).toContain('href="#/page/tooling"');
    expect(html).toContain('href="#/page/tooling-lifecycle"');
  });

  it('口径业务化：正文无 MOLD-02/N21/老库/只读对照// / /LEGACY/库里全 0；真数保留', () => {
    const tasks = renderToStaticMarkup(<ToolingCustodyWorkspaceView {...makeProps()} />);
    const records = renderToStaticMarkup(<ToolingCustodyWorkspaceView {...makeProps({ tab: 'records' })} />);
    const legs = renderToStaticMarkup(<ToolingCustodyWorkspaceView {...makeProps({ tab: 'legs' })} />);
    const all = tasks + records + legs;
    for (const w of ['MOLD-02', 'MOLD-01', 'MOLD-03', 'N21', '老库', '只读对照', '/ /', 'LEGACY', '库里全 0', '库里 0 条']) {
      expect(all).not.toContain(w);
    }
    // 业务话与真数
    expect(tasks).toContain('模具与工装 · 借还、位置与实际交接');
    expect(tasks).toContain('历史进出记录');
    expect(tasks).toContain('169');
    expect(tasks).toContain('138 副模具');
    expect(tasks).toContain('56,880.00');
    expect(records).toContain('历史进出（只读参考）');
    expect(tasks).toContain('现有数据没有保管交接记录');
    // 筛选空态（传给独立渲染）
    const emptyRecords = renderToStaticMarkup(<ToolingCustodyWorkspaceView {...makeProps({ tab: 'records', custody: { ...CUSTODY, items: [], total: 0 }, legacyFilter: 'quality' })} />);
    expect(emptyRecords).toContain('当前筛选下历史进出 0 条');
  });

  it('发出与受领页签：五步流程、两条实际腿表格空态、动作禁用与本人确认规则', () => {
    const html = renderToStaticMarkup(<ToolingCustodyWorkspaceView {...makeProps({ tab: 'legs' })} />);
    for (const step of ['筹备', '实际发出', '本人受领', '位置核对', '关闭']) {
      expect(html).toContain(step);
    }
    expect(html).toContain('实际发出（经手人 / 时间）');
    expect(html).toContain('实际受领（本人 / 时间）');
    expect(html).toContain('（暂无）尚无可办理的保管交接任务');
    expect(html).toContain('登记实际发出');
    expect(html).toContain('本人受领确认');
    expect(html).toMatch(/<button[^>]*disabled[^>]*title="保管交接记录尚未开放，暂不能登记实际发出"[^>]*>登记实际发出<\/button>/);
    expect(html).toMatch(/<button[^>]*disabled[^>]*title="保管交接记录尚未开放，暂不能确认本人受领"[^>]*>本人受领确认<\/button>/);
    expect(html).toContain('角色切换、AI 或管理员不能替本人确认');
    expect(html).toContain('交接时限');
    expect(html).toContain('无真源，留空待业务确认');
  });

  it('位置与纠正页签：当前位置空态、原记录纠正追加不重演运输、筛选空态可清除', () => {
    const html = renderToStaticMarkup(<ToolingCustodyWorkspaceView {...makeProps({ tab: 'records' })} />);
    expect(html).toContain('暂无位置记录（保管控制 0 条');
    expect(html).toContain('原记录纠正');
    expect(html).toContain('追加，不重演运输');
    expect(html).toContain('位置补录');
    expect(html).toContain('经手人更正');

    const empty = renderToStaticMarkup(
      <ToolingCustodyWorkspaceView
        {...makeProps({
          tab: 'records',
          custody: { ...CUSTODY, items: [], total: 0 },
          legacyFilter: 'quality',
        })}
      />,
    );
    expect(empty).toContain('当前筛选下历史进出 0 条');
    expect(empty).toContain('清除筛选');
    expect(empty).toContain('全量 169 条');
  });

  it('口径抽屉：老库进出汇总、原因前列、保管交接口径与流程边界', () => {
    const html = renderToStaticMarkup(<ToolingCustodyWorkspaceView {...makeProps({ drawerOpen: true })} />);
    expect(html).toContain('compact-drawer');
    expect(html).toContain('模具主档与验收');
    expect(html).toContain('模具主档：10,924 副（状态全部待资格确认');
    expect(html).toContain('历史进出记录（只读参考）');
    expect(html).toContain('客户设变 38');
    expect(html).toContain('保管交接口径');
    expect(html).toContain('两套语义分开');
    expect(html).toContain('流程边界');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('工具函数：任务计数、状态计数、视图计数、CSV 导出与状态文案', () => {
    expect(combinedTaskTotal(EMPTY_HANDOFFS, EMPTY_HANDOFFS)).toBe(0);
    expect(countHandoffStatuses(EMPTY_HANDOFFS, EMPTY_HANDOFFS)).toEqual({
      prepared: 0,
      dispatched: 0,
      received: 0,
      done: 0,
    });
    expect(legacyViewCount(CUSTODY, 'all')).toBe(169);
    expect(legacyViewCount(CUSTODY, 'customer')).toBe(80);
    expect(legacyViewCount(CUSTODY, 'quality')).toBe(10);
    expect(legacyViewCount(CUSTODY, 'open')).toBe(2);
    expect(legacyStatusText(ITEMS[0])).toBe('已回厂');
    expect(legacyStatusText(ITEMS[2])).toBe('未回厂');
    const csv = legacyCsv(ITEMS.slice(0, 1));
    expect(csv.split('\n')[0]).toBe('单据号,模具,品名,客户,外协单位,原因,分类,发出日,回厂日,费用（元）,状态');
    expect(csv.split('\n')[1]).toBe(
      '2026110001,XD-C71-CC-3,C71侧窗组L,皇田存货,张家港市凤凰镇福进机械厂（个体工商户）,更改定位方式,其他变更,2026-11-19,2026-11-19,0.00,已回厂',
    );
  });

  it('真实请求路径：四个读端点 URL、参数与错误文案', async () => {
    const urls: string[] = [];
    const fetcher: JsonFetcher = async (url) => {
      urls.push(url);
      if (url.startsWith(MOLD_CUSTODY_ENDPOINT)) return { ok: true, status: 200, json: async () => CUSTODY };
      if (url.startsWith('/api/tnet/tooling/handovers')) return { ok: true, status: 200, json: async () => ({ items: [], total: 0, page: 1, pageSize: 50 }) };
      if (url.startsWith('/api/tnet/mold/handoff/list')) return { ok: true, status: 200, json: async () => ({ items: [], total: 0, page: 1, pageSize: 50 }) };
      return { ok: true, status: 200, json: async () => TRIAL };
    };
    const list = await fetchMoldCustody({ page: 2, pageSize: 20, view: 'open', customerCode: '01', keyword: 'XD' }, fetcher);
    expect(urls[0]).toBe('/api/tnet/mold-custody?page=2&pageSize=20&view=open&customerCode=01&keyword=XD');
    expect(list.total).toBe(169);
    expect(list.summary.amountTotal).toBe(56880);
    const h = await fetchToolingHandovers(fetcher);
    expect(h.total).toBe(0);
    expect(urls[1]).toBe('/api/tnet/tooling/handovers?page=1&pageSize=50');
    const m = await fetchMoldHandoffList(fetcher);
    expect(m.total).toBe(0);
    expect(urls[2]).toBe('/api/tnet/mold/handoff/list?page=1&pageSize=50');
    const t = await fetchMoldTrialSummary(fetcher);
    expect(t.summary.molds).toBe(10924);
    expect(urls[3]).toBe('/api/tnet/page/mold-trial-summary');

    expect(withQuery('/x', { a: 1, b: '', c: undefined })).toBe('/x?a=1');

    const bad: JsonFetcher = async () => ({ ok: false, status: 503, json: async () => ({}) });
    await expect(fetchMoldCustody({}, bad)).rejects.toThrow('服务暂时不可用（HTTP 503）');
    await expect(fetchMoldTrialSummary(bad)).rejects.toThrow('服务暂时不可用（HTTP 503）');
    const missing: JsonFetcher = async () => ({ ok: false, status: 404, json: async () => ({}) });
    await expect(fetchToolingHandovers(missing)).rejects.toThrow('未找到对应记录');
  });

  it('生产源码无旧样张残留、接入真端点、无绿色状态色', () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\./.test(f));
    const prod = files.filter((f) => ['toolingCustodyApi.ts', 'ToolingCustodyWorkspace.tsx', 'ToolingCustodyWorkspaceView.tsx'].includes(f));
    expect(prod.length).toBe(3);
    const source = prod.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    expect(source).toContain('/api/tnet/mold-custody');
    expect(source).toContain('/api/tnet/tooling/handovers');
    expect(source).toContain('/api/tnet/mold/handoff/list');
    expect(source).toContain('/api/tnet/page/mold-trial-summary');
    expect(source).not.toMatch(/林工|赵工|王工|周工|M-2026-50|useWorkspaceState/);
    expect(source).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    const css = readFileSync(join(dir, 'toolingCustodyWorkspace.css'), 'utf8');
    expect(css).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    expect(css).toContain('tcp-page');
  });
});
