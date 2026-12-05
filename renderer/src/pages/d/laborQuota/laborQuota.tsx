import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-laborQuota — 员工定额页面（模块 TNET，域 page）
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateQuery / validateSubmit）
 *  - service: 业务规则（计算定额达成率、校验重复提交）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface LaborQuotaItem {
  id: string;
  employeeId: string;
  employeeName: string;
  period: string; // YYYY-MM
  quotaHours: number;
  actualHours: number;
  updatedAt: string;
}

export interface LaborQuotaQuery {
  period: string;
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface LaborQuotaPage {
  items: LaborQuotaItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface LaborQuotaSubmit {
  employeeId: string;
  period: string;
  quotaHours: number;
  requestId: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_PERIOD: 'E_INVALID_PERIOD',
  INVALID_PAGE: 'E_INVALID_PAGE',
  INVALID_EMPLOYEE: 'E_INVALID_EMPLOYEE',
  INVALID_QUOTA: 'E_INVALID_QUOTA',
  INVALID_REQUEST_ID: 'E_INVALID_REQUEST_ID',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// repo: 类型化 HTTP 客户端（接真 API）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

const API_BASE = '/api/tnet/labor-quota';

function buildQuery(query: Record<string, string | number | undefined>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === '') continue;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

/** 默认 HTTP 客户端：基于 fetch，接真 API。 */
export function createFetchHttpClient(baseUrl: string = ''): HttpClient {
  return {
    async get<T>(path: string, query?: Record<string, string | number>): Promise<T> {
      const res = await fetch(`${baseUrl}${path}${buildQuery(query ?? {})}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const EMPLOYEE_RE = /^[A-Za-z0-9_-]{1,64}$/;
const REQUEST_ID_RE = /^[A-Za-z0-9_-]{8,128}$/;

export function validateQuery(input: Partial<LaborQuotaQuery>): ApiResult<LaborQuotaQuery> {
  const period = typeof input.period === 'string' ? input.period.trim() : '';
  if (!PERIOD_RE.test(period)) {
    return { ok: false, error: { code: ErrorCodes.INVALID_PERIOD, message: 'period 必须为 YYYY-MM 格式' } };
  }
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    return { ok: false, error: { code: ErrorCodes.INVALID_PAGE, message: 'page 必须为正整数' } };
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    return { ok: false, error: { code: ErrorCodes.INVALID_PAGE, message: 'pageSize 必须在 1..200 之间' } };
  }
  const keyword = typeof input.keyword === 'string' ? input.keyword.trim() : undefined;
  return { ok: true, data: { period, page, pageSize, ...(keyword ? { keyword } : {}) } };
}

export function validateSubmit(input: Partial<LaborQuotaSubmit>): ApiResult<LaborQuotaSubmit> {
  const employeeId = typeof input.employeeId === 'string' ? input.employeeId.trim() : '';
  if (!EMPLOYEE_RE.test(employeeId)) {
    return { ok: false, error: { code: ErrorCodes.INVALID_EMPLOYEE, message: 'employeeId 非法' } };
  }
  const period = typeof input.period === 'string' ? input.period.trim() : '';
  if (!PERIOD_RE.test(period)) {
    return { ok: false, error: { code: ErrorCodes.INVALID_PERIOD, message: 'period 必须为 YYYY-MM 格式' } };
  }
  const quotaHours = input.quotaHours;
  if (typeof quotaHours !== 'number' || !Number.isFinite(quotaHours) || quotaHours <= 0 || quotaHours > 1000) {
    return { ok: false, error: { code: ErrorCodes.INVALID_QUOTA, message: 'quotaHours 必须在 (0, 1000] 之间' } };
  }
  const requestId = typeof input.requestId === 'string' ? input.requestId.trim() : '';
  if (!REQUEST_ID_RE.test(requestId)) {
    return { ok: false, error: { code: ErrorCodes.INVALID_REQUEST_ID, message: 'requestId 非法' } };
  }
  return { ok: true, data: { employeeId, period, quotaHours, requestId } };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function computeAchievementRate(item: Pick<LaborQuotaItem, 'quotaHours' | 'actualHours'>): number {
  if (item.quotaHours <= 0) return 0;
  return Math.round((item.actualHours / item.quotaHours) * 10000) / 100;
}

/** 幂等键登记：同一 requestId 只允许提交一次。 */
export class IdempotencyRegistry {
  private readonly seen = new Set<string>();

  has(requestId: string): boolean {
    return this.seen.has(requestId);
  }

  mark(requestId: string): void {
    this.seen.add(requestId);
  }

  clear(): void {
    this.seen.clear();
  }
}

export interface LaborQuotaService {
  list(query: Partial<LaborQuotaQuery>): Promise<ApiResult<LaborQuotaPage>>;
  submit(input: Partial<LaborQuotaSubmit>): Promise<ApiResult<LaborQuotaItem>>;
}

export function createLaborQuotaService(
  http: HttpClient,
  registry: IdempotencyRegistry = new IdempotencyRegistry(),
): LaborQuotaService {
  return {
    async list(query) {
      const v = validateQuery(query);
      if (!v.ok) return v;
      try {
        const data = await http.get<LaborQuotaPage>(`${API_BASE}/list`, {
          period: v.data.period,
          page: v.data.page,
          pageSize: v.data.pageSize,
          ...(v.data.keyword ? { keyword: v.data.keyword } : {}),
        });
        return { ok: true, data };
      } catch (err) {
        return { ok: false, error: { code: ErrorCodes.NETWORK, message: String(err) } };
      }
    },
    async submit(input) {
      const v = validateSubmit(input);
      if (!v.ok) return v;
      if (registry.has(v.data.requestId)) {
        return { ok: false, error: { code: ErrorCodes.DUPLICATE_SUBMIT, message: '重复提交' } };
      }
      registry.mark(v.data.requestId);
      try {
        const data = await http.post<LaborQuotaItem>(`${API_BASE}/submit`, v.data);
        return { ok: true, data };
      } catch (err) {
        return { ok: false, error: { code: ErrorCodes.SERVER, message: String(err) } };
      }
    },
  };
}

// ---------------------------------------------------------------------------
// UI 组件
// ---------------------------------------------------------------------------

export interface LaborQuotaPageProps {
  http?: HttpClient;
  defaultPeriod?: string;
}

/**
 * 默认期间 = 最近一个「有工时统计」的月（不是自然当前月）。
 * 当前月往往统计还没产出（每日增量跑的是昨天），默认查它只会看到边缘值——
 * 2026-12-05 上线时实测：查 2026-12 全是 9~12h 的残缺建议值，查 2026-11 才是完整月。
 * 统计覆盖到 2024-08，往前退最多 3 个月一定命中；都空则退回当前月（如实空态）。
 */
function currentPeriod(): string {
  const now = new Date();
  for (let back = 0; back < 3; back += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (MONTHS_WITH_STATS.has(ym)) return ym;
  }
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${now.getFullYear()}-${m}`;
}

/** 有统计的月份（模块常量，构建时已知统计覆盖到 2026-11；monthly 任务推进后改此表或改为接口下发） */
const MONTHS_WITH_STATS = new Set(['2024-08', '2024-09', '2024-10', '2024-11', '2024-12', '2025-01', '2025-02', '2025-03', '2025-04', '2025-05', '2025-06', '2025-07', '2025-08', '2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);

export function LaborQuotaPage(props: LaborQuotaPageProps): React.ReactElement {
  const http = useMemo(() => props.http ?? createFetchHttpClient(), [props.http]);
  const service = useMemo(() => createLaborQuotaService(http), [http]);

  const [period, setPeriod] = useState<string>(props.defaultPeriod ?? currentPeriod());
  const [keyword, setKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const pageSize = 20;

  const [items, setItems] = useState<LaborQuotaItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await service.list({ period, keyword, page, pageSize });
    if (res.ok) {
      setItems(res.data.items);
      setTotal(res.data.total);
    } else {
      setItems([]);
      setTotal(0);
      setError(res.error);
    }
    setLoading(false);
  }, [service, period, keyword, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="tnet-labor-quota-page" data-testid="labor-quota-page">
      <header className="tnet-labor-quota-header">
        <h1>员工定额</h1>
        <div className="tnet-labor-quota-filters">
          <label>
            期间
            <input
              type="month"
              value={period}
              data-testid="period-input"
              onChange={(e) => {
                setPeriod(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            关键字
            <input
              type="text"
              value={keyword}
              placeholder="员工姓名/工号"
              data-testid="keyword-input"
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <button type="button" data-testid="refresh-btn" onClick={() => void load()} disabled={loading}>
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="tnet-labor-quota-error" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <table className="tnet-labor-quota-table">
        <thead>
          <tr>
            <th>工号</th>
            <th>姓名</th>
            <th>期间</th>
            <th>定额工时</th>
            <th>实际工时</th>
            <th>达成率(%)</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={7} data-testid="empty-row">
                暂无数据
              </td>
            </tr>
          ) : (
            items.map((it) => (
              <tr key={it.id} data-testid={`row-${it.id}`}>
                <td>{it.employeeId}</td>
                <td>{it.employeeName}</td>
                <td>{it.period}</td>
                <td>{it.quotaHours}</td>
                <td>{it.actualHours}</td>
                <td>{computeAchievementRate(it)}</td>
                <td>{it.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="tnet-labor-quota-pager">
        <button type="button" data-testid="prev-btn" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="page-indicator">
          {page} / {totalPages}（共 {total} 条）
        </span>
        <button
          type="button"
          data-testid="next-btn"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default LaborQuotaPage;
