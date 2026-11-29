import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.exposureReview — 铝材价格风险查看
 * 模块 TNET / 域 page
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateQuery / loadExposure）
 *  - service: 业务计算（computeRiskSummary / classifyRisk）
 *  - repo:    数据访问（fetchExposureFromApi，接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface ExposureQuery {
  /** 品种，例如 AL（铝） */
  symbol: string;
  /** 起始日期 YYYY-MM-DD */
  from: string;
  /** 结束日期 YYYY-MM-DD */
  to: string;
}

export interface ExposureRow {
  id: string;
  symbol: string;
  tradeDate: string;
  /** 现货价（元/吨） */
  spotPrice: number;
  /** 期货价（元/吨） */
  futuresPrice: number;
  /** 持仓量（吨） */
  positionTons: number;
}

export type RiskLevel = 'low' | 'medium' | 'high';

export interface ExposureItem extends ExposureRow {
  /** 基差 = 现货 - 期货 */
  basis: number;
  /** 敞口金额 = 基差 * 持仓量 */
  exposureAmount: number;
  riskLevel: RiskLevel;
}

export interface RiskSummary {
  totalExposure: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  maxAbsExposure: number;
}

export interface ExposureResult {
  items: ExposureItem[];
  summary: RiskSummary;
}

export type ExposureErrorCode =
  | 'INVALID_SYMBOL'
  | 'INVALID_DATE_RANGE'
  | 'NETWORK_ERROR'
  | 'BAD_RESPONSE';

export interface ExposureError {
  code: ExposureErrorCode;
  message: string;
}

export type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: ExposureResult }
  | { status: 'error'; error: ExposureError };

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

const SYMBOL_RE = /^[A-Z]{1,6}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateQuery(query: ExposureQuery): ExposureError | null {
  if (!SYMBOL_RE.test(query.symbol)) {
    return { code: 'INVALID_SYMBOL', message: '品种代码必须为 1-6 位大写字母' };
  }
  if (!DATE_RE.test(query.from) || !DATE_RE.test(query.to)) {
    return { code: 'INVALID_DATE_RANGE', message: '日期格式必须为 YYYY-MM-DD' };
  }
  if (query.from > query.to) {
    return { code: 'INVALID_DATE_RANGE', message: '起始日期不能晚于结束日期' };
  }
  return null;
}

// ---------------------------------------------------------------------------
// service: 业务计算
// ---------------------------------------------------------------------------

export function classifyRisk(exposureAmount: number): RiskLevel {
  const abs = Math.abs(exposureAmount);
  if (abs >= 5_000_000) return 'high';
  if (abs >= 1_000_000) return 'medium';
  return 'low';
}

export function computeRiskSummary(items: ExposureItem[]): RiskSummary {
  let totalExposure = 0;
  let highCount = 0;
  let mediumCount = 0;
  let lowCount = 0;
  let maxAbsExposure = 0;
  for (const item of items) {
    totalExposure += item.exposureAmount;
    if (item.riskLevel === 'high') highCount += 1;
    else if (item.riskLevel === 'medium') mediumCount += 1;
    else lowCount += 1;
    const abs = Math.abs(item.exposureAmount);
    if (abs > maxAbsExposure) maxAbsExposure = abs;
  }
  return { totalExposure, highCount, mediumCount, lowCount, maxAbsExposure };
}

export function buildExposureResult(rows: ExposureRow[]): ExposureResult {
  const items: ExposureItem[] = rows.map((row) => {
    const basis = row.spotPrice - row.futuresPrice;
    const exposureAmount = basis * row.positionTons;
    return { ...row, basis, exposureAmount, riskLevel: classifyRisk(exposureAmount) };
  });
  return { items, summary: computeRiskSummary(items) };
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真 API）
// ---------------------------------------------------------------------------

export interface HttpClientLike {
  get<T>(path: string, params?: Record<string, string>): Promise<T>;
}

interface RawExposureResponse {
  rows: ExposureRow[];
}

function isExposureRow(value: unknown): value is ExposureRow {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.symbol === 'string' &&
    typeof v.tradeDate === 'string' &&
    typeof v.spotPrice === 'number' &&
    typeof v.futuresPrice === 'number' &&
    typeof v.positionTons === 'number'
  );
}

export async function fetchExposureFromApi(
  client: HttpClientLike,
  query: ExposureQuery,
): Promise<ExposureRow[]> {
  const raw = await client.get<RawExposureResponse>('/api/tnet/exposure', {
    symbol: query.symbol,
    from: query.from,
    to: query.to,
  });
  if (!raw || !Array.isArray(raw.rows) || !raw.rows.every(isExposureRow)) {
    throw new Error('BAD_RESPONSE');
  }
  return raw.rows;
}

// ---------------------------------------------------------------------------
// handler: 编排
// ---------------------------------------------------------------------------

export async function loadExposure(
  client: HttpClientLike,
  query: ExposureQuery,
): Promise<ExposureResult> {
  const invalid = validateQuery(query);
  if (invalid) {
    throw new ExposureRequestError(invalid);
  }
  const rows = await fetchExposureFromApi(client, query);
  return buildExposureResult(rows);
}

export class ExposureRequestError extends Error {
  readonly code: ExposureErrorCode;
  constructor(error: ExposureError) {
    super(error.message);
    this.name = 'ExposureRequestError';
    this.code = error.code;
  }
}

// ---------------------------------------------------------------------------
// 默认 HTTP 客户端（基于 fetch，接真 API）
// ---------------------------------------------------------------------------

export function createFetchClient(baseUrl = ''): HttpClientLike {
  return {
    async get<T>(path: string, params?: Record<string, string>): Promise<T> {
      const url = new URL(path, baseUrl || 'http://localhost');
      if (params) {
        for (const [key, value] of Object.entries(params)) {
          url.searchParams.set(key, value);
        }
      }
      const target = baseUrl ? url.toString() : `${path}${url.search}`;
      const res = await fetch(target, { headers: { Accept: 'application/json' } });
      if (!res.ok) {
        throw new Error(`HTTP_${res.status}`);
      }
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// 工具
// ---------------------------------------------------------------------------

export function formatCurrency(value: number): string {
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ExposureReviewPageProps {
  client?: HttpClientLike;
  initialQuery?: ExposureQuery;
}

const RISK_LABEL: Record<RiskLevel, string> = {
  low: '低风险',
  medium: '中风险',
  high: '高风险',
};

const RISK_COLOR: Record<RiskLevel, string> = {
  low: '#2e7d32',
  medium: '#ed6c02',
  high: '#c62828',
};

export function ExposureReviewPage(props: ExposureReviewPageProps): React.ReactElement {
  const defaultClient = useMemo(() => props.client ?? createFetchClient(), [props.client]);
  const [symbol, setSymbol] = useState<string>(props.initialQuery?.symbol ?? 'AL');
  const [from, setFrom] = useState<string>(props.initialQuery?.from ?? daysAgoIso(30));
  const [to, setTo] = useState<string>(props.initialQuery?.to ?? todayIso());
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const runQuery = useCallback(
    async (query: ExposureQuery) => {
      const invalid = validateQuery(query);
      if (invalid) {
        setState({ status: 'error', error: invalid });
        return;
      }
      setState({ status: 'loading' });
      try {
        const data = await loadExposure(defaultClient, query);
        setState({ status: 'success', data });
      } catch (err) {
        if (err instanceof ExposureRequestError) {
          setState({ status: 'error', error: { code: err.code, message: err.message } });
        } else {
          const message = err instanceof Error ? err.message : '未知错误';
          setState({ status: 'error', error: { code: 'NETWORK_ERROR', message } });
        }
      }
    },
    [defaultClient],
  );

  useEffect(() => {
    void runQuery({ symbol, from, to });
    // 仅在挂载时自动加载一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void runQuery({ symbol: symbol.trim().toUpperCase(), from, to });
  };

  return (
    <div className="exposure-review-page" data-testid="exposure-review-page">
      <header className="exposure-review-header">
        <h1>铝材价格风险查看</h1>
        <p className="subtitle">TNET · 敞口与基差风险监控</p>
      </header>

      <form className="exposure-review-form" onSubmit={onSubmit} data-testid="exposure-form">
        <label>
          品种
          <input
            name="symbol"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            placeholder="AL"
            data-testid="input-symbol"
          />
        </label>
        <label>
          起始日期
          <input
            name="from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            data-testid="input-from"
          />
        </label>
        <label>
          结束日期
          <input
            name="to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            data-testid="input-to"
          />
        </label>
        <button type="submit" data-testid="btn-query">
          查询
        </button>
      </form>

      {state.status === 'loading' && (
        <div className="exposure-loading" data-testid="exposure-loading">
          加载中…
        </div>
      )}

      {state.status === 'error' && (
        <div className="exposure-error" role="alert" data-testid="exposure-error">
          [{state.error.code}] {state.error.message}
        </div>
      )}

      {state.status === 'success' && (
        <section className="exposure-result" data-testid="exposure-result">
          <div className="summary" data-testid="exposure-summary">
            <span>总敞口：{formatCurrency(state.data.summary.totalExposure)} 元</span>
            <span>高风险：{state.data.summary.highCount}</span>
            <span>中风险：{state.data.summary.mediumCount}</span>
            <span>低风险：{state.data.summary.lowCount}</span>
            <span>最大单笔敞口：{formatCurrency(state.data.summary.maxAbsExposure)} 元</span>
          </div>
          <table className="exposure-table" data-testid="exposure-table">
            <thead>
              <tr>
                <th>交易日</th>
                <th>品种</th>
                <th>现货价</th>
                <th>期货价</th>
                <th>基差</th>
                <th>持仓量(吨)</th>
                <th>敞口金额(元)</th>
                <th>风险等级</th>
              </tr>
            </thead>
            <tbody>
              {state.data.items.map((item) => (
                <tr key={item.id} data-testid={`row-${item.id}`}>
                  <td>{item.tradeDate}</td>
                  <td>{item.symbol}</td>
                  <td>{formatCurrency(item.spotPrice)}</td>
                  <td>{formatCurrency(item.futuresPrice)}</td>
                  <td>{formatCurrency(item.basis)}</td>
                  <td>{formatCurrency(item.positionTons)}</td>
                  <td>{formatCurrency(item.exposureAmount)}</td>
                  <td style={{ color: RISK_COLOR[item.riskLevel] }}>
                    {RISK_LABEL[item.riskLevel]}
                  </td>
                </tr>
              ))}
              {state.data.items.length === 0 && (
                <tr>
                  <td colSpan={8} data-testid="empty-row">
                    暂无数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

export default ExposureReviewPage;
