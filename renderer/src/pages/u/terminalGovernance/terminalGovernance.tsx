import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-U-terminalGovernance
 * API: U.page.terminalGovernance (module TNET, domain page)
 *
 * 终端、设备来源与通知治理页面。
 * 数据访问通过类型化 HTTP 客户端（T-D2-api-client）接真 API，不做 mock。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type TerminalStatus = 'online' | 'offline' | 'pending';

export type DeviceSource = 'web' | 'mobile' | 'kiosk' | 'api';

export type NotifyChannel = 'email' | 'sms' | 'push' | 'webhook';

export interface TerminalRecord {
  id: string;
  name: string;
  status: TerminalStatus;
  source: DeviceSource;
  lastSeenAt: string;
  notifyChannels: NotifyChannel[];
}

export interface TerminalGovernanceQuery {
  keyword?: string;
  status?: TerminalStatus | 'all';
  source?: DeviceSource | 'all';
}

export interface TerminalGovernanceResponse {
  items: TerminalRecord[];
  total: number;
}

export interface UpdateNotifyPayload {
  terminalId: string;
  channels: NotifyChannel[];
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_QUERY: 'TNET_INVALID_QUERY',
  INVALID_PAYLOAD: 'TNET_INVALID_PAYLOAD',
  DUPLICATE_SUBMIT: 'TNET_DUPLICATE_SUBMIT',
  NETWORK_ERROR: 'TNET_NETWORK_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

export class TerminalGovernanceError extends Error {
  public readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'TerminalGovernanceError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

const STATUS_VALUES: readonly TerminalStatus[] = ['online', 'offline', 'pending'];
const SOURCE_VALUES: readonly DeviceSource[] = ['web', 'mobile', 'kiosk', 'api'];
const CHANNEL_VALUES: readonly NotifyChannel[] = ['email', 'sms', 'push', 'webhook'];

export function validateQuery(input: TerminalGovernanceQuery): TerminalGovernanceQuery {
  const keyword = input.keyword?.trim();
  if (keyword !== undefined && keyword.length > 64) {
    throw new TerminalGovernanceError(ErrorCodes.INVALID_QUERY, 'keyword 长度不能超过 64');
  }
  const status = input.status ?? 'all';
  if (status !== 'all' && !STATUS_VALUES.includes(status)) {
    throw new TerminalGovernanceError(ErrorCodes.INVALID_QUERY, `非法 status: ${String(status)}`);
  }
  const source = input.source ?? 'all';
  if (source !== 'all' && !SOURCE_VALUES.includes(source)) {
    throw new TerminalGovernanceError(ErrorCodes.INVALID_QUERY, `非法 source: ${String(source)}`);
  }
  return { keyword: keyword && keyword.length > 0 ? keyword : undefined, status, source };
}

export function validateUpdatePayload(input: UpdateNotifyPayload): UpdateNotifyPayload {
  if (typeof input.terminalId !== 'string' || input.terminalId.trim().length === 0) {
    throw new TerminalGovernanceError(ErrorCodes.INVALID_PAYLOAD, 'terminalId 不能为空');
  }
  if (!Array.isArray(input.channels)) {
    throw new TerminalGovernanceError(ErrorCodes.INVALID_PAYLOAD, 'channels 必须是数组');
  }
  const seen = new Set<NotifyChannel>();
  for (const ch of input.channels) {
    if (!CHANNEL_VALUES.includes(ch)) {
      throw new TerminalGovernanceError(ErrorCodes.INVALID_PAYLOAD, `非法通知渠道: ${String(ch)}`);
    }
    if (seen.has(ch)) {
      throw new TerminalGovernanceError(ErrorCodes.INVALID_PAYLOAD, `重复通知渠道: ${ch}`);
    }
    seen.add(ch);
  }
  return { terminalId: input.terminalId.trim(), channels: [...seen] };
}

// ---------------------------------------------------------------------------
// Service / Repo（数据访问通过注入的 HttpClient）
// ---------------------------------------------------------------------------

export const API_BASE = '/api/tnet/terminal-governance';

export interface TerminalGovernanceService {
  list(query: TerminalGovernanceQuery): Promise<TerminalGovernanceResponse>;
  updateNotify(payload: UpdateNotifyPayload): Promise<TerminalRecord>;
}

export function createTerminalGovernanceService(http: HttpClient): TerminalGovernanceService {
  return {
    async list(query: TerminalGovernanceQuery): Promise<TerminalGovernanceResponse> {
      const valid = validateQuery(query);
      try {
        const res = await http.get<TerminalGovernanceResponse>(`${API_BASE}/terminals`, {
          keyword: valid.keyword,
          status: valid.status,
          source: valid.source,
        });
        if (!res || !Array.isArray(res.items)) {
          throw new TerminalGovernanceError(ErrorCodes.NETWORK_ERROR, '响应格式非法');
        }
        return res;
      } catch (err) {
        if (err instanceof TerminalGovernanceError) throw err;
        throw new TerminalGovernanceError(
          ErrorCodes.NETWORK_ERROR,
          err instanceof Error ? err.message : '网络请求失败',
        );
      }
    },

    async updateNotify(payload: UpdateNotifyPayload): Promise<TerminalRecord> {
      const valid = validateUpdatePayload(payload);
      try {
        return await http.post<TerminalRecord>(`${API_BASE}/terminals/notify`, valid);
      } catch (err) {
        if (err instanceof TerminalGovernanceError) throw err;
        throw new TerminalGovernanceError(
          ErrorCodes.NETWORK_ERROR,
          err instanceof Error ? err.message : '网络请求失败',
        );
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 幂等提交守卫
// ---------------------------------------------------------------------------

export class SubmitGuard {
  private readonly inflight = new Set<string>();

  public async run<T>(key: string, task: () => Promise<T>): Promise<T> {
    if (this.inflight.has(key)) {
      throw new TerminalGovernanceError(ErrorCodes.DUPLICATE_SUBMIT, `重复提交: ${key}`);
    }
    this.inflight.add(key);
    try {
      return await task();
    } finally {
      this.inflight.delete(key);
    }
  }

  public isInflight(key: string): boolean {
    return this.inflight.has(key);
  }
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export const STATUS_LABEL: Record<TerminalStatus, string> = {
  online: '在线',
  offline: '离线',
  pending: '待激活',
};

export const SOURCE_LABEL: Record<DeviceSource, string> = {
  web: 'Web 端',
  mobile: '移动端',
  kiosk: '自助终端',
  api: 'API 接入',
};

export const CHANNEL_LABEL: Record<NotifyChannel, string> = {
  email: '邮件',
  sms: '短信',
  push: '推送',
  webhook: 'Webhook',
};

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface TerminalGovernancePageProps {
  http: HttpClient;
}

export function TerminalGovernancePage(props: TerminalGovernancePageProps): React.ReactElement {
  const service = useMemo(() => createTerminalGovernanceService(props.http), [props.http]);
  const guard = useMemo(() => new SubmitGuard(), []);

  const [keyword, setKeyword] = useState<string>('');
  const [status, setStatus] = useState<TerminalStatus | 'all'>('all');
  const [source, setSource] = useState<DeviceSource | 'all'>('all');
  const [items, setItems] = useState<TerminalRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await service.list({ keyword, status, source });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [service, keyword, status, source]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleChannel = useCallback(
    async (record: TerminalRecord, channel: NotifyChannel): Promise<void> => {
      const next = record.notifyChannels.includes(channel)
        ? record.notifyChannels.filter((c) => c !== channel)
        : [...record.notifyChannels, channel];
      const key = `${record.id}:${[...next].sort().join(',')}`;
      setError(null);
      setNotice(null);
      try {
        const updated = await guard.run(key, () =>
          service.updateNotify({ terminalId: record.id, channels: next }),
        );
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
        setNotice(`已更新 ${record.name} 的通知渠道`);
      } catch (err) {
        setError(err instanceof Error ? err.message : '更新失败');
      }
    },
    [guard, service],
  );

  return (
    <div className="tnet-terminal-governance" data-testid="terminal-governance-page">
      <header className="tnet-page-header">
        <h1>终端、设备来源与通知治理</h1>
        <p className="tnet-page-subtitle">统一管理接入终端、设备来源与通知渠道配置</p>
      </header>

      <section className="tnet-filters" aria-label="筛选条件">
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="终端名称 / ID"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <label>
          状态
          <select value={status} onChange={(e) => setStatus(e.target.value as TerminalStatus | 'all')}>
            <option value="all">全部</option>
            {STATUS_VALUES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          来源
          <select value={source} onChange={(e) => setSource(e.target.value as DeviceSource | 'all')}>
            <option value="all">全部</option>
            {SOURCE_VALUES.map((s) => (
              <option key={s} value={s}>
                {SOURCE_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error !== null && (
        <div className="tnet-error" role="alert" data-testid="terminal-governance-error">
          {error}
        </div>
      )}
      {notice !== null && (
        <div className="tnet-notice" role="status" data-testid="terminal-governance-notice">
          {notice}
        </div>
      )}

      <section className="tnet-summary" aria-label="统计">
        共 <strong data-testid="terminal-governance-total">{total}</strong> 个终端
      </section>

      <table className="tnet-table">
        <thead>
          <tr>
            <th>终端</th>
            <th>状态</th>
            <th>来源</th>
            <th>最近在线</th>
            <th>通知渠道</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={5} className="tnet-empty">
                暂无数据
              </td>
            </tr>
          ) : (
            items.map((record) => (
              <tr key={record.id} data-testid={`terminal-row-${record.id}`}>
                <td>{record.name}</td>
                <td>{STATUS_LABEL[record.status]}</td>
                <td>{SOURCE_LABEL[record.source]}</td>
                <td>{record.lastSeenAt}</td>
                <td>
                  {CHANNEL_VALUES.map((ch) => (
                    <label key={ch} className="tnet-channel">
                      <input
                        type="checkbox"
                        checked={record.notifyChannels.includes(ch)}
                        onChange={() => void toggleChannel(record, ch)}
                      />
                      {CHANNEL_LABEL[ch]}
                    </label>
                  ))}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default TerminalGovernancePage;
