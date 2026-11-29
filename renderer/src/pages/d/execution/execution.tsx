import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.execution — 现场执行页面（TNET / page 域）
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateExecutionInput / submitExecution）
 *  - service: 业务规则（buildExecutionPayload / normalizeExecutionRecord）
 *  - repo:    数据访问（ExecutionRepo，走 T-D2-api-client 的类型化 HTTP 客户端，接真 API）
 */

/* ------------------------------------------------------------------ */
/* 领域类型                                                             */
/* ------------------------------------------------------------------ */

export type ExecutionStatus = 'pending' | 'running' | 'done' | 'failed';

export interface ExecutionRecord {
  id: string;
  taskId: string;
  operator: string;
  status: ExecutionStatus;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExecutionInput {
  taskId: string;
  operator: string;
  note?: string;
}

export interface ExecutionListQuery {
  taskId?: string;
  status?: ExecutionStatus;
  page?: number;
  pageSize?: number;
}

export interface ExecutionListResult {
  items: ExecutionRecord[];
  total: number;
  page: number;
  pageSize: number;
}

/* ------------------------------------------------------------------ */
/* 错误码                                                               */
/* ------------------------------------------------------------------ */

export type ExecutionErrorCode =
  | 'INVALID_TASK_ID'
  | 'INVALID_OPERATOR'
  | 'INVALID_NOTE'
  | 'INVALID_QUERY'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR'
  | 'BAD_RESPONSE';

export class ExecutionError extends Error {
  public readonly code: ExecutionErrorCode;

  constructor(code: ExecutionErrorCode, message: string) {
    super(message);
    this.name = 'ExecutionError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* 类型化 HTTP 客户端（T-D2-api-client 约定）                            */
/* ------------------------------------------------------------------ */

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/**
 * 默认客户端：基于 fetch 的真实 HTTP 调用（不 mock）。
 * 基址可由 window.__MES_API_BASE__ 注入，默认同源 /api。
 */
export function createFetchHttpClient(baseUrl?: string): HttpClient {
  const resolveBase = (): string => {
    if (baseUrl && baseUrl.length > 0) return baseUrl.replace(/\/+$/, '');
    const injected = (globalThis as { __MES_API_BASE__?: unknown }).__MES_API_BASE__;
    if (typeof injected === 'string' && injected.length > 0) return injected.replace(/\/+$/, '');
    return '/api';
  };

  const buildQuery = (query?: Record<string, string | number | undefined>): string => {
    if (!query) return '';
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      params.set(key, String(value));
    }
    const qs = params.toString();
    return qs.length > 0 ? `?${qs}` : '';
  };

  return {
    async get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
      const url = `${resolveBase()}${path}${buildQuery(query)}`;
      let res: Response;
      try {
        res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' } });
      } catch (err) {
        throw new ExecutionError('NETWORK_ERROR', `GET ${path} 网络失败: ${String(err)}`);
      }
      if (!res.ok) {
        throw new ExecutionError('NETWORK_ERROR', `GET ${path} 返回 ${res.status}`);
      }
      try {
        return (await res.json()) as T;
      } catch (err) {
        throw new ExecutionError('BAD_RESPONSE', `GET ${path} 响应解析失败: ${String(err)}`);
      }
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const url = `${resolveBase()}${path}`;
      let res: Response;
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(body),
        });
      } catch (err) {
        throw new ExecutionError('NETWORK_ERROR', `POST ${path} 网络失败: ${String(err)}`);
      }
      if (!res.ok) {
        throw new ExecutionError('NETWORK_ERROR', `POST ${path} 返回 ${res.status}`);
      }
      try {
        return (await res.json()) as T;
      } catch (err) {
        throw new ExecutionError('BAD_RESPONSE', `POST ${path} 响应解析失败: ${String(err)}`);
      }
    },
  };
}

/* ------------------------------------------------------------------ */
/* repo: 数据访问                                                        */
/* ------------------------------------------------------------------ */

export interface ExecutionRepo {
  list(query: ExecutionListQuery): Promise<ExecutionListResult>;
  create(input: ExecutionInput): Promise<ExecutionRecord>;
}

export function createExecutionRepo(http: HttpClient): ExecutionRepo {
  return {
    async list(query: ExecutionListQuery): Promise<ExecutionListResult> {
      const raw = await http.get<unknown>('/tnet/execution', {
        taskId: query.taskId,
        status: query.status,
        page: query.page,
        pageSize: query.pageSize,
      });
      return normalizeListResult(raw);
    },
    async create(input: ExecutionInput): Promise<ExecutionRecord> {
      const raw = await http.post<unknown>('/tnet/execution', buildExecutionPayload(input));
      return normalizeExecutionRecord(raw);
    },
  };
}

/* ------------------------------------------------------------------ */
/* service: 业务规则                                                     */
/* ------------------------------------------------------------------ */

const TASK_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_NOTE_LENGTH = 500;

export function buildExecutionPayload(input: ExecutionInput): Record<string, unknown> {
  return {
    taskId: input.taskId.trim(),
    operator: input.operator.trim(),
    note: (input.note ?? '').trim(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const STATUS_SET: ReadonlySet<string> = new Set(['pending', 'running', 'done', 'failed']);

export function normalizeExecutionRecord(raw: unknown): ExecutionRecord {
  if (!isRecord(raw)) {
    throw new ExecutionError('BAD_RESPONSE', '执行记录响应不是对象');
  }
  const id = typeof raw.id === 'string' ? raw.id : '';
  const taskId = typeof raw.taskId === 'string' ? raw.taskId : '';
  const operator = typeof raw.operator === 'string' ? raw.operator : '';
  const statusRaw = typeof raw.status === 'string' ? raw.status : 'pending';
  const status: ExecutionStatus = STATUS_SET.has(statusRaw) ? (statusRaw as ExecutionStatus) : 'pending';
  const note = typeof raw.note === 'string' ? raw.note : '';
  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : '';
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt;
  if (id.length === 0 || taskId.length === 0) {
    throw new ExecutionError('BAD_RESPONSE', '执行记录缺少 id/taskId');
  }
  return { id, taskId, operator, status, note, createdAt, updatedAt };
}

export function normalizeListResult(raw: unknown): ExecutionListResult {
  if (!isRecord(raw)) {
    throw new ExecutionError('BAD_RESPONSE', '执行列表响应不是对象');
  }
  const itemsRaw = Array.isArray(raw.items) ? raw.items : [];
  const items = itemsRaw.map((item) => normalizeExecutionRecord(item));
  const total = typeof raw.total === 'number' && Number.isFinite(raw.total) ? raw.total : items.length;
  const page = typeof raw.page === 'number' && raw.page > 0 ? raw.page : 1;
  const pageSize = typeof raw.pageSize === 'number' && raw.pageSize > 0 ? raw.pageSize : items.length;
  return { items, total, page, pageSize };
}

/* ------------------------------------------------------------------ */
/* handler: 入参校验 + 编排                                              */
/* ------------------------------------------------------------------ */

export function validateExecutionInput(input: ExecutionInput): ExecutionInput {
  if (!isRecord(input)) {
    throw new ExecutionError('INVALID_TASK_ID', '入参必须是对象');
  }
  const taskId = typeof input.taskId === 'string' ? input.taskId.trim() : '';
  if (!TASK_ID_PATTERN.test(taskId)) {
    throw new ExecutionError('INVALID_TASK_ID', 'taskId 非法：需 1-64 位字母/数字/下划线/中划线');
  }
  const operator = typeof input.operator === 'string' ? input.operator.trim() : '';
  if (operator.length < 1 || operator.length > 64) {
    throw new ExecutionError('INVALID_OPERATOR', 'operator 非法：需 1-64 个字符');
  }
  const note = typeof input.note === 'string' ? input.note.trim() : '';
  if (note.length > MAX_NOTE_LENGTH) {
    throw new ExecutionError('INVALID_NOTE', `note 超长：最多 ${MAX_NOTE_LENGTH} 字符`);
  }
  return { taskId, operator, note };
}

export function validateListQuery(query: ExecutionListQuery): ExecutionListQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new ExecutionError('INVALID_QUERY', 'page 必须是 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ExecutionError('INVALID_QUERY', 'pageSize 必须是 1-200 的整数');
  }
  if (query.status !== undefined && !STATUS_SET.has(query.status)) {
    throw new ExecutionError('INVALID_QUERY', 'status 非法');
  }
  const taskId = query.taskId?.trim();
  if (taskId !== undefined && taskId.length > 0 && !TASK_ID_PATTERN.test(taskId)) {
    throw new ExecutionError('INVALID_QUERY', 'taskId 过滤条件非法');
  }
  return { taskId: taskId && taskId.length > 0 ? taskId : undefined, status: query.status, page, pageSize };
}

/** 幂等键：同一 taskId + operator + note 视为重复提交 */
export function buildIdempotencyKey(input: ExecutionInput): string {
  return `${input.taskId}\u0000${input.operator}\u0000${input.note ?? ''}`;
}

export interface SubmitExecutionDeps {
  repo: ExecutionRepo;
  /** 已提交过的幂等键集合（调用方可持久化） */
  submittedKeys?: Set<string>;
}

export async function submitExecution(
  input: ExecutionInput,
  deps: SubmitExecutionDeps,
): Promise<ExecutionRecord> {
  const valid = validateExecutionInput(input);
  const key = buildIdempotencyKey(valid);
  const keys = deps.submittedKeys ?? new Set<string>();
  if (keys.has(key)) {
    throw new ExecutionError('DUPLICATE_SUBMIT', '重复提交：相同执行记录已存在');
  }
  const record = await deps.repo.create(valid);
  keys.add(key);
  return record;
}

export async function loadExecutions(
  query: ExecutionListQuery,
  repo: ExecutionRepo,
): Promise<ExecutionListResult> {
  const valid = validateListQuery(query);
  return repo.list(valid);
}

/* ------------------------------------------------------------------ */
/* UI 组件                                                              */
/* ------------------------------------------------------------------ */

export interface ExecutionPageProps {
  repo?: ExecutionRepo;
  initialTaskId?: string;
  initialOperator?: string;
}

const STATUS_LABEL: Record<ExecutionStatus, string> = {
  pending: '待执行',
  running: '执行中',
  done: '已完成',
  failed: '失败',
};

const styles = {
  page: { padding: 16, fontFamily: 'system-ui, sans-serif', color: '#1f2329' } as React.CSSProperties,
  header: { display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 12 } as React.CSSProperties,
  form: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginBottom: 12 } as React.CSSProperties,
  field: { display: 'flex', flexDirection: 'column', gap: 4 } as React.CSSProperties,
  input: { padding: '6px 8px', border: '1px solid #d0d3d6', borderRadius: 4 } as React.CSSProperties,
  button: { padding: '6px 14px', border: '1px solid #1664ff', background: '#1664ff', color: '#fff', borderRadius: 4, cursor: 'pointer' } as React.CSSProperties,
  error: { color: '#d4380d', marginBottom: 8 } as React.CSSProperties,
  table: { width: '100%', borderCollapse: 'collapse' as const },
  th: { textAlign: 'left' as const, borderBottom: '1px solid #e5e6eb', padding: '6px 8px', background: '#f7f8fa' },
  td: { borderBottom: '1px solid #f0f1f2', padding: '6px 8px' },
};

export function ExecutionPage(props: ExecutionPageProps): React.ReactElement {
  const repo = useMemo<ExecutionRepo>(() => props.repo ?? createExecutionRepo(createFetchHttpClient()), [props.repo]);
  const submittedKeys = useMemo<Set<string>>(() => new Set<string>(), []);

  const [taskId, setTaskId] = useState<string>(props.initialTaskId ?? '');
  const [operator, setOperator] = useState<string>(props.initialOperator ?? '');
  const [note, setNote] = useState<string>('');
  const [items, setItems] = useState<ExecutionRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await loadExecutions({ page: 1, pageSize: 20 }, repo);
      setItems(result.items);
    } catch (err) {
      setError(err instanceof ExecutionError ? `${err.code}: ${err.message}` : String(err));
    } finally {
      setLoading(false);
    }
  }, [repo]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setError('');
      try {
        const record = await submitExecution({ taskId, operator, note }, { repo, submittedKeys });
        setItems((prev) => [record, ...prev]);
        setNote('');
      } catch (err) {
        setError(err instanceof ExecutionError ? `${err.code}: ${err.message}` : String(err));
      }
    },
    [taskId, operator, note, repo, submittedKeys],
  );

  return (
    <div style={styles.page} data-testid="execution-page">
      <div style={styles.header}>
        <h2 style={{ margin: 0 }}>现场执行</h2>
        <span style={{ color: '#86909c' }}>TNET / page.execution</span>
        <button type="button" style={styles.button} onClick={() => void refresh()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </div>

      {error.length > 0 ? (
        <div style={styles.error} role="alert" data-testid="execution-error">
          {error}
        </div>
      ) : null}

      <form style={styles.form} onSubmit={(e) => void onSubmit(e)}>
        <label style={styles.field}>
          <span>任务编号</span>
          <input
            style={styles.input}
            name="taskId"
            value={taskId}
            onChange={(e) => setTaskId(e.target.value)}
            placeholder="如 T-D-execution"
          />
        </label>
        <label style={styles.field}>
          <span>执行人</span>
          <input
            style={styles.input}
            name="operator"
            value={operator}
            onChange={(e) => setOperator(e.target.value)}
            placeholder="工号或姓名"
          />
        </label>
        <label style={styles.field}>
          <span>备注</span>
          <input
            style={styles.input}
            name="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="可选"
          />
        </label>
        <div style={{ gridColumn: '1 / -1' }}>
          <button type="submit" style={styles.button} data-testid="execution-submit">
            提交执行记录
          </button>
        </div>
      </form>

      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>任务编号</th>
            <th style={styles.th}>执行人</th>
            <th style={styles.th}>状态</th>
            <th style={styles.th}>备注</th>
            <th style={styles.th}>创建时间</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td style={styles.td} colSpan={5}>
                {loading ? '加载中…' : '暂无执行记录'}
              </td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={item.id} data-testid={`execution-row-${item.id}`}>
                <td style={styles.td}>{item.taskId}</td>
                <td style={styles.td}>{item.operator}</td>
                <td style={styles.td}>{STATUS_LABEL[item.status]}</td>
                <td style={styles.td}>{item.note}</td>
                <td style={styles.td}>{item.createdAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default ExecutionPage;
