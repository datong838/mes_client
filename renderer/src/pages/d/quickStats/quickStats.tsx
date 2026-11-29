import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-quickStats — 统计小助手页面（模块 TNET，域 page）
 *
 * 通过类型化 HTTP 客户端（T-D2-api-client）访问真实 API，不做任何 mock。
 * 页面结构：
 *   - 顶部：时间范围选择 + 刷新按钮
 *   - 中部：指标卡片（总量 / 成功 / 失败 / 成功率）
 *   - 底部：按天趋势列表
 */

export interface QuickStatsQuery {
  /** 起始时间（ISO 字符串） */
  from: string;
  /** 结束时间（ISO 字符串） */
  to: string;
  /** 统计维度，默认按天 */
  granularity?: 'day' | 'hour';
}

export interface QuickStatsBucket {
  /** 桶起始时间（ISO 字符串） */
  bucket: string;
  total: number;
  success: number;
  failed: number;
}

export interface QuickStatsResult {
  total: number;
  success: number;
  failed: number;
  /** 成功率，0~1 之间 */
  successRate: number;
  buckets: QuickStatsBucket[];
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface QuickStatsHttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Promise<T>;
}

export const QUICK_STATS_API_PATH = '/api/tnet/page/quick-stats';

export type QuickStatsErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'BAD_RESPONSE';

export class QuickStatsError extends Error {
  public readonly code: QuickStatsErrorCode;

  constructor(code: QuickStatsErrorCode, message: string) {
    super(message);
    this.name = 'QuickStatsError';
    this.code = code;
  }
}

/** 入参校验：handler 层职责，非法参数抛 INVALID_QUERY */
export function validateQuery(query: QuickStatsQuery): QuickStatsQuery {
  if (!query || typeof query !== 'object') {
    throw new QuickStatsError('INVALID_QUERY', 'query 不能为空');
  }
  const from = typeof query.from === 'string' ? query.from.trim() : '';
  const to = typeof query.to === 'string' ? query.to.trim() : '';
  if (from.length === 0 || to.length === 0) {
    throw new QuickStatsError('INVALID_QUERY', 'from / to 不能为空');
  }
  const fromTs = Date.parse(from);
  const toTs = Date.parse(to);
  if (Number.isNaN(fromTs) || Number.isNaN(toTs)) {
    throw new QuickStatsError('INVALID_QUERY', 'from / to 必须是合法时间');
  }
  if (fromTs > toTs) {
    throw new QuickStatsError('INVALID_QUERY', 'from 不能晚于 to');
  }
  const granularity = query.granularity ?? 'day';
  if (granularity !== 'day' && granularity !== 'hour') {
    throw new QuickStatsError('INVALID_QUERY', 'granularity 只能是 day 或 hour');
  }
  return { from, to, granularity };
}

/** 响应校验：防止后端返回脏数据导致渲染崩溃 */
export function normalizeResult(raw: unknown): QuickStatsResult {
  if (!raw || typeof raw !== 'object') {
    throw new QuickStatsError('BAD_RESPONSE', '响应不是对象');
  }
  const obj = raw as Record<string, unknown>;
  const num = (v: unknown, field: string): number => {
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new QuickStatsError('BAD_RESPONSE', `字段 ${field} 非法`);
    }
    return v;
  };
  const bucketsRaw = obj.buckets;
  if (!Array.isArray(bucketsRaw)) {
    throw new QuickStatsError('BAD_RESPONSE', '字段 buckets 非法');
  }
  const buckets: QuickStatsBucket[] = bucketsRaw.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new QuickStatsError('BAD_RESPONSE', `buckets[${idx}] 非法`);
    }
    const b = item as Record<string, unknown>;
    if (typeof b.bucket !== 'string') {
      throw new QuickStatsError('BAD_RESPONSE', `buckets[${idx}].bucket 非法`);
    }
    return {
      bucket: b.bucket,
      total: num(b.total, `buckets[${idx}].total`),
      success: num(b.success, `buckets[${idx}].success`),
      failed: num(b.failed, `buckets[${idx}].failed`),
    };
  });
  return {
    total: num(obj.total, 'total'),
    success: num(obj.success, 'success'),
    failed: num(obj.failed, 'failed'),
    successRate: num(obj.successRate, 'successRate'),
    buckets,
  };
}

/** service 层：校验 + 请求 + 归一化 */
export async function fetchQuickStats(
  client: QuickStatsHttpClient,
  query: QuickStatsQuery,
): Promise<QuickStatsResult> {
  const safeQuery = validateQuery(query);
  let raw: unknown;
  try {
    raw = await client.get<unknown>(QUICK_STATS_API_PATH, {
      from: safeQuery.from,
      to: safeQuery.to,
      granularity: safeQuery.granularity,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new QuickStatsError('NETWORK_ERROR', `请求失败：${message}`);
  }
  return normalizeResult(raw);
}

/** 默认时间范围：最近 7 天 */
export function defaultRange(now: Date = new Date()): { from: string; to: string } {
  // Invalid Date 会让 toISOString() 抛语言级 RangeError("Invalid time value")，
  // 报错信息既不可读也没有业务码。这里显式拦成 INVALID_QUERY。
  if (Number.isNaN(now.getTime())) {
    throw new QuickStatsError('INVALID_QUERY', '时间基准不是一个合法日期');
  }
  const to = new Date(now.getTime());
  const from = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  const iso = (d: Date): string => d.toISOString().slice(0, 10);
  return { from: iso(from), to: iso(to) };
}

export interface QuickStatsPageProps {
  /** 由 T-D2-api-client 注入的类型化 HTTP 客户端 */
  client: QuickStatsHttpClient;
}

export function QuickStatsPage(props: QuickStatsPageProps): React.ReactElement {
  const initial = useMemo(() => defaultRange(), []);
  const [from, setFrom] = useState<string>(initial.from);
  const [to, setTo] = useState<string>(initial.to);
  const [data, setData] = useState<QuickStatsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchQuickStats(props.client, { from, to, granularity: 'day' });
      setData(result);
    } catch (err) {
      if (err instanceof QuickStatsError) {
        setError(`${err.code}: ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : String(err));
      }
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [props.client, from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const rateText = data ? `${(data.successRate * 100).toFixed(2)}%` : '-';

  return (
    <div className="quick-stats-page" data-testid="quick-stats-page">
      <header className="quick-stats-header">
        <h1>统计小助手</h1>
        <div className="quick-stats-filters">
          <label>
            起始
            <input
              type="date"
              value={from}
              data-testid="quick-stats-from"
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            结束
            <input
              type="date"
              value={to}
              data-testid="quick-stats-to"
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
          <button type="button" data-testid="quick-stats-refresh" onClick={() => void load()} disabled={loading}>
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
      </header>

      {error !== null ? (
        <div className="quick-stats-error" role="alert" data-testid="quick-stats-error">
          {error}
        </div>
      ) : null}

      <section className="quick-stats-cards">
        <div className="card" data-testid="card-total">
          <span className="card-label">总量</span>
          <span className="card-value">{data ? data.total : '-'}</span>
        </div>
        <div className="card" data-testid="card-success">
          <span className="card-label">成功</span>
          <span className="card-value">{data ? data.success : '-'}</span>
        </div>
        <div className="card" data-testid="card-failed">
          <span className="card-label">失败</span>
          <span className="card-value">{data ? data.failed : '-'}</span>
        </div>
        <div className="card" data-testid="card-rate">
          <span className="card-label">成功率</span>
          <span className="card-value">{rateText}</span>
        </div>
      </section>

      <section className="quick-stats-trend">
        <h2>趋势</h2>
        {data && data.buckets.length > 0 ? (
          <table data-testid="quick-stats-table">
            <thead>
              <tr>
                <th>时间</th>
                <th>总量</th>
                <th>成功</th>
                <th>失败</th>
              </tr>
            </thead>
            <tbody>
              {data.buckets.map((b) => (
                <tr key={b.bucket}>
                  <td>{b.bucket}</td>
                  <td>{b.total}</td>
                  <td>{b.success}</td>
                  <td>{b.failed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="quick-stats-empty" data-testid="quick-stats-empty">
            {loading ? '加载中…' : '暂无数据'}
          </p>
        )}
      </section>
    </div>
  );
}

export default QuickStatsPage;
