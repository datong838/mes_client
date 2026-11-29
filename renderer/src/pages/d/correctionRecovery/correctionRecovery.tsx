import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-correctionRecovery
 * API: D.page.correctionRecovery (module TNET, domain page)
 *
 * 页面：受准更正与临时占用恢复
 * - 列表展示待处理的“受准更正”与“临时占用恢复”任务
 * - 支持按类型/状态筛选、单条执行、批量执行
 * - 通过类型化 HTTP 客户端接真 API（不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义（与 T-D2-api-client 约定对齐）
// ---------------------------------------------------------------------------

export type CorrectionRecoveryKind = 'correction' | 'occupancy';
export type CorrectionRecoveryStatus = 'pending' | 'running' | 'done' | 'failed';

export interface CorrectionRecoveryItem {
  id: string;
  kind: CorrectionRecoveryKind;
  status: CorrectionRecoveryStatus;
  targetId: string;
  targetName: string;
  reason: string;
  requestedBy: string;
  requestedAt: string;
  updatedAt: string;
}

export interface CorrectionRecoveryListResponse {
  items: CorrectionRecoveryItem[];
  total: number;
}

export interface CorrectionRecoveryExecuteResponse {
  id: string;
  status: CorrectionRecoveryStatus;
  updatedAt: string;
}

export interface CorrectionRecoveryListQuery {
  kind?: CorrectionRecoveryKind;
  status?: CorrectionRecoveryStatus;
  page?: number;
  pageSize?: number;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ERR_INVALID_QUERY = 'E_INVALID_QUERY';
export const ERR_INVALID_ID = 'E_INVALID_ID';
export const ERR_DUPLICATE_SUBMIT = 'E_DUPLICATE_SUBMIT';
export const ERR_API_FAILED = 'E_API_FAILED';

export class CorrectionRecoveryError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'CorrectionRecoveryError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

const KINDS: readonly CorrectionRecoveryKind[] = ['correction', 'occupancy'];
const STATUSES: readonly CorrectionRecoveryStatus[] = ['pending', 'running', 'done', 'failed'];

export function validateListQuery(query: CorrectionRecoveryListQuery): CorrectionRecoveryListQuery {
  const out: CorrectionRecoveryListQuery = {};
  if (query.kind !== undefined) {
    if (!KINDS.includes(query.kind)) {
      throw new CorrectionRecoveryError(ERR_INVALID_QUERY, `非法 kind: ${String(query.kind)}`);
    }
    out.kind = query.kind;
  }
  if (query.status !== undefined) {
    if (!STATUSES.includes(query.status)) {
      throw new CorrectionRecoveryError(ERR_INVALID_QUERY, `非法 status: ${String(query.status)}`);
    }
    out.status = query.status;
  }
  if (query.page !== undefined) {
    if (!Number.isInteger(query.page) || query.page < 1) {
      throw new CorrectionRecoveryError(ERR_INVALID_QUERY, `非法 page: ${String(query.page)}`);
    }
    out.page = query.page;
  }
  if (query.pageSize !== undefined) {
    if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
      throw new CorrectionRecoveryError(ERR_INVALID_QUERY, `非法 pageSize: ${String(query.pageSize)}`);
    }
    out.pageSize = query.pageSize;
  }
  return out;
}

export function validateId(id: string): string {
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new CorrectionRecoveryError(ERR_INVALID_ID, 'id 不能为空');
  }
  return id.trim();
}

// ---------------------------------------------------------------------------
// Service 层（业务编排）
// ---------------------------------------------------------------------------

export const API_BASE = '/api/tnet/page/correctionRecovery';

export class CorrectionRecoveryService {
  private readonly client: ApiClient;
  private readonly inFlight: Set<string> = new Set();

  constructor(client: ApiClient) {
    this.client = client;
  }

  async list(query: CorrectionRecoveryListQuery = {}): Promise<CorrectionRecoveryListResponse> {
    const safe = validateListQuery(query);
    try {
      const res = await this.client.get<CorrectionRecoveryListResponse>(`${API_BASE}/list`, {
        kind: safe.kind,
        status: safe.status,
        page: safe.page,
        pageSize: safe.pageSize,
      });
      if (!res || !Array.isArray(res.items)) {
        throw new CorrectionRecoveryError(ERR_API_FAILED, '列表响应格式非法');
      }
      return res;
    } catch (err) {
      if (err instanceof CorrectionRecoveryError) throw err;
      throw new CorrectionRecoveryError(ERR_API_FAILED, `列表请求失败: ${(err as Error).message}`);
    }
  }

  async execute(id: string): Promise<CorrectionRecoveryExecuteResponse> {
    const safeId = validateId(id);
    if (this.inFlight.has(safeId)) {
      throw new CorrectionRecoveryError(ERR_DUPLICATE_SUBMIT, `任务 ${safeId} 正在执行中，请勿重复提交`);
    }
    this.inFlight.add(safeId);
    try {
      const res = await this.client.post<CorrectionRecoveryExecuteResponse>(
        `${API_BASE}/${encodeURIComponent(safeId)}/execute`,
        {},
      );
      if (!res || typeof res.id !== 'string') {
        throw new CorrectionRecoveryError(ERR_API_FAILED, '执行响应格式非法');
      }
      return res;
    } catch (err) {
      if (err instanceof CorrectionRecoveryError) throw err;
      throw new CorrectionRecoveryError(ERR_API_FAILED, `执行请求失败: ${(err as Error).message}`);
    } finally {
      this.inFlight.delete(safeId);
    }
  }

  async executeBatch(ids: string[]): Promise<CorrectionRecoveryExecuteResponse[]> {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new CorrectionRecoveryError(ERR_INVALID_ID, '批量执行 id 列表不能为空');
    }
    const unique = Array.from(new Set(ids.map(validateId)));
    const results: CorrectionRecoveryExecuteResponse[] = [];
    for (const id of unique) {
      results.push(await this.execute(id));
    }
    return results;
  }
}

// ---------------------------------------------------------------------------
// 默认客户端（由 shell/preload 注入 window.__MES_API__，否则走 fetch）
// ---------------------------------------------------------------------------

declare global {
  interface Window {
    __MES_API__?: ApiClient;
  }
}

export function createFetchApiClient(baseUrl = ''): ApiClient {
  const buildUrl = (path: string, query?: Record<string, string | number | undefined>): string => {
    const url = `${baseUrl}${path}`;
    if (!query) return url;
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined) params.set(k, String(v));
    }
    const qs = params.toString();
    return qs ? `${url}?${qs}` : url;
  };

  return {
    async get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
      const res = await fetch(buildUrl(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
    async post<T>(path: string, body?: unknown): Promise<T> {
      const res = await fetch(buildUrl(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body ?? {}),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
  };
}

export function resolveApiClient(): ApiClient {
  if (typeof window !== 'undefined' && window.__MES_API__) {
    return window.__MES_API__;
  }
  return createFetchApiClient();
}

// ---------------------------------------------------------------------------
// UI 组件
// ---------------------------------------------------------------------------

export interface CorrectionRecoveryPageProps {
  client?: ApiClient;
}

const KIND_LABEL: Record<CorrectionRecoveryKind, string> = {
  correction: '受准更正',
  occupancy: '临时占用恢复',
};

const STATUS_LABEL: Record<CorrectionRecoveryStatus, string> = {
  pending: '待处理',
  running: '执行中',
  done: '已完成',
  failed: '失败',
};

export const CorrectionRecoveryPage: React.FC<CorrectionRecoveryPageProps> = ({ client }) => {
  const api = useMemo(() => client ?? resolveApiClient(), [client]);
  const service = useMemo(() => new CorrectionRecoveryService(api), [api]);

  const [items, setItems] = useState<CorrectionRecoveryItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [kind, setKind] = useState<CorrectionRecoveryKind | ''>('');
  const [status, setStatus] = useState<CorrectionRecoveryStatus | ''>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await service.list({
        kind: kind === '' ? undefined : kind,
        status: status === '' ? undefined : status,
        page: 1,
        pageSize: 50,
      });
      setItems(res.items);
      setTotal(res.total);
      setSelected(new Set());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [service, kind, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleSelect = (id: string): void => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runOne = async (id: string): Promise<void> => {
    setError('');
    try {
      await service.execute(id);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const runBatch = async (): Promise<void> => {
    setError('');
    try {
      await service.executeBatch(Array.from(selected));
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="correction-recovery-page" data-testid="correction-recovery-page">
      <header className="correction-recovery-header">
        <h1>受准更正与临时占用恢复</h1>
        <span className="correction-recovery-total" data-testid="total">
          共 {total} 条
        </span>
      </header>

      <section className="correction-recovery-filters">
        <label>
          类型
          <select
            data-testid="filter-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as CorrectionRecoveryKind | '')}
          >
            <option value="">全部</option>
            <option value="correction">受准更正</option>
            <option value="occupancy">临时占用恢复</option>
          </select>
        </label>
        <label>
          状态
          <select
            data-testid="filter-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as CorrectionRecoveryStatus | '')}
          >
            <option value="">全部</option>
            <option value="pending">待处理</option>
            <option value="running">执行中</option>
            <option value="done">已完成</option>
            <option value="failed">失败</option>
          </select>
        </label>
        <button type="button" data-testid="refresh" onClick={() => void load()} disabled={loading}>
          刷新
        </button>
        <button
          type="button"
          data-testid="batch-execute"
          onClick={() => void runBatch()}
          disabled={selected.size === 0}
        >
          批量执行（{selected.size}）
        </button>
      </section>

      {error !== '' && (
        <div className="correction-recovery-error" role="alert" data-testid="error">
          {error}
        </div>
      )}

      {loading ? (
        <div data-testid="loading">加载中…</div>
      ) : (
        <table className="correction-recovery-table">
          <thead>
            <tr>
              <th />
              <th>类型</th>
              <th>目标</th>
              <th>原因</th>
              <th>申请人</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} data-testid="empty">
                  暂无数据
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} data-testid={`row-${item.id}`}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selected.has(item.id)}
                      onChange={() => toggleSelect(item.id)}
                      aria-label={`选择 ${item.id}`}
                    />
                  </td>
                  <td>{KIND_LABEL[item.kind]}</td>
                  <td>{item.targetName}</td>
                  <td>{item.reason}</td>
                  <td>{item.requestedBy}</td>
                  <td>{STATUS_LABEL[item.status]}</td>
                  <td>
                    <button
                      type="button"
                      data-testid={`execute-${item.id}`}
                      disabled={item.status === 'running' || item.status === 'done'}
                      onClick={() => void runOne(item.id)}
                    >
                      执行
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default CorrectionRecoveryPage;
