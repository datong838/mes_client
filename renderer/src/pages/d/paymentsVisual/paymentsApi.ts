// 实际收付与承兑票据（N45 / FIN-04）读接口封装。
// 本页只接真实读端点：收付底数（page/payment-allocation-reality）、
// 资金计划真底（page/fund-plan-preview-reality）、期间预览（fundPlan/preview）、
// 客户余额对比（page/fundPlanCompare），以及老库收付流水/银行账户/结算底数只读对照
// （page/financeTaskRoute、bank-account、page/sales-settlement-summary）。
// 新表 26 张当前全 0、服务端无收付款/资金计划写端点；写动作本页禁用并说明，不伪造状态。

export const PAYMENT_ALLOCATION_REALITY_ENDPOINT = '/api/tnet/page/payment-allocation-reality';
export const FUND_PLAN_PREVIEW_REALITY_ENDPOINT = '/api/tnet/page/fund-plan-preview-reality';
export const FUND_PLAN_PREVIEW_ENDPOINT = '/api/tnet/fundPlan/preview';
export const FUND_PLAN_COMPARE_ENDPOINT = '/api/tnet/page/fundPlanCompare';
export const LEGACY_FLOW_ENDPOINT = '/api/tnet/page/financeTaskRoute';
export const LEGACY_BANK_ACCOUNT_ENDPOINT = '/api/tnet/bank-account';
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

export interface FundPlanPreviewRealityResponse {
  summary: {
    plans: number;
    allocations: number;
    payments: number;
    ledgerRows: number;
    ledgerCustomers: number;
    ledgerTotal: string;
  };
}

export interface FundPlanPreviewResponse {
  period: string;
  openingPayable: number;
  plannedIn: number;
  plannedOut: number;
  netCash: number;
  inCount: number;
  outCount: number;
  closingPayableEstimate: number;
  source: string[];
}

export interface FundPlanCompareItem {
  id: string;
  customerCode: string;
  openingBalance: number;
  unsettledBalance: number;
  invoicedAmount: number;
  paidInPeriod: number;
  adjustment: number;
  accountSet: string;
  materialType: string;
}

export interface FundPlanCompareResponse {
  items: FundPlanCompareItem[];
  total: number;
  page: number;
  pageSize: number;
  caliber: string;
  dataCaveat: {
    sourceTable: string;
    rows: number;
    problem: string;
    realSource: string;
  };
}

export interface LegacyFlowItem {
  id: string;
  taskNo: string;
  customerCode: string;
  direction: 'receive' | 'pay' | string;
  amount: number;
  currency: string;
  exchangeRate: number;
  occurredOn: string;
  handler: string;
  billType: string;
  auditStateRaw: string;
  freezeAmount: number;
  status: string;
}

export interface LegacyFlowResponse {
  items: LegacyFlowItem[];
  total: number;
  page: number;
  pageSize: number;
  stats: {
    receive: number;
    pay: number;
    handlers: number;
    latestPeriod: string;
  };
}

export interface LegacyBankAccountItem {
  id: string;
  accountName: string;
  accountNo: string;
  bankName: string;
  branchName: string;
  payUse: string;
  status: string;
  statusRaw: string;
  accountingSetId: string;
}

export interface LegacyBankAccountResponse {
  items: LegacyBankAccountItem[];
  total: number;
  page: number;
  pageSize: number;
  note: string;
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

export function fetchPaymentAllocationReality(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<PaymentAllocationRealityResponse> {
  return readJson<PaymentAllocationRealityResponse>(PAYMENT_ALLOCATION_REALITY_ENDPOINT, fetcher);
}

export function fetchFundPlanPreviewReality(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<FundPlanPreviewRealityResponse> {
  return readJson<FundPlanPreviewRealityResponse>(FUND_PLAN_PREVIEW_REALITY_ENDPOINT, fetcher);
}

export function fetchFundPlanPreview(
  period?: string,
  fetcher: JsonFetcher = defaultFetcher,
): Promise<FundPlanPreviewResponse> {
  const url = withQuery(FUND_PLAN_PREVIEW_ENDPOINT, { period });
  return readJson<FundPlanPreviewResponse>(url, fetcher);
}

export interface FundPlanCompareParams {
  page?: number;
  pageSize?: number;
  keyword?: string;
}

export function fetchFundPlanCompare(
  params: FundPlanCompareParams = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<FundPlanCompareResponse> {
  const url = withQuery(FUND_PLAN_COMPARE_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 10,
    keyword: params.keyword,
  });
  return readJson<FundPlanCompareResponse>(url, fetcher);
}

export interface LegacyFlowParams {
  page?: number;
  pageSize?: number;
  direction?: 'receive' | 'pay';
  keyword?: string;
}

export function fetchLegacyFlow(
  params: LegacyFlowParams = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<LegacyFlowResponse> {
  const url = withQuery(LEGACY_FLOW_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    // 老库 accType 值域只有 1（收）/ 0（付）
    accType: params.direction === 'receive' ? '1' : params.direction === 'pay' ? '0' : undefined,
    keyword: params.keyword,
  });
  return readJson<LegacyFlowResponse>(url, fetcher);
}

export function fetchLegacyBankAccounts(
  params: { page?: number; pageSize?: number } = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<LegacyBankAccountResponse> {
  const url = withQuery(LEGACY_BANK_ACCOUNT_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
  });
  return readJson<LegacyBankAccountResponse>(url, fetcher);
}

export function fetchSalesSettlementSummary(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<SalesSettlementSummaryResponse> {
  return readJson<SalesSettlementSummaryResponse>(SALES_SETTLEMENT_SUMMARY_ENDPOINT, fetcher);
}
