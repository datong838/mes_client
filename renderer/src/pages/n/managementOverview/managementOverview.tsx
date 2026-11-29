import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * N.page.managementOverview —— 经营指标与风险总览页
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（真 API，不 mock）。
 * 页面结构：KPI 指标卡 + 风险列表 + 刷新/重试。
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export interface KpiMetric {
  /** 指标唯一键 */
  key: string;
  /** 指标名称 */
  label: string;
  /** 当前值 */
  value: number;
  /** 单位，如 '万元' / '%' / '单' */
  unit: string;
  /** 环比变化百分比，正为增长 */
  changePct: number;
}

export type RiskLevel = 'high' | 'medium' | 'low';

export interface RiskItem {
  id: string;
  title: string;
  level: RiskLevel;
  /** 所属业务域 */
  domain: string;
  /** ISO 时间字符串 */
  detectedAt: string;
}

export interface ManagementOverviewPayload {
  metrics: KpiMetric[];
  risks: RiskItem[];
  /** ISO 时间字符串 */
  generatedAt: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 实现并注入） */
export interface ApiClient {
  get<T>(path: string, init?: { signal?: AbortSignal }): Promise<T>;
}

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const ManagementOverviewErrorCode = {
  INVALID_CLIENT: 'MGMT_OVERVIEW_INVALID_CLIENT',
  INVALID_RESPONSE: 'MGMT_OVERVIEW_INVALID_RESPONSE',
  FETCH_FAILED: 'MGMT_OVERVIEW_FETCH_FAILED',
} as const;

export type ManagementOverviewErrorCodeType =
  (typeof ManagementOverviewErrorCode)[keyof typeof ManagementOverviewErrorCode];

export class ManagementOverviewError extends Error {
  public readonly code: ManagementOverviewErrorCodeType;

  constructor(code: ManagementOverviewErrorCodeType, message: string) {
    super(message);
    this.name = 'ManagementOverviewError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* 入参校验 + 响应校验（service 层）                                    */
/* ------------------------------------------------------------------ */

export const MANAGEMENT_OVERVIEW_ENDPOINT = '/api/n/page/managementOverview';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRiskLevel(value: unknown): value is RiskLevel {
  return value === 'high' || value === 'medium' || value === 'low';
}

function parseMetric(raw: unknown, index: number): KpiMetric {
  if (!isRecord(raw)) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      `metrics[${index}] 不是对象`,
    );
  }
  const { key, label, value, unit, changePct } = raw;
  if (typeof key !== 'string' || key.length === 0) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      `metrics[${index}].key 非法`,
    );
  }
  if (typeof label !== 'string' || label.length === 0) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      `metrics[${index}].label 非法`,
    );
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      `metrics[${index}].value 非法`,
    );
  }
  if (typeof unit !== 'string') {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      `metrics[${index}].unit 非法`,
    );
  }
  if (typeof changePct !== 'number' || !Number.isFinite(changePct)) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      `metrics[${index}].changePct 非法`,
    );
  }
  return { key, label, value, unit, changePct };
}

function parseRisk(raw: unknown, index: number): RiskItem {
  if (!isRecord(raw)) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      `risks[${index}] 不是对象`,
    );
  }
  const { id, title, level, domain, detectedAt } = raw;
  if (typeof id !== 'string' || id.length === 0) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      `risks[${index}].id 非法`,
    );
  }
  if (typeof title !== 'string' || title.length === 0) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      `risks[${index}].title 非法`,
    );
  }
  if (!isRiskLevel(level)) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      `risks[${index}].level 非法`,
    );
  }
  if (typeof domain !== 'string' || domain.length === 0) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      `risks[${index}].domain 非法`,
    );
  }
  if (typeof detectedAt !== 'string' || Number.isNaN(Date.parse(detectedAt))) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      `risks[${index}].detectedAt 非法`,
    );
  }
  return { id, title, level, domain, detectedAt };
}

/** 校验并规范化服务端响应 */
export function parseManagementOverviewPayload(raw: unknown): ManagementOverviewPayload {
  if (!isRecord(raw)) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      '响应不是对象',
    );
  }
  const { metrics, risks, generatedAt } = raw;
  if (!Array.isArray(metrics)) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      'metrics 不是数组',
    );
  }
  if (!Array.isArray(risks)) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      'risks 不是数组',
    );
  }
  if (typeof generatedAt !== 'string' || Number.isNaN(Date.parse(generatedAt))) {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_RESPONSE,
      'generatedAt 非法',
    );
  }
  return {
    metrics: metrics.map(parseMetric),
    risks: risks.map(parseRisk),
    generatedAt,
  };
}

/** 入参校验：客户端必须提供 get 方法 */
export function assertApiClient(client: unknown): asserts client is ApiClient {
  if (!isRecord(client) || typeof client.get !== 'function') {
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.INVALID_CLIENT,
      'ApiClient 缺少 get 方法',
    );
  }
}

/* ------------------------------------------------------------------ */
/* 数据加载（service 层）                                              */
/* ------------------------------------------------------------------ */

export async function fetchManagementOverview(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<ManagementOverviewPayload> {
  assertApiClient(client);
  let raw: unknown;
  try {
    raw = await client.get<unknown>(MANAGEMENT_OVERVIEW_ENDPOINT, signal ? { signal } : undefined);
  } catch (err) {
    if (err instanceof ManagementOverviewError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : String(err);
    throw new ManagementOverviewError(
      ManagementOverviewErrorCode.FETCH_FAILED,
      `请求经营总览失败: ${message}`,
    );
  }
  return parseManagementOverviewPayload(raw);
}

/* ------------------------------------------------------------------ */
/* 展示辅助                                                            */
/* ------------------------------------------------------------------ */

export function formatChange(changePct: number): string {
  const sign = changePct > 0 ? '+' : '';
  return `${sign}${changePct.toFixed(1)}%`;
}

export function formatMetricValue(value: number): string {
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
}

export const RISK_LEVEL_LABEL: Record<RiskLevel, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

/* ------------------------------------------------------------------ */
/* 组件                                                                */
/* ------------------------------------------------------------------ */

export interface ManagementOverviewProps {
  /** 由 T-D2-api-client 注入的类型化 HTTP 客户端 */
  client: ApiClient;
}

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: ManagementOverviewPayload }
  | { status: 'error'; code: string; message: string };

export function ManagementOverview({ client }: ManagementOverviewProps): React.ReactElement {
  const [state, setState] = useState<LoadState>({ status: 'idle' });
  const [reloadToken, setReloadToken] = useState(0);

  const reload = useCallback(() => {
    setReloadToken((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    setState({ status: 'loading' });
    fetchManagementOverview(client, controller.signal)
      .then((data) => {
        if (!cancelled) {
          setState({ status: 'success', data });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        if (err instanceof ManagementOverviewError) {
          setState({ status: 'error', code: err.code, message: err.message });
        } else {
          const message = err instanceof Error ? err.message : String(err);
          setState({
            status: 'error',
            code: ManagementOverviewErrorCode.FETCH_FAILED,
            message,
          });
        }
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [client, reloadToken]);

  const metrics = state.status === 'success' ? state.data.metrics : [];
  const risks = state.status === 'success' ? state.data.risks : [];

  const sortedRisks = useMemo(() => {
    const order: Record<RiskLevel, number> = { high: 0, medium: 1, low: 2 };
    return [...risks].sort((a, b) => order[a.level] - order[b.level]);
  }, [risks]);

  return (
    <section className="n-management-overview" data-testid="management-overview">
      <header className="n-management-overview__header">
        <h1>经营指标与风险</h1>
        <button type="button" onClick={reload} disabled={state.status === 'loading'}>
          {state.status === 'loading' ? '加载中…' : '刷新'}
        </button>
      </header>

      {state.status === 'error' ? (
        <div className="n-management-overview__error" role="alert" data-testid="overview-error">
          <span>{state.message}</span>
          <code>{state.code}</code>
        </div>
      ) : null}

      <div className="n-management-overview__metrics" data-testid="overview-metrics">
        {metrics.map((metric) => (
          <article key={metric.key} className="n-management-overview__metric">
            <h2>{metric.label}</h2>
            <p className="n-management-overview__metric-value">
              {formatMetricValue(metric.value)}
              <span className="n-management-overview__metric-unit">{metric.unit}</span>
            </p>
            <p
              className={
                metric.changePct >= 0
                  ? 'n-management-overview__change n-management-overview__change--up'
                  : 'n-management-overview__change n-management-overview__change--down'
              }
            >
              {formatChange(metric.changePct)}
            </p>
          </article>
        ))}
      </div>

      <div className="n-management-overview__risks" data-testid="overview-risks">
        <h2>风险清单</h2>
        {sortedRisks.length === 0 ? (
          <p className="n-management-overview__empty">暂无风险</p>
        ) : (
          <ul>
            {sortedRisks.map((risk) => (
              <li key={risk.id} data-level={risk.level}>
                <span className="n-management-overview__risk-level">
                  {RISK_LEVEL_LABEL[risk.level]}
                </span>
                <span className="n-management-overview__risk-title">{risk.title}</span>
                <span className="n-management-overview__risk-domain">{risk.domain}</span>
                <time dateTime={risk.detectedAt}>{risk.detectedAt}</time>
              </li>
            ))}
          </ul>
        )}
      </div>

      {state.status === 'success' ? (
        <footer className="n-management-overview__footer">
          数据生成时间：<time dateTime={state.data.generatedAt}>{state.data.generatedAt}</time>
        </footer>
      ) : null}
    </section>
  );
}

export default ManagementOverview;
