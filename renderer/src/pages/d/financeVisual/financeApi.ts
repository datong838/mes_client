// 资金与债务核销（N46 / FIN-03）读接口封装。
// 本页只接真实读端点：资金真口径（page/finance-reality-summary）、
// 收付与核销底数（page/payment-allocation-reality）、
// 老库外币流水与应收候选只读对照（page/foreignCurrencyMatch/receipts、candidates）、
// 以及老库回款/订单付款底数（page/sales-settlement-summary）。
// 核销/反核销写端点未落库（payment_use_scope / credit_offset / debt_valuation_* 等全 0），
// 写动作本页禁用并说明，不伪造状态。

export const FINANCE_REALITY_ENDPOINT = '/api/tnet/page/finance-reality-summary';
export const PAYMENT_ALLOCATION_REALITY_ENDPOINT = '/api/tnet/page/payment-allocation-reality';
export const FX_MATCH_RECEIPTS_ENDPOINT = '/api/tnet/page/foreignCurrencyMatch/receipts';
export const FX_MATCH_CANDIDATES_ENDPOINT = '/api/tnet/page/foreignCurrencyMatch/candidates';
export const SALES_SETTLEMENT_SUMMARY_ENDPOINT = '/api/tnet/page/sales-settlement-summary';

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

export interface FinanceRealityResponse {
  summary: {
    fundPlans: number;
    fundPlanLines: number;
    cashMovements: number;
    payments: number;
    quotes: number;
    quoteLines: number;
    quoteRevisions: number;
    taxDocs: number;
    creditPolicies: number;
    receivableRuns: number;
    payrollRuns: number;
    payrollLines: number;
    payrollAdjustments: number;
    payrollStatements: number;
    payrollAllocations: number;
    cashVaults: number;
    cashCustody: number;
    cashOpenings: number;
    expenseDocs: number;
    expenseEvents: number;
    freightApps: number;
    customers: number;
    costCalcs: number;
    costAllocs: number;
    requisitions: number;
    requisitionLines: number;
    demandRequests: number;
  };
  note: string;
}

export interface PaymentAllocationRealityResponse {
  summary: {
    payments: number;
    uses: number;
    bankEvents: number;
    settleHeaders: number;
    settleLines: number;
  };
  settles: Array<{
    settleNo: string;
    customerCode: string;
    customerName: string;
    amount: string;
    quantity: string;
    settleDate: string;
  }>;
}

export interface FxMatchReceiptItem {
  id: string;
  [key: string]: unknown;
}

export interface FxMatchReceiptsResponse {
  items: FxMatchReceiptItem[];
  total: number;
  page: number;
  pageSize: number;
  note: string;
}

export interface FxMatchCandidateItem {
  id: string;
  customerCode: string;
  unsettledBalance: number;
  openingBalance: number;
  currency: string;
}

export interface FxMatchCandidatesResponse {
  items: FxMatchCandidateItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SalesSettlementSummaryResponse {
  summary: {
    settlements: number;
    allocations: number;
    orders: number;
    orderLines: number;
    legacySettlements: number;
    legacySettlementLines: number;
    billLines: number;
    paymentRows: number;
    receipts: number;
    receiptHonours: number;
    legalEntityName: string;
  };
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

export function fetchFinanceReality(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<FinanceRealityResponse> {
  return readJson<FinanceRealityResponse>(FINANCE_REALITY_ENDPOINT, fetcher);
}

export function fetchPaymentAllocationReality(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<PaymentAllocationRealityResponse> {
  return readJson<PaymentAllocationRealityResponse>(PAYMENT_ALLOCATION_REALITY_ENDPOINT, fetcher);
}

export function fetchFxMatchReceipts(
  params: { page?: number; pageSize?: number } = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<FxMatchReceiptsResponse> {
  const url = withQuery(FX_MATCH_RECEIPTS_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
  });
  return readJson<FxMatchReceiptsResponse>(url, fetcher);
}

export function fetchFxMatchCandidates(
  params: { page?: number; pageSize?: number; keyword?: string } = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<FxMatchCandidatesResponse> {
  const url = withQuery(FX_MATCH_CANDIDATES_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 10,
    keyword: params.keyword,
  });
  return readJson<FxMatchCandidatesResponse>(url, fetcher);
}

export function fetchSalesSettlementSummary(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<SalesSettlementSummaryResponse> {
  return readJson<SalesSettlementSummaryResponse>(SALES_SETTLEMENT_SUMMARY_ENDPOINT, fetcher);
}
