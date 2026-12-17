// 成本核算与用途链（N47 / FIN-05）读接口封装。
// 本页只接真实读端点：成本核算底数（page/cost-allocation-reality）、
// 历史成本对比（page/cost-comparison-reality）、月度成本与工时（page/cost-monthly）、
// 历史期间成本（page/costHistory，含 ?list=periods 期间清单），
// 以及五源取数底数：领料需求与财务汇总（page/finance-reality-summary）、
// 委外加工费（page/subcontract-bill?view=cost）、模具主档（page/mold-trial-summary）。
// 成本 12 表当前全 0、服务端无五源/冻结/发布/用途重归写端点；写动作本页禁用并说明，不伪造状态。

export const COST_ALLOCATION_REALITY_ENDPOINT = '/api/tnet/page/cost-allocation-reality';
export const COST_COMPARISON_REALITY_ENDPOINT = '/api/tnet/page/cost-comparison-reality';
export const COST_MONTHLY_ENDPOINT = '/api/tnet/page/cost-monthly';
export const COST_HISTORY_ENDPOINT = '/api/tnet/page/costHistory';
export const FINANCE_REALITY_SUMMARY_ENDPOINT = '/api/tnet/page/finance-reality-summary';
export const SUBCONTRACT_COST_ENDPOINT = '/api/tnet/page/subcontract-bill';
export const MOLD_TRIAL_SUMMARY_ENDPOINT = '/api/tnet/page/mold-trial-summary';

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

export interface CostOrderItem {
  orderNo: string;
  itemCode: string;
  itemName: string;
  plannedQty: string;
  status: string;
}

export interface CostAllocationRealityResponse {
  summary: {
    costCalculations: number;
    costContexts: number;
    sourceAllocations: number;
    publications: number;
    reallocations: number;
    productionOrders: number;
    ordersWithItem: number;
  };
  orders: CostOrderItem[];
}

export interface CostComparisonRealityResponse {
  summary: {
    calculations: number;
    contexts: number;
    publications: number;
    allocations: number;
  };
  periods: Array<{
    period: string;
    lines: number;
    cents: string;
  }>;
}

export interface CostMonthlyResponse {
  period: string | null;
  labor: {
    records: number;
    totalMinutes: number;
    activeDays: number;
    workers: number;
    source: string;
  };
  inputUnits: Array<{ uom: string; qty: number }>;
  outputUnits: Array<{ uom: string; qty: number }>;
  unitConsumption: { value: number; uom: string } | null;
  unitConsumptionNote: string | null;
  outputNote?: string;
  costItems: Array<{
    key: string;
    name: string;
    category: string;
    amount: number;
    currency: string;
    source: string;
  }>;
  costItemsNote: string;
}

export interface CostHistoryPeriod {
  period: string;
  label: string;
  startDate: string;
  endDate: string;
  countLines: number;
  materialCents: number;
  currency: string;
}

export interface CostHistoryPeriodsResponse {
  periods: CostHistoryPeriod[];
  note: string;
}

export interface CostHistoryResponse {
  period: {
    period: string;
    startDate: string;
    endDate: string;
  };
  summary: {
    totalCents: number;
    currency: string;
    itemCount: number;
  };
  items: Array<{
    id: string;
    name: string;
    category: string;
    amountCents: number;
    currency: string;
  }>;
  note: string;
}

export interface FinanceCostSummaryResponse {
  summary: {
    costCalcs: number;
    costAllocs: number;
    requisitions: number;
    requisitionLines: number;
    customers?: number;
  };
  note?: string;
}

export interface SubcontractCostResponse {
  items: Array<{
    productCode: string;
    processCode: string;
    lineCount: number;
    billCount: number;
    quantity: number;
    fee: number;
    avgUnitPrice: number;
  }>;
  total: number;
  feeTotal: number;
  productCount: number;
  view: string;
  note: string;
}

export interface MoldTrialSummaryResponse {
  summary: {
    molds: number;
    byStatus?: Array<{ status: string; count: number }>;
    uses: number;
    acceptances: number;
    lifeEvents: number;
    maintenances: number;
  };
  note?: string;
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

export function fetchCostAllocationReality(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<CostAllocationRealityResponse> {
  return readJson<CostAllocationRealityResponse>(COST_ALLOCATION_REALITY_ENDPOINT, fetcher);
}

export function fetchCostComparisonReality(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<CostComparisonRealityResponse> {
  return readJson<CostComparisonRealityResponse>(COST_COMPARISON_REALITY_ENDPOINT, fetcher);
}

export function fetchCostMonthly(
  period?: string,
  fetcher: JsonFetcher = defaultFetcher,
): Promise<CostMonthlyResponse> {
  const url = withQuery(COST_MONTHLY_ENDPOINT, { period });
  return readJson<CostMonthlyResponse>(url, fetcher);
}

export function fetchCostHistoryPeriods(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<CostHistoryPeriodsResponse> {
  const url = withQuery(COST_HISTORY_ENDPOINT, { list: 'periods' });
  return readJson<CostHistoryPeriodsResponse>(url, fetcher);
}

export function fetchCostHistory(
  period?: string,
  fetcher: JsonFetcher = defaultFetcher,
): Promise<CostHistoryResponse> {
  const url = withQuery(COST_HISTORY_ENDPOINT, { period });
  return readJson<CostHistoryResponse>(url, fetcher);
}

export function fetchFinanceCostSummary(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<FinanceCostSummaryResponse> {
  return readJson<FinanceCostSummaryResponse>(FINANCE_REALITY_SUMMARY_ENDPOINT, fetcher);
}

export function fetchSubcontractCost(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<SubcontractCostResponse> {
  const url = withQuery(SUBCONTRACT_COST_ENDPOINT, { view: 'cost', pageSize: 1 });
  return readJson<SubcontractCostResponse>(url, fetcher);
}

export function fetchMoldTrialSummary(
  fetcher: JsonFetcher = defaultFetcher,
): Promise<MoldTrialSummaryResponse> {
  return readJson<MoldTrialSummaryResponse>(MOLD_TRIAL_SUMMARY_ENDPOINT, fetcher);
}
