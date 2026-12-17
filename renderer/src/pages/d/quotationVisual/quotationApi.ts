// 报价编制与审价（N03 / SAL-02）——真实接口客户端
// 端点口径（2026-12-17 实测）：
//   GET /api/tnet/quotation?page=&pageSize=&keyword=&customerCode=   报价台账（按单聚合 13 单 / 74 行）
//   GET /api/tnet/quotation/lines?orderNo=                            单张报价明细（含工艺路线、议价备注）
//   GET /api/tnet/page/price-master-summary                           价主数据口径（产品价 / 审核通过价 / 销售价）
//   GET /api/tnet/quotation/tax-comparison                            税标分组与加工价分布（无税率表，不做税额换算）

export const QUOTATION_ENDPOINT = '/api/tnet/quotation';
export const QUOTATION_LINES_ENDPOINT = '/api/tnet/quotation/lines';
export const PRICE_MASTER_ENDPOINT = '/api/tnet/page/price-master-summary';
export const QUOTATION_TAX_ENDPOINT = '/api/tnet/quotation/tax-comparison';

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

export interface QuotationOrder {
  id: string;
  orderNo: string;
  customerCode: string;
  customerName: string;
  quotedOn: string;
  statusRaw: string;
  statusLabel: string;
  maker: string;
  auditor: string;
  auditedOn: string;
  priceFrom: string;
  lineCount: number;
  productCount: number;
  feeTotal: number;
  lineWithRoute: number;
  lineWithRemark: number;
}

export interface QuotationLine {
  lineNo: string;
  materialCode: string;
  moldNo: string;
  surface: string;
  color: string;
  length: number;
  film: number;
  unit: string;
  fee: number;
  taxFlag: string;
  route: string;
  remark: string;
  priceFrom: string;
  priceTo: string;
}

export interface QuotationSummary {
  orders: number;
  lines: number;
  customers: number;
  feeTotal: number;
  auditedLines: number;
  linesWithRoute: number;
  linesWithRemark: number;
  dateRange: string;
}

export interface CustomerOption {
  code: string;
  name: string;
}

export interface QuotationListResponse {
  items: QuotationOrder[];
  total: number;
  page: number;
  pageSize: number;
  summary: QuotationSummary;
  customers: CustomerOption[];
  note?: string;
}

export interface QuotationDetailResponse {
  orderNo: string;
  customerCode: string;
  quotedOn: string;
  statusRaw: string;
  maker: string;
  auditor: string;
  auditedOn: string;
  feeTotal: number;
  items: QuotationLine[];
  total: number;
  note?: string;
}

export interface PriceMasterSummary {
  productPrice: number;
  approvedPrice: number;
  salePrice: number;
}

export interface TaxGroup {
  taxFlag: string;
  taxLabel: string;
  lineCount: number;
  feeTotal: number;
  feeAvg: number;
  feeMin: number | null;
  feeMax: number | null;
}

export interface TaxComparisonSummary {
  lineCount: number;
  orderCount: number;
  customerCount: number;
  pricePeriodSetRows: number;
  componentFeeRows: number;
  draftRows: number;
}

export interface TaxComparisonResponse {
  items: TaxGroup[];
  summary: TaxComparisonSummary;
}

export interface QuotationListParams {
  keyword?: string;
  customerCode?: string;
  page?: number;
  pageSize?: number;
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

export function fetchQuotationList(
  params: QuotationListParams = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<QuotationListResponse> {
  const url = withQuery(QUOTATION_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 200,
    keyword: params.keyword,
    customerCode: params.customerCode,
  });
  return readJson<QuotationListResponse>(url, fetcher);
}

export function fetchQuotationLines(
  orderNo: string,
  fetcher: JsonFetcher = defaultFetcher,
): Promise<QuotationDetailResponse> {
  const url = withQuery(QUOTATION_LINES_ENDPOINT, { orderNo });
  return readJson<QuotationDetailResponse>(url, fetcher);
}

export async function fetchPriceMasterSummary(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<PriceMasterSummary> {
  const data = await readJson<{ summary?: Partial<PriceMasterSummary> }>(PRICE_MASTER_ENDPOINT, fetcher);
  const s = data.summary ?? {};
  return {
    productPrice: Number(s.productPrice ?? 0),
    approvedPrice: Number(s.approvedPrice ?? 0),
    salePrice: Number(s.salePrice ?? 0),
  };
}

export function fetchTaxComparison(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<TaxComparisonResponse> {
  return readJson<TaxComparisonResponse>(QUOTATION_TAX_ENDPOINT, fetcher);
}
