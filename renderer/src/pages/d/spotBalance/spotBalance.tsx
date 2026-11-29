import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface SpotBalanceRow {
  symbol: string;
  currency: string;
  available: number;
  frozen: number;
  total: number;
  updatedAt: string;
}

export interface SpotBalanceSummary {
  totalAvailable: number;
  totalFrozen: number;
  totalBalance: number;
  currencyCount: number;
}

export interface SpotBalanceResponse {
  date: string;
  rows: SpotBalanceRow[];
  summary: SpotBalanceSummary;
}

export type SpotBalanceErrorCode =
  | 'INVALID_DATE'
  | 'NETWORK_ERROR'
  | 'HTTP_ERROR'
  | 'INVALID_RESPONSE';

export interface SpotBalanceError {
  code: SpotBalanceErrorCode;
  message: string;
  status?: number;
}

export interface SpotBalanceClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

export interface SpotBalancePageProps {
  client: SpotBalanceClient;
  initialDate?: string;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }
  return parsed.toISOString().slice(0, 10) === value;
}

export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function validateResponse(payload: unknown): SpotBalanceResponse {
  if (typeof payload !== 'object' || payload === null) {
    throw { code: 'INVALID_RESPONSE', message: '响应不是对象' } as SpotBalanceError;
  }
  const record = payload as Record<string, unknown>;
  if (typeof record.date !== 'string' || !isValidDate(record.date)) {
    throw { code: 'INVALID_RESPONSE', message: '响应缺少合法 date' } as SpotBalanceError;
  }
  if (!Array.isArray(record.rows)) {
    throw { code: 'INVALID_RESPONSE', message: '响应缺少 rows 数组' } as SpotBalanceError;
  }
  const rows: SpotBalanceRow[] = record.rows.map((item, index) => {
    if (typeof item !== 'object' || item === null) {
      throw { code: 'INVALID_RESPONSE', message: `rows[${index}] 非法` } as SpotBalanceError;
    }
    const row = item as Record<string, unknown>;
    if (
      typeof row.symbol !== 'string' ||
      typeof row.currency !== 'string' ||
      !isFiniteNumber(row.available) ||
      !isFiniteNumber(row.frozen) ||
      !isFiniteNumber(row.total) ||
      typeof row.updatedAt !== 'string'
    ) {
      throw { code: 'INVALID_RESPONSE', message: `rows[${index}] 字段非法` } as SpotBalanceError;
    }
    return {
      symbol: row.symbol,
      currency: row.currency,
      available: row.available,
      frozen: row.frozen,
      total: row.total,
      updatedAt: row.updatedAt,
    };
  });
  const summaryRaw = record.summary;
  if (typeof summaryRaw !== 'object' || summaryRaw === null) {
    throw { code: 'INVALID_RESPONSE', message: '响应缺少 summary' } as SpotBalanceError;
  }
  const summary = summaryRaw as Record<string, unknown>;
  if (
    !isFiniteNumber(summary.totalAvailable) ||
    !isFiniteNumber(summary.totalFrozen) ||
    !isFiniteNumber(summary.totalBalance) ||
    !isFiniteNumber(summary.currencyCount)
  ) {
    throw { code: 'INVALID_RESPONSE', message: 'summary 字段非法' } as SpotBalanceError;
  }
  return {
    date: record.date,
    rows,
    summary: {
      totalAvailable: summary.totalAvailable,
      totalFrozen: summary.totalFrozen,
      totalBalance: summary.totalBalance,
      currencyCount: summary.currencyCount,
    },
  };
}

export async function fetchSpotBalance(
  client: SpotBalanceClient,
  date: string,
): Promise<SpotBalanceResponse> {
  if (!isValidDate(date)) {
    throw { code: 'INVALID_DATE', message: `非法日期: ${date}` } as SpotBalanceError;
  }
  let payload: unknown;
  try {
    payload = await client.get<unknown>('/api/tnet/spot-balance', { date });
  } catch (error) {
    const err = error as { status?: number; message?: string };
    throw {
      code: 'NETWORK_ERROR',
      message: err?.message ?? '网络请求失败',
      status: err?.status,
    } as SpotBalanceError;
  }
  return validateResponse(payload);
}

function formatAmount(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 8,
  });
}

export function SpotBalancePage(props: SpotBalancePageProps): React.ReactElement {
  const { client, initialDate } = props;
  const [date, setDate] = useState<string>(initialDate ?? todayUtc());
  const [data, setData] = useState<SpotBalanceResponse | null>(null);
  const [error, setError] = useState<SpotBalanceError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const load = useCallback(
    async (targetDate: string) => {
      if (!isValidDate(targetDate)) {
        setError({ code: 'INVALID_DATE', message: `非法日期: ${targetDate}` });
        setData(null);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const result = await fetchSpotBalance(client, targetDate);
        setData(result);
      } catch (caught) {
        const err = caught as SpotBalanceError;
        setError({
          code: err.code ?? 'NETWORK_ERROR',
          message: err.message ?? '加载失败',
          status: err.status,
        });
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  useEffect(() => {
    void load(date);
  }, [load, date]);

  const rows = useMemo(() => data?.rows ?? [], [data]);

  return (
    <div className="spot-balance-page" data-testid="spot-balance-page">
      <header className="spot-balance-header">
        <h1>现货平衡（当日）</h1>
        <div className="spot-balance-filter">
          <label htmlFor="spot-balance-date">日期</label>
          <input
            id="spot-balance-date"
            data-testid="date-input"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
          <button
            type="button"
            data-testid="refresh-button"
            onClick={() => void load(date)}
            disabled={loading}
          >
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="spot-balance-error" data-testid="error-banner" role="alert">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {data ? (
        <section className="spot-balance-summary" data-testid="summary">
          <div className="summary-item">
            <span className="summary-label">可用合计</span>
            <span className="summary-value" data-testid="summary-available">
              {formatAmount(data.summary.totalAvailable)}
            </span>
          </div>
          <div className="summary-item">
            <span className="summary-label">冻结合计</span>
            <span className="summary-value" data-testid="summary-frozen">
              {formatAmount(data.summary.totalFrozen)}
            </span>
          </div>
          <div className="summary-item">
            <span className="summary-label">总余额</span>
            <span className="summary-value" data-testid="summary-total">
              {formatAmount(data.summary.totalBalance)}
            </span>
          </div>
          <div className="summary-item">
            <span className="summary-label">币种数</span>
            <span className="summary-value" data-testid="summary-count">
              {data.summary.currencyCount}
            </span>
          </div>
        </section>
      ) : null}

      <table className="spot-balance-table" data-testid="balance-table">
        <thead>
          <tr>
            <th>交易对</th>
            <th>币种</th>
            <th>可用</th>
            <th>冻结</th>
            <th>合计</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={6} data-testid="empty-row">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={`${row.symbol}-${row.currency}`} data-testid={`row-${row.symbol}`}>
                <td>{row.symbol}</td>
                <td>{row.currency}</td>
                <td>{formatAmount(row.available)}</td>
                <td>{formatAmount(row.frozen)}</td>
                <td>{formatAmount(row.total)}</td>
                <td>{row.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default SpotBalancePage;
