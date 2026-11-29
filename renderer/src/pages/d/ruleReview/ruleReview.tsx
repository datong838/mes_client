import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-ruleReview
 * API: D.page.ruleReview (module TNET, domain page)
 *
 * 数量提醒规则对照页面。
 * 通过类型化 HTTP 客户端（T-D2-api-client）接真 API，不 mock。
 * 页面挂载在 T-D1-shell 提供的 renderer 中，可被 T-F1-workbench-home 路由访问。
 */

// ---------------------------------------------------------------------------
// 类型定义（与后端 D.page.ruleReview 返回结构对齐）
// ---------------------------------------------------------------------------

export interface RuleReviewItem {
  /** 规则唯一标识 */
  ruleId: string;
  /** 规则名称 */
  ruleName: string;
  /** 业务域，例如 TNET */
  domain: string;
  /** 阈值数量 */
  threshold: number;
  /** 实际数量 */
  actual: number;
  /** 单位 */
  unit: string;
  /** 是否命中提醒 */
  hit: boolean;
  /** 规则状态 */
  status: 'enabled' | 'disabled';
  /** 最近更新时间（ISO 字符串） */
  updatedAt: string;
}

export interface RuleReviewResponse {
  /** 数据版本号，用于幂等/去重 */
  version: string;
  /** 规则对照列表 */
  items: RuleReviewItem[];
  /** 服务端生成时间 */
  generatedAt: string;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const RuleReviewErrorCode = {
  INVALID_PARAM: 'E_INVALID_PARAM',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
  DUPLICATE: 'E_DUPLICATE',
} as const;

export type RuleReviewErrorCodeType =
  (typeof RuleReviewErrorCode)[keyof typeof RuleReviewErrorCode];

export class RuleReviewError extends Error {
  public readonly code: RuleReviewErrorCodeType;
  public readonly detail?: string;

  constructor(code: RuleReviewErrorCodeType, message: string, detail?: string) {
    super(message);
    this.name = 'RuleReviewError';
    this.code = code;
    this.detail = detail;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层）
// ---------------------------------------------------------------------------

export interface RuleReviewQuery {
  /** 业务域，必填，非空 */
  domain: string;
  /** 可选：仅看命中项 */
  onlyHit?: boolean;
}

export function validateQuery(input: unknown): RuleReviewQuery {
  if (typeof input !== 'object' || input === null) {
    throw new RuleReviewError(
      RuleReviewErrorCode.INVALID_PARAM,
      '查询参数必须为对象',
    );
  }
  const raw = input as Record<string, unknown>;
  const domain = raw['domain'];
  if (typeof domain !== 'string' || domain.trim().length === 0) {
    throw new RuleReviewError(
      RuleReviewErrorCode.INVALID_PARAM,
      'domain 必须为非空字符串',
    );
  }
  const onlyHitRaw = raw['onlyHit'];
  if (onlyHitRaw !== undefined && typeof onlyHitRaw !== 'boolean') {
    throw new RuleReviewError(
      RuleReviewErrorCode.INVALID_PARAM,
      'onlyHit 必须为布尔值',
    );
  }
  return {
    domain: domain.trim(),
    onlyHit: onlyHitRaw === true,
  };
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（T-D2-api-client 约定）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
}

/** 默认客户端：基于 fetch，接真 API（不 mock） */
export const defaultHttpClient: HttpClient = {
  async get<T>(
    path: string,
    query?: Record<string, string | number | boolean>,
  ): Promise<T> {
    const search = new URLSearchParams();
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        search.set(k, String(v));
      }
    }
    const qs = search.toString();
    const url = qs.length > 0 ? `${path}?${qs}` : path;
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
    } catch (err) {
      throw new RuleReviewError(
        RuleReviewErrorCode.NETWORK,
        '网络请求失败',
        err instanceof Error ? err.message : String(err),
      );
    }
    if (!res.ok) {
      throw new RuleReviewError(
        RuleReviewErrorCode.SERVER,
        `服务端返回错误状态 ${res.status}`,
      );
    }
    return (await res.json()) as T;
  },
};

// ---------------------------------------------------------------------------
// Service 层：编排 + 幂等去重
// ---------------------------------------------------------------------------

export interface RuleReviewServiceOptions {
  client: HttpClient;
  /** 幂等缓存：同一 domain+onlyHit 的并发/重复请求复用 */
  cache?: Map<string, Promise<RuleReviewResponse>>;
}

export class RuleReviewService {
  private readonly client: HttpClient;
  private readonly cache: Map<string, Promise<RuleReviewResponse>>;

  constructor(options: RuleReviewServiceOptions) {
    this.client = options.client;
    this.cache = options.cache ?? new Map();
  }

  public async fetchRules(input: unknown): Promise<RuleReviewResponse> {
    const query = validateQuery(input);
    const key = `${query.domain}::${query.onlyHit === true ? '1' : '0'}`;
    const cached = this.cache.get(key);
    if (cached) {
      return cached;
    }
    const req = this.client
      .get<RuleReviewResponse>('/api/d/page/ruleReview', {
        domain: query.domain,
        onlyHit: query.onlyHit === true,
      })
      .then((resp) => {
        if (!resp || !Array.isArray(resp.items)) {
          throw new RuleReviewError(
            RuleReviewErrorCode.SERVER,
            '响应结构非法：缺少 items',
          );
        }
        return resp;
      })
      .catch((err: unknown) => {
        // 失败时清除缓存，允许重试
        this.cache.delete(key);
        if (err instanceof RuleReviewError) {
          throw err;
        }
        throw new RuleReviewError(
          RuleReviewErrorCode.SERVER,
          '规则对照加载失败',
          err instanceof Error ? err.message : String(err),
        );
      });
    this.cache.set(key, req);
    return req;
  }

  public clearCache(): void {
    this.cache.clear();
  }
}

// ---------------------------------------------------------------------------
// 视图辅助
// ---------------------------------------------------------------------------

export function filterItems(
  items: RuleReviewItem[],
  onlyHit: boolean,
): RuleReviewItem[] {
  if (!onlyHit) {
    return items;
  }
  return items.filter((it) => it.hit);
}

export function summarize(items: RuleReviewItem[]): {
  total: number;
  hitCount: number;
  enabledCount: number;
} {
  let hitCount = 0;
  let enabledCount = 0;
  for (const it of items) {
    if (it.hit) hitCount += 1;
    if (it.status === 'enabled') enabledCount += 1;
  }
  return { total: items.length, hitCount, enabledCount };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface RuleReviewPageProps {
  /** 注入的 HTTP 客户端，默认使用 fetch 真 API */
  client?: HttpClient;
  /** 业务域，默认 TNET */
  domain?: string;
}

export const RuleReviewPage: React.FC<RuleReviewPageProps> = ({
  client,
  domain = 'TNET',
}) => {
  const service = useMemo(
    () => new RuleReviewService({ client: client ?? defaultHttpClient }),
    [client],
  );
  const [onlyHit, setOnlyHit] = useState<boolean>(false);
  const [data, setData] = useState<RuleReviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await service.fetchRules({ domain, onlyHit });
      setData(resp);
    } catch (err) {
      if (err instanceof RuleReviewError) {
        setError(`${err.code}: ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setLoading(false);
    }
  }, [service, domain, onlyHit]);

  useEffect(() => {
    void load();
  }, [load]);

  const items = useMemo(
    () => (data ? filterItems(data.items, onlyHit) : []),
    [data, onlyHit],
  );
  const stats = useMemo(() => summarize(items), [items]);

  return (
    <div className="rule-review-page" data-testid="rule-review-page">
      <header className="rule-review-header">
        <h1>数量提醒规则对照</h1>
        <div className="rule-review-toolbar">
          <label>
            <input
              type="checkbox"
              checked={onlyHit}
              onChange={(e) => setOnlyHit(e.target.checked)}
              data-testid="only-hit-toggle"
            />
            仅看命中
          </label>
          <button type="button" onClick={() => void load()} disabled={loading}>
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
      </header>

      {error !== null && (
        <div className="rule-review-error" role="alert" data-testid="rule-review-error">
          {error}
        </div>
      )}

      <section className="rule-review-summary" data-testid="rule-review-summary">
        <span>总数：{stats.total}</span>
        <span>命中：{stats.hitCount}</span>
        <span>启用：{stats.enabledCount}</span>
        {data && <span>版本：{data.version}</span>}
      </section>

      <table className="rule-review-table">
        <thead>
          <tr>
            <th>规则名称</th>
            <th>域</th>
            <th>阈值</th>
            <th>实际</th>
            <th>单位</th>
            <th>命中</th>
            <th>状态</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading && (
            <tr>
              <td colSpan={8} data-testid="rule-review-empty">
                暂无数据
              </td>
            </tr>
          )}
          {items.map((it) => (
            <tr key={it.ruleId} data-testid={`rule-row-${it.ruleId}`}>
              <td>{it.ruleName}</td>
              <td>{it.domain}</td>
              <td>{it.threshold}</td>
              <td>{it.actual}</td>
              <td>{it.unit}</td>
              <td>{it.hit ? '是' : '否'}</td>
              <td>{it.status === 'enabled' ? '启用' : '停用'}</td>
              <td>{it.updatedAt}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default RuleReviewPage;
