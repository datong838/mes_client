import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

// 2026-12-22 前后承接链样式（全站 .doc-chain-links 范式；本页无独立 css，useEffect 内惰性注入）。
const CHAIN_CSS =
  '.page-invoice-match .doc-chain-links{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 8px;font-size:11.5px}' +
  '.page-invoice-match .doc-chain-links a{color:#27489c;text-decoration:none;white-space:nowrap}' +
  '.page-invoice-match .doc-chain-links a:hover{text-decoration:underline}';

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

export function InvoiceMatchPage({ api, initialPeriod }: InvoiceMatchPageProps): JSX.Element {
  // 路由挂载时会塞一个通用 client（没有 listSettlements 方法），只有真正实现了接口的才用
  const resolvedApi: InvoiceMatchApi =
    typeof (api as { listSettlements?: unknown } | undefined)?.listSettlements === 'function'
      ? (api as InvoiceMatchApi)
      : defaultInvoiceMatchApi;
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
      const [s, i] = await Promise.all([resolvedApi.listSettlements(period), resolvedApi.listInvoices(period)]);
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

  // 链样式惰性注入（模块级不碰 document）
  useEffect(() => {
    const el = document.createElement('style');
    el.textContent = CHAIN_CSS;
    document.head.append(el);
    return () => el.remove();
  }, []);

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
      const resp = await resolvedApi.submitMatch({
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
      {/* 2026-12-22 前后承接（锚 FIN-02 发票账款段）：上游结算来源（FIN-01），核对完转实际收付（FIN-04）。
          与链导航前后节点自洽；应付导入（同段族）走 tabs 已有入口。 */}
      <div className="doc-chain-links">
        <a href="#/page/sales-settlement">← 去结算来源与价税确认</a>
        <a href="#/page/payments">核对无误转实际收付 →</a>
      </div>
      <ProtoPage
        eyebrow="发票与结算单核对"
        title="发票与结算单核对"
        hint={
          <>
            <strong>开票不等于收钱，收钱不等于核销。</strong> 这页只做一件事：把结算单和发票对上，确认金额与币种一致。
            差异不为 0 时先别提交——先查是少开、多开还是币种折算错。
          </>
        }
        tabs={[
          { label: '应付款导入', path: '/page/payable-import' },
          { label: '发票与结算单核对（本步骤）', path: '/page/invoice-match', current: true },
          { label: '客户期初余额', path: '/page/opening-balance' },
          { label: '资金收付任务', path: '/finance/task-route' },
        ]}
        steps={[
          { title: '采购到货', owner: '收货岗' },
          { title: '发票核对', owner: '财务', state: 'current' },
          { title: '应付款登记', owner: '财务' },
          { title: '付款', owner: '出纳' },
          { title: '核销', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '结算单', value: `${settlements.length} 张` },
              { label: '发票', value: `${invoices.length} 张` },
              {
                label: '本次差异',
                value: diff === null ? '待选' : `${diff.toFixed(2)}`,
                tone: diff !== null && Math.abs(diff) > 0.01 ? 'amber' : 'green',
              },
            ]}
          />
        }
      >
        <div className="toolbar">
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

      {error ? (
        <div role="alert" className="notice">
          <span>{error}</span>
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="notice">
          <span>{notice}</span>
        </div>
      ) : null}

        <ProtoSection
          title="结算单与发票配对"
          meta={`${settlements.length} 张结算单 / ${invoices.length} 张发票`}
          bleed={false}
          lead="左边选结算单、中间选发票、右边看差异。已作废的发票不能选——选了也核不上。"
        >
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
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>差异必须为 0 才核得上。</strong> 少开、多开、币种折算错都会体现在这个差额上。有差额就提交，等于把一个错账标成「已核对」。
          </p>
          <p>
            <strong>作废发票不可选。</strong> 已作废的发票即使金额对得上也不能用来核销——用了会出现「发票已作废但账已核销」，审计一定追。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

function currentPeriod(): string {
  const d = new Date();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}`;
}

export default InvoiceMatchPage;
