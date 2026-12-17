// 企业服务与模型额度（N68 / ADM-01）读接口封装。
// 本页主题（企业服务合同/服务期/交付/模块/升级报价/模型额度账户/用量/充值）在本库均无表，
// 页面按真实空态展示；相邻可读的真实口径只接两个：
//   1) GET  /api/tnet/page/customerService/overview —— 客户维保概览（20 个客户；monthlyTickets 用累计订单数代替，
//      responseMinutes / satisfaction 无数据源恒 0），仅作相邻对照，不充当合同/额度数据；
//   2) POST /api/tnet/ai/status —— AI 审查计费口径（ai_quota.limit_tokens 与 ai_usage 汇总，只读），
//      非客户模型额度账户。
// 售后与退回摘要（page/customer-service-summary）不属本页主题，本页不再取用。
// 企业服务/报价/额度/用量/充值写端点均未建，写动作本页禁用并说明，不伪造状态。

export const CUSTOMER_SERVICE_OVERVIEW_ENDPOINT = '/api/tnet/page/customerService/overview';
export const AI_STATUS_ENDPOINT = '/api/tnet/ai/status';

export interface JsonResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export type JsonFetcher = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<JsonResponseLike>;

const defaultFetcher: JsonFetcher = (url, init) => {
  if (typeof fetch !== 'function') {
    return Promise.reject(new Error('当前环境不支持请求'));
  }
  return fetch(url, init as RequestInit) as unknown as Promise<JsonResponseLike>;
};

export interface CustomerServiceOverviewItem {
  id: string;
  name: string;
  category: string;
  status: string;
  responseMinutes: number;
  satisfaction: number;
  monthlyTickets: number;
}

export interface CustomerServiceOverviewResponse {
  total: number;
  online: number;
  avgResponseMinutes: number;
  avgSatisfaction: number;
  items: CustomerServiceOverviewItem[];
  page?: number;
  pageSize?: number;
  note?: string;
}

export interface AiStatusResponse {
  enabled: boolean;
  provider: string;
  baseUrl?: string;
  model: string;
  apiKey?: string;
  quotaTokens?: number;
  source?: string;
  quota: {
    used: number;
    limit: number | null;
  };
}

export function withQuery(
  path: string,
  query: Record<string, string | number | undefined | null>,
): string {
  const entries = Object.entries(query).filter(
    ([, v]) => v !== undefined && v !== null && String(v) !== '',
  );
  if (entries.length === 0) return path;
  const qs = entries
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return `${path}?${qs}`;
}

async function readJson<T>(url: string, init: Parameters<JsonFetcher>[1], fetcher: JsonFetcher): Promise<T> {
  const res = await fetcher(url, init);
  if (!res.ok) {
    // 对业务人员只给可理解的原因，不把服务端堆栈/错误码铺到页面。
    throw new Error(res.status === 404 ? '未找到对应记录' : `服务暂时不可用（HTTP ${res.status}）`);
  }
  return (await res.json()) as T;
}

export function fetchCustomerServiceOverview(
  params: { page?: number; pageSize?: number } = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<CustomerServiceOverviewResponse> {
  const url = withQuery(CUSTOMER_SERVICE_OVERVIEW_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
  });
  return readJson<CustomerServiceOverviewResponse>(url, { headers: { Accept: 'application/json' } }, fetcher);
}

export function fetchAiStatus(fetcher: JsonFetcher = defaultFetcher): Promise<AiStatusResponse> {
  return readJson<AiStatusResponse>(
    AI_STATUS_ENDPOINT,
    {
      method: 'POST',
      headers: { Accept: 'application/json', 'content-type': 'application/json' },
      body: '{}',
    },
    fetcher,
  );
}
