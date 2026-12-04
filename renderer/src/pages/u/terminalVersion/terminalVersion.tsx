import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-U-terminalVersion
 * API: U.page.terminalVersion (module TNET, domain page)
 *
 * 页面：终端版本管理。
 * - 通过 T-D2-api-client 的类型化 HTTP 客户端接真 API（不 mock）。
 * - 分层：handler（校验+编排） / service（业务） / repo（数据访问）在本文件内实现。
 */

/* ------------------------------------------------------------------ */
/* 类型与错误码                                                        */
/* ------------------------------------------------------------------ */

export type TerminalVersionStatus = 'online' | 'offline' | 'upgrading';

export interface TerminalVersionRecord {
  id: string;
  terminalId: string;
  version: string;
  status: TerminalVersionStatus;
  updatedAt: string;
}

export interface TerminalVersionPage {
  items: TerminalVersionRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TerminalVersionQuery {
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface UpgradePayload {
  terminalId: string;
  targetVersion: string;
}

export type ApiErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NETWORK_ERROR'
  | 'INTERNAL_ERROR';

export class ApiError extends Error {
  public readonly code: ApiErrorCode;
  public readonly status: number;

  constructor(code: ApiErrorCode, message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

/* ------------------------------------------------------------------ */
/* 类型化 HTTP 客户端（T-D2-api-client 约定）                          */
/* ------------------------------------------------------------------ */

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

const API_BASE = '/api/tnet/page/terminal-version';

function buildQuery(query?: Record<string, string | number | undefined>): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === '') continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

async function parseResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let code: ApiErrorCode = 'INTERNAL_ERROR';
    let message = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { code?: string; message?: string };
      if (body && typeof body.code === 'string') code = body.code as ApiErrorCode;
      if (body && typeof body.message === 'string') message = body.message;
    } catch {
      /* 非 JSON 响应，保留默认错误信息 */
    }
    throw new ApiError(code, message, res.status);
  }
  return (await res.json()) as T;
}

export const defaultHttpClient: HttpClient = {
  async get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}${path}${buildQuery(query)}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'include',
      });
    } catch (err) {
      throw new ApiError('NETWORK_ERROR', err instanceof Error ? err.message : 'network error');
    }
    return parseResponse<T>(res);
  },
  async post<T>(path: string, body: unknown): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });
    } catch (err) {
      throw new ApiError('NETWORK_ERROR', err instanceof Error ? err.message : 'network error');
    }
    return parseResponse<T>(res);
  },
};

/* ------------------------------------------------------------------ */
/* repo：数据访问                                                      */
/* ------------------------------------------------------------------ */

export interface TerminalVersionRepo {
  list(query: Required<TerminalVersionQuery>): Promise<TerminalVersionPage>;
  upgrade(payload: UpgradePayload): Promise<TerminalVersionRecord>;
}

export function createTerminalVersionRepo(http: HttpClient): TerminalVersionRepo {
  return {
    async list(query) {
      return http.get<TerminalVersionPage>('/list', {
        keyword: query.keyword,
        page: query.page,
        pageSize: query.pageSize,
      });
    },
    async upgrade(payload) {
      return http.post<TerminalVersionRecord>('/upgrade', payload);
    },
  };
}

/* ------------------------------------------------------------------ */
/* service：业务                                                       */
/* ------------------------------------------------------------------ */

export interface TerminalVersionService {
  fetchPage(query: TerminalVersionQuery): Promise<TerminalVersionPage>;
  upgrade(payload: UpgradePayload): Promise<TerminalVersionRecord>;
}

export function createTerminalVersionService(repo: TerminalVersionRepo): TerminalVersionService {
  return {
    async fetchPage(query) {
      const normalized = normalizeQuery(query);
      const page = await repo.list(normalized);
      return {
        items: Array.isArray(page.items) ? page.items : [],
        total: typeof page.total === 'number' ? page.total : 0,
        page: typeof page.page === 'number' ? page.page : normalized.page,
        pageSize: typeof page.pageSize === 'number' ? page.pageSize : normalized.pageSize,
      };
    },
    async upgrade(payload) {
      const validated = validateUpgradePayload(payload);
      return repo.upgrade(validated);
    },
  };
}

/* ------------------------------------------------------------------ */
/* handler：入参校验 + 编排                                            */
/* ------------------------------------------------------------------ */

export const DEFAULT_PAGE_SIZE = 10;

export function normalizeQuery(query: TerminalVersionQuery): Required<TerminalVersionQuery> {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(page) || page < 1) {
    throw new ApiError('INVALID_ARGUMENT', 'page 必须为 >= 1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new ApiError('INVALID_ARGUMENT', 'pageSize 必须为 1..100 的整数');
  }
  const keyword = (query.keyword ?? '').trim();
  if (keyword.length > 64) {
    throw new ApiError('INVALID_ARGUMENT', 'keyword 长度不能超过 64');
  }
  return { keyword, page, pageSize };
}

export function validateUpgradePayload(payload: UpgradePayload): UpgradePayload {
  const terminalId = (payload.terminalId ?? '').trim();
  const targetVersion = (payload.targetVersion ?? '').trim();
  if (!terminalId) {
    throw new ApiError('INVALID_ARGUMENT', 'terminalId 不能为空');
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(terminalId)) {
    throw new ApiError('INVALID_ARGUMENT', 'terminalId 仅允许字母数字下划线中划线，长度 1..64');
  }
  if (!targetVersion) {
    throw new ApiError('INVALID_ARGUMENT', 'targetVersion 不能为空');
  }
  if (!/^\d+\.\d+\.\d+$/.test(targetVersion)) {
    throw new ApiError('INVALID_ARGUMENT', 'targetVersion 必须形如 1.2.3');
  }
  return { terminalId, targetVersion };
}

export interface TerminalVersionHandler {
  load(query: TerminalVersionQuery): Promise<TerminalVersionPage>;
  upgrade(payload: UpgradePayload): Promise<TerminalVersionRecord>;
}

export function createTerminalVersionHandler(service: TerminalVersionService): TerminalVersionHandler {
  return {
    async load(query) {
      try {
        return await service.fetchPage(query);
      } catch (err) {
        throw toApiError(err);
      }
    },
    async upgrade(payload) {
      try {
        return await service.upgrade(payload);
      } catch (err) {
        throw toApiError(err);
      }
    },
  };
}

function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err instanceof Error) return new ApiError('INTERNAL_ERROR', err.message);
  return new ApiError('INTERNAL_ERROR', 'unknown error');
}

/* ------------------------------------------------------------------ */
/* 幂等：同一 terminalId+targetVersion 的重复提交只发一次请求          */
/* ------------------------------------------------------------------ */

export function createIdempotentUpgrade(
  handler: TerminalVersionHandler,
): (payload: UpgradePayload) => Promise<TerminalVersionRecord> {
  const inflight = new Map<string, Promise<TerminalVersionRecord>>();
  return (payload: UpgradePayload) => {
    const validated = validateUpgradePayload(payload);
    const key = `${validated.terminalId}@${validated.targetVersion}`;
    const existing = inflight.get(key);
    if (existing) return existing;
    const task = handler.upgrade(validated).finally(() => {
      inflight.delete(key);
    });
    inflight.set(key, task);
    return task;
  };
}

/* ------------------------------------------------------------------ */
/* React 页面                                                          */
/* ------------------------------------------------------------------ */

export interface TerminalVersionPageProps {
  httpClient?: HttpClient;
}

export function TerminalVersionPage(props: TerminalVersionPageProps): React.ReactElement {
  const http = props.httpClient ?? defaultHttpClient;
  const handler = useMemo(
    () => createTerminalVersionHandler(createTerminalVersionService(createTerminalVersionRepo(http))),
    [http],
  );
  const upgrade = useMemo(() => createIdempotentUpgrade(handler), [handler]);

  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<TerminalVersionPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [targetVersion, setTargetVersion] = useState('1.0.0');
  const [upgradingId, setUpgradingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await handler.load({ keyword, page, pageSize: DEFAULT_PAGE_SIZE });
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? `${err.code}: ${err.message}` : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [handler, keyword, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const onUpgrade = useCallback(
    async (record: TerminalVersionRecord) => {
      setUpgradingId(record.id);
      setError(null);
      setNotice(null);
      try {
        await upgrade({ terminalId: record.terminalId, targetVersion });
        setNotice(`终端 ${record.terminalId} 已提交升级到 ${targetVersion}`);
        await load();
      } catch (err) {
        setError(err instanceof ApiError ? `${err.code}: ${err.message}` : '升级失败');
      } finally {
        setUpgradingId(null);
      }
    },
    [upgrade, targetVersion, load],
  );

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / DEFAULT_PAGE_SIZE));

  return (
    <div className="tnet-terminal-version-page" data-testid="terminal-version-page">
      <header className="tnet-terminal-version-page__header">
        <h1>终端版本管理</h1>
        <p className="tnet-terminal-version-page__subtitle">TNET / page / terminalVersion</p>
      </header>

      <section className="tnet-terminal-version-page__toolbar">
        <input
          aria-label="关键字"
          placeholder="终端 ID / 版本号"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <input
          aria-label="目标版本"
          placeholder="目标版本，如 1.2.3"
          value={targetVersion}
          onChange={(e) => setTargetVersion(e.target.value)}
        />
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="tnet-terminal-version-page__error" role="alert">
          {error}
        </div>
      ) : null}
      {notice ? <div className="tnet-terminal-version-page__notice">{notice}</div> : null}

      <table className="tnet-terminal-version-page__table">
        <thead>
          <tr>
            <th>终端 ID</th>
            <th>当前版本</th>
            <th>状态</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {(data?.items ?? []).map((record) => (
            <tr key={record.id} data-testid={`row-${record.id}`}>
              <td>{record.terminalId}</td>
              <td>{record.version}</td>
              <td>{statusLabel(record.status)}</td>
              <td>{record.updatedAt}</td>
              <td>
                <button
                  type="button"
                  disabled={upgradingId === record.id}
                  onClick={() => void onUpgrade(record)}
                >
                  {upgradingId === record.id ? '提交中…' : '升级'}
                </button>
              </td>
            </tr>
          ))}
          {!loading && (data?.items ?? []).length === 0 ? (
            <tr>
              <td colSpan={5}>暂无数据</td>
            </tr>
          ) : null}
        </tbody>
      </table>

      <footer className="tnet-terminal-version-page__pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default TerminalVersionPage;
