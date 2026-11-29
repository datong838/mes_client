import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.productionShortageReview
 * 生产准备缺口（Production Shortage Review）页面。
 *
 * 数据来源：真实 HTTP API（不 mock）。
 *  - GET  /api/tnet/production/shortage-review?workOrderNo=&lineCode=&status=
 *  - POST /api/tnet/production/shortage-review/:id/ack   （确认缺口）
 *
 * 分层：
 *  - handler：入参校验 + 编排（本文件内 validateQuery / validateAck）
 *  - service：业务规则（buildQuery / normalizeRow / computeSummary）
 *  - repo：数据访问（httpGet / httpPost，基于 fetch）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type ShortageStatus = 'OPEN' | 'ACKED' | 'CLOSED';

export interface ShortageRow {
  id: string;
  workOrderNo: string;
  lineCode: string;
  materialCode: string;
  materialName: string;
  requiredQty: number;
  availableQty: number;
  shortageQty: number;
  unit: string;
  status: ShortageStatus;
  requiredAt: string;
  updatedAt: string;
}

export interface ShortageQuery {
  workOrderNo?: string;
  lineCode?: string;
  status?: ShortageStatus;
}

export interface ShortageSummary {
  total: number;
  openCount: number;
  ackedCount: number;
  closedCount: number;
  totalShortageQty: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  INVALID_ID: 'E_INVALID_ID',
  NETWORK: 'E_NETWORK',
  HTTP: 'E_HTTP',
  BAD_PAYLOAD: 'E_BAD_PAYLOAD',
  DUPLICATE_ACK: 'E_DUPLICATE_ACK',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// repo：数据访问层（真实 HTTP）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | undefined>): Promise<ApiResult<T>>;
  post<T>(path: string, body?: unknown): Promise<ApiResult<T>>;
}

function buildUrl(path: string, query?: Record<string, string | undefined>): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== '') params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export function createHttpClient(baseUrl = ''): HttpClient {
  const doFetch = async <T,>(url: string, init?: RequestInit): Promise<ApiResult<T>> => {
    let res: Response;
    try {
      res = await fetch(url, {
        ...init,
        headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      });
    } catch (e) {
      return {
        ok: false,
        error: { code: ErrorCodes.NETWORK, message: e instanceof Error ? e.message : 'network error' },
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        error: { code: ErrorCodes.HTTP, message: `HTTP ${res.status}` },
      };
    }
    try {
      const data = (await res.json()) as T;
      return { ok: true, data };
    } catch (e) {
      return {
        ok: false,
        error: { code: ErrorCodes.BAD_PAYLOAD, message: e instanceof Error ? e.message : 'bad payload' },
      };
    }
  };

  return {
    get: <T,>(path: string, query?: Record<string, string | undefined>) =>
      doFetch<T>(buildUrl(`${baseUrl}${path}`, query), { method: 'GET' }),
    post: <T,>(path: string, body?: unknown) =>
      doFetch<T>(`${baseUrl}${path}`, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  };
}

// ---------------------------------------------------------------------------
// handler：入参校验
// ---------------------------------------------------------------------------

export function validateQuery(input: ShortageQuery): ApiResult<ShortageQuery> {
  const out: ShortageQuery = {};
  if (input.workOrderNo !== undefined) {
    const v = input.workOrderNo.trim();
    if (v.length > 64) {
      return { ok: false, error: { code: ErrorCodes.INVALID_QUERY, message: 'workOrderNo 过长（>64）' } };
    }
    if (v) out.workOrderNo = v;
  }
  if (input.lineCode !== undefined) {
    const v = input.lineCode.trim();
    if (v.length > 32) {
      return { ok: false, error: { code: ErrorCodes.INVALID_QUERY, message: 'lineCode 过长（>32）' } };
    }
    if (v) out.lineCode = v;
  }
  if (input.status !== undefined) {
    const allowed: ShortageStatus[] = ['OPEN', 'ACKED', 'CLOSED'];
    if (!allowed.includes(input.status)) {
      return { ok: false, error: { code: ErrorCodes.INVALID_QUERY, message: `status 非法：${String(input.status)}` } };
    }
    out.status = input.status;
  }
  return { ok: true, data: out };
}

export function validateAckId(id: string): ApiResult<string> {
  const v = (id ?? '').trim();
  if (!v) {
    return { ok: false, error: { code: ErrorCodes.INVALID_ID, message: 'id 不能为空' } };
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(v)) {
    return { ok: false, error: { code: ErrorCodes.INVALID_ID, message: 'id 格式非法' } };
  }
  return { ok: true, data: v };
}

// ---------------------------------------------------------------------------
// service：业务规则
// ---------------------------------------------------------------------------

export function normalizeRow(raw: Partial<ShortageRow> & { id: string }): ShortageRow {
  const requiredQty = Number(raw.requiredQty ?? 0);
  const availableQty = Number(raw.availableQty ?? 0);
  const shortageQty = Number.isFinite(Number(raw.shortageQty))
    ? Number(raw.shortageQty)
    : Math.max(0, requiredQty - availableQty);
  const status: ShortageStatus =
    raw.status === 'ACKED' || raw.status === 'CLOSED' || raw.status === 'OPEN' ? raw.status : 'OPEN';
  return {
    id: raw.id,
    workOrderNo: raw.workOrderNo ?? '',
    lineCode: raw.lineCode ?? '',
    materialCode: raw.materialCode ?? '',
    materialName: raw.materialName ?? '',
    requiredQty,
    availableQty,
    shortageQty,
    unit: raw.unit ?? '',
    status,
    requiredAt: raw.requiredAt ?? '',
    updatedAt: raw.updatedAt ?? '',
  };
}

export function computeSummary(rows: ShortageRow[]): ShortageSummary {
  let openCount = 0;
  let ackedCount = 0;
  let closedCount = 0;
  let totalShortageQty = 0;
  for (const r of rows) {
    if (r.status === 'OPEN') openCount += 1;
    else if (r.status === 'ACKED') ackedCount += 1;
    else closedCount += 1;
    totalShortageQty += r.shortageQty;
  }
  return { total: rows.length, openCount, ackedCount, closedCount, totalShortageQty };
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface ProductionShortageReviewProps {
  client?: HttpClient;
  baseUrl?: string;
}

const STATUS_LABEL: Record<ShortageStatus, string> = {
  OPEN: '待处理',
  ACKED: '已确认',
  CLOSED: '已关闭',
};

const STATUS_COLOR: Record<ShortageStatus, string> = {
  OPEN: '#d4380d',
  ACKED: '#d48806',
  CLOSED: '#389e0d',
};

export function ProductionShortageReview(props: ProductionShortageReviewProps): JSX.Element {
  const client = useMemo(() => props.client ?? createHttpClient(props.baseUrl ?? ''), [props.client, props.baseUrl]);

  const [workOrderNo, setWorkOrderNo] = useState('');
  const [lineCode, setLineCode] = useState('');
  const [status, setStatus] = useState<ShortageStatus | ''>('');

  const [rows, setRows] = useState<ShortageRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [ackingId, setAckingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const queryInput: ShortageQuery = {
      workOrderNo: workOrderNo || undefined,
      lineCode: lineCode || undefined,
      status: status || undefined,
    };
    const validated = validateQuery(queryInput);
    if (!validated.ok) {
      setError(validated.error);
      return;
    }
    setLoading(true);
    setError(null);
    const res = await client.get<{ items: Array<Partial<ShortageRow> & { id: string }> }>(
      '/api/tnet/production/shortage-review',
      {
        workOrderNo: validated.data.workOrderNo,
        lineCode: validated.data.lineCode,
        status: validated.data.status,
      },
    );
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      setRows([]);
      return;
    }
    const items = Array.isArray(res.data?.items) ? res.data.items : [];
    setRows(items.map((it) => normalizeRow(it)));
  }, [client, workOrderNo, lineCode, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const onAck = useCallback(
    async (id: string) => {
      const validated = validateAckId(id);
      if (!validated.ok) {
        setError(validated.error);
        return;
      }
      const target = rows.find((r) => r.id === validated.data);
      if (target && target.status !== 'OPEN') {
        setError({ code: ErrorCodes.DUPLICATE_ACK, message: '该缺口已确认，无需重复提交' });
        return;
      }
      setAckingId(validated.data);
      setError(null);
      const res = await client.post<{ id: string; status: ShortageStatus }>(
        `/api/tnet/production/shortage-review/${encodeURIComponent(validated.data)}/ack`,
        { id: validated.data },
      );
      setAckingId(null);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setRows((prev) =>
        prev.map((r) => (r.id === validated.data ? { ...r, status: res.data.status ?? 'ACKED' } : r)),
      );
    },
    [client, rows],
  );

  const summary = useMemo(() => computeSummary(rows), [rows]);

  return (
    <div className="page-production-shortage-review" style={{ padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>生产准备缺口</h2>
        <div style={{ color: '#888', fontSize: 12 }}>Production Shortage Review · TNET</div>
      </header>

      <section
        className="filters"
        style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}
      >
        <input
          aria-label="工单号"
          placeholder="工单号"
          value={workOrderNo}
          onChange={(e) => setWorkOrderNo(e.target.value)}
          style={{ padding: '4px 8px' }}
        />
        <input
          aria-label="产线"
          placeholder="产线编码"
          value={lineCode}
          onChange={(e) => setLineCode(e.target.value)}
          style={{ padding: '4px 8px' }}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => setStatus(e.target.value as ShortageStatus | '')}
          style={{ padding: '4px 8px' }}
        >
          <option value="">全部状态</option>
          <option value="OPEN">待处理</option>
          <option value="ACKED">已确认</option>
          <option value="CLOSED">已关闭</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </section>

      <section className="summary" style={{ display: 'flex', gap: 16, marginBottom: 12, fontSize: 13 }}>
        <span>总计：{summary.total}</span>
        <span style={{ color: STATUS_COLOR.OPEN }}>待处理：{summary.openCount}</span>
        <span style={{ color: STATUS_COLOR.ACKED }}>已确认：{summary.ackedCount}</span>
        <span style={{ color: STATUS_COLOR.CLOSED }}>已关闭：{summary.closedCount}</span>
        <span>缺口总量：{summary.totalShortageQty}</span>
      </section>

      {error ? (
        <div role="alert" style={{ color: '#cf1322', marginBottom: 12 }}>
          [{error.code}] {error.message}
        </div>
      ) : null}

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ background: '#fafafa', textAlign: 'left' }}>
            <th style={{ border: '1px solid #eee', padding: 6 }}>工单号</th>
            <th style={{ border: '1px solid #eee', padding: 6 }}>产线</th>
            <th style={{ border: '1px solid #eee', padding: 6 }}>物料</th>
            <th style={{ border: '1px solid #eee', padding: 6 }}>需求</th>
            <th style={{ border: '1px solid #eee', padding: 6 }}>可用</th>
            <th style={{ border: '1px solid #eee', padding: 6 }}>缺口</th>
            <th style={{ border: '1px solid #eee', padding: 6 }}>需求时间</th>
            <th style={{ border: '1px solid #eee', padding: 6 }}>状态</th>
            <th style={{ border: '1px solid #eee', padding: 6 }}>操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={9} style={{ border: '1px solid #eee', padding: 12, textAlign: 'center', color: '#999' }}>
                {loading ? '加载中…' : '暂无缺口数据'}
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id}>
                <td style={{ border: '1px solid #eee', padding: 6 }}>{r.workOrderNo}</td>
                <td style={{ border: '1px solid #eee', padding: 6 }}>{r.lineCode}</td>
                <td style={{ border: '1px solid #eee', padding: 6 }}>
                  {r.materialCode} {r.materialName}
                </td>
                <td style={{ border: '1px solid #eee', padding: 6 }}>
                  {r.requiredQty} {r.unit}
                </td>
                <td style={{ border: '1px solid #eee', padding: 6 }}>
                  {r.availableQty} {r.unit}
                </td>
                <td style={{ border: '1px solid #eee', padding: 6, color: STATUS_COLOR.OPEN }}>
                  {r.shortageQty} {r.unit}
                </td>
                <td style={{ border: '1px solid #eee', padding: 6 }}>{r.requiredAt}</td>
                <td style={{ border: '1px solid #eee', padding: 6, color: STATUS_COLOR[r.status] }}>
                  {STATUS_LABEL[r.status]}
                </td>
                <td style={{ border: '1px solid #eee', padding: 6 }}>
                  <button
                    type="button"
                    disabled={r.status !== 'OPEN' || ackingId === r.id}
                    onClick={() => void onAck(r.id)}
                  >
                    {ackingId === r.id ? '提交中…' : '确认缺口'}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default ProductionShortageReview;
