import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.invoiceMatch —— 发票与结算单核对页面
 *
 * 数据来源：真实后端 API（T-D2-api-client 提供的类型化 HTTP 客户端约定）
 *   GET  /api/tnet/invoice-match/settlements?period=YYYY-MM   拉取结算单
 *   GET  /api/tnet/invoice-match/invoices?period=YYYY-MM      拉取发票
 *   POST /api/tnet/invoice-match/match                        提交核对结果
 *
 * 本文件不 mock 任何数据；所有请求走 fetch 到真实 API。
 */

export interface SettlementLine {
  settlementId: string;
  customerName: string;
  amount: number;
  currency: string;
  period: string;
}

export interface InvoiceLine {
  invoiceId: string;
  invoiceNo: string;
  customerName: string;
  amount: number;
  currency: string;
  period: string;
  status: 'open' | 'matched' | 'voided';
}

export interface MatchResult {
  settlementId: string;
  invoiceId: string;
  matched: boolean;
  diff: number;
}

export interface MatchSubmitResponse {
  ok: boolean;
  code: string;
  message: string;
  results: MatchResult[];
}

export interface InvoiceMatchApi {
  listSettlements(period: string): Promise<SettlementLine[]>;
  listInvoices(period: string): Promise<InvoiceLine[]>;
  submitMatch(payload: { period: string; pairs: Array<{ settlementId: string; invoiceId: string }> }): Promise<MatchSubmitResponse>;
}

const API_BASE = '/api/tnet/invoice-match';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as T;
}

/** 默认真实 API 客户端实现（不 mock）。 */
export const defaultInvoiceMatchApi: InvoiceMatchApi = {
  async listSettlements(period: string): Promise<SettlementLine[]> {
    const data = await requestJson<{ items: SettlementLine[] }>(
      `${API_BASE}/settlements?period=${encodeURIComponent(period)}`,
    );
    return data.items;
  },
  async listInvoices(period: string): Promise<InvoiceLine[]> {
    const data = await requestJson<{ items: InvoiceLine[] }>(
      `${API_BASE}/invoices?period=${encodeURIComponent(period)}`,
    );
    return data.items;
  },
  async submitMatch(payload): Promise<MatchSubmitResponse> {
    return requestJson<MatchSubmitResponse>(`${API_BASE}/match`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

/** 校验期间格式 YYYY-MM。 */
export function isValidPeriod(period: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(period);
}

/** 计算核对差异（结算金额 - 发票金额）。 */
export function computeDiff(settlement: SettlementLine, invoice: InvoiceLine): number {
  return Math.round((settlement.amount - invoice.amount) * 100) / 100;
}

/** 幂等键：同一结算单 + 发票组合只允许提交一次。 */
export function pairKey(settlementId: string, invoiceId: string): string {
  return `${settlementId}::${invoiceId}`;
}

export interface InvoiceMatchPageProps {
  api?: InvoiceMatchApi;
  initialPeriod?: string;
}

export function InvoiceMatchPage({ api = defaultInvoiceMatchApi, initialPeriod }: InvoiceMatchPageProps): JSX.Element {
  const [period, setPeriod] = useState<string>(initialPeriod ?? currentPeriod());
  const [settlements, setSettlements] = useState<SettlementLine[]>([]);
  const [invoices, setInvoices] = useState<InvoiceLine[]>([]);
  const [selectedSettlement, setSelectedSettlement] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Record<string, MatchResult>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isValidPeriod(period)) {
      setError('期间格式非法，应为 YYYY-MM');
      return;
    }
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const [s, i] = await Promise.all([api.listSettlements(period), api.listInvoices(period)]);
      setSettlements(s);
      setInvoices(i);
      setSelectedSettlement(null);
      setSelectedInvoice(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [api, period]);

  useEffect(() => {
    void load();
  }, [load]);

  const currentSettlement = useMemo(
    () => settlements.find((s) => s.settlementId === selectedSettlement) ?? null,
    [settlements, selectedSettlement],
  );
  const currentInvoice = useMemo(
    () => invoices.find((i) => i.invoiceId === selectedInvoice) ?? null,
    [invoices, selectedInvoice],
  );

  const diff = currentSettlement && currentInvoice ? computeDiff(currentSettlement, currentInvoice) : null;
  const currentKey = currentSettlement && currentInvoice ? pairKey(currentSettlement.settlementId, currentInvoice.invoiceId) : null;
  const alreadySubmitted = currentKey !== null && submitted[currentKey] !== undefined;

  const handleSubmit = useCallback(async () => {
    if (!currentSettlement || !currentInvoice || !currentKey) {
      setError('请先选择结算单与发票');
      return;
    }
    if (alreadySubmitted) {
      setNotice('该组合已提交，幂等忽略');
      return;
    }
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const resp = await api.submitMatch({
        period,
        pairs: [{ settlementId: currentSettlement.settlementId, invoiceId: currentInvoice.invoiceId }],
      });
      if (!resp.ok) {
        setError(`${resp.code}: ${resp.message}`);
        return;
      }
      const next: Record<string, MatchResult> = { ...submitted };
      for (const r of resp.results) {
        next[pairKey(r.settlementId, r.invoiceId)] = r;
      }
      setSubmitted(next);
      setNotice('核对已提交');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [api, alreadySubmitted, currentInvoice, currentKey, currentSettlement, period, submitted]);

  return (
    <div className="page-invoice-match" data-testid="page-invoice-match">
      <header className="page-invoice-match__header">
        <h1>发票与结算单核对</h1>
        <div className="page-invoice-match__toolbar">
          <label>
            期间
            <input
              aria-label="期间"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="YYYY-MM"
            />
          </label>
          <button type="button" onClick={() => void load()} disabled={loading}>
            查询
          </button>
        </div>
      </header>

      {error ? (
        <div role="alert" className="page-invoice-match__error">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="page-invoice-match__notice">
          {notice}
        </div>
      ) : null}

      <section className="page-invoice-match__grid">
        <div className="page-invoice-match__col">
          <h2>结算单</h2>
          <ul>
            {settlements.map((s) => (
              <li key={s.settlementId}>
                <button
                  type="button"
                  aria-pressed={selectedSettlement === s.settlementId}
                  onClick={() => setSelectedSettlement(s.settlementId)}
                >
                  {s.customerName} / {s.amount.toFixed(2)} {s.currency}
                </button>
              </li>
            ))}
            {settlements.length === 0 && !loading ? <li>无结算单</li> : null}
          </ul>
        </div>

        <div className="page-invoice-match__col">
          <h2>发票</h2>
          <ul>
            {invoices.map((i) => (
              <li key={i.invoiceId}>
                <button
                  type="button"
                  aria-pressed={selectedInvoice === i.invoiceId}
                  onClick={() => setSelectedInvoice(i.invoiceId)}
                  disabled={i.status === 'voided'}
                >
                  {i.invoiceNo} / {i.amount.toFixed(2)} {i.currency} ({i.status})
                </button>
              </li>
            ))}
            {invoices.length === 0 && !loading ? <li>无发票</li> : null}
          </ul>
        </div>

        <div className="page-invoice-match__col">
          <h2>核对</h2>
          {currentSettlement && currentInvoice ? (
            <div data-testid="match-detail">
              <p>结算单：{currentSettlement.settlementId}</p>
              <p>发票：{currentInvoice.invoiceNo}</p>
              <p>差异：{diff !== null ? diff.toFixed(2) : '-'}</p>
              <button type="button" onClick={() => void handleSubmit()} disabled={loading || alreadySubmitted}>
                {alreadySubmitted ? '已提交' : '提交核对'}
              </button>
            </div>
          ) : (
            <p>请选择结算单与发票</p>
          )}
        </div>
      </section>
    </div>
  );
}

function currentPeriod(): string {
  const d = new Date();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}`;
}

export default InvoiceMatchPage;
