// 工资发布、支付核实与申诉（N51 / HR-03）读接口封装。
// 只接真实读端点：工资真口径（page/payroll-summary）、工资结算（page/payrollSettlement）、
// 工资条与申诉（page/payslipAppeal/payslips、appeals）、更正草稿与调整单
// （page/payrollCorrection/drafts、page/payrollCalculation/adjustments）、
// 工资核对与偏差（payroll-checks、payroll/variance）、以及老库人事档案基本工资（people）。
// 发布 / 清偿 / 申诉写端点要求 records_data kind=payrollRun 已有 calculated/published 行，
// 当前 0 行（依赖 N50 草算落库），写动作本页禁用并说明，不伪造状态。

export const PAYROLL_SUMMARY_ENDPOINT = '/api/tnet/page/payroll-summary';
export const PAYROLL_SETTLEMENT_ENDPOINT = '/api/tnet/page/payrollSettlement';
export const PAYROLL_PAYSLIPS_ENDPOINT = '/api/tnet/page/payslipAppeal/payslips';
export const PAYROLL_APPEALS_ENDPOINT = '/api/tnet/page/payslipAppeal/appeals';
export const PAYROLL_DRAFTS_ENDPOINT = '/api/tnet/page/payrollCorrection/drafts';
export const PAYROLL_ADJUSTMENTS_ENDPOINT = '/api/tnet/page/payrollCalculation/adjustments';
export const PAYROLL_PEOPLE_ENDPOINT = '/api/tnet/people';
export const PAYROLL_CHECKS_ENDPOINT = '/api/tnet/payroll-checks';
export const PAYROLL_VARIANCE_ENDPOINT = '/api/tnet/payroll/variance';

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

export interface PayrollSummaryResponse {
  summary: {
    runs: number;
    lines: number;
    adjustments: number;
    statements: number;
    employees: number;
    laborDays: number;
  };
  note: string;
}

export interface PayrollRunItem {
  id: string;
  runId: string;
  period: string | null;
  departmentCode: string | null;
  employeeCount: number | null;
  totalGross: number | null;
  totalNet: number | null;
  status: string | null;
  calculatedAt: string | null;
  lineCount: number;
}

export interface PayrollSettlementResponse {
  items: PayrollRunItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PayslipItem {
  id: string;
  runId: string;
  period: string;
  employeeCode: string;
  employeeName: string;
  departmentCode?: string;
  position?: string;
  baseWages?: number;
  allowance?: number;
  adjustment?: number;
  deduction?: number;
  grossPay?: number;
  netPay?: number;
}

export interface PayslipsResponse {
  items: PayslipItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PayrollAppealItem {
  id: string;
  appealId?: string;
  employeeCode?: string;
  employeeName?: string;
  period?: string;
  reason?: string;
  status?: string;
  submittedBy?: string;
}

export interface PayrollAppealsResponse {
  items: PayrollAppealItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PayrollDraftItem {
  id: string;
  employeeCode?: string;
  period?: string;
  amount?: number;
  reason?: string;
  status?: string;
}

export interface PayrollDraftsResponse {
  items: PayrollDraftItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PayrollAdjustmentItem {
  id: string;
  [key: string]: unknown;
}

export interface PayrollAdjustmentsResponse {
  items: PayrollAdjustmentItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PeopleItem {
  id: string;
  name: string;
  department: string;
  position: string;
  hireDate: string;
  baseSalary: number;
  inJob: boolean;
}

export interface PeopleResponse {
  items: PeopleItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PayrollChecksResponse {
  items: Array<Record<string, unknown>>;
  total: number;
  page: number;
  pageSize: number;
}

export interface PayrollVarianceResponse {
  items: Array<Record<string, unknown>>;
  total: number;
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

export function fetchPayrollSummary(fetcher: JsonFetcher = defaultFetcher): Promise<PayrollSummaryResponse> {
  return readJson<PayrollSummaryResponse>(PAYROLL_SUMMARY_ENDPOINT, fetcher);
}

export function fetchPayrollSettlement(
  params: { page?: number; pageSize?: number; status?: string; period?: string } = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<PayrollSettlementResponse> {
  const url = withQuery(PAYROLL_SETTLEMENT_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    status: params.status,
    period: params.period,
  });
  return readJson<PayrollSettlementResponse>(url, fetcher);
}

export function fetchPayslips(
  params: { page?: number; pageSize?: number; period?: string; employeeCode?: string } = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<PayslipsResponse> {
  const url = withQuery(PAYROLL_PAYSLIPS_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    period: params.period,
    employeeCode: params.employeeCode,
  });
  return readJson<PayslipsResponse>(url, fetcher);
}

export function fetchAppeals(
  params: { page?: number; pageSize?: number; status?: string; employeeCode?: string } = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<PayrollAppealsResponse> {
  const url = withQuery(PAYROLL_APPEALS_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    status: params.status,
    employeeCode: params.employeeCode,
  });
  return readJson<PayrollAppealsResponse>(url, fetcher);
}

export function fetchPayrollDrafts(
  params: { page?: number; pageSize?: number; employeeCode?: string } = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<PayrollDraftsResponse> {
  const url = withQuery(PAYROLL_DRAFTS_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    employeeCode: params.employeeCode,
  });
  return readJson<PayrollDraftsResponse>(url, fetcher);
}

export function fetchPayrollAdjustments(
  params: { page?: number; pageSize?: number; employeeCode?: string; status?: string; period?: string } = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<PayrollAdjustmentsResponse> {
  const url = withQuery(PAYROLL_ADJUSTMENTS_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    employeeCode: params.employeeCode,
    status: params.status,
    period: params.period,
  });
  return readJson<PayrollAdjustmentsResponse>(url, fetcher);
}

export function fetchPeople(
  params: { page?: number; pageSize?: number; keyword?: string } = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<PeopleResponse> {
  const url = withQuery(PAYROLL_PEOPLE_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 8,
    keyword: params.keyword,
  });
  return readJson<PeopleResponse>(url, fetcher);
}

export function fetchPayrollChecks(
  params: { page?: number; pageSize?: number } = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<PayrollChecksResponse> {
  const url = withQuery(PAYROLL_CHECKS_ENDPOINT, { page: params.page ?? 1, pageSize: params.pageSize ?? 20 });
  return readJson<PayrollChecksResponse>(url, fetcher);
}

export function fetchPayrollVariance(fetcher: JsonFetcher = defaultFetcher): Promise<PayrollVarianceResponse> {
  return readJson<PayrollVarianceResponse>(PAYROLL_VARIANCE_ENDPOINT, fetcher);
}
