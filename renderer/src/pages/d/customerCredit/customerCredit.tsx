import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';
import {useWorkbenchFacts} from '../shared/useWorkbenchFacts';

/**
 * 客户结算与授信（customer-credit）
 *
 * 位置：接单 / 发货前的信用把关。销售要知道这家客户是现款还是月结、账期几天、
 * 超期多久停货、能欠多少。
 *
 * 这页原本按「授信申请单 → 审批」建模（applyAmount / approvedAmount / status），
 * 且请求打到 `/api/tnet/customer-credit/list` —— 该路径服务端不存在（真实路径是
 * `/api/tnet/customer-credit`），所以原页面从来没取到过数据。
 *
 * 2026-12-04 核实后重定，依据三条数据事实：
 *   ① **pubkhxx 不是客户表，是客户/供应商合表**：572 行里 khlb=01 纯客户 40、
 *      khlb=02 纯供应商 521、khlb=03 兼有 11。真实客户只有 51 家。
 *   ② **全库没有任何一张授信申请单**。xyed（信用额度）572 行全是 0，
 *      没有申请金额、没有审批记录 —— 原页面的「待审核列表」在库里不存在。
 *   ③ 真实可用的是结算条件：jsfs 结算方式（100% 有值）、jstcts 账期天数
 *      （51 家里 3 家 60 天）、maxstopday 超期停货天数（51 家全 60）。
 *
 * 能力边界（如实写在页面上）：
 *   · 老库**没有应收账本**（只有应付款 temp_yfkqc / yfkqcye，那是我们欠供应商），
 *     所以看不了「客户欠我们多少钱」。
 *   · `POST customer-credit/review` 是真实写通道（写新实体 customerCreditReview，带 version），
 *     用来补登授信额度 —— 因为老库 51 家客户授信额度全是 0，等于没有授信管理。
 */

export interface CustomerCreditRow {
  id: string;
  customerCode: string;
  customerName: string;
  customerFullName: string;
  category: string;
  categoryLabel: string;
  regionCode: string;
  currency: string;
  taxRate: number;
  paymentCode: string;
  paymentLabel: string;
  settleDays: number;
  maxStopDays: number;
  creditLimit: number;
  reviewedLimit: number | null;
  effectiveLimit: number;
  reviewStatus: string;
  reviewedAt: string;
  hasTaxNo: boolean;
  salesman: string;
  updatedAt: string;
}

export interface PartnerStats {
  total: number;
  pureCustomers: number;
  pureSuppliers: number;
  both: number;
}

export interface CreditSummary {
  customers: number;
  cashCustomers: number;
  termCustomers: number;
  mixedCustomers: number;
  withCredit: number;
  withTaxNo: number;
  maxStopDayValues: string;
  partners: PartnerStats;
}

export interface CreditListResponse {
  items: CustomerCreditRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: CreditSummary;
  filters?: { view?: string; keyword?: string | null };
  note?: string;
}

export interface ApiError {
  code: string;
  message: string;
}

/** 类型化 HTTP 客户端的最小接口 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export const ENDPOINT = '/api/tnet/customer-credit';
export const REVIEW_ENDPOINT = '/api/tnet/customer-credit/review';

export const ErrorCodes = {
  INVALID_CUSTOMER: 'E_INVALID_CUSTOMER',
  INVALID_AMOUNT: 'E_INVALID_AMOUNT',
  NETWORK: 'E_NETWORK',
} as const;

export const VIEWS: ReadonlyArray<{ id: string; label: string; note: string }> = [
  { id: 'all', label: '全部客户', note: '真实客户（khlb=01 纯客户 + khlb=03 兼供应商）' },
  { id: 'cash', label: '现款', note: '账期为 0 天：出货即结，不给账期' },
  { id: 'term', label: '有账期', note: '账期大于 0 天：月结客户，先货后款' },
  { id: 'mixed', label: '兼供应商', note: '既是客户又是供应商，往来要两头对账' },
];

const PAGE_SIZE = 20;

/** 校验授信登记入参：客户必选，额度必须是非负数字。 */
export function validateReviewForm(form: { customerCode: string; newLimit: string }): ApiError | null {
  if (!form.customerCode.trim()) {
    return { code: ErrorCodes.INVALID_CUSTOMER, message: '请先选择客户' };
  }
  const raw = form.newLimit.trim();
  if (raw === '') {
    return { code: ErrorCodes.INVALID_AMOUNT, message: '授信额度不能为空' };
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    return { code: ErrorCodes.INVALID_AMOUNT, message: '授信额度必须是不小于 0 的数字' };
  }
  return null;
}

/** 额度超过 1000 万给提示，避免手滑多打一个 0。 */
export function isLargeLimit(amount: number): boolean {
  return Number.isFinite(amount) && amount > 10_000_000;
}

export function createDefaultHttp(baseUrl = ''): HttpClient {
  const join = (path: string, query?: Record<string, string | number>): string => {
    const entries = query ? Object.entries(query).filter(([, v]) => v !== undefined && v !== '') : [];
    const qs = entries.length
      ? `?${entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}`
      : '';
    return `${baseUrl.replace(/\/$/, '')}${path}${qs}`;
  };
  return {
    async get<T>(path: string, query?: Record<string, string | number>): Promise<T> {
      const res = await fetch(join(path, query), { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
  };
}

function normalizeError(err: unknown): ApiError {
  if (err && typeof err === 'object') {
    const m = err as { code?: unknown; message?: unknown };
    if (typeof m.code === 'string' && typeof m.message === 'string') {
      return { code: m.code, message: m.message };
    }
    if (typeof m.message === 'string') return { code: ErrorCodes.NETWORK, message: m.message };
  }
  return { code: ErrorCodes.NETWORK, message: '网络请求失败，请稍后重试' };
}

export interface CustomerCreditPageProps {
  http?: HttpClient;
}

export function CustomerCreditPage(props: CustomerCreditPageProps): React.ReactElement {
  // P10/F33：业务数字一律现算（workbench-facts），取不到显示「—」。
  const wfFacts = useWorkbenchFacts();
  const F = (k: string): string => { const v = wfFacts.facts?.[k]; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };
  const L = (k: string): string => { const lk = wfFacts.facts?.legacyKinds; const v = lk && typeof lk === 'object' ? lk[k] : undefined; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };

  const http = useMemo<HttpClient>(() => props.http ?? createDefaultHttp(''), [props.http]);

  const [rows, setRows] = useState<CustomerCreditRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<CreditSummary | null>(null);
  const [note, setNote] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [view, setView] = useState<string>('all');
  const [keyword, setKeyword] = useState<string>('');
  const [applied, setApplied] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);

  // 授信登记
  const [formCode, setFormCode] = useState<string>('');
  const [formLimit, setFormLimit] = useState<string>('');
  const [formReason, setFormReason] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [msg, setMsg] = useState<string>('');
  const [formError, setFormError] = useState<ApiError | null>(null);

  const load = useCallback(
    async (targetPage: number, targetView: string, kw: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await http.get<CreditListResponse>(ENDPOINT, {
          page: targetPage,
          pageSize: PAGE_SIZE,
          view: targetView,
          ...(kw ? { keyword: kw } : {}),
        });
        setRows(res.items ?? []);
        setTotal(res.total ?? 0);
        setSummary(res.summary ?? null);
        setNote(res.note ?? '');
      } catch (err) {
        setError(normalizeError(err));
        setRows([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [http],
  );

  useEffect(() => {
    void load(page, view, applied);
  }, [load, page, view, applied]);

  const submitReview = useCallback(async (): Promise<void> => {
    setFormError(null);
    setMsg('');
    const bad = validateReviewForm({ customerCode: formCode, newLimit: formLimit });
    if (bad) {
      setFormError(bad);
      return;
    }
    setSaving(true);
    try {
      await http.post(REVIEW_ENDPOINT, {
        customerCode: formCode.trim(),
        decision: 'approve',
        newLimit: Number(formLimit),
        reason: formReason.trim(),
      });
      setMsg(`已登记授信额度：${formCode} → ${Number(formLimit).toLocaleString('zh-CN')} 元`);
      setFormLimit('');
      setFormReason('');
      await load(page, view, applied);
    } catch (err) {
      setFormError(normalizeError(err));
    } finally {
      setSaving(false);
    }
  }, [http, formCode, formLimit, formReason, load, page, view, applied]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const creditGap = summary ? summary.customers - summary.withCredit : 0;
  const activeView = VIEWS.find((v) => v.id === view) ?? VIEWS[0];

  return (
    <div className="customer-credit-page" data-testid="customer-credit-page">
      <ProtoPage
        eyebrow="FIN-05 / 客户结算与授信"
        title="客户结算与授信"
        hint={
          <>
            接单和发货前先看这张表：这家客户是现款还是月结、账期几天、超期多久停止发货、能欠多少。
            {summary && (
              <>
                {' '}注意 <code>客户档案</code> 是客户/供应商合表，全表 {summary.partners.total} 家里纯供应商就有{' '}
                {summary.partners.pureSuppliers} 家，真实客户只有 <strong>{summary.customers}</strong> 家，本页只列客户。
              </>
            )}
          </>
        }
        tabs={[
          { label: '税票登记与期间审核', path: '/finance/invoicing' },
          { label: '资金流水审批', path: '/finance/review-walkthrough' },
          { label: '资金收付任务', path: '/finance/task-route' },
          { label: '客户结算与授信（本步骤）', path: '/finance/customer-credit', current: true },
        ]}
        stepLabel={{ title: '财务链', note: '债 → 票 → 钱 → 核销 → 关账' }}
        steps={[
          { title: '发货产生债', owner: '销售 / 发货', state: 'done' },
          { title: '开票产生票', owner: '财务 / 开票', state: 'done' },
          { title: '到账产生钱', owner: '财务 / 出纳' },
          { title: '核销连起来', owner: '财务 / 会计' },
          { title: '信用与关账', owner: '财务', state: 'current' },
        ]}
      >

      <div className="status-line">
        <span>
          <i className="dot green" />
          真实客户 {summary?.customers ?? 0}
        </span>
        <span>
          <i className="dot" />
          现款 {summary?.cashCustomers ?? 0}
        </span>
        <span>
          <i className="dot amber" />
          有账期 {summary?.termCustomers ?? 0}
        </span>
        <span>
          <i className="dot" />
          超期停货 {summary?.maxStopDayValues || '—'} 天
        </span>
        <span>
          <i className="dot amber" />
          已设授信 {summary?.withCredit ?? 0}
        </span>
      </div>

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setApplied(keyword.trim());
        }}
      >
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            className={v.id === view ? undefined : 'ghost'}
            aria-pressed={v.id === view}
            onClick={() => {
              setView(v.id);
              setPage(1);
            }}
          >
            {v.label}
          </button>
        ))}
        <label htmlFor="cc-kw">搜索</label>
        <input
          id="cc-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="客户代码 / 简称 / 全称"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {applied && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setKeyword('');
              setApplied('');
              setPage(1);
            }}
          >
            清除
          </button>
        )}
      </form>

      {error && (
        <div className="notice" role="alert" data-testid="error">
          [{error.code}] {error.message}
        </div>
      )}

      <ProtoSection
        title={`客户清单 · ${activeView.label}`}
        lead={<>{activeView.note}</>}
        meta={`${summary?.customers ?? 0} 家真实客户`}
        aside={
          <>
            <small>下一步</small>
            <strong>先问能不能赊</strong>
            <p>信用审核管「这家能不能赊」。现有数据没有应收账款账本，本页不给「客户欠款」数字——靠推测的数字不能进系统。</p>
            <a className="button" href="#/order/outcome">看订单交付</a>
          </>
        }
      >
        <p className="subtle">{activeView.note}</p>

        <div className="table-scroll">
          <table data-testid="credit-table">
            <thead>
              <tr>
                <th>客户代码</th>
                <th>客户名称</th>
                <th>类型</th>
                <th>结算方式</th>
                <th className="number">账期天数</th>
                <th className="number">超期停货</th>
                <th className="number">现有数据额度</th>
                <th className="number">已评审额度（评审后才有）</th>
                <th>税号</th>
                <th>销售员</th>
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((r) => (
                  <tr key={r.id} data-testid={`credit-row-${r.customerCode}`}>
                    <td>{r.customerCode}</td>
                    <td>{r.customerName}</td>
                    <td>{r.categoryLabel}</td>
                    <td>{r.paymentLabel}</td>
                    <td className="number">{r.settleDays > 0 ? r.settleDays : '—'}</td>
                    <td className="number">{r.maxStopDays > 0 ? `${r.maxStopDays} 天` : '—'}</td>
                    <td className="number">{r.creditLimit > 0 ? r.creditLimit.toFixed(2) : '未设'}</td>
                    <td className="number">{r.reviewedLimit !== null ? r.reviewedLimit.toFixed(2) : '—'}</td>
                    <td>{r.hasTaxNo ? '有' : '—'}</td>
                    <td>{r.salesman || '—'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="subtle">
                    {loading ? '正在读取…' : '没有匹配的客户'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager" role="group" aria-label="客户分页">
          <button type="button" className="pager-step" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            上一页
          </button>
          <span className="pager-page">
            第 {page} / {totalPages} 页
          </span>
          <button
            type="button"
            className="pager-step"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            下一页
          </button>
          <span className="pager-meta">
            共 {total} 家 · 每页 {PAGE_SIZE} 家
          </span>
        </div>
      </ProtoSection>

      <ProtoSection title="补登授信额度" bleed={false} meta="写新台账">
        {creditGap > 0 ? (
          <p className="subtle">
            现有数据 <code>信用额度</code>（信用额度）在 {summary?.customers} 家客户上全部是 0 —— 也就是说接单时没有额度可卡。
            这里可以给客户补登一条授信额度（写本系统记录 <code>信用审核</code>，带版本号，不改现有数据）。
          </p>
        ) : (
          <p className="subtle">所有客户都已登记授信额度。</p>
        )}

        <form
          className="toolbar"
          data-testid="credit-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submitReview();
          }}
        >
          <label htmlFor="cc-cust">客户</label>
          <select
            id="cc-cust"
            value={formCode}
            onChange={(e) => {
              setFormCode(e.target.value);
              setFormError(null);
            }}
          >
            <option value="">请选择</option>
            {rows.map((r) => (
              <option key={r.customerCode} value={r.customerCode}>
                {r.customerCode} {r.customerName}
              </option>
            ))}
          </select>
          <label htmlFor="cc-limit">授信额度（元）</label>
          <input
            id="cc-limit"
            value={formLimit}
            onChange={(e) => {
              setFormLimit(e.target.value);
              setFormError(null);
            }}
            placeholder="例如 500000"
            inputMode="decimal"
            autoComplete="off"
          />
          <label htmlFor="cc-reason">依据</label>
          <input
            id="cc-reason"
            value={formReason}
            onChange={(e) => setFormReason(e.target.value)}
            placeholder="例如 2024 对账函相符，年采购额 300 万"
          />
          <button type="submit" disabled={saving}>
            {saving ? '提交中…' : '登记授信'}
          </button>
        </form>

        {formError && (
          <div className="notice" role="alert" data-testid="form-error">
            [{formError.code}] {formError.message}
          </div>
        )}
        {!formError && isLargeLimit(Number(formLimit)) && (
          <div className="notice" data-testid="large-hint">
            额度超过 1,000 万，请确认没有多打一个 0。
          </div>
        )}
        {msg && (
          <p className="subtle" data-testid="form-msg">
            {msg}
          </p>
        )}
        <p className="subtle">客户下拉只含当前页的 {rows.length} 家；要找别的客户请先在上面搜索或翻页。</p>
      </ProtoSection>

      <ProtoSection title="这页看不了什么" bleed={false} meta="口径">
        <dl className="kv">
          <dt>客户欠我们多少钱</dt>
          <dd>
            看不了。现有数据只有应付款（<code>应付余额</code> / <code>应付余额</code> 两张表），
            那是我们欠供应商；没有应收账款账本。任何「客户欠款」数字都只能靠推测，本页不做。
          </dd>
          <dt>结算方式为什么只写「现款 / 账期」</dt>
          <dd>
            <code>结算方式</code> 码值 01/03 在现有数据没有码值字典，且同一个码值下条款差异很大（码值 03 对应「当月结」
            「月结」「先付款再提货」等十几种写法）。能站得住脚的只有账期天数：码值 01 的客户账期全部为 0 天（出货即结），
            码值 03 的部分客户有账期。所以标「现款 / 账期」，不给具体条款名。
          </dd>
          <dt>超期停货为什么全是 60</dt>
          <dd>
            <code>最长停机天数</code> 客户全填 60，没有按客户分级。这是现有数据唯一的信用管控阈值，目前等于统一值，不具备区分度。
          </dd>
        </dl>
        {note && <p className="subtle">{note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default CustomerCreditPage;
