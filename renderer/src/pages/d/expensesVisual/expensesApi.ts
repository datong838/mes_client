// 费用与员工报销控制台（N71 / FIN-07）读接口封装。
//
// 本页只接两个真实只读端点：
//   1) GET /api/tnet/page/expenses-summary —— 费用域 6 张表计数（均为 0）+ 老库 schema 探针 2 行 + 员工 4,030；
//   2) GET /api/tnet/page/employee-roster    —— 员工主档（在岗 / 离职、部门分布、分页、关键字）；
//      本页只取在岗员工作为「报销受益员工」的真实对照来源，不按岗位编造人员。
//
// 费用域 7 个命令 handler（createDraft / reviseDraft / approvePost / restrict / restoreApproved /
// reverseApproved / replaceApproved）已在 cloud/server/src/expense/ 下有单测，但未挂 HTTP；
// mold.recordMaintenanceExpense / interest.calculateDaily 无服务端实现。
// 写端点未挂，本页写动作全部禁用并写明原因，不伪造费用状态。

export const EXPENSES_SUMMARY_ENDPOINT = '/api/tnet/page/expenses-summary';
export const EMPLOYEE_ROSTER_ENDPOINT = '/api/tnet/page/employee-roster';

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

export interface ExpensesSummary {
  expenseDocuments: number;
  lifecycleControls: number;
  lifecycleEvents: number;
  freightApplications: number;
  commissionAllocations: number;
  moldMaintenanceAllocations: number;
  legacyFeeCatalog: number;
  legacyFeeDetails: number;
  employees: number;
}

export interface ExpensesSummaryResponse {
  summary: ExpensesSummary;
  note?: string;
}

export interface EmployeePosition {
  id: string;
  code: string;
  name: string;
  department: string;
  kind: string;
  roleId?: string;
}

export interface EmployeeRosterRow {
  code: string;
  name: string;
  department: string;
  status: string;
  positions: EmployeePosition[];
}

export interface EmployeeRosterSummary {
  employees: number;
  active: number;
  left: number;
  departments: number;
  accounts: number;
  linkedAccounts: number;
  roles: number;
  keyword: string;
  limit: number;
  offset: number;
  status: string;
}

export interface EmployeeRosterResponse {
  summary: EmployeeRosterSummary;
  departments: Array<{ name: string; active: number }>;
  rows: EmployeeRosterRow[];
  note?: string;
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

async function readJson<T>(url: string, fetcher: JsonFetcher): Promise<T> {
  const res = await fetcher(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    // 对业务人员只给可理解的原因，不把服务端堆栈/错误码铺到页面。
    throw new Error(res.status === 404 ? '未找到对应记录' : `服务暂时不可用（HTTP ${res.status}）`);
  }
  return (await res.json()) as T;
}

export function fetchExpensesSummary(fetcher: JsonFetcher = defaultFetcher): Promise<ExpensesSummaryResponse> {
  return readJson<ExpensesSummaryResponse>(EXPENSES_SUMMARY_ENDPOINT, fetcher);
}

export function fetchEmployeeRoster(
  params: { q?: string; offset?: number; limit?: number; status?: string } = {},
  fetcher: JsonFetcher = defaultFetcher,
): Promise<EmployeeRosterResponse> {
  const url = withQuery(EMPLOYEE_ROSTER_ENDPOINT, {
    status: params.status ?? 'active',
    q: params.q ?? '',
    limit: params.limit ?? 8,
    offset: params.offset ?? 0,
  });
  return readJson<EmployeeRosterResponse>(url, fetcher);
}
