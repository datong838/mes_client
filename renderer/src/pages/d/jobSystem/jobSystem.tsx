import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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
  /** 后端未提供该写接口（只读页面），不假装成功 */
  | 'SOURCE_MISSING'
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

/**
 * 2026-12-04 实测：`POST /api/tnet/job-system` 返回
 * `405 METHOD_NOT_ALLOWED — page:GET job-system expects GET`，契约只有查询没有创建。
 * 表单保留（版式与视觉稿一致）但不可提交，页内写明来源缺失；后端补接口后改 true 即恢复。
 */
export const JOB_WRITE_AVAILABLE = false;
export const JOB_WRITE_UNAVAILABLE =
  '后端当前只提供职务查询接口，未提供创建接口（来源缺失）——新增表单暂不可提交。';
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
      if (!JOB_WRITE_AVAILABLE) {
        setError({ code: 'SOURCE_MISSING', message: JOB_WRITE_UNAVAILABLE });
        return;
      }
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
          <td>{it.description || '—'}</td>
        </tr>
      )),
    [items],
  );

  return (
    <div className="job-system-page" data-testid="job-system-page">
      <ProtoPage
        eyebrow="SYS-07 / 职务体系"
        title="职务体系"
        hint={
          <>
            职务是岗位与薪资的锚：职级决定薪资区间，岗位决定能接什么活。
            <strong>改职务编码会影响已挂的历史记录</strong>，所以编码定了就别再改，要调整请新增职务。
          </>
        }
        tabs={[
          { label: '职务体系（本步骤）', path: '/page/job-system', current: true },
          { label: '用户与权限浏览', path: '/system/role-browse' },
          { label: '操作日志', path: '/page/operation-log' },
          { label: '账号与任务路由', path: '/page/admin-task-route' },
        ]}
        steps={[
          { title: '建职务', owner: '人事', state: 'current' },
          { title: '定岗位', owner: '人事' },
          { title: '配人员', owner: '人事' },
          { title: '发薪核算', owner: '财务' },
          { title: '归档', owner: '人事' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '职务', value: `${total} 个` },
              { label: '本页显示', value: `${Math.min(20, total)} 个` },
            ]}
          />
        }
      >
        <div className="toolbar">
        <input
          aria-label="搜索职务"
          placeholder="按编码/名称搜索"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <button type="button" onClick={() => void load(keyword)} disabled={loading}>
          {loading ? '加载中…' : '搜索'}
        </button>
        </div>

      {error ? (
        <div className="notice" role="alert" data-testid="job-error">
          <span>[{error.code}] {error.message}</span>
        </div>
      ) : null}

        <ProtoSection title="新增职务" bleed={false} meta="编码 / 名称 / 职级">
      {!JOB_WRITE_AVAILABLE && (
        <p className="source-missing-note" data-testid="job-write-unavailable">
          {JOB_WRITE_UNAVAILABLE}
        </p>
      )}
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
        <button
          type="submit"
          disabled={!JOB_WRITE_AVAILABLE || submitting}
          title={JOB_WRITE_AVAILABLE ? undefined : JOB_WRITE_UNAVAILABLE}
        >
          {submitting ? '提交中…' : `新增职务${JOB_WRITE_AVAILABLE ? '' : '（后端未提供接口）'}`}
        </button>
      </form>
        </ProtoSection>

        <ProtoSection
          title="职务清单"
          meta={`共 ${total} 个`}
          lead="职级是薪资与审批权限的依据。同一个职务可以挂多人，但职级只跟职务走——要调某人的级别，改的是他的任职，不是改职务。"
        >
          <div className="table-scroll">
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
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>编码一旦使用就别改。</strong> 历史任职、审批链、薪档都挂着职务编码。改编码等于把历史记录指向一个新东西，追溯就断了。
          </p>
          <p>
            <strong>职级不等于实发。</strong> 职级定的是区间与规则，实发还要看考勤、计件、扣款。拿职级直接当工资是常见误读。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default JobSystemPage;
