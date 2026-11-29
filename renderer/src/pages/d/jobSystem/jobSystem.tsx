import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * 职务体系页面 (TNET / page / jobSystem)
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateJobForm / submitJob）
 *  - service: 业务规则（buildJobPayload / 去重幂等键）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface JobGrade {
  id: string;
  code: string;
  name: string;
  level: number;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface JobFormInput {
  code: string;
  name: string;
  level: string | number;
  description?: string;
}

export interface JobListQuery {
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface JobListResult {
  items: JobGrade[];
  total: number;
  page: number;
  pageSize: number;
}

export type ErrorCode =
  | 'INVALID_CODE'
  | 'INVALID_NAME'
  | 'INVALID_LEVEL'
  | 'DUPLICATE_CODE'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export interface ApiError {
  code: ErrorCode;
  message: string;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, unknown>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 常量
// ---------------------------------------------------------------------------

export const JOB_API_BASE = '/api/tnet/job-system';
const CODE_PATTERN = /^[A-Z][A-Z0-9_-]{1,31}$/;
const NAME_MAX = 64;
const DESC_MAX = 256;
const LEVEL_MIN = 1;
const LEVEL_MAX = 99;

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function buildIdempotencyKey(input: JobFormInput): string {
  const code = normalizeCode(input.code);
  const level = String(input.level).trim();
  return `job:${code}:${level}`;
}

export function buildJobPayload(input: JobFormInput): Omit<JobGrade, 'id'> {
  return {
    code: normalizeCode(input.code),
    name: input.name.trim(),
    level: Number(input.level),
    description: input.description?.trim() || undefined,
  };
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

export function validateJobForm(input: JobFormInput): Result<JobFormInput> {
  const code = normalizeCode(input.code ?? '');
  if (!CODE_PATTERN.test(code)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_CODE',
        message: '编码需以大写字母开头，2-32 位，仅含 A-Z 0-9 _ -',
      },
    };
  }

  const name = (input.name ?? '').trim();
  if (name.length === 0 || name.length > NAME_MAX) {
    return {
      ok: false,
      error: { code: 'INVALID_NAME', message: `名称必填且不超过 ${NAME_MAX} 字符` },
    };
  }

  const levelNum = Number(input.level);
  if (!Number.isInteger(levelNum) || levelNum < LEVEL_MIN || levelNum > LEVEL_MAX) {
    return {
      ok: false,
      error: {
        code: 'INVALID_LEVEL',
        message: `职级需为 ${LEVEL_MIN}-${LEVEL_MAX} 的整数`,
      },
    };
  }

  const description = (input.description ?? '').trim();
  if (description.length > DESC_MAX) {
    return {
      ok: false,
      error: { code: 'INVALID_NAME', message: `描述不超过 ${DESC_MAX} 字符` },
    };
  }

  return {
    ok: true,
    data: { code, name, level: levelNum, description },
  };
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真 API）
// ---------------------------------------------------------------------------

export async function fetchJobList(
  client: HttpClient,
  query: JobListQuery = {},
): Promise<Result<JobListResult>> {
  try {
    const page = query.page && query.page > 0 ? query.page : 1;
    const pageSize = query.pageSize && query.pageSize > 0 ? query.pageSize : 20;
    const data = await client.get<JobListResult>(JOB_API_BASE, {
      keyword: query.keyword ?? '',
      page,
      pageSize,
    });
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: toApiError(err) };
  }
}

export async function createJobGrade(
  client: HttpClient,
  input: JobFormInput,
): Promise<Result<JobGrade>> {
  const validated = validateJobForm(input);
  if (!validated.ok) {
    return validated;
  }
  try {
    const payload = buildJobPayload(validated.data);
    const created = await client.post<JobGrade>(JOB_API_BASE, {
      ...payload,
      idempotencyKey: buildIdempotencyKey(validated.data),
    });
    return { ok: true, data: created };
  } catch (err) {
    return { ok: false, error: toApiError(err) };
  }
}

function toApiError(err: unknown): ApiError {
  if (err && typeof err === 'object') {
    const anyErr = err as { code?: unknown; message?: unknown; status?: unknown };
    if (anyErr.status === 409) {
      return { code: 'DUPLICATE_CODE', message: '该职务编码已存在' };
    }
    if (typeof anyErr.code === 'string' && typeof anyErr.message === 'string') {
      return { code: anyErr.code as ErrorCode, message: anyErr.message };
    }
    if (typeof anyErr.message === 'string') {
      return { code: 'NETWORK_ERROR', message: anyErr.message };
    }
  }
  return { code: 'UNKNOWN', message: '请求失败，请稍后重试' };
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

export interface JobSystemPageProps {
  client: HttpClient;
}

const EMPTY_FORM: JobFormInput = { code: '', name: '', level: '', description: '' };

export function JobSystemPage({ client }: JobSystemPageProps): JSX.Element {
  const [items, setItems] = useState<JobGrade[]>([]);
  const [total, setTotal] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [form, setForm] = useState<JobFormInput>(EMPTY_FORM);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(
    async (kw: string) => {
      setLoading(true);
      setError(null);
      const res = await fetchJobList(client, { keyword: kw, page: 1, pageSize: 20 });
      if (res.ok) {
        setItems(res.data.items ?? []);
        setTotal(res.data.total ?? 0);
      } else {
        setError(res.error);
      }
      setLoading(false);
    },
    [client],
  );

  useEffect(() => {
    void load('');
  }, [load]);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setSubmitting(true);
      const res = await createJobGrade(client, form);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setForm(EMPTY_FORM);
      await load(keyword);
    },
    [client, form, keyword, load],
  );

  const rows = useMemo(
    () =>
      items.map((it) => (
        <tr key={it.id} data-testid="job-row">
          <td>{it.code}</td>
          <td>{it.name}</td>
          <td>{it.level}</td>
          <td>{it.description ?? '-'}</td>
        </tr>
      )),
    [items],
  );

  return (
    <div className="job-system-page" data-testid="job-system-page">
      <header className="job-system-header">
        <h1>职务体系</h1>
        <span className="job-system-total" data-testid="job-total">
          共 {total} 条
        </span>
      </header>

      <section className="job-system-toolbar">
        <input
          aria-label="搜索职务"
          placeholder="按编码/名称搜索"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <button type="button" onClick={() => void load(keyword)} disabled={loading}>
          {loading ? '加载中…' : '搜索'}
        </button>
      </section>

      {error ? (
        <div className="job-system-error" role="alert" data-testid="job-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <form className="job-system-form" onSubmit={onSubmit} data-testid="job-form">
        <input
          aria-label="职务编码"
          placeholder="编码，如 JOB_ENG"
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value })}
        />
        <input
          aria-label="职务名称"
          placeholder="名称"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          aria-label="职级"
          placeholder="职级 1-99"
          value={String(form.level)}
          onChange={(e) => setForm({ ...form, level: e.target.value })}
        />
        <input
          aria-label="描述"
          placeholder="描述（可选）"
          value={form.description ?? ''}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <button type="submit" disabled={submitting}>
          {submitting ? '提交中…' : '新增职务'}
        </button>
      </form>

      <table className="job-system-table">
        <thead>
          <tr>
            <th>编码</th>
            <th>名称</th>
            <th>职级</th>
            <th>描述</th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}

export default JobSystemPage;
