import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import CustomerServiceWorkspace from './CustomerServiceWorkspace';
import CustomerServiceView, {
  CONTRACT_STATUS_FILTERS,
  CUSTOMER_SERVICE_NODE_STEPS,
  DEMAND_STATUS_FILTERS,
  FOUR_FEE_ITEMS,
  OVERVIEW_PAGE_SIZE,
  SERVICE_ACTIONS,
  SERVICE_FAMILIES,
  SERVICE_ROLES,
  SERVICE_STEPS,
  formatNumber,
  formatPercent,
  type CustomerServiceViewProps,
} from './CustomerServiceView';
import {
  AI_STATUS_ENDPOINT,
  CUSTOMER_SERVICE_OVERVIEW_ENDPOINT,
  fetchAiStatus,
  fetchCustomerServiceOverview,
  type AiStatusResponse,
  type CustomerServiceOverviewResponse,
  type JsonFetcher,
} from './customerServiceApi';

// 以下样本取自 2026-12-17 真实接口返回：
// GET /api/tnet/page/customerService/overview → total 20 / online 20 / avgResponseMinutes 0 / avgSatisfaction 0
// POST /api/tnet/ai/status → enabled true / provider deepseek / model deepseek-flash / source env-file
//   / quota.used 799662 / quota.limit 2000000
const OVERVIEW: CustomerServiceOverviewResponse = {
  total: 20,
  online: 20,
  avgResponseMinutes: 0,
  avgSatisfaction: 0,
  page: 1,
  pageSize: 20,
  note: '现有数据没有客服工单表；monthlyTickets 用该客户累计订单数代替，responseMinutes/satisfaction 无数据源恒 0',
  items: [
    { id: 'CS-XT', name: '苏州讯廷精密机械有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 9 },
    { id: 'CS-36', name: '昆山赛普利金属制品有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 82 },
    { id: 'CS-17', name: '丹阳市国美汽配有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 8 },
    { id: 'CS-XD-42', name: '苏州大用智能制作有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 7 },
    { id: 'CS-01', name: '昆山皇田汽车配件工业有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 6408 },
    { id: 'CS-48', name: '苏州福耀玻璃有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 6 },
    { id: 'CS-BN', name: '慈溪市博宁汽车配件厂', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 5 },
    { id: 'CS-46', name: '苏州致恒金属科技有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 5 },
    { id: 'CS-33', name: '昆山誉球模塑有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 492 },
    { id: 'CS-KSSL', name: '赛联压铸（昆山）有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 43 },
    { id: 'CS-15', name: '泰孚（武汉）汽车声学产品有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 39 },
    { id: 'CS-03', name: '昆山隆泰汽车配件有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 389 },
    { id: 'CS-HTCH', name: '昆山皇田汽车配件销售有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 37 },
    { id: 'CS-HTFY', name: '昆山皇田汽车配件工业有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 34 },
    { id: 'CS-BG', name: '博格（江苏）金属科技有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 3 },
    { id: 'CS-10', name: '爱博科机电（无锡）有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 3 },
    { id: 'CS-44', name: '张家港市得道电子有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 2 },
    { id: 'CS-XD-43', name: '镇江泛美汽车零部件有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 2 },
    { id: 'CS-991', name: '旭德', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 2 },
    { id: 'CS-16', name: '聚缘福汽车零部件（昆山）有限公司', category: 'order', status: 'active', responseMinutes: 0, satisfaction: 0, monthlyTickets: 2 },
  ],
};

const AI_STATUS: AiStatusResponse = {
  enabled: true,
  provider: 'deepseek',
  baseUrl: 'https://api.deepseek.com',
  model: 'deepseek-flash',
  apiKey: '***',
  quotaTokens: 0,
  source: 'env-file',
  quota: { used: 799662, limit: 2000000 },
};

function makeProps(overrides: Partial<CustomerServiceViewProps> = {}): CustomerServiceViewProps {
  return {
    tab: 'service',
    onTabChange: () => {},
    loading: false,
    error: null,
    onReload: () => {},
    overview: OVERVIEW,
    aiStatus: AI_STATUS,
    contractStatus: 'all',
    onContractStatusChange: () => {},
    demandStatus: 'all',
    onDemandStatusChange: () => {},
    keyword: '',
    onKeywordChange: () => {},
    overviewPage: 1,
    onOverviewPageChange: () => {},
    drawerOpen: false,
    onDrawerOpenChange: () => {},
    ...overrides,
  };
}

describe('N68 企业服务与模型额度（ADM-01）', () => {
  it('默认首屏：读取态 + 顶部节点条当前高亮 2/3 + 三个页签 + 无禁词', () => {
    const html = renderToStaticMarkup(<CustomerServiceWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('当前节点 2/3');
    expect(html).toContain('正在读取客户维保概览与 AI 审查计费口径…');
    expect(html).toContain('① 我的企业服务（合同 / 交付 / 四类费用 / 模块）');
    expect(html).toContain('② 升级需求与确认（需求 / 报价版本）');
    expect(html).toContain('③ 我的模型额度（账户 / 用量 / 充值）');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('节点条：前只读链接指向 N67 任务消息，后节点无路由此事不可点，当前为 span', () => {
    const html = renderToStaticMarkup(<CustomerServiceView {...makeProps()} />);
    expect(html).toMatch(/<a\b[^>]*href="#\/page\/messages"[^>]*data-role="prev"/);
    expect(html).not.toMatch(/<a\b[^>]*data-role="next"/);
    expect(html).not.toMatch(/<a\b[^>]*data-role="current"/);
    expect(html).toContain('data-role="current"');
    expect(html).toContain('data-role="next"');
    expect(html).toContain('任务消息');
    expect(html).toContain('废铝换棒与委外差异结算交接');
    expect(CUSTOMER_SERVICE_NODE_STEPS.filter((s) => s.state === 'current')).toHaveLength(1);
    for (const r of SERVICE_ROLES) expect(html).toContain(r);
  });

  it('企业服务页签：页头不再将售后字段当作本页口径，四类费用金额全部待定，三族空态', () => {
    const html = renderToStaticMarkup(<CustomerServiceView {...makeProps()} />);
    // 页头口径为企业服务与模型额度，不再出现「退回授权 / 授权明细 / 退回处置」售后字段
    expect(html).toContain('本页口径为企业服务与模型额度');
    expect(html).not.toContain('退回授权');
    expect(html).not.toContain('授权明细');
    expect(html).not.toContain('退回处置');
    expect(html).not.toContain('现有数据售后与退回口径');
    expect(html).toContain('service_contract 未建 · 真实 0');
    expect(html).toContain('service_delivery 未建 · 验收原件 0');
    expect(html).toContain('service_module 未建 · 模块清单 0');
    expect(html).toContain('model_quota_account 未建 · 客户账户 0');
    expect(html).toContain('合同 0 份 · 交付 0 套 · 已购模块 0 项');
    expect(html).toContain('暂无企业服务合同（service_contract / service_delivery / service_module 未建');
    expect(html).toContain('本地合成合同、交付与模块已移除');
    expect(html).toContain('暂无已购模块（service_module 未建');
    expect(html).toContain('不能从服务页直接取得其他客户、企业账单、数据库或上游密钥');
    // 四类费用四项金额统一「待定」
    for (const item of FOUR_FEE_ITEMS) {
      expect(html).toContain(item.name);
      expect(html).toContain(item.basis);
      expect(item.amount).toBe('待定');
    }
    expect(html).toContain('四项金额统一「待定」');
    expect(html).toContain('不引用本地 COMMERCIAL 数值');
    expect(html).toContain('不把任何本地金额当已确认口径');
    expect(html).not.toMatch(/用户已确认的算法/);
    // 四类费用不允许出现写死金额
    expect(html).not.toMatch(/\d[\d,]+\.\d{2} 元/);
    expect(html).not.toMatch(/CUST-SVC-01|QUOTE-DRILL|RECHARGE-EXTERNAL|REFUND-EXTERNAL/);
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('合同状态筛选：空态显示当前筛选；维保概览真实 20 户分页与搜索空态', () => {
    const filtered = renderToStaticMarkup(
      <CustomerServiceView {...makeProps({ contractStatus: 'expired' })} />,
    );
    expect(filtered).toContain('当前筛选：已到期');

    const html = renderToStaticMarkup(<CustomerServiceView {...makeProps()} />);
    expect(html).toContain('共 20 个客户 · 在线 20 · 月工单合计 7,578');
    expect(html).toContain('苏州讯廷精密机械有限公司');
    expect(html).toContain('CS-XT');
    expect(html).toContain('6,408');
    expect(html).toContain('第 1 / 3 页');
    expect(html).toContain('共 20 个客户 · 每页 8 个客户');
    expect(html).toContain('现有数据没有客服工单表；monthlyTickets 用该客户累计订单数代替');
    expect(html).toContain('来源 page/customerService/overview：仅作相邻对照，不是合同、交付或模型额度数据');

    const searched = renderToStaticMarkup(<CustomerServiceView {...makeProps({ keyword: '讯廷' })} />);
    expect(searched).toContain('苏州讯廷精密机械有限公司');
    expect(searched).not.toContain('昆山赛普利金属制品有限公司');
    expect(searched).not.toContain('客户维保概览分页');
    expect(searched).toContain('清除筛选');

    const empty = renderToStaticMarkup(<CustomerServiceView {...makeProps({ keyword: 'ZZZ' })} />);
    expect(empty).toContain('没有符合条件的客户（按客户名称或编号筛选）');
    expect(empty).toContain('清除筛选');
    expect(empty).not.toContain('客户维保概览分页');

    // 第 2 页首行应为第 9 个客户（CS-33）
    const page2 = renderToStaticMarkup(
      <CustomerServiceView {...makeProps({ overviewPage: 2 })} />,
    );
    expect(page2).toContain('第 2 / 3 页');
    expect(page2).toContain('昆山誉球模塑有限公司');
    expect(page2).not.toContain('CS-XT</td>');
    expect(OVERVIEW_PAGE_SIZE).toBe(8);
  });

  it('升级需求与确认页签：状态筛选、禁用新建、报价版本口径与空态', () => {
    const html = renderToStaticMarkup(<CustomerServiceView {...makeProps({ tab: 'upgrade' })} />);
    expect(html).toContain('升级需求与报价版本');
    expect(html).toContain('需求 0 条 · 报价版本 0 版');
    for (const f of DEMAND_STATUS_FILTERS) expect(html).toContain(f.label);
    expect(html).toMatch(/disabled=""[^>]*>＋ 新建升级需求/);
    expect(html).toContain('暂无升级需求与报价版本（service_upgrade_demand / service_quote_revision 未建');
    expect(html).toContain('本地合成 QUOTE 两版已移除');
    expect(html).toContain('当前筛选：全部');
    expect(html).toContain('发布 / 部署评审 → 实际部署证据 → 客户按原条件验收');
    expect(html).toContain('写端点未建 · 本地意向已移除');
    expect(html).toContain('保存需求草稿');
    expect(html).toContain('确认报价意向');
    expect(html).toContain('原 saveDemand / quoteIntent 本地意向已移除');
    expect(html).not.toMatch(/QUOTE-DRILL|QUOTE-PAST|CUST-SVC/);
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);

    const quoted = renderToStaticMarkup(
      <CustomerServiceView {...makeProps({ tab: 'upgrade', demandStatus: 'quoted' })} />,
    );
    expect(quoted).toContain('当前筛选：已报价');
  });

  it('模型额度页签：客户额度账户空态、用量三态口径、AI 审查计费真实对照', () => {
    const html = renderToStaticMarkup(<CustomerServiceView {...makeProps({ tab: 'quota' })} />);
    expect(html).toContain('账户 0 个 · 余额快照 0 条');
    expect(html).toContain('暂无模型额度账户（model_quota_account 待建');
    expect(html).toContain('ai_quota 1 行为 AI 审查计费探针，非客户额度账户');
    expect(html).toContain('用量账单 0 条 · 充值 / 退款原单 0 条');
    expect(html).toContain('暂无用量账单与充值 / 退款原单（model_usage_bill / recharge_record 待建）');
    expect(html).toContain('final（最终计费）/ estimate（估算，非已扣费）/ unknown（原请求待核）');
    expect(html).toContain('AI 审查计费口径（真实读回，非客户模型额度）');
    expect(html).toContain('ai_quota / ai_usage · 只读对照');
    expect(html).toContain('deepseek');
    expect(html).toContain('deepseek-flash');
    expect(html).toContain('env-file');
    expect(html).toContain('799,662');
    expect(html).toContain('2,000,000');
    expect(html).toContain('1,200,338');
    expect(html).toContain('39.98%');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('不能作为客户余额或充值依据');
    expect(html).toContain('保存充值备注');
    expect(html).toContain('核到账 / 退款原单');
    expect(html).toMatch(/disabled=""[^>]*title="[^"]*"[^>]*>核到账 \/ 退款原单|disabled=""[^>]*>核到账 \/ 退款原单/);
    // 不泄露配置里的 baseUrl / apiKey 字段
    expect(html).not.toContain('https://api.deepseek.com');
    expect(html).not.toContain('apiKey');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('错误态与口径抽屉：告警 + 重新读取；抽屉六节含 3 步路线、三族缺源、四类费用、动作边界', () => {
    const errHtml = renderToStaticMarkup(
      <CustomerServiceView {...makeProps({ error: '服务暂时不可用（HTTP 503）' })} />,
    );
    expect(errHtml).toContain('企业服务与模型额度读取失败');
    expect(errHtml).toContain('服务暂时不可用（HTTP 503）');
    expect(errHtml).toContain('重新读取');

    const drawerHtml = renderToStaticMarkup(
      <CustomerServiceView {...makeProps({ drawerOpen: true })} />,
    );
    expect(drawerHtml).toContain('口径与来源');
    expect(drawerHtml).toContain('关闭');
    for (const s of SERVICE_STEPS) expect(drawerHtml).toContain(s.label);
    for (const f of SERVICE_FAMILIES) expect(drawerHtml).toContain(f.name);
    for (const fee of FOUR_FEE_ITEMS) expect(drawerHtml).toContain(fee.name);
    for (const a of SERVICE_ACTIONS) expect(drawerHtml).toContain(a.name);
    expect(drawerHtml).toContain('金额与口径待业务确认，不引用本地 COMMERCIAL 数值');
    expect(drawerHtml).toContain('客户授权管理人 / 项目联系人 / 普通业务员工 / 已撤权四类身份');
    expect(drawerHtml).toContain('售后与退回摘要（GET page/customer-service-summary）为售后口径，不属本页主题，本页不再取用');
    expect(drawerHtml).toContain('月工单合计 7,578（用累计订单数代替）');
    expect(drawerHtml).toContain('已用 799,662 tokens / 上限 2,000,000 tokens');
    expect(drawerHtml).toContain('使用率 39.98%');
  });

  it('工具函数与边界渲染：格式化、空概览、未启用 AI 状态、页签 props', () => {
    expect(formatNumber(799662)).toBe('799,662');
    expect(formatNumber(null)).toBe('—');
    expect(formatPercent(39.9831)).toBe('39.98%');
    expect(formatPercent(null)).toBe('—');

    const loading = renderToStaticMarkup(
      <CustomerServiceView
        {...makeProps({ tab: 'quota', overview: null, aiStatus: null, loading: true })}
      />,
    );
    expect(loading).toContain('正在读取客户维保概览与 AI 审查计费口径…');
    expect(loading).toContain('正在读取 AI 审查计费口径…');
    expect(loading).not.toContain('role="progressbar"');

    const noLimit = renderToStaticMarkup(
      <CustomerServiceView
        {...makeProps({
          tab: 'quota',
          aiStatus: { enabled: false, provider: 'deepseek', model: 'deepseek-flash', quota: { used: 0, limit: null } },
        })}
      />,
    );
    expect(noLimit).toContain('未启用');
    expect(noLimit).not.toContain('role="progressbar"');
    expect(noLimit).toContain('—');
  });

  it('真实请求路径：概览 GET 与 AI 状态 POST 的 URL / 方法 / 错误业务化', async () => {
    const calls: Array<{ url: string; method?: string; body?: string }> = [];
    const fetcher: JsonFetcher = async (url, init) => {
      calls.push({ url, method: init?.method, body: init?.body });
      if (url.includes('customerService/overview')) {
        return { ok: true, status: 200, json: async () => OVERVIEW };
      }
      return { ok: true, status: 200, json: async () => AI_STATUS };
    };

    const overview = await fetchCustomerServiceOverview({ page: 1, pageSize: 20 }, fetcher);
    const ai = await fetchAiStatus(fetcher);
    expect(overview.total).toBe(20);
    expect(ai.quota.limit).toBe(2000000);
    expect(calls[0].url).toBe(`${CUSTOMER_SERVICE_OVERVIEW_ENDPOINT}?page=1&pageSize=20`);
    expect(calls[0].method).toBeUndefined();
    expect(calls[1].url).toBe(AI_STATUS_ENDPOINT);
    expect(calls[1].method).toBe('POST');
    expect(calls[1].body).toBe('{}');
    expect(CUSTOMER_SERVICE_OVERVIEW_ENDPOINT).toBe('/api/tnet/page/customerService/overview');

    const failing: JsonFetcher = async () => ({ ok: false, status: 503, json: async () => ({}) });
    await expect(fetchCustomerServiceOverview({}, failing)).rejects.toThrow('服务暂时不可用（HTTP 503）');
    const notFound: JsonFetcher = async () => ({ ok: false, status: 404, json: async () => ({}) });
    await expect(fetchAiStatus(notFound)).rejects.toThrow('未找到对应记录');
  });

  it('生产源码：接入真端点、无旧合成样张与本地会话残留、无绿色状态色', () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const prod = ['customerServiceApi.ts', 'CustomerServiceWorkspace.tsx', 'CustomerServiceView.tsx'];
    const source = prod.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    expect(source).toContain('/api/tnet/');
    expect(source).toContain('/api/tnet/page/customerService/overview');
    expect(source).toContain('/api/tnet/ai/status');
    expect(source).not.toContain('/api/tnet/page/customer-service-summary');
    expect(source).not.toMatch(
      /CUST-SVC-01|QUOTE-DRILL|QUOTE-PAST|RECHARGE-EXTERNAL|REFUND-EXTERNAL|AI-ATTEMPT-04|useWorkspaceState|serviceFixtures|serviceModel/,
    );
    expect(source).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    const css = readFileSync(join(dir, 'customerServiceWorkspace.css'), 'utf8');
    expect(css).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    expect(css).toContain('csw-page');
    expect(css).toContain('#27489c');
  });
});
