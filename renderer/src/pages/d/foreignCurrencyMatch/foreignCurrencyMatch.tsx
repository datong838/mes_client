import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface ForeignCurrencyReceipt {
  id: string;
  receiptNo: string;
  customerName: string;
  currency: string;
  amount: number;
  exchangeRate: number;
  baseAmount: number;
  receiptDate: string;
  status: 'OPEN' | 'PARTIAL' | 'MATCHED';
}

export interface MatchCandidate {
  id: string;
  receiptId: string;
  invoiceNo: string;
  currency: string;
  invoiceAmount: number;
  matchedAmount: number;
  invoiceDate: string;
}

export interface MatchResult {
  receiptId: string;
  matchedTotal: number;
  remaining: number;
  status: 'OPEN' | 'PARTIAL' | 'MATCHED';
}

export interface ForeignCurrencyMatchApi {
  listReceipts(params: { keyword?: string; currency?: string }): Promise<ForeignCurrencyReceipt[]>;
  listCandidates(receiptId: string): Promise<MatchCandidate[]>;
  submitMatch(payload: { receiptId: string; candidateIds: string[] }): Promise<MatchResult>;
}

export interface ForeignCurrencyMatchPageProps {
  api: ForeignCurrencyMatchApi;
}

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';

export interface PageError {
  code: string;
  message: string;
}

const CURRENCIES = ['USD', 'EUR', 'HKD', 'JPY', 'GBP'] as const;

function toPageError(err: unknown, fallbackCode: string): PageError {
  if (err && typeof err === 'object') {
    const maybe = err as { code?: unknown; message?: unknown };
    const code = typeof maybe.code === 'string' && maybe.code.length > 0 ? maybe.code : fallbackCode;
    const message =
      typeof maybe.message === 'string' && maybe.message.length > 0 ? maybe.message : '请求失败，请稍后重试';
    return { code, message };
  }
  return { code: fallbackCode, message: '请求失败，请稍后重试' };
}

function formatMoney(value: number, currency: string): string {
  const fixed = Number.isFinite(value) ? value.toFixed(2) : '0.00';
  return `${currency} ${fixed}`;
}

export function ForeignCurrencyMatchPage(props: ForeignCurrencyMatchPageProps): JSX.Element {
  const { api } = props;

  const [keyword, setKeyword] = useState<string>('');
  const [currency, setCurrency] = useState<string>('');
  const [receipts, setReceipts] = useState<ForeignCurrencyReceipt[]>([]);
  const [receiptState, setReceiptState] = useState<LoadState>('idle');
  const [receiptError, setReceiptError] = useState<PageError | null>(null);

  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<MatchCandidate[]>([]);
  const [candidateState, setCandidateState] = useState<LoadState>('idle');
  const [candidateError, setCandidateError] = useState<PageError | null>(null);

  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<PageError | null>(null);
  const [lastResult, setLastResult] = useState<MatchResult | null>(null);

  const loadReceipts = useCallback(async (): Promise<void> => {
    setReceiptState('loading');
    setReceiptError(null);
    try {
      const params: { keyword?: string; currency?: string } = {};
      const trimmed = keyword.trim();
      if (trimmed.length > 0) {
        params.keyword = trimmed;
      }
      if (currency.length > 0) {
        params.currency = currency;
      }
      const rows = await api.listReceipts(params);
      setReceipts(Array.isArray(rows) ? rows : []);
      setReceiptState('ready');
    } catch (err) {
      setReceipts([]);
      setReceiptError(toPageError(err, 'RECEIPT_LIST_FAILED'));
      setReceiptState('error');
    }
  }, [api, keyword, currency]);

  useEffect(() => {
    void loadReceipts();
  }, [loadReceipts]);

  const loadCandidates = useCallback(
    async (receiptId: string): Promise<void> => {
      setCandidateState('loading');
      setCandidateError(null);
      setCheckedIds([]);
      setLastResult(null);
      setSubmitError(null);
      try {
        const rows = await api.listCandidates(receiptId);
        setCandidates(Array.isArray(rows) ? rows : []);
        setCandidateState('ready');
      } catch (err) {
        setCandidates([]);
        setCandidateError(toPageError(err, 'CANDIDATE_LIST_FAILED'));
        setCandidateState('error');
      }
    },
    [api],
  );

  const handleSelectReceipt = useCallback(
    (receiptId: string): void => {
      if (receiptId.length === 0) {
        setSelectedReceiptId(null);
        setCandidates([]);
        setCandidateState('idle');
        setCheckedIds([]);
        return;
      }
      setSelectedReceiptId(receiptId);
      void loadCandidates(receiptId);
    },
    [loadCandidates],
  );

  const selectedReceipt = useMemo<ForeignCurrencyReceipt | null>(() => {
    if (selectedReceiptId === null) {
      return null;
    }
    return receipts.find((r) => r.id === selectedReceiptId) ?? null;
  }, [receipts, selectedReceiptId]);

  const toggleCandidate = useCallback((candidateId: string): void => {
    setCheckedIds((prev) =>
      prev.includes(candidateId) ? prev.filter((id) => id !== candidateId) : [...prev, candidateId],
    );
  }, []);

  const checkedTotal = useMemo<number>(() => {
    let total = 0;
    for (const c of candidates) {
      if (checkedIds.includes(c.id)) {
        total += c.invoiceAmount - c.matchedAmount;
      }
    }
    return total;
  }, [candidates, checkedIds]);

  const handleSubmit = useCallback(async (): Promise<void> => {
    if (selectedReceiptId === null) {
      setSubmitError({ code: 'RECEIPT_REQUIRED', message: '请先选择一笔外币收款单' });
      return;
    }
    if (checkedIds.length === 0) {
      setSubmitError({ code: 'CANDIDATE_REQUIRED', message: '请至少勾选一条待核销发票' });
      return;
    }
    if (submitting) {
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await api.submitMatch({ receiptId: selectedReceiptId, candidateIds: [...checkedIds] });
      setLastResult(result);
      setCheckedIds([]);
      await loadReceipts();
      await loadCandidates(selectedReceiptId);
    } catch (err) {
      setSubmitError(toPageError(err, 'MATCH_SUBMIT_FAILED'));
    } finally {
      setSubmitting(false);
    }
  }, [api, checkedIds, loadCandidates, loadReceipts, selectedReceiptId, submitting]);

  return (
    <div className="fc-match-page" data-testid="fc-match-page">
      <header className="fc-match-header">
        <h1>外币收款核销对照</h1>
        <p className="fc-match-subtitle">按币种筛选外币收款单，勾选发票完成核销对照</p>
      </header>

      <section className="fc-match-filters" data-testid="fc-match-filters">
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="收款单号 / 客户名称"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <label>
          币种
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="">全部</option>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => void loadReceipts()} disabled={receiptState === 'loading'}>
          {receiptState === 'loading' ? '查询中…' : '查询'}
        </button>
      </section>

      {receiptError !== null && (
        <div className="fc-match-error" role="alert" data-testid="receipt-error">
          [{receiptError.code}] {receiptError.message}
        </div>
      )}

      <section className="fc-match-receipts" data-testid="fc-match-receipts">
        <h2>外币收款单</h2>
        {receiptState === 'ready' && receipts.length === 0 && <p>暂无外币收款单</p>}
        {receipts.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>收款单号</th>
                <th>客户</th>
                <th>币种</th>
                <th>金额</th>
                <th>汇率</th>
                <th>本位币金额</th>
                <th>收款日期</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {receipts.map((r) => (
                <tr
                  key={r.id}
                  data-testid={`receipt-row-${r.id}`}
                  className={r.id === selectedReceiptId ? 'selected' : undefined}
                >
                  <td>{r.receiptNo}</td>
                  <td>{r.customerName}</td>
                  <td>{r.currency}</td>
                  <td>{formatMoney(r.amount, r.currency)}</td>
                  <td>{r.exchangeRate}</td>
                  <td>{formatMoney(r.baseAmount, 'CNY')}</td>
                  <td>{r.receiptDate}</td>
                  <td>{statusLabel(r.status)}</td>
                  <td>
                    <button type="button" onClick={() => handleSelectReceipt(r.id)}>
                      核销对照
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {selectedReceipt !== null && (
        <section className="fc-match-candidates" data-testid="fc-match-candidates">
          <h2>
            待核销发票 · {selectedReceipt.receiptNo}（{selectedReceipt.currency}）
          </h2>
          {candidateError !== null && (
            <div className="fc-match-error" role="alert" data-testid="candidate-error">
              [{candidateError.code}] {candidateError.message}
            </div>
          )}
          {candidateState === 'ready' && candidates.length === 0 && <p>该收款单暂无可核销发票</p>}
          {candidates.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>选择</th>
                  <th>发票号</th>
                  <th>币种</th>
                  <th>发票金额</th>
                  <th>已核销</th>
                  <th>可核销</th>
                  <th>发票日期</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((c) => {
                  const remaining = c.invoiceAmount - c.matchedAmount;
                  return (
                    <tr key={c.id} data-testid={`candidate-row-${c.id}`}>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`选择发票 ${c.invoiceNo}`}
                          checked={checkedIds.includes(c.id)}
                          onChange={() => toggleCandidate(c.id)}
                        />
                      </td>
                      <td>{c.invoiceNo}</td>
                      <td>{c.currency}</td>
                      <td>{formatMoney(c.invoiceAmount, c.currency)}</td>
                      <td>{formatMoney(c.matchedAmount, c.currency)}</td>
                      <td>{formatMoney(remaining, c.currency)}</td>
                      <td>{c.invoiceDate}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          <div className="fc-match-summary" data-testid="fc-match-summary">
            <span>已选 {checkedIds.length} 条</span>
            <span>合计可核销 {formatMoney(checkedTotal, selectedReceipt.currency)}</span>
          </div>

          {submitError !== null && (
            <div className="fc-match-error" role="alert" data-testid="submit-error">
              [{submitError.code}] {submitError.message}
            </div>
          )}

          {lastResult !== null && (
            <div className="fc-match-result" data-testid="match-result">
              核销成功：已核销 {formatMoney(lastResult.matchedTotal, selectedReceipt.currency)}，剩余{' '}
              {formatMoney(lastResult.remaining, selectedReceipt.currency)}，状态 {lastResult.status}
            </div>
          )}

          <button
            type="button"
            data-testid="submit-match"
            onClick={() => void handleSubmit()}
            disabled={submitting || checkedIds.length === 0}
          >
            {submitting ? '提交中…' : '提交核销'}
          </button>
        </section>
      )}
    </div>
  );
}

export default ForeignCurrencyMatchPage;
