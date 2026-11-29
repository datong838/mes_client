import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.peopleReviewWalkthrough (module TNET, domain page)
 *
 * 页面：从人员资料到工资核对。
 * 分层：
 *  - handler: 入参校验 + 编排（validateXxx / loadWalkthrough）
 *  - service: 业务规则（buildReviewSteps / computeReviewSummary）
 *  - repo:    数据访问（fetchPeople / fetchPayrollChecks），走类型化 HTTP 客户端接真 API
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface PersonProfile {
  id: string;
  name: string;
  department: string;
  position: string;
  hireDate: string;
  baseSalary: number;
}

export interface PayrollCheck {
  personId: string;
  period: string;
  expectedAmount: number;
  actualAmount: number;
  status: 'matched' | 'mismatched' | 'pending';
}

export interface ReviewStep {
  key: string;
  title: string;
  description: string;
  done: boolean;
}

export interface ReviewSummary {
  totalPeople: number;
  matchedCount: number;
  mismatchedCount: number;
  pendingCount: number;
  totalExpected: number;
  totalActual: number;
  diffAmount: number;
}

export interface WalkthroughData {
  people: PersonProfile[];
  checks: PayrollCheck[];
  steps: ReviewStep[];
  summary: ReviewSummary;
}

export type ErrorCode =
  | 'INVALID_PERIOD'
  | 'INVALID_DEPARTMENT'
  | 'NETWORK_ERROR'
  | 'BAD_RESPONSE';

export interface PageError {
  code: ErrorCode;
  message: string;
}

export interface WalkthroughQuery {
  period: string;
  department?: string;
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（接真 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

function buildQueryString(query?: Record<string, string>): string {
  if (!query) return '';
  const entries = Object.entries(query).filter(([, v]) => v !== undefined && v !== '');
  if (entries.length === 0) return '';
  const usp = new URLSearchParams();
  for (const [k, v] of entries) usp.append(k, v);
  return `?${usp.toString()}`;
}

/** 默认客户端：基于全局 fetch，指向真实后端 API。 */
export function createFetchHttpClient(baseUrl: string): HttpClient {
  return {
    async get<T>(path: string, query?: Record<string, string>): Promise<T> {
      const url = `${baseUrl.replace(/\/$/, '')}${path}${buildQueryString(query)}`;
      const res = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validateQuery(input: unknown): { ok: true; value: WalkthroughQuery } | { ok: false; error: PageError } {
  if (typeof input !== 'object' || input === null) {
    return { ok: false, error: { code: 'INVALID_PERIOD', message: '查询参数必须为对象' } };
  }
  const raw = input as Record<string, unknown>;
  const period = raw.period;
  if (typeof period !== 'string' || !PERIOD_RE.test(period)) {
    return { ok: false, error: { code: 'INVALID_PERIOD', message: 'period 必须为 YYYY-MM 格式' } };
  }
  const department = raw.department;
  if (department !== undefined && typeof department !== 'string') {
    return { ok: false, error: { code: 'INVALID_DEPARTMENT', message: 'department 必须为字符串' } };
  }
  const value: WalkthroughQuery = { period };
  if (typeof department === 'string' && department.trim() !== '') {
    value.department = department.trim();
  }
  return { ok: true, value };
}

// ---------------------------------------------------------------------------
// repo: 数据访问
// ---------------------------------------------------------------------------

export interface PeopleRepo {
  fetchPeople(department?: string): Promise<PersonProfile[]>;
  fetchPayrollChecks(period: string, personIds: string[]): Promise<PayrollCheck[]>;
}

export function createPeopleRepo(http: HttpClient): PeopleRepo {
  return {
    async fetchPeople(department?: string): Promise<PersonProfile[]> {
      const query: Record<string, string> = {};
      if (department) query.department = department;
      const data = await http.get<{ items: PersonProfile[] }>('/api/tnet/people', query);
      if (!data || !Array.isArray(data.items)) {
        throw new Error('BAD_RESPONSE: people');
      }
      return data.items;
    },
    async fetchPayrollChecks(period: string, personIds: string[]): Promise<PayrollCheck[]> {
      const data = await http.get<{ items: PayrollCheck[] }>('/api/tnet/payroll-checks', {
        period,
        personIds: personIds.join(','),
      });
      if (!data || !Array.isArray(data.items)) {
        throw new Error('BAD_RESPONSE: payroll-checks');
      }
      return data.items;
    },
  };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function buildReviewSteps(people: PersonProfile[], checks: PayrollCheck[]): ReviewStep[] {
  const hasPeople = people.length > 0;
  const allHaveChecks = hasPeople && people.every((p) => checks.some((c) => c.personId === p.id));
  const allResolved = checks.length > 0 && checks.every((c) => c.status !== 'pending');
  const allMatched = checks.length > 0 && checks.every((c) => c.status === 'matched');
  return [
    {
      key: 'profile',
      title: '人员资料',
      description: hasPeople ? `已加载 ${people.length} 名人员资料` : '暂无人员资料',
      done: hasPeople,
    },
    {
      key: 'payroll',
      title: '工资数据',
      description: allHaveChecks ? '工资数据已关联到全部人员' : '部分人员缺少工资数据',
      done: allHaveChecks,
    },
    {
      key: 'review',
      title: '工资核对',
      description: allResolved ? '全部工资已核对' : '存在待核对工资',
      done: allResolved,
    },
    {
      key: 'confirm',
      title: '结果确认',
      description: allMatched ? '全部工资一致，可确认' : '存在差异或待处理项',
      done: allMatched,
    },
  ];
}

export function computeReviewSummary(people: PersonProfile[], checks: PayrollCheck[]): ReviewSummary {
  let matchedCount = 0;
  let mismatchedCount = 0;
  let pendingCount = 0;
  let totalExpected = 0;
  let totalActual = 0;
  for (const c of checks) {
    if (c.status === 'matched') matchedCount += 1;
    else if (c.status === 'mismatched') mismatchedCount += 1;
    else pendingCount += 1;
    totalExpected += c.expectedAmount;
    totalActual += c.actualAmount;
  }
  return {
    totalPeople: people.length,
    matchedCount,
    mismatchedCount,
    pendingCount,
    totalExpected,
    totalActual,
    diffAmount: totalActual - totalExpected,
  };
}

// ---------------------------------------------------------------------------
// handler: 编排
// ---------------------------------------------------------------------------

export async function loadWalkthrough(
  repo: PeopleRepo,
  input: unknown,
): Promise<{ ok: true; data: WalkthroughData } | { ok: false; error: PageError }> {
  const validated = validateQuery(input);
  if (!validated.ok) return validated;
  const { period, department } = validated.value;
  try {
    const people = await repo.fetchPeople(department);
    const personIds = people.map((p) => p.id);
    const checks = personIds.length > 0 ? await repo.fetchPayrollChecks(period, personIds) : [];
    const steps = buildReviewSteps(people, checks);
    const summary = computeReviewSummary(people, checks);
    return { ok: true, data: { people, checks, steps, summary } };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.startsWith('BAD_RESPONSE')) {
      return { ok: false, error: { code: 'BAD_RESPONSE', message } };
    }
    return { ok: false, error: { code: 'NETWORK_ERROR', message } };
  }
}

// ---------------------------------------------------------------------------
// 幂等：同一查询的并发请求合并
// ---------------------------------------------------------------------------

const inflight = new Map<string, Promise<{ ok: true; data: WalkthroughData } | { ok: false; error: PageError }>>();

export function loadWalkthroughIdempotent(
  repo: PeopleRepo,
  input: unknown,
): Promise<{ ok: true; data: WalkthroughData } | { ok: false; error: PageError }> {
  const validated = validateQuery(input);
  if (!validated.ok) return Promise.resolve(validated);
  const key = `${validated.value.period}::${validated.value.department ?? ''}`;
  const existing = inflight.get(key);
  if (existing) return existing;
  const p = loadWalkthrough(repo, validated.value).finally(() => {
    inflight.delete(key);
  });
  inflight.set(key, p);
  return p;
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface PeopleReviewWalkthroughProps {
  repo: PeopleRepo;
  initialPeriod?: string;
  initialDepartment?: string;
}

export function PeopleReviewWalkthrough(props: PeopleReviewWalkthroughProps): JSX.Element {
  const { repo, initialPeriod, initialDepartment } = props;
  const [period, setPeriod] = useState<string>(initialPeriod ?? defaultPeriod());
  const [department, setDepartment] = useState<string>(initialDepartment ?? '');
  const [data, setData] = useState<WalkthroughData | null>(null);
  const [error, setError] = useState<PageError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    const query: WalkthroughQuery = { period };
    if (department.trim() !== '') query.department = department.trim();
    const result = await loadWalkthroughIdempotent(repo, query);
    if (result.ok) {
      setData(result.data);
    } else {
      setError(result.error);
      setData(null);
    }
    setLoading(false);
  }, [repo, period, department]);

  useEffect(() => {
    void run();
  }, [run]);

  const checkByPerson = useMemo(() => {
    const map = new Map<string, PayrollCheck>();
    if (data) for (const c of data.checks) map.set(c.personId, c);
    return map;
  }, [data]);

  return (
    <div className="people-review-walkthrough" data-testid="people-review-walkthrough">
      <header className="prw-header">
        <h1>从人员资料到工资核对</h1>
        <div className="prw-filters">
          <label>
            工资期间
            <input
              type="text"
              value={period}
              placeholder="YYYY-MM"
              onChange={(e) => setPeriod(e.target.value)}
              data-testid="prw-period"
            />
          </label>
          <label>
            部门
            <input
              type="text"
              value={department}
              placeholder="全部部门"
              onChange={(e) => setDepartment(e.target.value)}
              data-testid="prw-department"
            />
          </label>
          <button type="button" onClick={() => void run()} disabled={loading} data-testid="prw-refresh">
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="prw-error" role="alert" data-testid="prw-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {data ? (
        <>
          <section className="prw-steps" data-testid="prw-steps">
            <h2>核对流程</h2>
            <ol>
              {data.steps.map((s) => (
                <li key={s.key} className={s.done ? 'done' : 'pending'} data-testid={`prw-step-${s.key}`}>
                  <strong>{s.title}</strong> — {s.description}
                </li>
              ))}
            </ol>
          </section>

          <section className="prw-summary" data-testid="prw-summary">
            <h2>核对汇总</h2>
            <ul>
              <li>人员总数：{data.summary.totalPeople}</li>
              <li>一致：{data.summary.matchedCount}</li>
              <li>不一致：{data.summary.mismatchedCount}</li>
              <li>待核对：{data.summary.pendingCount}</li>
              <li>应发合计：{data.summary.totalExpected.toFixed(2)}</li>
              <li>实发合计：{data.summary.totalActual.toFixed(2)}</li>
              <li>差额：{data.summary.diffAmount.toFixed(2)}</li>
            </ul>
          </section>

          <section className="prw-table" data-testid="prw-table">
            <h2>人员与工资明细</h2>
            <table>
              <thead>
                <tr>
                  <th>姓名</th>
                  <th>部门</th>
                  <th>岗位</th>
                  <th>入职日期</th>
                  <th>应发</th>
                  <th>实发</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {data.people.map((p) => {
                  const check = checkByPerson.get(p.id);
                  return (
                    <tr key={p.id} data-testid={`prw-row-${p.id}`}>
                      <td>{p.name}</td>
                      <td>{p.department}</td>
                      <td>{p.position}</td>
                      <td>{p.hireDate}</td>
                      <td>{check ? check.expectedAmount.toFixed(2) : '-'}</td>
                      <td>{check ? check.actualAmount.toFixed(2) : '-'}</td>
                      <td>{check ? statusLabel(check.status) : '无工资数据'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </>
      ) : null}
    </div>
  );
}

function statusLabel(status: PayrollCheck['status']): string {
  switch (status) {
    case 'matched':
      return '一致';
    case 'mismatched':
      return '不一致';
    case 'pending':
      return '待核对';
    default:
      return '未知';
  }
}

function defaultPeriod(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export default PeopleReviewWalkthrough;
