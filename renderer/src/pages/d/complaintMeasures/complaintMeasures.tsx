import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.complaintMeasures
 * 查看客户问题与改进措施
 *
 * 分层说明（同文件内）：
 *  - handler: 入参校验 + 编排 + 错误码
 *  - service: 业务规则（状态流转、去重、幂等键）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type ComplaintStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface ComplaintMeasure {
  id: string;
  complaintId: string;
  customerName: string;
  issue: string;
  measure: string;
  owner: string;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintMeasureListQuery {
  keyword?: string;
  status?: ComplaintStatus;
  page?: number;
  pageSize?: number;
}

export interface ComplaintMeasureListResult {
  items: ComplaintMeasure[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateComplaintMeasureInput {
  complaintId: string;
  customerName: string;
  issue: string;
  measure: string;
  owner: string;
  status?: ComplaintStatus;
  /** 幂等键：重复提交同一 requestId 返回首次结果 */
  requestId: string;
}

/** 统一错误码 */
export const ErrorCode = {
  OK: 'OK',
  INVALID_PARAM: 'INVALID_PARAM',
  DUPLICATE_SUBMIT: 'DUPLICATE_SUBMIT',
  NOT_FOUND: 'NOT_FOUND',
  NETWORK_ERROR: 'NETWORK_ERROR',
  UNKNOWN: 'UNKNOWN',
} as const;

export type ErrorCodeType = (typeof ErrorCode)[keyof typeof ErrorCode];

export interface AppError {
  code: ErrorCodeType;
  message: string;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError };

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（上游 T-D2-api-client 约定：接真 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/** 默认客户端：基于 fetch，指向真实后端 API 基址 */
export function createFetchHttpClient(baseUrl: string): HttpClient {
  const join = (path: string, query?: Record<string, string | number | undefined>): string => {
    // baseUrl 为空时走相对路径（vite 代理 / Electron 主进程转发），此时不能 new URL(path, '')
    const search = new URLSearchParams();
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== '') search.set(k, String(v));
      }
    }
    const qs = search.toString();
    if (!baseUrl) return qs ? `${path}${path.includes('?') ? '&' : '?'}${qs}` : path;
    const url = new URL(path.replace(/^\//, ''), baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
    if (qs) url.search = qs;
    return url.toString();
  };

  return {
    async get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
      const res = await fetch(join(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// repo 层：数据访问
// ---------------------------------------------------------------------------

export interface ComplaintMeasureRepo {
  list(query: ComplaintMeasureListQuery): Promise<ComplaintMeasureListResult>;
  create(input: CreateComplaintMeasureInput): Promise<ComplaintMeasure>;
}

export function createComplaintMeasureRepo(http: HttpClient): ComplaintMeasureRepo {
  return {
    async list(query: ComplaintMeasureListQuery): Promise<ComplaintMeasureListResult> {
      return http.get<ComplaintMeasureListResult>('/api/tnet/complaint-measures', {
        keyword: query.keyword,
        status: query.status,
        page: query.page,
        pageSize: query.pageSize,
      });
    },
    async create(input: CreateComplaintMeasureInput): Promise<ComplaintMeasure> {
      return http.post<ComplaintMeasure>('/api/tnet/complaint-measures', input);
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务规则
// ---------------------------------------------------------------------------

export interface ComplaintMeasureService {
  list(query: ComplaintMeasureListQuery): Promise<Result<ComplaintMeasureListResult>>;
  create(input: CreateComplaintMeasureInput): Promise<Result<ComplaintMeasure>>;
}

export function createComplaintMeasureService(repo: ComplaintMeasureRepo): ComplaintMeasureService {
  // 幂等缓存：requestId -> 首次结果
  const idempotency = new Map<string, ComplaintMeasure>();

  return {
    async list(query: ComplaintMeasureListQuery): Promise<Result<ComplaintMeasureListResult>> {
      try {
        const data = await repo.list(query);
        return { ok: true, data };
      } catch (e) {
        return { ok: false, error: { code: ErrorCode.NETWORK_ERROR, message: toMessage(e) } };
      }
    },
    async create(input: CreateComplaintMeasureInput): Promise<Result<ComplaintMeasure>> {
      const cached = idempotency.get(input.requestId);
      if (cached) {
        return { ok: false, error: { code: ErrorCode.DUPLICATE_SUBMIT, message: '重复提交，已忽略' } };
      }
      try {
        const created = await repo.create(input);
        idempotency.set(input.requestId, created);
        return { ok: true, data: created };
      } catch (e) {
        return { ok: false, error: { code: ErrorCode.NETWORK_ERROR, message: toMessage(e) } };
      }
    },
  };
}

function toMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  return String(e);
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排
// ---------------------------------------------------------------------------

export interface ComplaintMeasureHandler {
  handleList(raw: unknown): Promise<Result<ComplaintMeasureListResult>>;
  handleCreate(raw: unknown): Promise<Result<ComplaintMeasure>>;
}

const VALID_STATUS: readonly ComplaintStatus[] = ['open', 'in_progress', 'resolved', 'closed'];

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

export function validateListQuery(raw: unknown): Result<ComplaintMeasureListQuery> {
  if (raw === undefined || raw === null) return { ok: true, data: {} };
  if (typeof raw !== 'object') {
    return { ok: false, error: { code: ErrorCode.INVALID_PARAM, message: '查询参数必须是对象' } };
  }
  const obj = raw as Record<string, unknown>;
  const query: ComplaintMeasureListQuery = {};

  if (obj.keyword !== undefined) {
    if (typeof obj.keyword !== 'string') {
      return { ok: false, error: { code: ErrorCode.INVALID_PARAM, message: 'keyword 必须是字符串' } };
    }
    query.keyword = obj.keyword;
  }
  if (obj.status !== undefined) {
    if (typeof obj.status !== 'string' || !VALID_STATUS.includes(obj.status as ComplaintStatus)) {
      return { ok: false, error: { code: ErrorCode.INVALID_PARAM, message: 'status 非法' } };
    }
    query.status = obj.status as ComplaintStatus;
  }
  if (obj.page !== undefined) {
    if (typeof obj.page !== 'number' || !Number.isInteger(obj.page) || obj.page < 1) {
      return { ok: false, error: { code: ErrorCode.INVALID_PARAM, message: 'page 必须是正整数' } };
    }
    query.page = obj.page;
  }
  if (obj.pageSize !== undefined) {
    if (typeof obj.pageSize !== 'number' || !Number.isInteger(obj.pageSize) || obj.pageSize < 1 || obj.pageSize > 200) {
      return { ok: false, error: { code: ErrorCode.INVALID_PARAM, message: 'pageSize 必须在 1-200 之间' } };
    }
    query.pageSize = obj.pageSize;
  }
  return { ok: true, data: query };
}

export function validateCreateInput(raw: unknown): Result<CreateComplaintMeasureInput> {
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, error: { code: ErrorCode.INVALID_PARAM, message: '请求体必须是对象' } };
  }
  const obj = raw as Record<string, unknown>;
  const required: Array<keyof CreateComplaintMeasureInput> = [
    'complaintId',
    'customerName',
    'issue',
    'measure',
    'owner',
    'requestId',
  ];
  for (const key of required) {
    if (!isNonEmptyString(obj[key])) {
      return { ok: false, error: { code: ErrorCode.INVALID_PARAM, message: `${key} 不能为空` } };
    }
  }
  if (obj.status !== undefined) {
    if (typeof obj.status !== 'string' || !VALID_STATUS.includes(obj.status as ComplaintStatus)) {
      return { ok: false, error: { code: ErrorCode.INVALID_PARAM, message: 'status 非法' } };
    }
  }
  return {
    ok: true,
    data: {
      complaintId: obj.complaintId as string,
      customerName: obj.customerName as string,
      issue: obj.issue as string,
      measure: obj.measure as string,
      owner: obj.owner as string,
      status: obj.status as ComplaintStatus | undefined,
      requestId: obj.requestId as string,
    },
  };
}

export function createComplaintMeasureHandler(service: ComplaintMeasureService): ComplaintMeasureHandler {
  return {
    async handleList(raw: unknown): Promise<Result<ComplaintMeasureListResult>> {
      const validated = validateListQuery(raw);
      if (!validated.ok) return validated;
      return service.list(validated.data);
    },
    async handleCreate(raw: unknown): Promise<Result<ComplaintMeasure>> {
      const validated = validateCreateInput(raw);
      if (!validated.ok) return validated;
      return service.create(validated.data);
    },
  };
}

// ---------------------------------------------------------------------------
// 默认装配（接真 API）
// ---------------------------------------------------------------------------

export function resolveApiBaseUrl(): string {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  // 默认走相对路径：开发时由 vite 代理转发，生产由 Electron 主进程转发。
  // 写死 http://127.0.0.1:8080 会绕过代理，在浏览器里直接被 CORS 拦掉（页面表现为「一直空」）。
  return env?.TNET_API_BASE_URL ?? '';
}

export function createDefaultHandler(): ComplaintMeasureHandler {
  const http = createFetchHttpClient(resolveApiBaseUrl());
  const repo = createComplaintMeasureRepo(http);
  const service = createComplaintMeasureService(repo);
  return createComplaintMeasureHandler(service);
}

// ---------------------------------------------------------------------------
// React 页面
// ---------------------------------------------------------------------------

export interface ComplaintMeasuresPageProps {
  handler?: ComplaintMeasureHandler;
}

const STATUS_LABEL: Record<ComplaintStatus, string> = {
  open: '待处理',
  in_progress: '处理中',
  resolved: '已解决',
  closed: '已关闭',
};

export function ComplaintMeasuresPage(props: ComplaintMeasuresPageProps): JSX.Element {
  const handler = useMemo<ComplaintMeasureHandler>(() => props.handler ?? createDefaultHandler(), [props.handler]);

  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<ComplaintStatus | ''>('');
  const [items, setItems] = useState<ComplaintMeasure[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    const res = await handler.handleList({
      keyword: keyword.trim() || undefined,
      status: status || undefined,
      page: 1,
      pageSize: 50,
    });
    if (res.ok) {
      setItems(res.data.items);
      setTotal(res.data.total);
    } else {
      setError(res.error);
      setItems([]);
      setTotal(0);
    }
    setLoading(false);
  }, [handler, keyword, status]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="page-complaint-measures" data-testid="page-complaint-measures">
      <header className="page-header">
        <h1>客户问题与改进措施</h1>
        <p className="page-subtitle">跟踪客户反馈问题及对应改进措施的落实情况</p>
      </header>

      <section className="page-toolbar">
        <input
          type="text"
          aria-label="关键字"
          placeholder="按客户/问题/措施搜索"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => setStatus(e.target.value as ComplaintStatus | '')}
        >
          <option value="">全部状态</option>
          {VALID_STATUS.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
        <span className="page-total" data-testid="total">
          共 {total} 条
        </span>
      </section>

      {error ? (
        <div className="page-error" role="alert" data-testid="error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <table className="page-table">
        <thead>
          <tr>
            <th>客户</th>
            <th>问题</th>
            <th>改进措施</th>
            <th>责任人</th>
            <th>状态</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={6} className="empty">
                暂无数据
              </td>
            </tr>
          ) : (
            items.map((it) => (
              <tr key={it.id} data-testid={`row-${it.id}`}>
                <td>{it.customerName}</td>
                <td>{it.issue}</td>
                <td>{it.measure}</td>
                <td>{it.owner}</td>
                <td>{STATUS_LABEL[it.status]}</td>
                <td>{it.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default ComplaintMeasuresPage;
