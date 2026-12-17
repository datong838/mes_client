// 截点盘点与差异（N30 / WH-03）读接口封装。
// 本页只接真实读端点：盘点单（stocktakes）、盘点差额（stocktake-variance）、
// 期初库存参考（page/opening-stocktake）；不编默认值、不落库。
// 服务端写端点（stocktakes/draft、/{}/count、/{}/post）已存在，落库与 8 动作状态机另立卡对齐。

export const STOCKTAKES_ENDPOINT = '/api/tnet/stocktakes';
export const STOCKTAKE_VARIANCE_ENDPOINT = '/api/tnet/stocktake-variance';
export const OPENING_STOCKTAKE_ENDPOINT = '/api/tnet/page/opening-stocktake';
export const STOCKTAKES_DRAFT_ENDPOINT = '/api/tnet/stocktakes/draft';
export const STOCKTAKE_DETAIL_ENDPOINT = '/api/tnet/stocktakes';

export type StocktakeStatusFilter = 'all' | 'draft' | 'open' | 'counting' | 'recount' | 'reviewed' | 'posted';

/** 页签状态筛选项 → 服务端 status 查询值；服务端当前落库状态仅 draft / counted / posted */
export function statusQueryOf(filter: StocktakeStatusFilter): string | undefined {
  switch (filter) {
    case 'draft':
      return 'draft';
    case 'open':
      return 'open';
    case 'counting':
      return 'counting';
    case 'recount':
      return 'counted';
    case 'reviewed':
      return 'reviewed';
    case 'posted':
      return 'posted';
    default:
      return undefined;
  }
}

export interface JsonResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export type JsonFetcher = (
  url: string,
  init?: { headers?: Record<string, string> },
) => Promise<JsonResponseLike>;

const defaultFetcher: JsonFetcher = (url, init) => {
  if (typeof fetch !== 'function') {
    return Promise.reject(new Error('当前环境不支持请求'));
  }
  return fetch(url, init) as unknown as Promise<JsonResponseLike>;
};

export interface StocktakeItem {
  stocktakeNo: string;
  periodNo: string;
  departmentCode: string;
  status: string;
  lineCount: number;
  countedOn: string;
}

export interface StocktakeListResponse {
  items: StocktakeItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface StocktakeLine {
  lineNo: number;
  itemCode: string;
  bookQty: number;
  countedQty: number | null;
  variance?: number;
  remark?: string;
}

export interface StocktakeDetail {
  stocktakeNo: string;
  periodNo: string;
  departmentCode: string;
  countedOn: string;
  status: string;
  version: string;
  lines: StocktakeLine[];
  varianceSummary?: { lines: number; positive: number; negative: number; netQty: number };
}

export interface StocktakeDetailResponse {
  item: StocktakeDetail;
}

export interface StocktakeVarianceLine {
  sku: string;
  bookQty: number;
  countedQty: number;
  difference: number;
}

export interface StocktakeVarianceItem {
  stocktakeNo: string;
  status: string;
  lineCount: number;
  varianceCount: number;
  varianceQty: number;
  lines: StocktakeVarianceLine[];
}

export interface StocktakeVarianceListResponse {
  items: StocktakeVarianceItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface OpeningStocktakeItem {
  id: string;
  wh: string | null;
  loc: string | null;
  batch: string | null;
  batchSuspect: boolean;
  material: string;
  materialCode: string;
  spec: string | null;
  color: string | null;
  mat: null;
  qty: number;
  unit: string;
  price: null;
  amount: null;
  initQty: number;
  inQty: number;
  outQty: number;
  weight: number | null;
}

export interface OpeningStocktakeSummary {
  rows: number;
  batches: number;
  locations: number;
  totalQty: number;
  noStation: number;
  unit: string;
}

export interface OpeningWarehouseStat {
  name: string | null;
  rows: number;
}

export interface OpeningStocktakeResponse {
  items: OpeningStocktakeItem[];
  total: number;
  page: number;
  pageSize: number;
  summary: OpeningStocktakeSummary;
  warehouses: OpeningWarehouseStat[];
  note: string;
}

export function withQuery(path: string, query: Record<string, string | number | undefined | null>): string {
  const entries = Object.entries(query).filter(([, v]) => v !== undefined && v !== null && String(v) !== '');
  if (entries.length === 0) return path;
  const qs = entries
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return `${path}?${qs}`;
}

async function readJson<T>(url: string, fetcher: JsonFetcher): Promise<T> {
  const res = await fetcher(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    // 对业务人员只给可理解的原因，不把服务端堆栈/错误码铺到页面。
    throw new Error(res.status === 404 ? '未找到对应记录' : `服务暂时不可用（HTTP ${res.status}）`);
  }
  return (await res.json()) as T;
}

export interface StocktakeListParams {
  page?: number;
  pageSize?: number;
  status?: string;
}

export function fetchStocktakes(
  params: StocktakeListParams = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<StocktakeListResponse> {
  const url = withQuery(STOCKTAKES_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    status: params.status,
  });
  return readJson<StocktakeListResponse>(url, fetcher);
}

export function fetchStocktakeDetail(
  stocktakeNo: string,
  fetcher: JsonFetcher = defaultFetcher,
): Promise<StocktakeDetailResponse> {
  const url = withQuery(`${STOCKTAKE_DETAIL_ENDPOINT}/${encodeURIComponent(stocktakeNo)}`, {});
  return readJson<StocktakeDetailResponse>(url, fetcher);
}

export interface VarianceListParams {
  page?: number;
  pageSize?: number;
}

export function fetchStocktakeVariance(
  params: VarianceListParams = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<StocktakeVarianceListResponse> {
  const url = withQuery(STOCKTAKE_VARIANCE_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
  });
  return readJson<StocktakeVarianceListResponse>(url, fetcher);
}

export interface OpeningStocktakeParams {
  page?: number;
  pageSize?: number;
  warehouse?: string;
  keyword?: string;
}

export function fetchOpeningStocktake(
  params: OpeningStocktakeParams = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<OpeningStocktakeResponse> {
  const url = withQuery(OPENING_STOCKTAKE_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    warehouse: params.warehouse,
    keyword: params.keyword,
  });
  return readJson<OpeningStocktakeResponse>(url, fetcher);
}
