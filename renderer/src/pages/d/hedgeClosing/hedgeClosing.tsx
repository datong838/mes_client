import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface HedgeCloseLeg {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  closePrice: number;
  pnl: number;
}

export interface HedgeClosingRecord {
  tradeDate: string;
  legs: HedgeCloseLeg[];
  totalPnl: number;
  status: 'OPEN' | 'CLOSED';
}

export interface HedgeClosingApi {
  fetchClosing(tradeDate: string): Promise<HedgeClosingRecord>;
  submitClosing(tradeDate: string, idempotencyKey: string): Promise<HedgeClosingRecord>;
}

export interface HedgeClosingPageProps {
  api: HedgeClosingApi;
  initialTradeDate?: string;
}

export type PageErrorCode =
  | 'INVALID_TRADE_DATE'
  | 'FETCH_FAILED'
  | 'SUBMIT_FAILED'
  | 'DUPLICATE_SUBMIT';

export interface PageError {
  code: PageErrorCode;
  message: string;
}

const TRADE_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function validateTradeDate(value: string): PageError | null {
  if (!TRADE_DATE_PATTERN.test(value)) {
    return { code: 'INVALID_TRADE_DATE', message: '交易日格式必须为 YYYY-MM-DD' };
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    return { code: 'INVALID_TRADE_DATE', message: '交易日不是合法日期' };
  }
  return null;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatMoney(value: number): string {
  return value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function HedgeClosingPage(props: HedgeClosingPageProps): React.ReactElement {
  const { api, initialTradeDate } = props;
  const [tradeDate, setTradeDate] = useState<string>(initialTradeDate ?? todayIso());
  const [record, setRecord] = useState<HedgeClosingRecord | null>(null);
  const [error, setError] = useState<PageError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submittedKey, setSubmittedKey] = useState<string | null>(null);

  const load = useCallback(
    async (date: string): Promise<void> => {
      const invalid = validateTradeDate(date);
      if (invalid) {
        setError(invalid);
        setRecord(null);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await api.fetchClosing(date);
        setRecord(data);
      } catch (err) {
        setError({ code: 'FETCH_FAILED', message: (err as Error).message || '加载失败' });
        setRecord(null);
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void load(tradeDate);
  }, [load, tradeDate]);

  const handleSubmit = useCallback(async (): Promise<void> => {
    const invalid = validateTradeDate(tradeDate);
    if (invalid) {
      setError(invalid);
      return;
    }
    const idempotencyKey = `hedge-closing:${tradeDate}`;
    if (submittedKey === idempotencyKey) {
      setError({ code: 'DUPLICATE_SUBMIT', message: '该交易日已提交，请勿重复提交' });
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const data = await api.submitClosing(tradeDate, idempotencyKey);
      setRecord(data);
      setSubmittedKey(idempotencyKey);
    } catch (err) {
      setError({ code: 'SUBMIT_FAILED', message: (err as Error).message || '提交失败' });
    } finally {
      setSubmitting(false);
    }
  }, [api, tradeDate, submittedKey]);

  const legs = useMemo<HedgeCloseLeg[]>(() => record?.legs ?? [], [record]);

  return (
    <div className="page-hedge-closing" data-testid="page-hedge-closing">
      <header className="page-header">
        <h1>套保当日收盘整理</h1>
        <div className="toolbar">
          <label htmlFor="trade-date">交易日</label>
          <input
            id="trade-date"
            data-testid="trade-date-input"
            value={tradeDate}
            onChange={(e) => setTradeDate(e.target.value)}
            placeholder="YYYY-MM-DD"
          />
          <button type="button" data-testid="reload-btn" onClick={() => void load(tradeDate)} disabled={loading}>
            {loading ? '加载中…' : '刷新'}
          </button>
          <button
            type="button"
            data-testid="submit-btn"
            onClick={() => void handleSubmit()}
            disabled={submitting || loading}
          >
            {submitting ? '提交中…' : '提交收盘整理'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="error-banner" data-testid="error-banner" data-code={error.code}>
          [{error.code}] {error.message}
        </div>
      ) : null}

      <section className="summary" data-testid="summary">
        <span>交易日：{record?.tradeDate ?? tradeDate}</span>
        <span>状态：{record?.status ?? '—'}</span>
        <span>合计盈亏：{record ? formatMoney(record.totalPnl) : '—'}</span>
      </section>

      <table className="legs-table" data-testid="legs-table">
        <thead>
          <tr>
            <th>合约</th>
            <th>方向</th>
            <th>数量</th>
            <th>开仓价</th>
            <th>收盘价</th>
            <th>盈亏</th>
          </tr>
        </thead>
        <tbody>
          {legs.length === 0 ? (
            <tr>
              <td colSpan={6} data-testid="empty-row">
                暂无数据
              </td>
            </tr>
          ) : (
            legs.map((leg) => (
              <tr key={leg.id} data-testid={`leg-row-${leg.id}`}>
                <td>{leg.symbol}</td>
                <td>{leg.side}</td>
                <td>{leg.quantity}</td>
                <td>{formatMoney(leg.price)}</td>
                <td>{formatMoney(leg.closePrice)}</td>
                <td>{formatMoney(leg.pnl)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default HedgeClosingPage;
