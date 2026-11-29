import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-invoicing
 * API: D.page.invoicing (module TNET, domain page)
 * 页面：税票登记与期间审核
 *
 * 说明：
 * - 本文件同时承载 handler（入参校验 + 编排）、service（业务规则）、repo（数据访问）。
 * - 数据访问通过 T-D2-api-client 提供的类型化 HTTP 客户端接真 API（不 mock）。
 * - 所有对外错误均带明确错误码（E_*）。
 */

/* ------------------------------------------------------------------ */
/* 错误码与类型定义                                                    */
/* ------------------------------------------------------------------ */

export const InvoicingErrorCode = {
  E_INVALID_ARGUMENT: 'E_INVALID_ARGUMENT',
  E_INVALID_PERIOD: 'E_INVALID_PERIOD',
  E_INVALID_AMOUNT: 'E_INVALID_AMOUNT',
  E_DUPLICATE_INVOICE: 'E_DUPLICATE_INVOICE',
  E_PERIOD_ALREADY_AUDITED: 'E_PERIOD_ALREADY_AUDITED',
  E_NETWORK: 'E_NETWORK',
  E_SERVER: 'E_SERVER',
} as const;

export type InvoicingErrorCode =
  (typeof InvoicingErrorCode)[keyof typeof InvoicingErrorCode];

export class InvoicingError extends Error {
  public readonly code: InvoicingErrorCode;
  public readonly details?: unknown;

  constructor(code: InvoicingErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'InvoicingError';
    this.code = code;
    this.details = details;
  }
}

export type InvoiceStatus = 'draft' | 'registered' | 'audited' | 'rejected';

export interface InvoiceRecord {
  id: string;
  invoiceNo: string;
  period: string; // YYYY-MM
  amount: number;
  taxRate: number;
  status: InvoiceStatus;
  registeredAt: string;
  remark?: string;
}

export interface PeriodAuditRecord {
  period: string;
  audited: boolean;
  auditedAt?: string;
  auditedBy?: string;
}

export interface RegisterInvoiceInput {
  invoiceNo: string;
  period: string;
  amount: number;
  taxRate: number;
  remark?: string;
}

export interface AuditPeriodInput {
  period: string;
  auditedBy: string;
}

export interface InvoicingPageData {
  invoices: InvoiceRecord[];
  periods: PeriodAuditRecord[];
}

/* ------------------------------------------------------------------ */
/* 类型化 HTTP 客户端（来自 T-D2-api-client 的约定）                    */
/* ------------------------------------------------------------------ */

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

/**
 * 默认客户端：使用 renderer 环境下的 fetch 直连真 API。
 * 基础路径可通过 window.__MES_API_BASE__ 注入，缺省为同源 /api。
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
      throw new InvoicingError(
        InvoicingErrorCode.E_NETWORK,
        `网络请求失败: ${path}`,
        err,
      );
    }

    if (!res.ok) {
      let body: unknown = undefined;
      try {
        body = await res.json();
      } catch {
        body = await res.text().catch(() => undefined);
      }
      const code =
        body && typeof body === 'object' && 'code' in body
          ? String((body as { code: unknown }).code)
          : InvoicingErrorCode.E_SERVER;
      const message =
        body && typeof body === 'object' && 'message' in body
          ? String((body as { message: unknown }).message)
          : `服务端错误 HTTP ${res.status}`;
      throw new InvoicingError(
        (Object.values(InvoicingErrorCode) as string[]).includes(code)
          ? (code as InvoicingErrorCode)
          : InvoicingErrorCode.E_SERVER,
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

/* ------------------------------------------------------------------ */
/* 校验工具                                                            */
/* ------------------------------------------------------------------ */

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const INVOICE_NO_RE = /^[A-Za-z0-9-]{4,32}$/;

export function assertValidPeriod(period: unknown): string {
  if (typeof period !== 'string' || !PERIOD_RE.test(period)) {
    throw new InvoicingError(
      InvoicingErrorCode.E_INVALID_PERIOD,
      '期间格式非法，应为 YYYY-MM',
      { period },
    );
  }
  return period;
}

export function validateRegisterInput(input: unknown): RegisterInvoiceInput {
  if (!input || typeof input !== 'object') {
    throw new InvoicingError(InvoicingErrorCode.E_INVALID_ARGUMENT, '入参必须为对象');
  }
  const raw = input as Record<string, unknown>;

  if (typeof raw.invoiceNo !== 'string' || !INVOICE_NO_RE.test(raw.invoiceNo)) {
    throw new InvoicingError(
      InvoicingErrorCode.E_INVALID_ARGUMENT,
      '发票号非法（4-32 位字母数字或短横线）',
      { invoiceNo: raw.invoiceNo },
    );
  }
  const period = assertValidPeriod(raw.period);

  if (typeof raw.amount !== 'number' || !Number.isFinite(raw.amount) || raw.amount <= 0) {
    throw new InvoicingError(
      InvoicingErrorCode.E_INVALID_AMOUNT,
      '金额必须为大于 0 的有限数字',
      { amount: raw.amount },
    );
  }
  if (
    typeof raw.taxRate !== 'number' ||
    !Number.isFinite(raw.taxRate) ||
    raw.taxRate < 0 ||
    raw.taxRate > 1
  ) {
    throw new InvoicingError(
      InvoicingErrorCode.E_INVALID_ARGUMENT,
      '税率必须为 0~1 之间的数字',
      { taxRate: raw.taxRate },
    );
  }
  if (raw.remark !== undefined && typeof raw.remark !== 'string') {
    throw new InvoicingError(InvoicingErrorCode.E_INVALID_ARGUMENT, '备注必须为字符串');
  }

  return {
    invoiceNo: raw.invoiceNo,
    period,
    amount: raw.amount,
    taxRate: raw.taxRate,
    remark: raw.remark as string | undefined,
  };
}

export function validateAuditInput(input: unknown): AuditPeriodInput {
  if (!input || typeof input !== 'object') {
    throw new InvoicingError(InvoicingErrorCode.E_INVALID_ARGUMENT, '入参必须为对象');
  }
  const raw = input as Record<string, unknown>;
  const period = assertValidPeriod(raw.period);
  if (typeof raw.auditedBy !== 'string' || raw.auditedBy.trim().length === 0) {
    throw new InvoicingError(InvoicingErrorCode.E_INVALID_ARGUMENT, '审核人不能为空');
  }
  return { period, auditedBy: raw.auditedBy.trim() };
}

/* ------------------------------------------------------------------ */
/* repo：数据访问                                                      */
/* ------------------------------------------------------------------ */

export interface InvoicingRepo {
  fetchPageData(): Promise<InvoicingPageData>;
  registerInvoice(input: RegisterInvoiceInput): Promise<InvoiceRecord>;
  auditPeriod(input: AuditPeriodInput): Promise<PeriodAuditRecord>;
}

export function createInvoicingRepo(http: HttpClient): InvoicingRepo {
  return {
    async fetchPageData(): Promise<InvoicingPageData> {
      const data = await http.get<InvoicingPageData>('/tnet/page/invoicing');
      if (!data || !Array.isArray(data.invoices) || !Array.isArray(data.periods)) {
        throw new InvoicingError(InvoicingErrorCode.E_SERVER, '服务端返回数据结构非法');
      }
      return data;
    },
    async registerInvoice(input: RegisterInvoiceInput): Promise<InvoiceRecord> {
      return http.post<InvoiceRecord>('/tnet/page/invoicing/invoices', input);
    },
    async auditPeriod(input: AuditPeriodInput): Promise<PeriodAuditRecord> {
      return http.post<PeriodAuditRecord>('/tnet/page/invoicing/audit', input);
    },
  };
}

/* ------------------------------------------------------------------ */
/* service：业务规则                                                   */
/* ------------------------------------------------------------------ */

export interface InvoicingService {
  load(): Promise<InvoicingPageData>;
  register(input: unknown): Promise<InvoiceRecord>;
  audit(input: unknown): Promise<PeriodAuditRecord>;
}

export function createInvoicingService(repo: InvoicingRepo): InvoicingService {
  return {
    async load(): Promise<InvoicingPageData> {
      return repo.fetchPageData();
    },

    async register(input: unknown): Promise<InvoiceRecord> {
      const valid = validateRegisterInput(input);
      const data = await repo.fetchPageData();

      const period = data.periods.find((p) => p.period === valid.period);
      if (period?.audited) {
        throw new InvoicingError(
          InvoicingErrorCode.E_PERIOD_ALREADY_AUDITED,
          `期间 ${valid.period} 已审核，禁止登记新税票`,
          { period: valid.period },
        );
      }

      const duplicated = data.invoices.some(
        (inv) => inv.invoiceNo === valid.invoiceNo && inv.period === valid.period,
      );
      if (duplicated) {
        throw new InvoicingError(
          InvoicingErrorCode.E_DUPLICATE_INVOICE,
          `发票号 ${valid.invoiceNo} 在期间 ${valid.period} 已登记`,
          { invoiceNo: valid.invoiceNo, period: valid.period },
        );
      }

      return repo.registerInvoice(valid);
    },

    async audit(input: unknown): Promise<PeriodAuditRecord> {
      const valid = validateAuditInput(input);
      const data = await repo.fetchPageData();

      const period = data.periods.find((p) => p.period === valid.period);
      if (period?.audited) {
        throw new InvoicingError(
          InvoicingErrorCode.E_PERIOD_ALREADY_AUDITED,
          `期间 ${valid.period} 已审核，不可重复审核`,
          { period: valid.period },
        );
      }

      return repo.auditPeriod(valid);
    },
  };
}

/* ------------------------------------------------------------------ */
/* handler：入参校验 + 编排（供 UI 调用）                              */
/* ------------------------------------------------------------------ */

export interface InvoicingHandler {
  handleLoad(): Promise<InvoicingPageData>;
  handleRegister(input: unknown): Promise<InvoiceRecord>;
  handleAudit(input: unknown): Promise<PeriodAuditRecord>;
}

export function createInvoicingHandler(service: InvoicingService): InvoicingHandler {
  return {
    async handleLoad(): Promise<InvoicingPageData> {
      return service.load();
    },
    async handleRegister(input: unknown): Promise<InvoiceRecord> {
      return service.register(input);
    },
    async handleAudit(input: unknown): Promise<PeriodAuditRecord> {
      return service.audit(input);
    },
  };
}

/* ------------------------------------------------------------------ */
/* React 页面组件                                                      */
/* ------------------------------------------------------------------ */

export interface InvoicingPageProps {
  /** 可注入的 HTTP 客户端（默认使用真 API 客户端） */
  http?: HttpClient;
}

const STATUS_LABEL: Record<InvoiceStatus, string> = {
  draft: '草稿',
  registered: '已登记',
  audited: '已审核',
  rejected: '已驳回',
};

export function InvoicingPage(props: InvoicingPageProps): React.ReactElement {
  const handler = useMemo<InvoicingHandler>(() => {
    const http = props.http ?? createDefaultHttpClient();
    return createInvoicingHandler(createInvoicingService(createInvoicingRepo(http)));
  }, [props.http]);

  const [data, setData] = useState<InvoicingPageData>({ invoices: [], periods: [] });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');

  const [form, setForm] = useState<RegisterInvoiceInput>({
    invoiceNo: '',
    period: '',
    amount: 0,
    taxRate: 0.06,
    remark: '',
  });
  const [auditPeriod, setAuditPeriod] = useState<string>('');
  const [auditedBy, setAuditedBy] = useState<string>('');

  const reload = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const next = await handler.handleLoad();
      setData(next);
    } catch (err) {
      setError(err instanceof InvoicingError ? `${err.code}: ${err.message}` : String(err));
    } finally {
      setLoading(false);
    }
  }, [handler]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const onRegister = useCallback(
    async (e: React.FormEvent): Promise<void> => {
      e.preventDefault();
      setError('');
      setNotice('');
      try {
        const created = await handler.handleRegister({
          invoiceNo: form.invoiceNo.trim(),
          period: form.period.trim(),
          amount: Number(form.amount),
          taxRate: Number(form.taxRate),
          remark: form.remark?.trim() ? form.remark.trim() : undefined,
        });
        setNotice(`税票 ${created.invoiceNo} 登记成功`);
        setForm({ invoiceNo: '', period: '', amount: 0, taxRate: 0.06, remark: '' });
        await reload();
      } catch (err) {
        setError(err instanceof InvoicingError ? `${err.code}: ${err.message}` : String(err));
      }
    },
    [handler, form, reload],
  );

  const onAudit = useCallback(
    async (e: React.FormEvent): Promise<void> => {
      e.preventDefault();
      setError('');
      setNotice('');
      try {
        const result = await handler.handleAudit({
          period: auditPeriod.trim(),
          auditedBy: auditedBy.trim(),
        });
        setNotice(`期间 ${result.period} 审核完成`);
        setAuditPeriod('');
        setAuditedBy('');
        await reload();
      } catch (err) {
        setError(err instanceof InvoicingError ? `${err.code}: ${err.message}` : String(err));
      }
    },
    [handler, auditPeriod, auditedBy, reload],
  );

  return (
    <div className="page-invoicing" data-testid="page-invoicing">
      <header className="page-invoicing__header">
        <h1>税票登记与期间审核</h1>
        <button type="button" onClick={() => void reload()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </header>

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

      <section className="page-invoicing__register">
        <h2>税票登记</h2>
        <form onSubmit={(e) => void onRegister(e)}>
          <label>
            发票号
            <input
              name="invoiceNo"
              value={form.invoiceNo}
              onChange={(e) => setForm({ ...form, invoiceNo: e.target.value })}
              placeholder="如 INV-2024-0001"
              required
            />
          </label>
          <label>
            所属期间
            <input
              name="period"
              value={form.period}
              onChange={(e) => setForm({ ...form, period: e.target.value })}
              placeholder="YYYY-MM"
              required
            />
          </label>
          <label>
            金额
            <input
              name="amount"
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
              required
            />
          </label>
          <label>
            税率
            <input
              name="taxRate"
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={form.taxRate}
              onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })}
              required
            />
          </label>
          <label>
            备注
            <input
              name="remark"
              value={form.remark ?? ''}
              onChange={(e) => setForm({ ...form, remark: e.target.value })}
            />
          </label>
          <button type="submit">登记</button>
        </form>
      </section>

      <section className="page-invoicing__audit">
        <h2>期间审核</h2>
        <form onSubmit={(e) => void onAudit(e)}>
          <label>
            期间
            <input
              name="auditPeriod"
              value={auditPeriod}
              onChange={(e) => setAuditPeriod(e.target.value)}
              placeholder="YYYY-MM"
              required
            />
          </label>
          <label>
            审核人
            <input
              name="auditedBy"
              value={auditedBy}
              onChange={(e) => setAuditedBy(e.target.value)}
              required
            />
          </label>
          <button type="submit">审核</button>
        </form>
      </section>

      <section className="page-invoicing__invoices">
        <h2>税票列表</h2>
        <table>
          <thead>
            <tr>
              <th>发票号</th>
              <th>期间</th>
              <th>金额</th>
              <th>税率</th>
              <th>状态</th>
              <th>登记时间</th>
            </tr>
          </thead>
          <tbody>
            {data.invoices.length === 0 ? (
              <tr>
                <td colSpan={6}>暂无税票</td>
              </tr>
            ) : (
              data.invoices.map((inv) => (
                <tr key={inv.id}>
                  <td>{inv.invoiceNo}</td>
                  <td>{inv.period}</td>
                  <td>{inv.amount.toFixed(2)}</td>
                  <td>{(inv.taxRate * 100).toFixed(2)}%</td>
                  <td>{STATUS_LABEL[inv.status] ?? inv.status}</td>
                  <td>{inv.registeredAt}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <section className="page-invoicing__periods">
        <h2>期间状态</h2>
        <ul>
          {data.periods.length === 0 ? (
            <li>暂无期间</li>
          ) : (
            data.periods.map((p) => (
              <li key={p.period}>
                {p.period} — {p.audited ? `已审核（${p.auditedBy ?? '-'}）` : '未审核'}
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}

export default InvoicingPage;
