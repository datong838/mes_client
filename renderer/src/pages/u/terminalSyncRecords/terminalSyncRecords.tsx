import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-U-terminalSyncRecords
 * API: U.page.terminalSyncRecords (module TNET, domain page)
 *
 * 页面：查看终端同步记录。
 * 数据来源：真实 HTTP API（不 mock）。
 */

export interface TerminalSyncRecord {
  id: string;
  terminalId: string;
  terminalName: string;
  status: 'success' | 'failed' | 'pending';
  syncedAt: string;
  recordCount: number;
  message?: string;
}

export interface TerminalSyncRecordsQuery {
  terminalId?: string;
  status?: 'success' | 'failed' | 'pending' | '';
  page: number;
  pageSize: number;
}

export interface TerminalSyncRecordsResponse {
  items: TerminalSyncRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiClientLike {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}

export interface TerminalSyncRecordsProps {
  /** 类型化 HTTP 客户端（来自 T-D2-api-client），必须接真 API。 */
  apiClient: ApiClientLike;
}

export const TERMINAL_SYNC_RECORDS_ENDPOINT = '/api/tnet/page/terminalSyncRecords';

export class TerminalSyncRecordsError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'TerminalSyncRecordsError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<TerminalSyncRecord['status'], string> = {
  success: '成功',
  failed: '失败',
  pending: '同步中',
};

const STATUS_COLOR: Record<TerminalSyncRecord['status'], string> = {
  success: '#1a7f37',
  failed: '#cf222e',
  pending: '#9a6700',
};

/** 入参校验：页码/页大小/状态。 */
export function validateQuery(query: TerminalSyncRecordsQuery): void {
  if (!Number.isInteger(query.page) || query.page < 1) {
    throw new TerminalSyncRecordsError('INVALID_PAGE', '页码必须为大于等于 1 的整数');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new TerminalSyncRecordsError('INVALID_PAGE_SIZE', '页大小必须为 1-200 的整数');
  }
  if (
    query.status !== undefined &&
    query.status !== '' &&
    query.status !== 'success' &&
    query.status !== 'failed' &&
    query.status !== 'pending'
  ) {
    throw new TerminalSyncRecordsError('INVALID_STATUS', '状态取值非法');
  }
}

/** 响应校验：确保结构合法，避免脏数据渲染。 */
export function validateResponse(data: unknown): TerminalSyncRecordsResponse {
  if (typeof data !== 'object' || data === null) {
    throw new TerminalSyncRecordsError('INVALID_RESPONSE', '响应体不是对象');
  }
  const obj = data as Record<string, unknown>;
  if (!Array.isArray(obj.items)) {
    throw new TerminalSyncRecordsError('INVALID_RESPONSE', '响应缺少 items 数组');
  }
  if (typeof obj.total !== 'number' || !Number.isFinite(obj.total)) {
    throw new TerminalSyncRecordsError('INVALID_RESPONSE', '响应缺少合法 total');
  }
  const items: TerminalSyncRecord[] = obj.items.map((raw, idx) => {
    if (typeof raw !== 'object' || raw === null) {
      throw new TerminalSyncRecordsError('INVALID_RESPONSE', `第 ${idx} 条记录非法`);
    }
    const r = raw as Record<string, unknown>;
    if (typeof r.id !== 'string' || typeof r.terminalId !== 'string') {
      throw new TerminalSyncRecordsError('INVALID_RESPONSE', `第 ${idx} 条记录缺少 id/terminalId`);
    }
    const status = r.status;
    if (status !== 'success' && status !== 'failed' && status !== 'pending') {
      throw new TerminalSyncRecordsError('INVALID_RESPONSE', `第 ${idx} 条记录状态非法`);
    }
    return {
      id: r.id,
      terminalId: r.terminalId,
      terminalName: typeof r.terminalName === 'string' ? r.terminalName : r.terminalId,
      status,
      syncedAt: typeof r.syncedAt === 'string' ? r.syncedAt : '',
      recordCount: typeof r.recordCount === 'number' ? r.recordCount : 0,
      message: typeof r.message === 'string' ? r.message : undefined,
    };
  });
  return {
    items,
    total: obj.total,
    page: typeof obj.page === 'number' ? obj.page : 1,
    pageSize: typeof obj.pageSize === 'number' ? obj.pageSize : items.length,
  };
}

/** 数据访问：调用真实 API。 */
export async function fetchTerminalSyncRecords(
  apiClient: ApiClientLike,
  query: TerminalSyncRecordsQuery,
): Promise<TerminalSyncRecordsResponse> {
  validateQuery(query);
  const params: Record<string, unknown> = {
    page: query.page,
    pageSize: query.pageSize,
  };
  if (query.terminalId && query.terminalId.trim() !== '') {
    params.terminalId = query.terminalId.trim();
  }
  if (query.status) {   // '' 已被真假判断排除
    params.status = query.status;
  }
  const raw = await apiClient.get<unknown>(TERMINAL_SYNC_RECORDS_ENDPOINT, params);
  return validateResponse(raw);
}

export function TerminalSyncRecords(props: TerminalSyncRecordsProps): React.ReactElement {
  const { apiClient } = props;
  const [terminalId, setTerminalId] = useState<string>('');
  const [status, setStatus] = useState<TerminalSyncRecordsQuery['status']>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [data, setData] = useState<TerminalSyncRecordsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query: TerminalSyncRecordsQuery = { terminalId, status, page, pageSize };
      const resp = await fetchTerminalSyncRecords(apiClient, query);
      setData(resp);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '加载失败';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [apiClient, terminalId, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data) return 1;
    return Math.max(1, Math.ceil(data.total / pageSize));
  }, [data, pageSize]);

  const onSearch = useCallback(() => {
    setPage(1);
    void load();
  }, [load]);

  return (
    <div className="terminal-sync-records-page" style={{ padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <h2 style={{ margin: '0 0 12px' }}>终端同步记录</h2>

      <div className="filters" style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <input
          aria-label="终端ID"
          placeholder="终端ID"
          value={terminalId}
          onChange={(e) => setTerminalId(e.target.value)}
          style={{ padding: '4px 8px' }}
        />
        <select
          aria-label="同步状态"
          value={status}
          onChange={(e) => setStatus(e.target.value as TerminalSyncRecordsQuery['status'])}
          style={{ padding: '4px 8px' }}
        >
          <option value="">全部状态</option>
          <option value="success">成功</option>
          <option value="failed">失败</option>
          <option value="pending">同步中</option>
        </select>
        <button type="button" onClick={onSearch} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </div>

      {error !== '' && (
        <div role="alert" style={{ color: '#cf222e', marginBottom: 12 }}>
          {error}
        </div>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={thStyle}>终端ID</th>
            <th style={thStyle}>终端名称</th>
            <th style={thStyle}>状态</th>
            <th style={thStyle}>同步时间</th>
            <th style={thStyle}>记录数</th>
            <th style={thStyle}>说明</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((row) => (
              <tr key={row.id}>
                <td style={tdStyle}>{row.terminalId}</td>
                <td style={tdStyle}>{row.terminalName}</td>
                <td style={{ ...tdStyle, color: STATUS_COLOR[row.status] }}>{STATUS_LABEL[row.status]}</td>
                <td style={tdStyle}>{row.syncedAt}</td>
                <td style={tdStyle}>{row.recordCount}</td>
                <td style={tdStyle}>{row.message ?? '-'}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td style={tdStyle} colSpan={6}>
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="pager" style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}>
        <button type="button" disabled={loading || page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data ? data.total : 0} 条
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </div>
    </div>
  );
}

const thStyle: React.CSSProperties = {
  textAlign: 'left',
  borderBottom: '1px solid #d0d7de',
  padding: '6px 8px',
  background: '#f6f8fa',
};

const tdStyle: React.CSSProperties = {
  borderBottom: '1px solid #eaeef2',
  padding: '6px 8px',
};

export default TerminalSyncRecords;
