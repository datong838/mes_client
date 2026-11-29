import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.interfaceStates (module TNET, domain page)
 *
 * 收货与报工终端状态页面。
 * 通过 T-D2-api-client 的类型化 HTTP 客户端访问真实 API（不 mock）。
 * 页面结构对齐原型对应域：顶部标题 + 刷新按钮 + 状态卡片网格 + 错误/空态。
 */

// ---------------------------------------------------------------------------
// 类型定义（与 T-D2-api-client 约定对齐）
// ---------------------------------------------------------------------------

export type TerminalKind = 'receiving' | 'reporting';

export type TerminalState = 'online' | 'offline' | 'busy' | 'error';

export interface InterfaceStateItem {
  terminalId: string;
  terminalName: string;
  kind: TerminalKind;
  state: TerminalState;
  lastHeartbeat: string;
  pendingCount: number;
  message?: string;
}

export interface InterfaceStatesResponse {
  items: InterfaceStateItem[];
  updatedAt: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClient {
  get<T>(path: string, init?: { query?: Record<string, string | number | boolean> }): Promise<T>;
}

/** 错误码：与后端 handler 校验/业务错误对齐。 */
export type InterfaceStatesErrorCode =
  | 'INVALID_QUERY'
  | 'UNAUTHORIZED'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class InterfaceStatesError extends Error {
  readonly code: InterfaceStatesErrorCode;
  constructor(code: InterfaceStatesErrorCode, message: string) {
    super(message);
    this.name = 'InterfaceStatesError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责：入参校验 + 编排）
// ---------------------------------------------------------------------------

export interface InterfaceStatesQuery {
  kind?: TerminalKind;
  keyword?: string;
}

export function validateQuery(raw: InterfaceStatesQuery): InterfaceStatesQuery {
  const out: InterfaceStatesQuery = {};
  if (raw.kind !== undefined) {
    if (raw.kind !== 'receiving' && raw.kind !== 'reporting') {
      throw new InterfaceStatesError('INVALID_QUERY', `非法的终端类型: ${String(raw.kind)}`);
    }
    out.kind = raw.kind;
  }
  if (raw.keyword !== undefined) {
    const kw = raw.keyword.trim();
    if (kw.length > 64) {
      throw new InterfaceStatesError('INVALID_QUERY', '关键字长度不能超过 64');
    }
    if (kw.length > 0) {
      out.keyword = kw;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// service 层：调用真实 API 并做响应校验
// ---------------------------------------------------------------------------

export const INTERFACE_STATES_PATH = '/api/tnet/page/interface-states';

export async function fetchInterfaceStates(
  client: ApiClient,
  rawQuery: InterfaceStatesQuery,
): Promise<InterfaceStatesResponse> {
  const query = validateQuery(rawQuery);
  const queryParams: Record<string, string> = {};
  if (query.kind) queryParams.kind = query.kind;
  if (query.keyword) queryParams.keyword = query.keyword;

  let resp: InterfaceStatesResponse;
  try {
    resp = await client.get<InterfaceStatesResponse>(INTERFACE_STATES_PATH, {
      query: queryParams,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new InterfaceStatesError('NETWORK_ERROR', `请求终端状态失败: ${message}`);
  }

  if (!resp || !Array.isArray(resp.items)) {
    throw new InterfaceStatesError('SERVER_ERROR', '响应格式非法: 缺少 items 数组');
  }
  return resp;
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export const STATE_LABEL: Record<TerminalState, string> = {
  online: '在线',
  offline: '离线',
  busy: '忙碌',
  error: '异常',
};

export const KIND_LABEL: Record<TerminalKind, string> = {
  receiving: '收货终端',
  reporting: '报工终端',
};

export function formatHeartbeat(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '未知';
  return new Date(t).toLocaleString();
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface InterfaceStatesPageProps {
  client: ApiClient;
}

export function InterfaceStatesPage({ client }: InterfaceStatesPageProps): React.ReactElement {
  const [items, setItems] = useState<InterfaceStateItem[]>([]);
  const [updatedAt, setUpdatedAt] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [kind, setKind] = useState<TerminalKind | ''>('');
  const [keyword, setKeyword] = useState<string>('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query: InterfaceStatesQuery = {};
      if (kind) query.kind = kind;
      if (keyword.trim()) query.keyword = keyword.trim();
      const resp = await fetchInterfaceStates(client, query);
      setItems(resp.items);
      setUpdatedAt(resp.updatedAt);
    } catch (err) {
      if (err instanceof InterfaceStatesError) {
        setError(`[${err.code}] ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : String(err));
      }
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [client, kind, keyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(() => {
    const total = items.length;
    const abnormal = items.filter((i) => i.state === 'offline' || i.state === 'error').length;
    return { total, abnormal };
  }, [items]);

  return (
    <div className="interface-states-page" data-testid="interface-states-page">
      <header className="interface-states-header">
        <h1>收货与报工终端状态</h1>
        <div className="interface-states-summary">
          共 {summary.total} 台，异常 {summary.abnormal} 台
          {updatedAt ? ` · 更新于 ${formatHeartbeat(updatedAt)}` : ''}
        </div>
      </header>

      <section className="interface-states-filters">
        <label>
          终端类型
          <select
            data-testid="filter-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as TerminalKind | '')}
          >
            <option value="">全部</option>
            <option value="receiving">收货终端</option>
            <option value="reporting">报工终端</option>
          </select>
        </label>
        <label>
          关键字
          <input
            data-testid="filter-keyword"
            value={keyword}
            maxLength={64}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="终端编号/名称"
          />
        </label>
        <button type="button" data-testid="refresh" onClick={() => void load()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="interface-states-error" role="alert" data-testid="error">
          {error}
        </div>
      ) : null}

      {!error && !loading && items.length === 0 ? (
        <div className="interface-states-empty" data-testid="empty">
          暂无终端状态数据
        </div>
      ) : null}

      <ul className="interface-states-grid" data-testid="grid">
        {items.map((item) => (
          <li
            key={item.terminalId}
            className={`interface-state-card state-${item.state}`}
            data-testid={`card-${item.terminalId}`}
          >
            <div className="card-title">{item.terminalName}</div>
            <div className="card-kind">{KIND_LABEL[item.kind] ?? item.kind}</div>
            <div className="card-state">{STATE_LABEL[item.state] ?? item.state}</div>
            <div className="card-heartbeat">心跳: {formatHeartbeat(item.lastHeartbeat)}</div>
            <div className="card-pending">待处理: {item.pendingCount}</div>
            {item.message ? <div className="card-message">{item.message}</div> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default InterfaceStatesPage;
