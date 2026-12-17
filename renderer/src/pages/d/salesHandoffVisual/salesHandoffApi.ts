// 履约风险与岗位交接（N07 / SAL-06）读接口封装。
// 本页只接真实读端点：履约风险三项指标 + 销售交接单列表；不编默认值、不落库。

export const HANDOFF_ENDPOINT = '/api/tnet/d/page/salesHandoff';
export const RISK_ENDPOINT = '/api/tnet/page/salesRiskOverview';

export interface RiskMetric {
  id: string;
  metric: string;
  value: number;
  level: string;
}

export interface RiskOverviewResponse {
  items: RiskMetric[];
  total: number;
  page: number;
  pageSize: number;
  source?: string[];
}

export interface HandoffItem {
  id: string;
  customerName: string;
  owner: string;
  amount: number;
  status: string;
  createdAt: string;
}

export interface HandoffListResponse {
  items: HandoffItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface JsonResponseLike {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

export type JsonFetcher = (url: string, init?: { signal?: AbortSignal }) => Promise<JsonResponseLike>;

const defaultFetcher: JsonFetcher = (url, init) => fetch(url, init) as unknown as Promise<JsonResponseLike>;

export function withQuery(path: string, query: Record<string, string | number | undefined>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === '') continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return parts.length ? `${path}?${parts.join('&')}` : path;
}

async function readJson<T>(url: string, fetcher: JsonFetcher, signal?: AbortSignal): Promise<T> {
  let res: JsonResponseLike;
  try {
    res = await fetcher(url, signal ? { signal } : undefined);
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') throw err;
    throw new Error('服务暂时不可用，请稍后重试');
  }
  if (!res.ok) {
    if (res.status === 404) throw new Error('未找到对应记录');
    throw new Error(`服务暂时不可用（HTTP ${res.status}）`);
  }
  return (await res.json()) as T;
}

function normalizeRisk(raw: unknown): RiskOverviewResponse {
  const r = (raw ?? {}) as Partial<RiskOverviewResponse>;
  const items = Array.isArray(r.items)
    ? r.items
        .map((it) => {
          const x = (it ?? {}) as Partial<RiskMetric>;
          return {
            id: String(x.id ?? ''),
            metric: String(x.metric ?? ''),
            value: typeof x.value === 'number' ? x.value : Number(x.value ?? 0),
            level: String(x.level ?? 'normal'),
          };
        })
        .filter((x) => x.id !== '')
    : [];
  return {
    items,
    total: typeof r.total === 'number' ? r.total : items.length,
    page: typeof r.page === 'number' ? r.page : 1,
    pageSize: typeof r.pageSize === 'number' ? r.pageSize : 20,
    source: Array.isArray(r.source) ? r.source.map((s) => String(s)) : [],
  };
}

function normalizeHandoffs(raw: unknown): HandoffListResponse {
  const r = (raw ?? {}) as Partial<HandoffListResponse>;
  const items = Array.isArray(r.items)
    ? r.items.map((it) => {
        const x = (it ?? {}) as Partial<HandoffItem>;
        return {
          id: String(x.id ?? ''),
          customerName: String(x.customerName ?? ''),
          owner: String(x.owner ?? ''),
          amount: typeof x.amount === 'number' ? x.amount : Number(x.amount ?? 0),
          status: String(x.status ?? 'PENDING'),
          createdAt: String(x.createdAt ?? ''),
        };
      })
    : [];
  return {
    items,
    total: typeof r.total === 'number' ? r.total : items.length,
    page: typeof r.page === 'number' ? r.page : 1,
    pageSize: typeof r.pageSize === 'number' ? r.pageSize : 50,
  };
}

export async function fetchRiskOverview(fetcher: JsonFetcher = defaultFetcher, signal?: AbortSignal): Promise<RiskOverviewResponse> {
  const raw = await readJson<unknown>(RISK_ENDPOINT, fetcher, signal);
  return normalizeRisk(raw);
}

export async function fetchHandoffList(
  params: { page?: number; pageSize?: number; keyword?: string } = {},
  fetcher: JsonFetcher = defaultFetcher,
  signal?: AbortSignal,
): Promise<HandoffListResponse> {
  const url = withQuery(HANDOFF_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 50,
    keyword: params.keyword,
  });
  const raw = await readJson<unknown>(url, fetcher, signal);
  return normalizeHandoffs(raw);
}
