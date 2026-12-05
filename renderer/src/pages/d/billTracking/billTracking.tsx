import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-billTracking — 承兑票据跟进页面
 * 模块 TNET / 域 page / API D.page.billTracking
 *
 * 分层（同文件内）：
 *  - handler: 入参校验 + 编排（validateQuery / validateAction）
 *  - service: 业务规则（跟进状态流转、幂等键生成）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游 T-D2-api-client 约定对齐）
// ---------------------------------------------------------------------------

export type BillStatus =
  | 'ISSUED'
  | 'ENDORSED'
  | 'DISCOUNTED'
  | 'MATURED'
  | 'SETTLED'
  | 'CANCELLED';

export interface BillTrackingRow {
  billNo: string;
  drawer: string;
  payee: string;
  amount: number;
  currency: string;
  issueDate: string;
  dueDate: string;
  status: BillStatus;
  lastFollowUpAt: string | null;
  remark: string;
}

export interface BillTrackingQuery {
  keyword?: string;
  status?: BillStatus | 'ALL';
  page: number;
  pageSize: number;
}

export interface BillTrackingPage {
  rows: BillTrackingRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface FollowUpPayload {
  billNo: string;
  action: 'FOLLOW_UP' | 'CANCEL_ENDORSEMENT';
  remark: string;
  idempotencyKey: string;
}

export interface FollowUpResult {
  billNo: string;
  status: BillStatus;
  lastFollowUpAt: string;
  idempotentReplay: boolean;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCode = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  INVALID_ACTION: 'E_INVALID_ACTION',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];

export class BillTrackingError extends Error {
  readonly code: ErrorCodeValue;
  readonly detail?: unknown;

  constructor(code: ErrorCodeValue, message: string, detail?: unknown) {
    super(message);
    this.name = 'BillTrackingError';
    this.code = code;
    this.detail = detail;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（上游 T-D2-api-client 的运行时契约）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, params?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

const API_BASE = '/api/tnet/billTracking';

/** 默认客户端：走浏览器 fetch，接真 API。 */
export const defaultHttpClient: HttpClient = {
  async get<T>(path: string, params?: Record<string, string | number>): Promise<T> {
    const url = new URL(`${API_BASE}${path}`, globalThis.location?.origin ?? 'http://localhost');
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        url.searchParams.set(k, String(v));
      }
    }
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    });
    if (!res.ok) {
      throw new BillTrackingError(ErrorCode.SERVER, `GET ${path} failed: ${res.status}`, res.status);
    }
    return (await res.json()) as T;
  },
  async post<T>(path: string, body: unknown): Promise<T> {
    const url = new URL(`${API_BASE}${path}`, globalThis.location?.origin ?? 'http://localhost');
    const res = await fetch(url.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new BillTrackingError(ErrorCode.SERVER, `POST ${path} failed: ${res.status}`, res.status);
    }
    return (await res.json()) as T;
  },
};

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

export const BILL_STATUSES: readonly BillStatus[] = [
  'ISSUED',
  'ENDORSED',
  'DISCOUNTED',
  'MATURED',
  'SETTLED',
  'CANCELLED',
];

export function validateQuery(input: Partial<BillTrackingQuery>): BillTrackingQuery {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new BillTrackingError(ErrorCode.INVALID_QUERY, 'page 必须为 >=1 的整数', { page });
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new BillTrackingError(ErrorCode.INVALID_QUERY, 'pageSize 必须为 1..200 的整数', { pageSize });
  }
  const status = input.status ?? 'ALL';
  if (status !== 'ALL' && !BILL_STATUSES.includes(status)) {
    throw new BillTrackingError(ErrorCode.INVALID_QUERY, 'status 非法', { status });
  }
  const keyword = (input.keyword ?? '').trim();
  if (keyword.length > 64) {
    throw new BillTrackingError(ErrorCode.INVALID_QUERY, 'keyword 长度不得超过 64', { keyword });
  }
  return { keyword, status, page, pageSize };
}

export function validateAction(input: Partial<FollowUpPayload>): FollowUpPayload {
  const billNo = (input.billNo ?? '').trim();
  if (!/^[A-Za-z0-9-]{6,32}$/.test(billNo)) {
    throw new BillTrackingError(ErrorCode.INVALID_ACTION, 'billNo 格式非法', { billNo });
  }
  const action = input.action;
  if (action !== 'FOLLOW_UP' && action !== 'CANCEL_ENDORSEMENT') {
    throw new BillTrackingError(ErrorCode.INVALID_ACTION, 'action 非法', { action });
  }
  const remark = (input.remark ?? '').trim();
  if (remark.length > 200) {
    throw new BillTrackingError(ErrorCode.INVALID_ACTION, 'remark 长度不得超过 200', { remark });
  }
  const idempotencyKey = (input.idempotencyKey ?? '').trim();
  if (idempotencyKey.length < 8) {
    throw new BillTrackingError(ErrorCode.INVALID_ACTION, 'idempotencyKey 缺失或过短', { idempotencyKey });
  }
  return { billNo, action, remark, idempotencyKey };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function buildIdempotencyKey(billNo: string, action: string, nonce: string): string {
  return `${billNo}:${action}:${nonce}`;
}

export function canCancelEndorsement(row: BillTrackingRow): boolean {
  return row.status === 'ENDORSED';
}

export function canFollowUp(row: BillTrackingRow): boolean {
  return row.status !== 'SETTLED' && row.status !== 'CANCELLED';
}

export class BillTrackingService {
  constructor(private readonly http: HttpClient) {}

  async list(query: Partial<BillTrackingQuery>): Promise<BillTrackingPage> {
    const q = validateQuery(query);
    const params: Record<string, string | number> = {
      page: q.page,
      pageSize: q.pageSize,
      status: q.status ?? 'ALL',
    };
    if (q.keyword) params.keyword = q.keyword;
    try {
      return await this.http.get<BillTrackingPage>('/list', params);
    } catch (err) {
      if (err instanceof BillTrackingError) throw err;
      throw new BillTrackingError(ErrorCode.NETWORK, '查询票据列表失败', err);
    }
  }

  async submitFollowUp(payload: Partial<FollowUpPayload>): Promise<FollowUpResult> {
    const p = validateAction(payload);
    try {
      return await this.http.post<FollowUpResult>('/followUp', p);
    } catch (err) {
      if (err instanceof BillTrackingError) throw err;
      throw new BillTrackingError(ErrorCode.NETWORK, '提交跟进失败', err);
    }
  }
}

// ---------------------------------------------------------------------------
// UI 组件
// ---------------------------------------------------------------------------

export interface BillTrackingPageProps {
  httpClient?: HttpClient;
}

const STATUS_LABEL: Record<BillStatus, string> = {
  ISSUED: '已出票',
  ENDORSED: '已背书',
  DISCOUNTED: '已贴现',
  MATURED: '已到期',
  SETTLED: '已结清',
  CANCELLED: '已作废',
};

function formatAmount(amount: number, currency: string): string {
  return `${currency} ${amount.toFixed(2)}`;
}

export function BillTrackingPage({ httpClient }: BillTrackingPageProps): React.ReactElement {
  const service = useMemo(() => new BillTrackingService(httpClient ?? defaultHttpClient), [httpClient]);

  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<BillStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);

  const [data, setData] = useState<BillTrackingPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await service.list({ keyword, status, page, pageSize });
      setData(res);
    } catch (err) {
      const msg = err instanceof BillTrackingError ? `${err.code}: ${err.message}` : String(err);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [service, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const onFollowUp = useCallback(
    async (row: BillTrackingRow) => {
      setNotice(null);
      setError(null);
      try {
        const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        const result = await service.submitFollowUp({
          billNo: row.billNo,
          action: 'FOLLOW_UP',
          remark: '页面跟进',
          idempotencyKey: buildIdempotencyKey(row.billNo, 'FOLLOW_UP', nonce),
        });
        setNotice(`票据 ${result.billNo} 跟进成功（${result.idempotentReplay ? '幂等重放' : '新提交'}）`);
        await load();
      } catch (err) {
        const msg = err instanceof BillTrackingError ? `${err.code}: ${err.message}` : String(err);
        setError(msg);
      }
    },
    [service, load],
  );

  const onCancelEndorsement = useCallback(
    async (row: BillTrackingRow) => {
      setNotice(null);
      setError(null);
      try {
        const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        const result = await service.submitFollowUp({
          billNo: row.billNo,
          action: 'CANCEL_ENDORSEMENT',
          remark: '撤销背书',
          idempotencyKey: buildIdempotencyKey(row.billNo, 'CANCEL_ENDORSEMENT', nonce),
        });
        setNotice(`票据 ${result.billNo} 撤销背书成功`);
        await load();
      } catch (err) {
        const msg = err instanceof BillTrackingError ? `${err.code}: ${err.message}` : String(err);
        setError(msg);
      }
    },
    [service, load],
  );

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="bill-tracking-page" data-testid="bill-tracking-page">
      <header className="bill-tracking-header">
        <h1>承兑票据跟进</h1>
      </header>

      <section className="bill-tracking-filters">
        <input
          aria-label="关键字"
          placeholder="票据号 / 出票人 / 收款人"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as BillStatus | 'ALL');
            setPage(1);
          }}
        >
          <option value="ALL">全部状态</option>
          {BILL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="bill-tracking-error" role="alert" data-testid="bill-tracking-error">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="bill-tracking-notice" role="status" data-testid="bill-tracking-notice">
          {notice}
        </div>
      ) : null}

      <div className="table-scroll">
      <table className="bill-tracking-table">
        <thead>
          <tr>
            <th>票据号</th>
            <th>出票人</th>
            <th>收款人</th>
            <th>金额</th>
            <th>出票日</th>
            <th>到期日</th>
            <th>状态</th>
            <th>最近跟进</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {data && data.rows.length > 0 ? (
            data.rows.map((row) => (
              <tr key={row.billNo} data-testid={`bill-row-${row.billNo}`}>
                <td>{row.billNo}</td>
                <td>{row.drawer || '来源缺失'}</td>
                <td>{row.payee}</td>
                <td>{formatAmount(row.amount, row.currency)}</td>
                <td>{row.issueDate}</td>
                <td>{row.dueDate || '来源缺失'}</td>
                <td>{STATUS_LABEL[row.status]}</td>
                <td>{row.lastFollowUpAt ?? '-'}</td>
                <td>
                  <button
                    type="button"
                    disabled={!canFollowUp(row)}
                    onClick={() => void onFollowUp(row)}
                  >
                    跟进
                  </button>
                  <button
                    type="button"
                    disabled={!canCancelEndorsement(row)}
                    onClick={() => void onCancelEndorsement(row)}
                  >
                    撤销背书
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={9}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          )}
        </tbody>
      </table>
      </div>

      <footer className="bill-tracking-pager">
        <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default BillTrackingPage;
