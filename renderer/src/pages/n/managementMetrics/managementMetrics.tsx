import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * N.page.managementMetrics —— 经营指标概览页面
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面结构：KPI 卡片区 + 指标趋势表 + 刷新/错误态。
 */

// ---------------------------------------------------------------------------
// 类型定义（与后端 /api/n/management-metrics 返回结构对齐）
// ---------------------------------------------------------------------------

export interface MetricItem {
  /** 指标编码，如 revenue / grossMargin / orderCount */
  code: string;
  /** 指标名称 */
  name: string;
  /** 当前值 */
  value: number;
  /** 单位，如 元 / % / 单 */
  unit: string;
  /** 环比变化率（百分比，可为负） */
  changeRate: number;
  /** 统计周期，如 2024-06 */
  period: string;
}

export interface ManagementMetricsResponse {
  /** 统计周期 */
  period: string;
  /** 指标列表 */
  items: MetricItem[];
  /** 数据生成时间（ISO 字符串） */
  generatedAt: string;
}

/** 页面级错误码 */
export type MetricsErrorCode =
  | 'INVALID_PERIOD'
  | 'NETWORK_ERROR'
  | 'BAD_RESPONSE'
  | 'UNKNOWN';

export interface MetricsError {
  code: MetricsErrorCode;
  message: string;
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责：入参校验 + 错误码）
// ---------------------------------------------------------------------------

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validatePeriod(period: string): MetricsError | null {
  if (typeof period !== 'string' || period.length === 0) {
    return { code: 'INVALID_PERIOD', message: '统计周期不能为空' };
  }
  if (!PERIOD_PATTERN.test(period)) {
    return { code: 'INVALID_PERIOD', message: `统计周期格式非法：${period}，应为 YYYY-MM` };
  }
  return null;
}

// ---------------------------------------------------------------------------
// HTTP 客户端（T-D2-api-client 约定：fetch 封装，返回 JSON）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

/** 默认客户端：基于全局 fetch，接真 API。 */
export const defaultHttpClient: HttpClient = {
  async get<T>(path: string, query?: Record<string, string>): Promise<T> {
    const qs = query
      ? '?' +
        Object.entries(query)
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
          .join('&')
      : '';
    const res = await fetch(`${path}${qs}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return (await res.json()) as T;
  },
};

// ---------------------------------------------------------------------------
// service 层：业务编排 + 响应校验
// ---------------------------------------------------------------------------

export const MANAGEMENT_METRICS_API = '/api/n/management-metrics';

export function isManagementMetricsResponse(
  value: unknown,
): value is ManagementMetricsResponse {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  if (typeof v.period !== 'string') return false;
  if (typeof v.generatedAt !== 'string') return false;
  if (!Array.isArray(v.items)) return false;
  return v.items.every((it) => {
    if (typeof it !== 'object' || it === null) return false;
    const m = it as Record<string, unknown>;
    return (
      typeof m.code === 'string' &&
      typeof m.name === 'string' &&
      typeof m.value === 'number' &&
      typeof m.unit === 'string' &&
      typeof m.changeRate === 'number' &&
      typeof m.period === 'string'
    );
  });
}

export async function fetchManagementMetrics(
  client: HttpClient,
  period: string,
): Promise<ManagementMetricsResponse> {
  const invalid = validatePeriod(period);
  if (invalid) {
    throw new MetricsServiceError(invalid.code, invalid.message);
  }
  let raw: unknown;
  try {
    raw = await client.get<unknown>(MANAGEMENT_METRICS_API, { period });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new MetricsServiceError('NETWORK_ERROR', `获取经营指标失败：${msg}`);
  }
  if (!isManagementMetricsResponse(raw)) {
    throw new MetricsServiceError('BAD_RESPONSE', '经营指标响应结构非法');
  }
  return raw;
}

export class MetricsServiceError extends Error {
  readonly code: MetricsErrorCode;
  constructor(code: MetricsErrorCode, message: string) {
    super(message);
    this.name = 'MetricsServiceError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function formatValue(value: number, unit: string): string {
  if (unit === '%') {
    return `${value.toFixed(2)}%`;
  }
  if (unit === '元') {
    return `${value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} 元`;
  }
  return `${value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} ${unit}`;
}

export function formatChangeRate(rate: number): string {
  const sign = rate > 0 ? '+' : '';
  return `${sign}${rate.toFixed(2)}%`;
}

export function changeTone(rate: number): 'up' | 'down' | 'flat' {
  if (rate > 0) return 'up';
  if (rate < 0) return 'down';
  return 'flat';
}

/** 生成默认统计周期（当前月，YYYY-MM） */
export function currentPeriod(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface ManagementMetricsPageProps {
  /** 注入的 HTTP 客户端，默认使用真实 fetch 客户端 */
  client?: HttpClient;
  /** 初始统计周期，默认当前月 */
  initialPeriod?: string;
}

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: ManagementMetricsResponse }
  | { status: 'error'; error: MetricsError };

export function ManagementMetricsPage(
  props: ManagementMetricsPageProps,
): React.ReactElement {
  const client = props.client ?? defaultHttpClient;
  const [period, setPeriod] = useState<string>(
    props.initialPeriod ?? currentPeriod(),
  );
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const load = useCallback(
    async (targetPeriod: string) => {
      const invalid = validatePeriod(targetPeriod);
      if (invalid) {
        setState({ status: 'error', error: invalid });
        return;
      }
      setState({ status: 'loading' });
      try {
        const data = await fetchManagementMetrics(client, targetPeriod);
        setState({ status: 'success', data });
      } catch (err) {
        if (err instanceof MetricsServiceError) {
          setState({ status: 'error', error: { code: err.code, message: err.message } });
        } else {
          const msg = err instanceof Error ? err.message : String(err);
          setState({ status: 'error', error: { code: 'UNKNOWN', message: msg } });
        }
      }
    },
    [client],
  );

  useEffect(() => {
    void load(period);
    // 仅在挂载时按初始周期加载，后续由用户操作触发
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const items = useMemo<MetricItem[]>(() => {
    return state.status === 'success' ? state.data.items : [];
  }, [state]);

  return (
    <section
      className="n-page n-management-metrics"
      data-testid="management-metrics-page"
      aria-label="经营指标概览"
    >
      <header className="n-page__header">
        <h1 className="n-page__title">经营指标概览</h1>
        <div className="n-page__toolbar">
          <label htmlFor="metrics-period">统计周期</label>
          <input
            id="metrics-period"
            data-testid="metrics-period-input"
            type="month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          />
          <button
            type="button"
            data-testid="metrics-refresh"
            onClick={() => void load(period)}
            disabled={state.status === 'loading'}
          >
            {state.status === 'loading' ? '加载中…' : '刷新'}
          </button>
        </div>
      </header>

      {state.status === 'error' && (
        <div className="n-page__error" role="alert" data-testid="metrics-error">
          <span data-testid="metrics-error-code">[{state.error.code}]</span>{' '}
          <span data-testid="metrics-error-message">{state.error.message}</span>
        </div>
      )}

      {state.status === 'success' && (
        <>
          <div className="n-metrics__meta" data-testid="metrics-meta">
            周期 {state.data.period} · 生成于 {state.data.generatedAt}
          </div>
          <div className="n-metrics__cards" data-testid="metrics-cards">
            {items.map((item) => (
              <article
                key={item.code}
                className="n-metrics__card"
                data-testid={`metric-card-${item.code}`}
              >
                <h2 className="n-metrics__card-name">{item.name}</h2>
                <p className="n-metrics__card-value">
                  {formatValue(item.value, item.unit)}
                </p>
                <p
                  className={`n-metrics__card-change n-metrics__card-change--${changeTone(
                    item.changeRate,
                  )}`}
                  data-testid={`metric-change-${item.code}`}
                >
                  环比 {formatChangeRate(item.changeRate)}
                </p>
              </article>
            ))}
          </div>
          <table className="n-metrics__table" data-testid="metrics-table">
            <thead>
              <tr>
                <th>指标</th>
                <th>当前值</th>
                <th>环比</th>
                <th>周期</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.code} data-testid={`metric-row-${item.code}`}>
                  <td>{item.name}</td>
                  <td>{formatValue(item.value, item.unit)}</td>
                  <td>{formatChangeRate(item.changeRate)}</td>
                  <td>{item.period}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

export default ManagementMetricsPage;
