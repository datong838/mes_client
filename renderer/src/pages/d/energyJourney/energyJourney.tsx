import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-energyJourney
 * API: D.page.energyJourney (module TNET, domain page)
 *
 * 页面：能源旅程（Energy Journey）
 * - 通过类型化 HTTP 客户端调用真实 API（不 mock）
 * - 展示能源从「分配审批 -> 调度 -> 消耗 -> 结算」的旅程时间线
 * - 具备输入校验与错误码展示
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游 T-D2-api-client 约定对齐）
// ---------------------------------------------------------------------------

export type EnergyJourneyStage =
  | 'allocateApproved'
  | 'dispatch'
  | 'consumption'
  | 'settlement';

export interface EnergyJourneyNode {
  id: string;
  stage: EnergyJourneyStage;
  title: string;
  /** ISO8601 时间戳 */
  occurredAt: string;
  /** 能源量，单位 kWh */
  amountKwh: number;
  status: 'done' | 'running' | 'pending' | 'failed';
  remark?: string;
}

export interface EnergyJourneyResponse {
  code: number;
  message: string;
  data: {
    journeyId: string;
    siteId: string;
    nodes: EnergyJourneyNode[];
  };
}

export interface EnergyJourneyQuery {
  siteId: string;
  /** 可选：起始时间 ISO8601 */
  from?: string;
  /** 可选：结束时间 ISO8601 */
  to?: string;
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（真实 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | undefined>): Promise<T>;
}

/**
 * 默认客户端：基于 fetch 的轻量实现。
 * 上游 T-D2-api-client 若注入则优先使用注入实例。
 */
export function createFetchHttpClient(baseUrl: string): HttpClient {
  return {
    async get<T>(path: string, query?: Record<string, string | undefined>): Promise<T> {
      const url = new URL(path, baseUrl);
      if (query) {
        for (const [k, v] of Object.entries(query)) {
          if (v !== undefined && v !== '') url.searchParams.set(k, v);
        }
      }
      const res = await fetch(url.toString(), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new ApiError(res.status, `HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    },
  };
}

export class ApiError extends Error {
  public readonly code: number;
  constructor(code: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

const SITE_ID_RE = /^[A-Za-z0-9_-]{2,64}$/;

function isValidIsoDate(s: string): boolean {
  if (!s) return false;
  const t = Date.parse(s);
  return Number.isFinite(t);
}

export function validateQuery(q: Partial<EnergyJourneyQuery>): ValidationResult {
  const errors: string[] = [];
  if (!q.siteId || !SITE_ID_RE.test(q.siteId)) {
    errors.push('E_INVALID_SITE_ID: siteId 必须为 2-64 位字母/数字/下划线/中划线');
  }
  if (q.from !== undefined && q.from !== '' && !isValidIsoDate(q.from)) {
    errors.push('E_INVALID_FROM: from 必须为合法 ISO8601 时间');
  }
  if (q.to !== undefined && q.to !== '' && !isValidIsoDate(q.to)) {
    errors.push('E_INVALID_TO: to 必须为合法 ISO8601 时间');
  }
  if (
    q.from &&
    q.to &&
    isValidIsoDate(q.from) &&
    isValidIsoDate(q.to) &&
    Date.parse(q.from) > Date.parse(q.to)
  ) {
    errors.push('E_INVALID_RANGE: from 不能晚于 to');
  }
  return { ok: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// service 层：拉取旅程数据
// ---------------------------------------------------------------------------

export async function fetchEnergyJourney(
  client: HttpClient,
  query: EnergyJourneyQuery,
): Promise<EnergyJourneyResponse['data']> {
  const v = validateQuery(query);
  if (!v.ok) {
    throw new ApiError(400, v.errors.join('; '));
  }
  const res = await client.get<EnergyJourneyResponse>('/api/tnet/page/energyJourney', {
    siteId: query.siteId,
    from: query.from,
    to: query.to,
  });
  if (!res || typeof res.code !== 'number') {
    throw new ApiError(500, 'E_BAD_RESPONSE: 响应格式非法');
  }
  if (res.code !== 0) {
    throw new ApiError(res.code, res.message || 'E_API_FAILED');
  }
  if (!res.data || !Array.isArray(res.data.nodes)) {
    throw new ApiError(500, 'E_BAD_RESPONSE: data.nodes 缺失');
  }
  return res.data;
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

const STAGE_LABEL: Record<EnergyJourneyStage, string> = {
  allocateApproved: '分配审批',
  dispatch: '调度下发',
  consumption: '能源消耗',
  settlement: '结算归档',
};

const STATUS_LABEL: Record<EnergyJourneyNode['status'], string> = {
  done: '已完成',
  running: '进行中',
  pending: '待处理',
  failed: '失败',
};

export function formatKwh(n: number): string {
  if (!Number.isFinite(n)) return '-';
  return `${n.toFixed(2)} kWh`;
}

export function formatTime(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return iso;
  return new Date(t).toISOString().replace('T', ' ').slice(0, 19);
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface EnergyJourneyPageProps {
  /** 注入的类型化 HTTP 客户端（来自 T-D2-api-client） */
  client?: HttpClient;
  /** 默认站点 */
  defaultSiteId?: string;
  /** API base url（未注入 client 时使用） */
  baseUrl?: string;
}

export function EnergyJourneyPage(props: EnergyJourneyPageProps): JSX.Element {
  const { client, defaultSiteId = '', baseUrl = '' } = props;
  const http = useMemo<HttpClient>(() => client ?? createFetchHttpClient(baseUrl), [client, baseUrl]);

  const [siteId, setSiteId] = useState<string>(defaultSiteId);
  const [from, setFrom] = useState<string>('');
  const [to, setTo] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [data, setData] = useState<EnergyJourneyResponse['data'] | null>(null);

  const load = useCallback(async () => {
    const query: EnergyJourneyQuery = { siteId, from: from || undefined, to: to || undefined };
    const v = validateQuery(query);
    if (!v.ok) {
      setError(v.errors.join('; '));
      setData(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const d = await fetchEnergyJourney(http, query);
      setData(d);
    } catch (e) {
      const err = e as ApiError;
      setError(`${err.code ?? 'E_UNKNOWN'}: ${err.message ?? String(e)}`);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [http, siteId, from, to]);

  useEffect(() => {
    if (defaultSiteId) {
      void load();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nodes = data?.nodes ?? [];

  return (
    <div className="energy-journey-page" data-testid="energy-journey-page">
      <header className="energy-journey-header">
        <h1>能源旅程</h1>
        <p className="subtitle">追踪能源从分配审批到结算归档的全链路</p>
      </header>

      <section className="energy-journey-filters" aria-label="查询条件">
        <label>
          站点 ID
          <input
            data-testid="input-site-id"
            value={siteId}
            onChange={(e) => setSiteId(e.target.value)}
            placeholder="例如 SITE-001"
          />
        </label>
        <label>
          起始时间
          <input
            data-testid="input-from"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            placeholder="2024-01-01T00:00:00Z"
          />
        </label>
        <label>
          结束时间
          <input
            data-testid="input-to"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="2024-12-31T23:59:59Z"
          />
        </label>
        <button data-testid="btn-query" onClick={() => void load()} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="energy-journey-error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}

      {data ? (
        <section className="energy-journey-summary" data-testid="journey-summary">
          <span>旅程 ID：{data.journeyId}</span>
          <span>站点：{data.siteId}</span>
          <span>节点数：{nodes.length}</span>
        </section>
      ) : null}

      <ol className="energy-journey-timeline" data-testid="journey-timeline">
        {nodes.map((n) => (
          <li key={n.id} className={`journey-node status-${n.status}`} data-testid={`node-${n.id}`}>
            <div className="node-stage">{STAGE_LABEL[n.stage] ?? n.stage}</div>
            <div className="node-title">{n.title}</div>
            <div className="node-meta">
              <span>{formatTime(n.occurredAt)}</span>
              <span>{formatKwh(n.amountKwh)}</span>
              <span>{STATUS_LABEL[n.status] ?? n.status}</span>
            </div>
            {n.remark ? <div className="node-remark">{n.remark}</div> : null}
          </li>
        ))}
        {!loading && data && nodes.length === 0 ? (
          <li className="journey-empty" data-testid="journey-empty">
            暂无旅程节点
          </li>
        ) : null}
      </ol>
    </div>
  );
}

export default EnergyJourneyPage;
