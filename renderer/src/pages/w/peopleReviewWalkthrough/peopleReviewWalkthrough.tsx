import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * W.page.peopleReviewWalkthrough —— 人事发薪前的「人 / 岗 / 薪」走查
 *
 * 业务位置：人事链的**发薪前关口**。上游是人员主数据（pubygxx 1,026 人），
 *   本页把「本期工资单」与「人事基数」逐人对上，回答三件事：
 *     ① 在册 1,026 人里，本期到底有多少人进了工资单（覆盖不到的就是漏发/新入职/离职）；
 *     ② 进了工资单的人，工资单基数与人事基数是否一致（不一致 = 有人被错发或少发）；
 *     ③ 哪个部门的人没进工资单（按部门看缺口）。
 *
 * 2026-12-04 修正（原实现与真实接口不符，四处硬伤）：
 *   ① 部门筛选用 `department`（部门名称）发给服务端 → 服务端只认 `departmentCode`（bmdm），
 *      筛选恒不生效。改为从 master/department 拉 26 个部门做下拉，传代码。
 *   ② payroll-checks 的 status 服务端返回 `MATCH` / `MISMATCH`（大写），
 *      页面按 `matched` 小写比较 → 全部落到"未知"。改为大小写归一。
 *   ③ people 不带分页参数 → 服务端默认 pageSize=20，页面却当成 1,026 人。
 *      改为服务端分页 + 真实翻页。
 *   ④ payroll-checks 传 personIds → 服务端根本没实现这个过滤（静默忽略），
 *      拿到的是别的期间/别的部门的人。改为不传，按期间全量分页拉取后本地按 personId 关联。
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export interface PersonProfile {
  id: string;
  name: string;
  department: string;
  position: string;
  hireDate: string;
  baseSalary: number;
  /** 在职标记（pubygxx.yesornotinjob = 1） */
  inJob: boolean;
}

/** 服务端原始状态是大写 MATCH / MISMATCH，统一转成小写枚举 */
export type CheckStatus = 'matched' | 'mismatched' | 'pending';

export interface PayrollCheck {
  personId: string;
  personName: string;
  period: string;
  expectedAmount: number;
  actualAmount: number;
  difference: number;
  status: CheckStatus;
  statusRaw: string;
}

export interface DepartmentOption {
  code: string;
  name: string;
}

export interface PeoplePage {
  items: PersonProfile[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReviewSummary {
  /** 在册人员总数（服务端 total，不是当前页） */
  totalPeople: number;
  /** 本期工资单人记录数（全量） */
  payrollCount: number;
  /** 一致 / 不一致 / 待核对（全量） */
  matchedCount: number;
  mismatchedCount: number;
  pendingCount: number;
  totalExpected: number;
  totalActual: number;
  diffAmount: number;
  /** 在册但本期没有工资数据的人数 */
  withoutPayroll: number;
}

export type ErrorCode = 'INVALID_PERIOD' | 'INVALID_DEPARTMENT' | 'NETWORK_ERROR' | 'BAD_RESPONSE';

export interface PageError {
  code: ErrorCode;
  message: string;
}

// ---------------------------------------------------------------------------
// 纯逻辑（可单测）
// ---------------------------------------------------------------------------

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function normalizeCheckStatus(raw: unknown): CheckStatus {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'match' || s === 'matched' || s === 'ok' || s === '一致') return 'matched';
  if (s === 'mismatch' || s === 'mismatched' || s === 'diff' || s === '不一致') return 'mismatched';
  return 'pending';
}

export function statusLabel(status: CheckStatus): string {
  if (status === 'matched') return '一致';
  if (status === 'mismatched') return '不一致';
  return '待核对';
}

export function validateQuery(
  input: unknown,
): { ok: true; value: { period: string; departmentCode?: string } } | { ok: false; error: PageError } {
  if (typeof input !== 'object' || input === null) {
    return { ok: false, error: { code: 'INVALID_PERIOD', message: '查询参数必须为对象' } };
  }
  const raw = input as Record<string, unknown>;
  if (typeof raw.period !== 'string' || !PERIOD_RE.test(raw.period)) {
    return { ok: false, error: { code: 'INVALID_PERIOD', message: '期间必须为 YYYY-MM 格式' } };
  }
  if (raw.departmentCode !== undefined && typeof raw.departmentCode !== 'string') {
    return { ok: false, error: { code: 'INVALID_DEPARTMENT', message: '部门代码必须为字符串' } };
  }
  const value: { period: string; departmentCode?: string } = { period: raw.period };
  const code = typeof raw.departmentCode === 'string' ? raw.departmentCode.trim() : '';
  if (code) value.departmentCode = code;
  return { ok: true, value };
}

export function computeSummary(totalPeople: number, checks: PayrollCheck[]): ReviewSummary {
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
    totalPeople,
    payrollCount: checks.length,
    matchedCount,
    mismatchedCount,
    pendingCount,
    totalExpected,
    totalActual,
    diffAmount: totalActual - totalExpected,
    withoutPayroll: Math.max(0, totalPeople - checks.length),
  };
}

/** 按部门统计「在册人数 / 本期有工资人数 / 缺口」，用于看哪个部门漏了人 */
export interface DepartmentGap {
  department: string;
  peopleCount: number;
  withPayroll: number;
  missing: number;
}

export function computeDepartmentGaps(people: PersonProfile[], checks: PayrollCheck[]): DepartmentGap[] {
  const withPayroll = new Set(checks.map((c) => c.personId));
  const map = new Map<string, DepartmentGap>();
  for (const p of people) {
    const key = p.department || '(未分配部门)';
    const cur = map.get(key) ?? { department: key, peopleCount: 0, withPayroll: 0, missing: 0 };
    cur.peopleCount += 1;
    if (withPayroll.has(p.id)) cur.withPayroll += 1;
    map.set(key, cur);
  }
  const rows = [...map.values()];
  for (const r of rows) r.missing = Math.max(0, r.peopleCount - r.withPayroll);
  return rows.sort((a, b) => b.peopleCount - a.peopleCount);
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端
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

/** baseUrl 用空串：path 自带 /api/tnet，再拼一次会变 /api/api */
export function createFetchHttpClient(baseUrl = ''): HttpClient {
  return {
    async get<T>(path: string, query?: Record<string, string>): Promise<T> {
      const url = `${baseUrl.replace(/\/$/, '')}${path}${buildQueryString(query)}`;
      const res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// repo：数据访问
// ---------------------------------------------------------------------------

export interface PeopleRepo {
  listPeople(page: number, pageSize: number, departmentCode?: string): Promise<PeoplePage>;
  listDepartments(): Promise<DepartmentOption[]>;
  /** 该期间的工资单人记录，内部按页拉全量（454 条量级） */
  listAllPayrollChecks(period: string): Promise<PayrollCheck[]>;
  /** 有工资单的期间列表（降序），用于筛选下拉 */
  listPeriods(): Promise<string[]>;
}

interface RawPeopleItem {
  id?: unknown;
  name?: unknown;
  department?: unknown;
  position?: unknown;
  hireDate?: unknown;
  baseSalary?: unknown;
  inJob?: unknown;
}

interface RawCheckItem {
  personId?: unknown;
  personName?: unknown;
  period?: unknown;
  expectedAmount?: unknown;
  actualAmount?: unknown;
  difference?: unknown;
  status?: unknown;
}

const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

export function createPeopleRepo(http: HttpClient): PeopleRepo {
  return {
    async listPeople(page, pageSize, departmentCode) {
      const data = await http.get<{ items?: RawPeopleItem[]; total?: number }>('/api/tnet/people', {
        page: String(page),
        pageSize: String(pageSize),
        departmentCode: departmentCode ?? '',
      });
      if (!data || !Array.isArray(data.items)) throw new Error('BAD_RESPONSE: people');
      return {
        items: data.items.map((p) => ({
          id: String(p.id ?? ''),
          name: String(p.name ?? ''),
          department: String(p.department ?? ''),
          position: String(p.position ?? ''),
          hireDate: String(p.hireDate ?? '').slice(0, 10),
          baseSalary: n(p.baseSalary),
          inJob: p.inJob !== false,
        })),
        total: n(data.total),
        page,
        pageSize,
      };
    },

    async listDepartments() {
      const data = await http.get<{
        items?: Array<{ bmdm?: unknown; bmmc?: unknown }>;
      }>('/api/tnet/master/department', { page: '1', pageSize: '200' });
      if (!data || !Array.isArray(data.items)) throw new Error('BAD_RESPONSE: department');
      return data.items
        .map((d) => ({ code: String(d.bmdm ?? ''), name: String(d.bmmc ?? '') }))
        .filter((d) => d.code !== '');
    },

    async listAllPayrollChecks(period) {
      const pageSize = 200;
      const all: PayrollCheck[] = [];
      let page = 1;
      let total = Number.POSITIVE_INFINITY;
      // 服务端 pageSize 上限 200，按 total 循环拉；最多 20 页防御性上限
      while (all.length < total && page <= 20) {
        const data = await http.get<{ items?: RawCheckItem[]; total?: number }>(
          '/api/tnet/payroll-checks',
          { period, page: String(page), pageSize: String(pageSize) },
        );
        if (!data || !Array.isArray(data.items)) throw new Error('BAD_RESPONSE: payroll-checks');
        total = n(data.total);
        for (const c of data.items) {
          all.push({
            personId: String(c.personId ?? ''),
            personName: String(c.personName ?? ''),
            period: String(c.period ?? ''),
            expectedAmount: n(c.expectedAmount),
            actualAmount: n(c.actualAmount),
            difference: n(c.difference),
            status: normalizeCheckStatus(c.status),
            statusRaw: String(c.status ?? ''),
          });
        }
        if (data.items.length === 0) break;
        page += 1;
      }
      return all;
    },

    async listPeriods() {
      const data = await http.get<{ items?: Array<{ period?: unknown }> }>('/api/tnet/payroll/variance');
      if (!data || !Array.isArray(data.items)) return [];
      const set = new Set<string>();
      for (const it of data.items) {
        const p = String(it.period ?? '').trim();
        if (PERIOD_RE.test(p)) set.add(p);
      }
      return [...set].sort().reverse();
    },
  };
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface PeopleReviewWalkthroughProps {
  repo?: PeopleRepo;
  initialPeriod?: string;
  initialDepartmentCode?: string;
}

const PAGE_SIZE = 20;
const CHECK_PAGE_SIZE = 20;

function defaultPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function PeopleReviewWalkthrough(props: PeopleReviewWalkthroughProps): JSX.Element {
  const repo = useMemo<PeopleRepo>(
    () => props.repo ?? createPeopleRepo(createFetchHttpClient('')),
    [props.repo],
  );

  const [period, setPeriod] = useState<string>(props.initialPeriod ?? defaultPeriod());
  const [appliedPeriod, setAppliedPeriod] = useState<string>(props.initialPeriod ?? defaultPeriod());
  const [periods, setPeriods] = useState<string[]>([]);
  const [departmentCode, setDepartmentCode] = useState<string>(props.initialDepartmentCode ?? '');
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);

  const [peoplePage, setPeoplePage] = useState<PeoplePage | null>(null);
  const [checks, setChecks] = useState<PayrollCheck[]>([]);
  const [page, setPage] = useState(1);
  const [checkPage, setCheckPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<PageError | null>(null);

  // 部门下拉：26 个，一次拉全
  useEffect(() => {
    let alive = true;
    repo
      .listDepartments()
      .then((d) => {
        if (alive) setDepartments(d);
      })
      .catch(() => {
        if (alive) setDepartments([]);
      });
    return () => {
      alive = false;
    };
  }, [repo]);

  // 期间下拉：取有工资单的期间，默认最新一期（否则默认当月会出现"0 人工资单"的假空）
  useEffect(() => {
    let alive = true;
    repo
      .listPeriods()
      .then((list) => {
        if (!alive) return;
        setPeriods(list);
        if (list.length > 0 && !props.initialPeriod) {
          setPeriod(list[0]);
          setAppliedPeriod(list[0]);
        }
      })
      .catch(() => {
        if (alive) setPeriods([]);
      });
    return () => {
      alive = false;
    };
  }, [repo, props.initialPeriod]);

  // 人员（服务端分页，随部门/页码变）
  const loadPeople = useCallback(
    async (targetPage: number, deptCode: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await repo.listPeople(targetPage, PAGE_SIZE, deptCode || undefined);
        setPeoplePage(res);
      } catch (err) {
        setPeoplePage(null);
        setError({ code: 'NETWORK_ERROR', message: err instanceof Error ? err.message : String(err) });
      } finally {
        setLoading(false);
      }
    },
    [repo],
  );

  // 工资（按期间全量拉，本地关联）
  const loadChecks = useCallback(
    async (targetPeriod: string): Promise<void> => {
      try {
        const all = await repo.listAllPayrollChecks(targetPeriod);
        setChecks(all);
      } catch (err) {
        setChecks([]);
        setError({ code: 'NETWORK_ERROR', message: err instanceof Error ? err.message : String(err) });
      }
    },
    [repo],
  );

  useEffect(() => {
    void loadPeople(page, departmentCode);
  }, [loadPeople, page, departmentCode]);

  useEffect(() => {
    void loadChecks(appliedPeriod);
  }, [loadChecks, appliedPeriod]);

  const checkByPerson = useMemo(() => {
    const map = new Map<string, PayrollCheck>();
    for (const c of checks) map.set(c.personId, c);
    return map;
  }, [checks]);

  const summary = useMemo(
    () => computeSummary(peoplePage?.total ?? 0, checks),
    [peoplePage?.total, checks],
  );

  const gaps = useMemo(
    () => computeDepartmentGaps(peoplePage?.items ?? [], checks),
    [peoplePage, checks],
  );

  const apply = (): void => {
    const v = period.trim();
    if (!PERIOD_RE.test(v)) {
      setError({ code: 'INVALID_PERIOD', message: '期间必须为 YYYY-MM 格式' });
      return;
    }
    setError(null);
    setPage(1);
    setCheckPage(1);
    setAppliedPeriod(v);
    void loadPeople(1, departmentCode);
  };

  const totalPeoplePages = peoplePage ? Math.max(1, Math.ceil(peoplePage.total / PAGE_SIZE)) : 1;
  const totalCheckPages = Math.max(1, Math.ceil(checks.length / CHECK_PAGE_SIZE));
  const checkRows = checks.slice((checkPage - 1) * CHECK_PAGE_SIZE, checkPage * CHECK_PAGE_SIZE);
  const coverage =
    summary.totalPeople > 0 ? ((summary.payrollCount / summary.totalPeople) * 100).toFixed(1) : '0.0';

  return (
    <div className="people-review-walkthrough" data-testid="people-review-walkthrough">
      <ProtoPage
        eyebrow="HR-01 / 发薪前基线走查"
        title="人事发薪前走查"
        hint={<>在册人员与本期工资单逐人对上：谁没进工资单、进了的人基数对不对、哪个部门漏人。<strong>工时不对，去找报工，不要在这里改工时——改工时等于改事实。</strong></>}
        tabs={[
          { label: '人事发薪前走查（本步骤）', path: '/finance/people-review-walkthrough', current: true },
          { label: '薪资计算', path: '/finance/payroll-calculation' },
          { label: '工资发布与清偿', path: '/finance/payroll-settlement' },
        ]}
        stepLabel={{ title: '薪资链', note: '员工与任职 → 基数核对 → 草算 → 发布 → 清偿' }}
        steps={[
          { title: '员工与任职', owner: '人事', state: 'done' },
          { title: '基数核对', owner: '人事 / 财务', state: 'current' },
          { title: '草算预览', owner: '财务 / 薪资' },
          { title: '发布工资', owner: '财务 / 负责人' },
          { title: '清偿核实', owner: '财务 / 出纳' },
        ]}
      >

      <div className="toolbar">
        <label htmlFor="prw-period">工资期间</label>
        <select
          id="prw-period"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          data-testid="prw-period"
        >
          {periods.length === 0 && <option value={period}>{period}</option>}
          {periods.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <label htmlFor="prw-department">部门</label>
        <select
          id="prw-department"
          value={departmentCode}
          onChange={(e) => {
            setDepartmentCode(e.target.value);
            setPage(1);
          }}
          data-testid="prw-department"
        >
          <option value="">全部部门</option>
          {departments.map((d) => (
            <option key={d.code} value={d.code}>
              {d.name}（{d.code}）
            </option>
          ))}
        </select>
        <button type="button" onClick={apply} disabled={loading} data-testid="prw-refresh">
          {loading ? '加载中…' : '刷新'}
        </button>
      </div>

      {error && (
        <div className="notice" role="alert" data-testid="prw-error">
          [{error.code}] {error.message}
        </div>
      )}

      <div className="status-line">
        <span>
          <i className="dot blue" />
          在册人员 {summary.totalPeople} 人
        </span>
        <span>
          <i className="dot" />
          本期工资单 {summary.payrollCount} 人（覆盖 {coverage}%）
        </span>
        <span>
          <i className={summary.withoutPayroll > 0 ? 'dot amber' : 'dot green'} />
          无工资数据 {summary.withoutPayroll} 人
        </span>
        <span>
          <i className={summary.mismatchedCount > 0 ? 'dot amber' : 'dot green'} />
          基数不一致 {summary.mismatchedCount} 人
        </span>
      </div>

      <ProtoSection
        title={`人员台账（${departmentCode ? '已按部门筛选' : '全部部门'}）`}
        meta="在册人员"
        lead={<>员工身份资料已交出的才算在册；这一页只做单内一致性，不做应发重算。</>}
      >
        <table data-testid="prw-table">
          <thead>
            <tr>
              <th>工号</th>
              <th>姓名</th>
              <th>部门</th>
              <th>岗位</th>
              <th>入职日期</th>
              <th>人事基数</th>
              <th className="number">本期应发</th>
              <th className="number">本期实发</th>
              <th>核对</th>
            </tr>
          </thead>
          <tbody>
            {peoplePage && peoplePage.items.length > 0 ? (
              peoplePage.items.map((p) => {
                const check = checkByPerson.get(p.id);
                return (
                  <tr key={p.id} data-testid={`prw-row-${p.id}`}>
                    <td>{p.id}</td>
                    <td>
                      {p.name}
                      {!p.inJob && <span className="subtle">（离职）</span>}
                    </td>
                    <td>{p.department || '—'}</td>
                    <td>{p.position || '—'}</td>
                    <td>{p.hireDate || '—'}</td>
                    <td className="number">{p.baseSalary.toFixed(2)}</td>
                    <td className="number">{check ? check.expectedAmount.toFixed(2) : '—'}</td>
                    <td className="number">{check ? check.actualAmount.toFixed(2) : '—'}</td>
                    <td>{check ? statusLabel(check.status) : '无工资数据'}</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={9} className="subtle">
                  {loading ? '正在读取…' : '该筛选下没有人员'}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="pager" role="group" aria-label="人员分页">
          <button type="button" className="pager-step" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            上一页
          </button>
          <span className="pager-page">
            第 {page} / {totalPeoplePages} 页
          </span>
          <button
            type="button"
            className="pager-step"
            disabled={page >= totalPeoplePages}
            onClick={() => setPage(page + 1)}
          >
            下一页
          </button>
          <span className="pager-meta">
            共 {peoplePage?.total ?? 0} 人 · 每页 {PAGE_SIZE} 人
          </span>
        </div>
      </ProtoSection>

      <ProtoSection title="本页人员的部门缺口" bleed={false} meta="哪个部门漏人">
        {gaps.length === 0 ? (
          <p className="subtle">本页没有可统计的部门。</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>部门</th>
                <th className="number">本页人数</th>
                <th className="number">本期有工资</th>
                <th className="number">缺口</th>
              </tr>
            </thead>
            <tbody>
              {gaps.map((g) => (
                <tr key={g.department}>
                  <td>{g.department}</td>
                  <td className="number">{g.peopleCount}</td>
                  <td className="number">{g.withPayroll}</td>
                  <td className="number">{g.missing}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </ProtoSection>

      <ProtoSection
        title={`本期工资核对明细（${appliedPeriod}，共 ${checks.length} 条）`}
        meta="工资单基数 vs 人事基数"
        aside={
          <>
            <small>下一步</small>
            <strong>缺项先补，再进草算</strong>
            <p>现有数据没有考勤/时薪台账，这里只比单内基数；要问「为什么这个月多了 800」，到薪资计算页看来源。</p>
            <a className="button" href="#/finance/payroll-calculation">看薪资计算</a>
          </>
        }
      >
        <div className="status-line">
          <span>
            <i className="dot green" />
            一致 {summary.matchedCount}
          </span>
          <span>
            <i className={summary.mismatchedCount > 0 ? 'dot amber' : 'dot green'} />
            不一致 {summary.mismatchedCount}
          </span>
          <span>
            <i className="dot" />
            {/* 2026-12-05：区分口径——这里是本轮全部人员的合计，不是单张工资条 */}
            应发合计（本轮全部） {summary.totalExpected.toFixed(2)}
          </span>
          <span>
            <i className="dot" />
            实发合计（本轮全部） {summary.totalActual.toFixed(2)}
          </span>
          <span>
            <i className="dot" />
            差额 {summary.diffAmount.toFixed(2)}
          </span>
        </div>
        <table>
          <thead>
            <tr>
              <th>工号</th>
              <th>姓名</th>
              <th className="number">人事基数</th>
              <th className="number">工资单基数</th>
              <th className="number">差额</th>
              <th>核对</th>
            </tr>
          </thead>
          <tbody>
            {checkRows.length > 0 ? (
              checkRows.map((c) => (
                <tr key={`${c.personId}-${c.period}`}>
                  <td>{c.personId}</td>
                  <td>{c.personName || '—'}</td>
                  <td className="number">{c.expectedAmount.toFixed(2)}</td>
                  <td className="number">{c.actualAmount.toFixed(2)}</td>
                  <td className="number">{c.difference.toFixed(2)}</td>
                  <td>{statusLabel(c.status)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="subtle">
                  {appliedPeriod} 没有工资单记录
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="pager" role="group" aria-label="工资核对分页">
          <button
            type="button"
            className="pager-step"
            disabled={checkPage <= 1}
            onClick={() => setCheckPage(checkPage - 1)}
          >
            上一页
          </button>
          <span className="pager-page">
            第 {checkPage} / {totalCheckPages} 页
          </span>
          <button
            type="button"
            className="pager-step"
            disabled={checkPage >= totalCheckPages}
            onClick={() => setCheckPage(checkPage + 1)}
          >
            下一页
          </button>
          <span className="pager-meta">
            共 {checks.length} 条 · 每页 {CHECK_PAGE_SIZE} 条
          </span>
        </div>
        <p className="subtle">
          口径：工资单基数取 payrollRun 行上的 baseWages，人事基数取 pubygxx.baseWages；
          差额 = 工资单 − 人事。现有数据没有考勤/时薪台账，这里只做单内一致性，不做应发重算。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default PeopleReviewWalkthrough;
