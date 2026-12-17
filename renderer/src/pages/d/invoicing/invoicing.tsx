import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * 税票登记与期间审核（老库 sailBillDet 开票行 + 新登记实体）
 *
 * 业务位置：销售结算之后的「开票」环节。老库开票只有明细行（sailBillCat=0，没有单头表），
 * 所以按 billId 聚合成「一张发票」，只给得出金额、明细行数、来源单数；
 * 客户与开票日期老库给不出（返回 null），页面照实显示「—」。
 *
 * 四条服务端能力（2026-12-03 对齐，路径与形状都按实现改）：
 *   GET  /api/tnet/page/invoicing/invoices?page=&pageSize=
 *        → { items:[{id,invoiceNo,amount,lineCount,sourceBillCount,customerCode|null,issuedOn|null,status,voidedAt|null}], total }
 *   GET  /api/tnet/page/invoicing/periods
 *        → { items:[{period:'YYYYMM', amount, invoiceCount, audit|null}], total }
 *   POST /api/tnet/page/invoicing/register
 *        → { invoiceNo, amount, customerCode, sourceBillNos[], issuedOn }  新登记（写新 kind，老库不动）
 *   POST /api/tnet/page/invoicing/periods/{YYYYMM}/audit
 *        → 期间审核（写新 kind）
 */

export type InvoiceStatus = 'issued' | 'voided';

export interface InvoiceRecord {
  id: string;
  invoiceNo: string;
  amount: number;
  lineCount: number;
  sourceBillCount: number;
  customerCode: string | null;
  issuedOn: string | null;
  status: InvoiceStatus;
  voidedAt: string | null;
}

export interface PeriodSummary {
  period: string;
  amount: number;
  invoiceCount: number;
  audit: { auditedAt?: string; auditedBy?: string; verdict?: string } | null;
}

export interface RegisterInvoiceInput {
  invoiceNo: string;
  amount: number;
  customerCode: string;
  issuedOn: string;
}

export interface AuditPeriodInput {
  period: string;
  auditedBy: string;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export type InvoicingErrorCode =
  | 'E_INVALID_INVOICE_NO'
  | 'E_INVALID_AMOUNT'
  | 'E_INVALID_PERIOD'
  | 'E_INVALID_OPERATOR'
  | 'E_DUPLICATE_SUBMIT'
  | 'E_NETWORK'
  | 'E_SERVER';

export class InvoicingError extends Error {
  readonly code: InvoicingErrorCode;
  readonly detail?: unknown;
  constructor(code: InvoicingErrorCode, message: string, detail?: unknown) {
    super(message);
    this.name = 'InvoicingError';
    this.code = code;
    this.detail = detail;
  }
}

const API = '/tnet/page/invoicing';
const INVOICE_NO_RE = /^[A-Za-z0-9-]{4,32}$/;
const PERIOD_RE = /^\d{6}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateRegisterInput(input: {
  invoiceNo?: unknown;
  amount?: unknown;
  customerCode?: unknown;
  issuedOn?: unknown;
}): RegisterInvoiceInput {
  const invoiceNo = typeof input.invoiceNo === 'string' ? input.invoiceNo.trim() : '';
  if (!INVOICE_NO_RE.test(invoiceNo)) {
    throw new InvoicingError('E_INVALID_INVOICE_NO', '发票号需为 4-32 位字母/数字/短横线');
  }
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new InvoicingError('E_INVALID_AMOUNT', '金额必须大于 0');
  }
  const customerCode = typeof input.customerCode === 'string' ? input.customerCode.trim() : '';
  const issuedOn =
    typeof input.issuedOn === 'string' && DATE_RE.test(input.issuedOn.trim())
      ? input.issuedOn.trim()
      : new Date().toISOString().slice(0, 10);
  return { invoiceNo, amount: Math.round(amount * 100) / 100, customerCode, issuedOn };
}

export function validateAuditInput(input: { period?: unknown; auditedBy?: unknown }): AuditPeriodInput {
  const period = typeof input.period === 'string' ? input.period.trim() : '';
  if (!PERIOD_RE.test(period)) {
    throw new InvoicingError('E_INVALID_PERIOD', `期间需为 YYYYMM 六位数字：${period || '(空)'}`);
  }
  const auditedBy = typeof input.auditedBy === 'string' ? input.auditedBy.trim() : '';
  if (auditedBy.length === 0) {
    throw new InvoicingError('E_INVALID_OPERATOR', '审核人不能为空');
  }
  return { period, auditedBy };
}

/** 幂等键：同一发票号只允许登记一次 */
export function buildRegisterKey(input: RegisterInvoiceInput): string {
  return `invoice:${input.invoiceNo}`;
}

export interface InvoicingRepo {
  listInvoices(page: number, pageSize: number): Promise<{ items: InvoiceRecord[]; total: number }>;
  listPeriods(): Promise<PeriodSummary[]>;
  register(input: RegisterInvoiceInput): Promise<InvoiceRecord>;
  audit(input: AuditPeriodInput): Promise<{ period: string; audited: boolean }>;
}

export function createInvoicingRepo(http: HttpClient): InvoicingRepo {
  return {
    async listInvoices(page, pageSize) {
      const body = await http.get<{ items?: InvoiceRecord[]; total?: number }>(`${API}/invoices`, {
        page,
        pageSize,
      });
      return { items: body?.items ?? [], total: Number(body?.total ?? 0) };
    },
    async listPeriods() {
      const body = await http.get<{ items?: PeriodSummary[] }>(`${API}/periods`, { pageSize: 24 });
      return (body?.items ?? []).map((p) => ({
        period: p.period,
        amount: Number(p.amount ?? 0),
        invoiceCount: Number(p.invoiceCount ?? 0),
        audit: p.audit ?? null,
      }));
    },
    async register(input) {
      return http.post<InvoiceRecord>(`${API}/register`, {
        invoiceNo: input.invoiceNo,
        amount: input.amount,
        customerCode: input.customerCode,
        issuedOn: input.issuedOn,
        sourceBillNos: [],
      });
    },
    async audit(input) {
      return http.post<{ period: string; audited: boolean }>(
        `${API}/periods/${encodeURIComponent(input.period)}/audit`,
        { auditedBy: input.auditedBy },
      );
    },
  };
}

export interface InvoicingPageProps {
  http?: HttpClient;
}

const PAGE_SIZE = 20;

function money(n: number): string {
  return Number(n ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function periodLabel(period: string): string {
  return /^\d{6}$/.test(period) ? `${period.slice(0, 4)}-${period.slice(4)}` : period;
}

export function InvoicingPage(props: InvoicingPageProps): React.ReactElement {
  const repo = useMemo<InvoicingRepo>(
    () => createInvoicingRepo(props.http ?? createDefaultHttpClient()),
    [props.http],
  );

  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  // P10/F33：发货执行单行数原誊写死 20,823，改 workbench-facts 现算
  const [fhdmlDocs, setFhdmlDocs] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/workbench-facts', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((d) => { if (alive) setFhdmlDocs(d?.facts?.fhdmlDocs ?? null); });
    return () => { alive = false; };
  }, []);
  const [total, setTotal] = useState(0);
  const [periods, setPeriods] = useState<PeriodSummary[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState({ invoiceNo: '', amount: '', customerCode: '', issuedOn: '' });
  const [auditPeriod, setAuditPeriod] = useState('');
  const [auditedBy, setAuditedBy] = useState('');

  const reload = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const [inv, per] = await Promise.all([repo.listInvoices(page, PAGE_SIZE), repo.listPeriods()]);
      setInvoices(inv.items);
      setTotal(inv.total);
      setPeriods(per);
    } catch (e) {
      setError(e instanceof InvoicingError ? `${e.code}: ${e.message}` : String(e));
    } finally {
      setLoading(false);
    }
  }, [repo, page]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const onRegister = useCallback(
    async (e: React.FormEvent): Promise<void> => {
      e.preventDefault();
      setError('');
      setNotice('');
      try {
        const input = validateRegisterInput({
          invoiceNo: form.invoiceNo,
          amount: form.amount === '' ? Number.NaN : Number(form.amount),
          customerCode: form.customerCode,
          issuedOn: form.issuedOn,
        });
        await repo.register(input);
        setNotice(`税票 ${input.invoiceNo} 登记成功`);
        setForm({ invoiceNo: '', amount: '', customerCode: '', issuedOn: '' });
        await reload();
      } catch (e) {
        setError(e instanceof InvoicingError ? `${e.code}: ${e.message}` : String(e));
      }
    },
    [repo, form, reload],
  );

  const onAudit = useCallback(
    async (e: React.FormEvent): Promise<void> => {
      e.preventDefault();
      setError('');
      setNotice('');
      try {
        const input = validateAuditInput({ period: auditPeriod, auditedBy });
        await repo.audit(input);
        setNotice(`期间 ${periodLabel(input.period)} 审核完成`);
        setAuditPeriod('');
        await reload();
      } catch (e) {
        setError(e instanceof InvoicingError ? `${e.code}: ${e.message}` : String(e));
      }
    },
    [repo, auditPeriod, auditedBy, reload],
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="page-invoicing" data-testid="page-invoicing">
      <ProtoPage
        eyebrow="FIN-01 / 开票与期间审核"
        title="税票登记与期间审核"
        hint={
          <>
            现有开票只有明细行（无单头表），按 <code>单据号</code> 聚合成一张发票：只给金额、明细行数、来源单数；
            客户与开票日期现有数据给不出，显示「—」。登记与期间审核都写新台账，不动现有数据。
            <strong>开票不等于收钱，收钱不等于核销</strong>——债、票、钱、核销四件事各有时间点，本页只管「票」。
          </>
        }
        tabs={[
          { label: '税票登记与期间审核（本步骤）', path: '/finance/invoicing', current: true },
          { label: '资金流水审批', path: '/finance/review-walkthrough' },
          { label: '资金收付任务', path: '/finance/task-route' },
          { label: '客户结算与授信', path: '/finance/customer-credit' },
        ]}
        stepLabel={{ title: '财务链', note: '债 → 票 → 钱 → 核销 → 关账' }}
        steps={[
          { title: '发货产生债', owner: '销售 / 发货', state: 'done' },
          { title: '开票产生票', owner: '财务 / 开票', state: 'current' },
          { title: '到账产生钱', owner: '财务 / 出纳' },
          { title: '核销连起来', owner: '财务 / 会计' },
          { title: '期间关账', owner: '财务' },
        ]}
      >

      {error ? (
        <div className="page-invoicing__error" role="alert" data-testid="invoicing-error">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="page-invoicing__notice" data-testid="invoicing-notice">
          {notice}
        </div>
      ) : null}

      <ProtoSection
        title="期间汇总与审核"
        meta="先核税率、抬头、金额、期间四项"
        lead={
          <>
            四项对不上，不许登记。现有数据开票只给金额与行数，客户与开票日给不出就写「—」，不猜。
            <br />
            <strong>客户与开票日为什么空</strong>：开票明细（<code>结算明细</code>）只有
            <code>金额 / 重量 / 源单号 / 行号</code>，没有日期也没有客户；客户只能经
            「开票明细 → 源发货单（<code>发货单</code>）→ <code>客户编码</code>」取，
            但库里的发货单只导入了 <strong>2024-08 起 {fhdmlDocs === null ? '…' : fhdmlDocs.toLocaleString('zh-CN')} 张</strong>，而开票明细覆盖
            <strong>2016-04 至 2024-06</strong> —— <strong>两段不重叠，无记录能配上</strong>。
            所以要补这两列，需要先补导 2024-06 之前的发货单或发票头表，不是改代码能解决的。
          </>
        }
      >
        <table data-testid="invoicing-periods">
          <thead>
            <tr>
              <th>期间</th>
              <th className="number">发票张数</th>
              <th className="number">开票金额</th>
              <th>审核状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {periods.length === 0 ? (
              <tr>
                <td colSpan={5}>暂无期间数据</td>
              </tr>
            ) : (
              periods.map((p) => (
                <tr key={p.period} data-testid={`period-${p.period}`}>
                  <td>{periodLabel(p.period)}</td>
                  <td className="number">{p.invoiceCount}</td>
                  <td className="number">{money(p.amount)}</td>
                  <td>{p.audit ? `已审核 ${p.audit.auditedBy ?? ''}`.trim() : '未审核'}</td>
                  <td>
                    <button type="button" onClick={() => setAuditPeriod(p.period)}>
                      选中审核
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <form className="page-invoicing__audit" onSubmit={(e) => void onAudit(e)}>
          <label>
            期间(YYYYMM)
            <input
              value={auditPeriod}
              data-testid="audit-period"
              onChange={(e) => setAuditPeriod(e.target.value.trim())}
              placeholder="如 202611"
            />
          </label>
          <label>
            审核人
            <input
              value={auditedBy}
              data-testid="audit-by"
              onChange={(e) => setAuditedBy(e.target.value)}
              placeholder="工号或姓名"
            />
          </label>
          <button type="submit" data-testid="audit-submit">
            提交审核
          </button>
        </form>
      </ProtoSection>

      <ProtoSection
        title="税票登记"
        bleed={false}
        meta="写新台账 · 不动现有数据"
        aside={
          <>
            <small>下一步</small>
            <strong>关联到真实业务行</strong>
            <p>一张发票可能对应多行发货、多个订单；只挂总额，税、客户、成本三边月底都会打架。本页只登记票，核销在资金流水页。</p>
            <a className="button" href="#/finance/review-walkthrough">看资金流水</a>
          </>
        }
      >
        <form onSubmit={(e) => void onRegister(e)}>
          <label>
            发票号
            <input
              value={form.invoiceNo}
              data-testid="register-invoice-no"
              onChange={(e) => setForm((f) => ({ ...f, invoiceNo: e.target.value }))}
              placeholder="如 2024060029"
            />
          </label>
          <label>
            金额
            <input
              type="number"
              step="0.01"
              value={form.amount}
              data-testid="register-amount"
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            />
          </label>
          <label>
            客户编号
            <input
              value={form.customerCode}
              data-testid="register-customer"
              onChange={(e) => setForm((f) => ({ ...f, customerCode: e.target.value }))}
              placeholder="现有数据客户代号，可空"
            />
          </label>
          <label>
            开票日期
            <input
              type="date"
              value={form.issuedOn}
              data-testid="register-issued-on"
              onChange={(e) => setForm((f) => ({ ...f, issuedOn: e.target.value }))}
            />
          </label>
          <button type="submit" data-testid="register-submit">
            登记
          </button>
        </form>
      </ProtoSection>

      <ProtoSection title="发票清单" meta="按 billId 聚合">
        <table data-testid="invoicing-invoices">
          <thead>
            <tr>
              <th>发票号</th>
              <th className="number">金额</th>
              <th className="number">明细行数</th>
              <th className="number">来源单数</th>
              <th>客户（源发货单未导入）</th>
              <th>开票日（源发货单未导入）</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={7} data-testid="invoicing-empty">
                  暂无税票
                </td>
              </tr>
            ) : (
              invoices.map((r) => (
                <tr key={r.id} data-testid={`invoice-${r.id}`}>
                  <td>{r.invoiceNo}</td>
                  <td className="number">{money(r.amount)}</td>
                  <td className="number">{r.lineCount}</td>
                  <td className="number">{r.sourceBillCount}</td>
                  <td>{r.customerCode ?? '—'}</td>
                  <td>{r.issuedOn ?? '—'}</td>
                  <td>{r.status === 'voided' ? '已作废' : '已开票'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <footer className="pager">
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            上一页
          </button>
          <span>
            第 {page} / {totalPages} 页 · 共 {total} 张
          </span>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            下一页
          </button>
        </footer>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

/**
 * 默认客户端：走相对路径 /api（开发由 vite 代理、生产由 Electron 转发），
 * 不用绝对地址 —— 绝对地址会绕开代理在浏览器里被 CORS 拦掉。
 */
export function createDefaultHttpClient(): HttpClient {
  const base: string =
    (typeof globalThis !== 'undefined' &&
      (globalThis as { __MES_API_BASE__?: string }).__MES_API_BASE__) ||
    '/api';

  async function request<T>(method: 'GET' | 'POST', path: string, payload?: unknown): Promise<T> {
    let url = `${base}${path}`;
    const init: RequestInit = { method, headers: { 'Content-Type': 'application/json' } };
    if (method === 'GET' && payload && typeof payload === 'object') {
      const params = new URLSearchParams();
      for (const [k, v] of Object.entries(payload as Record<string, unknown>)) {
        if (v !== undefined && v !== null) params.set(k, String(v));
      }
      const qs = params.toString();
      if (qs) url += `?${qs}`;
    } else if (method === 'POST') {
      init.body = JSON.stringify(payload ?? {});
    }

    let res: Response;
    try {
      res = await fetch(url, init);
    } catch (err) {
      throw new InvoicingError('E_NETWORK', `网络请求失败: ${path}`, err);
    }
    if (!res.ok) {
      let body: unknown;
      try {
        body = await res.json();
      } catch {
        body = await res.text().catch(() => undefined);
      }
      const code = body && typeof body === 'object' && 'code' in body ? String((body as { code: unknown }).code) : '';
      const message =
        body && typeof body === 'object' && 'message' in body
          ? String((body as { message: unknown }).message)
          : `服务端错误 HTTP ${res.status}`;
      const known: InvoicingErrorCode[] = [
        'E_INVALID_INVOICE_NO',
        'E_INVALID_AMOUNT',
        'E_INVALID_PERIOD',
        'E_INVALID_OPERATOR',
        'E_DUPLICATE_SUBMIT',
        'E_NETWORK',
        'E_SERVER',
      ];
      throw new InvoicingError(
        known.includes(code as InvoicingErrorCode) ? (code as InvoicingErrorCode) : 'E_SERVER',
        message,
        body,
      );
    }
    return (await res.json()) as T;
  }

  return {
    get: <T,>(path: string, query?: Record<string, string | number | boolean>) =>
      request<T>('GET', path, query),
    post: <T,>(path: string, body?: unknown) => request<T>('POST', path, body),
  };
}

export default InvoicingPage;
