import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.schedulingConflict —— 排程受阻情况页面
 *
 * 模块: TNET / 域: page
 * 依赖: T-D2-api-client 类型化 HTTP 客户端（接真 API，不 mock）
 *
 * 页面职责：
 *  - 拉取排程受阻（conflict）列表
 *  - 支持按状态 / 关键字过滤
 *  - 支持重试单条受阻排程（幂等：以 conflictId 作为幂等键）
 *  - 展示加载 / 错误 / 空态
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游 API 约定对齐）
// ---------------------------------------------------------------------------

export type SchedulingConflictStatus = 'BLOCKED' | 'RETRYING' | 'RESOLVED';

export interface SchedulingConflictItem {
  conflictId: string;
  orderNo: string;
  resourceCode: string;
  resourceName: string;
  reason: string;
  status: SchedulingConflictStatus;
  occurredAt: string;
  retryCount: number;
}

export interface SchedulingConflictListResponse {
  items: SchedulingConflictItem[];
  total: number;
  /**
   * 服务端对这个列表的口径说明（2026-12-05 加）。
   * 尤其当 items 为空时，原因可能是「老库没有计划重量字段」而不是「排程顺畅」——
   * 不显示出来，用户会把「算不出来」读成「没有问题」。
   */
  note?: string;
}

export interface SchedulingConflictQuery {
  status?: SchedulingConflictStatus | 'ALL';
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface RetryConflictResponse {
  conflictId: string;
  status: SchedulingConflictStatus;
  retryCount: number;
}

/**
 * 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。
 * 页面只依赖该接口，便于在测试中注入真实 fetch 包装。
 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const SchedulingConflictErrorCode = {
  INVALID_QUERY: 'SCHED_CONFLICT_INVALID_QUERY',
  INVALID_CONFLICT_ID: 'SCHED_CONFLICT_INVALID_ID',
  FETCH_FAILED: 'SCHED_CONFLICT_FETCH_FAILED',
  RETRY_FAILED: 'SCHED_CONFLICT_RETRY_FAILED',
} as const;

export type SchedulingConflictErrorCodeType =
  (typeof SchedulingConflictErrorCode)[keyof typeof SchedulingConflictErrorCode];

export class SchedulingConflictError extends Error {
  public readonly code: SchedulingConflictErrorCodeType;
  public readonly cause?: unknown;

  constructor(code: SchedulingConflictErrorCodeType, message: string, cause?: unknown) {
    super(message);
    this.name = 'SchedulingConflictError';
    this.code = code;
    this.cause = cause;
  }
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

const VALID_STATUSES: ReadonlyArray<SchedulingConflictStatus | 'ALL'> = [
  'ALL',
  'BLOCKED',
  'RETRYING',
  'RESOLVED',
];

export function validateQuery(query: SchedulingConflictQuery): SchedulingConflictQuery {
  const status = query.status ?? 'ALL';
  if (!VALID_STATUSES.includes(status)) {
    throw new SchedulingConflictError(
      SchedulingConflictErrorCode.INVALID_QUERY,
      `非法的状态过滤值: ${String(status)}`,
    );
  }
  const keyword = (query.keyword ?? '').trim();
  if (keyword.length > 128) {
    throw new SchedulingConflictError(
      SchedulingConflictErrorCode.INVALID_QUERY,
      '关键字长度不能超过 128 个字符',
    );
  }
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new SchedulingConflictError(
      SchedulingConflictErrorCode.INVALID_QUERY,
      'page 必须为 >= 1 的整数',
    );
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new SchedulingConflictError(
      SchedulingConflictErrorCode.INVALID_QUERY,
      'pageSize 必须为 1..200 的整数',
    );
  }
  return { status, keyword, page, pageSize };
}

export function validateConflictId(conflictId: string): string {
  const id = (conflictId ?? '').trim();
  if (id.length === 0 || id.length > 64) {
    throw new SchedulingConflictError(
      SchedulingConflictErrorCode.INVALID_CONFLICT_ID,
      'conflictId 不能为空且长度不超过 64',
    );
  }
  return id;
}

// ---------------------------------------------------------------------------
// Service 层（业务编排，接真 API）
// ---------------------------------------------------------------------------

export const SCHEDULING_CONFLICT_API_BASE = '/api/tnet/page/scheduling-conflicts';

export class SchedulingConflictService {
  constructor(private readonly client: ApiClient) {}

  async list(query: SchedulingConflictQuery): Promise<SchedulingConflictListResponse> {
    const safe = validateQuery(query);
    try {
      const res = await this.client.get<SchedulingConflictListResponse>(
        SCHEDULING_CONFLICT_API_BASE,
        {
          status: safe.status === 'ALL' ? undefined : safe.status,
          keyword: safe.keyword && safe.keyword.length > 0 ? safe.keyword : undefined,
          page: safe.page,
          pageSize: safe.pageSize,
        },
      );
      if (!res || !Array.isArray(res.items)) {
        throw new SchedulingConflictError(
          SchedulingConflictErrorCode.FETCH_FAILED,
          '服务端返回数据结构非法',
        );
      }
      return {
        items: res.items,
        total: typeof res.total === 'number' ? res.total : res.items.length,
        ...(res.note ? { note: res.note } : {}),
      };
    } catch (err) {
      if (err instanceof SchedulingConflictError) throw err;
      throw new SchedulingConflictError(
        SchedulingConflictErrorCode.FETCH_FAILED,
        '拉取排程受阻列表失败',
        err,
      );
    }
  }

  async retry(conflictId: string): Promise<RetryConflictResponse> {
    const id = validateConflictId(conflictId);
    try {
      const res = await this.client.post<RetryConflictResponse>(
        `${SCHEDULING_CONFLICT_API_BASE}/${encodeURIComponent(id)}/retry`,
        { conflictId: id },
      );
      if (!res || res.conflictId !== id) {
        throw new SchedulingConflictError(
          SchedulingConflictErrorCode.RETRY_FAILED,
          '服务端返回的重试结果与请求不一致',
        );
      }
      return res;
    } catch (err) {
      if (err instanceof SchedulingConflictError) throw err;
      throw new SchedulingConflictError(
        SchedulingConflictErrorCode.RETRY_FAILED,
        '重试受阻排程失败',
        err,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 幂等去重（重复提交保护）
// ---------------------------------------------------------------------------

export class IdempotencyGuard {
  private readonly inFlight = new Set<string>();

  tryAcquire(key: string): boolean {
    if (this.inFlight.has(key)) return false;
    this.inFlight.add(key);
    return true;
  }

  release(key: string): void {
    this.inFlight.delete(key);
  }

  has(key: string): boolean {
    return this.inFlight.has(key);
  }
}

// ---------------------------------------------------------------------------
// 默认 HTTP 客户端（基于 fetch，接真 API）
// ---------------------------------------------------------------------------

export function createFetchApiClient(baseUrl = ''): ApiClient {
  const buildUrl = (path: string, query?: Record<string, string | number | undefined>): string => {
    const url = `${baseUrl}${path}`;
    if (!query) return url;
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && `${v}`.length > 0) params.set(k, String(v));
    }
    const qs = params.toString();
    return qs.length > 0 ? `${url}?${qs}` : url;
  };

  return {
    async get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
      const resp = await fetch(buildUrl(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} ${resp.statusText}`);
      }
      return (await resp.json()) as T;
    },
    async post<T>(path: string, body?: unknown): Promise<T> {
      const resp = await fetch(buildUrl(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} ${resp.statusText}`);
      }
      return (await resp.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export const STATUS_LABEL: Record<SchedulingConflictStatus, string> = {
  BLOCKED: '受阻',
  RETRYING: '重试中',
  RESOLVED: '已解决',
};

export function formatOccurredAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ---------------------------------------------------------------------------
// React 组件
// ---------------------------------------------------------------------------

export interface SchedulingConflictPageProps {
  client?: ApiClient;
}

export function SchedulingConflictPage(props: SchedulingConflictPageProps): JSX.Element {
  const client = useMemo<ApiClient>(() => props.client ?? createFetchApiClient(), [props.client]);
  const service = useMemo(() => new SchedulingConflictService(client), [client]);
  const guard = useMemo(() => new IdempotencyGuard(), []);

  const [status, setStatus] = useState<SchedulingConflictStatus | 'ALL'>('ALL');
  const [keyword, setKeyword] = useState<string>('');
  const [items, setItems] = useState<SchedulingConflictItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [serverNote, setServerNote] = useState<string>('');
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await service.list({ status, keyword, page: 1, pageSize: 50 });
      setItems(res.items);
      setTotal(res.total);
      setServerNote(res.note ?? '');
    } catch (err) {
      const message = err instanceof SchedulingConflictError ? err.message : '加载失败';
      setError(message);
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [service, status, keyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRetry = useCallback(
    async (conflictId: string): Promise<void> => {
      const key = `retry:${conflictId}`;
      if (!guard.tryAcquire(key)) return; // 幂等：重复提交直接忽略
      setRetryingId(conflictId);
      setError(null);
      try {
        const res = await service.retry(conflictId);
        setItems((prev) =>
          prev.map((it) =>
            it.conflictId === res.conflictId
              ? { ...it, status: res.status, retryCount: res.retryCount }
              : it,
          ),
        );
      } catch (err) {
        const message = err instanceof SchedulingConflictError ? err.message : '重试失败';
        setError(message);
      } finally {
        guard.release(key);
        setRetryingId(null);
      }
    },
    [guard, service],
  );

  return (
    <div className="scheduling-conflict-page" data-testid="scheduling-conflict-page">
      <header className="scheduling-conflict-page__header">
        <h1>排程受阻情况</h1>
        <span className="scheduling-conflict-page__total" data-testid="total">
          共 {total} 条
        </span>
      </header>

      <section className="scheduling-conflict-page__filters">
        <label>
          状态
          <select
            data-testid="status-filter"
            value={status}
            onChange={(e) => setStatus(e.target.value as SchedulingConflictStatus | 'ALL')}
          >
            <option value="ALL">全部</option>
            <option value="BLOCKED">受阻</option>
            <option value="RETRYING">重试中</option>
            <option value="RESOLVED">已解决</option>
          </select>
        </label>
        <label>
          关键字
          <input
            data-testid="keyword-input"
            type="text"
            value={keyword}
            placeholder="订单号 / 资源编码"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <button type="button" data-testid="refresh-btn" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error !== null ? (
        <div className="scheduling-conflict-page__error" role="alert" data-testid="error">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div data-testid="loading">加载中…</div>
      ) : items.length === 0 ? (
        <div data-testid="empty">
          <div>暂无排程受阻记录</div>
          {serverNote ? (
            <p className="muted" style={{ marginTop: 8, fontSize: 12, lineHeight: 1.7 }}>
              {serverNote}
            </p>
          ) : null}
        </div>
      ) : (
        <table className="scheduling-conflict-page__table" data-testid="conflict-table">
          <thead>
            <tr>
              <th>订单号</th>
              <th>资源</th>
              <th>受阻原因</th>
              <th>状态</th>
              <th>发生时间</th>
              <th>重试次数</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.conflictId} data-testid={`row-${it.conflictId}`}>
                <td>{it.orderNo}</td>
                <td>
                  {it.resourceName}（{it.resourceCode}）
                </td>
                <td>{it.reason}</td>
                <td>{STATUS_LABEL[it.status]}</td>
                <td>{formatOccurredAt(it.occurredAt)}</td>
                <td>{it.retryCount}</td>
                <td>
                  <button
                    type="button"
                    data-testid={`retry-${it.conflictId}`}
                    disabled={retryingId === it.conflictId || it.status === 'RESOLVED'}
                    onClick={() => void handleRetry(it.conflictId)}
                  >
                    {retryingId === it.conflictId ? '重试中…' : '重试'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default SchedulingConflictPage;
