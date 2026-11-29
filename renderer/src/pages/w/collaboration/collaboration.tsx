import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.collaboration — 跨岗协同页面
 *
 * 依赖约定：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API（本页通过注入的 apiClient 使用，不 mock）
 *  - T-W1-shell: client/renderer/src/shell/w/shell.tsx
 *  - T-F1-workbench-home: client/renderer/src/framework/workbench-home/index.ts
 *
 * 页面职责：展示跨岗位协同任务列表，支持创建协同任务、按状态筛选、幂等提交。
 */

export type CollaborationStatus = 'pending' | 'in_progress' | 'done' | 'blocked';

export interface CollaborationTask {
  id: string;
  title: string;
  fromRole: string;
  toRole: string;
  status: CollaborationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCollaborationInput {
  title: string;
  fromRole: string;
  toRole: string;
  /** 幂等键，重复提交相同 key 返回已存在任务 */
  idempotencyKey: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class CollaborationApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'CollaborationApiError';
    this.code = code;
  }
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface CollaborationPageProps {
  apiClient: TypedHttpClient;
}

const API_BASE = '/api/tnet/page/collaboration';

const STATUS_LABELS: Record<CollaborationStatus, string> = {
  pending: '待处理',
  in_progress: '进行中',
  done: '已完成',
  blocked: '受阻',
};

const STATUS_ORDER: CollaborationStatus[] = ['pending', 'in_progress', 'blocked', 'done'];

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

/** 入参校验（handler 层职责，纯函数便于测试） */
export function validateCreateInput(input: Partial<CreateCollaborationInput>): ValidationResult {
  const errors: string[] = [];
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const fromRole = typeof input.fromRole === 'string' ? input.fromRole.trim() : '';
  const toRole = typeof input.toRole === 'string' ? input.toRole.trim() : '';
  const idempotencyKey = typeof input.idempotencyKey === 'string' ? input.idempotencyKey.trim() : '';

  if (title.length === 0) errors.push('title 不能为空');
  if (title.length > 120) errors.push('title 长度不能超过 120');
  if (fromRole.length === 0) errors.push('fromRole 不能为空');
  if (toRole.length === 0) errors.push('toRole 不能为空');
  if (fromRole.length > 0 && fromRole === toRole) errors.push('fromRole 与 toRole 不能相同');
  if (idempotencyKey.length === 0) errors.push('idempotencyKey 不能为空');

  return { ok: errors.length === 0, errors };
}

/** 按状态分组（service 层纯逻辑） */
export function groupByStatus(tasks: CollaborationTask[]): Record<CollaborationStatus, CollaborationTask[]> {
  const result: Record<CollaborationStatus, CollaborationTask[]> = {
    pending: [],
    in_progress: [],
    blocked: [],
    done: [],
  };
  for (const task of tasks) {
    if (result[task.status]) {
      result[task.status].push(task);
    }
  }
  return result;
}

/** 数据访问层：封装真 API 调用 */
export class CollaborationRepo {
  constructor(private readonly client: TypedHttpClient) {}

  async list(status?: CollaborationStatus): Promise<CollaborationTask[]> {
    const query: Record<string, string> = {};
    if (status) query.status = status;
    const res = await this.client.get<{ items: CollaborationTask[] }>(`${API_BASE}/tasks`, query);
    if (!res || !Array.isArray(res.items)) {
      throw new CollaborationApiError('E_BAD_RESPONSE', '服务端返回格式非法');
    }
    return res.items;
  }

  async create(input: CreateCollaborationInput): Promise<CollaborationTask> {
    const validation = validateCreateInput(input);
    if (!validation.ok) {
      throw new CollaborationApiError('E_INVALID_INPUT', validation.errors.join('; '));
    }
    const res = await this.client.post<{ task: CollaborationTask }>(`${API_BASE}/tasks`, {
      title: input.title.trim(),
      fromRole: input.fromRole.trim(),
      toRole: input.toRole.trim(),
      idempotencyKey: input.idempotencyKey.trim(),
    });
    if (!res || !res.task || typeof res.task.id !== 'string') {
      throw new CollaborationApiError('E_BAD_RESPONSE', '服务端返回格式非法');
    }
    return res.task;
  }
}

export function CollaborationPage({ apiClient }: CollaborationPageProps): React.ReactElement {
  const repo = useMemo(() => new CollaborationRepo(apiClient), [apiClient]);
  const [tasks, setTasks] = useState<CollaborationTask[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<CollaborationStatus | 'all'>('all');

  const [title, setTitle] = useState<string>('');
  const [fromRole, setFromRole] = useState<string>('');
  const [toRole, setToRole] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const items = await repo.list(filter === 'all' ? undefined : filter);
      setTasks(items);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '加载失败';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [repo, filter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setFormError(null);
      const idempotencyKey = `${fromRole.trim()}->${toRole.trim()}:${title.trim()}`;
      const input: CreateCollaborationInput = { title, fromRole, toRole, idempotencyKey };
      const validation = validateCreateInput(input);
      if (!validation.ok) {
        setFormError(validation.errors.join('; '));
        return;
      }
      setSubmitting(true);
      try {
        const created = await repo.create(input);
        setTasks((prev) => {
          const exists = prev.some((t) => t.id === created.id);
          return exists ? prev : [created, ...prev];
        });
        setTitle('');
      } catch (e) {
        const msg = e instanceof Error ? e.message : '提交失败';
        setFormError(msg);
      } finally {
        setSubmitting(false);
      }
    },
    [repo, title, fromRole, toRole],
  );

  const grouped = useMemo(() => groupByStatus(tasks), [tasks]);

  return (
    <section className="w-collaboration" data-testid="w-collaboration-page">
      <header className="w-collaboration__header">
        <h1>跨岗协同</h1>
        <div className="w-collaboration__filters" role="group" aria-label="状态筛选">
          <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
            全部
          </button>
          {STATUS_ORDER.map((s) => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      </header>

      <form className="w-collaboration__form" onSubmit={(e) => void handleSubmit(e)}>
        <label>
          标题
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
        </label>
        <label>
          发起岗位
          <input value={fromRole} onChange={(e) => setFromRole(e.target.value)} required />
        </label>
        <label>
          协同岗位
          <input value={toRole} onChange={(e) => setToRole(e.target.value)} required />
        </label>
        <button type="submit" disabled={submitting}>
          {submitting ? '提交中…' : '发起协同'}
        </button>
        {formError ? (
          <p className="w-collaboration__error" role="alert">
            {formError}
          </p>
        ) : null}
      </form>

      {loading ? <p>加载中…</p> : null}
      {error ? (
        <p className="w-collaboration__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="w-collaboration__board">
        {STATUS_ORDER.map((s) => (
          <div key={s} className="w-collaboration__column" data-status={s}>
            <h2>
              {STATUS_LABELS[s]}（{grouped[s].length}）
            </h2>
            <ul>
              {grouped[s].map((task) => (
                <li key={task.id} data-testid={`task-${task.id}`}>
                  <strong>{task.title}</strong>
                  <span>
                    {task.fromRole} → {task.toRole}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export default CollaborationPage;
