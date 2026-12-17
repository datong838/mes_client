import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.adminTaskRoute —— 账号、资料与终端管理 / 任务路由管理页
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面结构对齐原型「账号、资料与终端管理」域。
 */

export type TaskRouteStatus = 'enabled' | 'disabled';

export interface AdminTaskRoute {
  id: string;
  name: string;
  accountId: string;
  terminalId: string;
  profileId: string;
  status: TaskRouteStatus;
  updatedAt: string;
}

export interface TaskRouteListQuery {
  keyword?: string;
  status?: TaskRouteStatus | 'all';
  page?: number;
  pageSize?: number;
}

export interface TaskRouteListResult {
  items: AdminTaskRoute[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TaskRouteCreateInput {
  name: string;
  accountId: string;
  terminalId: string;
  profileId: string;
  status: TaskRouteStatus;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 实现并注入）。 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  put<T>(path: string, body?: unknown): Promise<T>;
  del<T>(path: string): Promise<T>;
}

/** 业务错误码。 */
export const AdminTaskRouteErrorCode = {
  INVALID_QUERY: 'ADMIN_TASK_ROUTE_INVALID_QUERY',
  INVALID_INPUT: 'ADMIN_TASK_ROUTE_INVALID_INPUT',
  DUPLICATE_SUBMIT: 'ADMIN_TASK_ROUTE_DUPLICATE_SUBMIT',
  API_FAILED: 'ADMIN_TASK_ROUTE_API_FAILED',
} as const;

export type AdminTaskRouteErrorCodeValue =
  (typeof AdminTaskRouteErrorCode)[keyof typeof AdminTaskRouteErrorCode];

export class AdminTaskRouteError extends Error {
  readonly code: AdminTaskRouteErrorCodeValue;
  constructor(code: AdminTaskRouteErrorCodeValue, message: string) {
    super(message);
    this.name = 'AdminTaskRouteError';
    this.code = code;
  }
}

const API_BASE = '/api/tnet/admin/task-routes';

/**
 * 2026-12-04 实测：`DELETE /api/tnet/admin/task-routes/{id}` 返回
 * `405 METHOD_NOT_ALLOWED — page:PUT admin/task-routes/{} expects PUT`。
 * 后端只注册了 GET(列表) / POST(创建) / PUT(改状态)，**没有删除**。
 * 处置：删除按钮置灰 + 页内说明「用停用代替删除」；停用/启用（PUT）照常可用。
 */
export const TASK_ROUTE_DELETE_AVAILABLE = false;
export const TASK_ROUTE_DELETE_UNAVAILABLE =
  '后端未提供删除接口（只有 GET/POST/PUT，改状态可用）——要下线一条路由请用「停用」，本页不支持物理删除。';

const STATUS_VALUES: readonly TaskRouteStatus[] = ['enabled', 'disabled'];

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function isTaskRouteStatus(v: unknown): v is TaskRouteStatus {
  return typeof v === 'string' && (STATUS_VALUES as readonly string[]).includes(v);
}

/** 入参校验：列表查询。 */
export function validateListQuery(query: TaskRouteListQuery): TaskRouteListQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new AdminTaskRouteError(AdminTaskRouteErrorCode.INVALID_QUERY, 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new AdminTaskRouteError(
      AdminTaskRouteErrorCode.INVALID_QUERY,
      'pageSize 必须为 1..200 的整数',
    );
  }
  const status = query.status ?? 'all';
  if (status !== 'all' && !isTaskRouteStatus(status)) {
    throw new AdminTaskRouteError(AdminTaskRouteErrorCode.INVALID_QUERY, 'status 取值非法');
  }
  const keyword = query.keyword?.trim();
  return { keyword: keyword && keyword.length > 0 ? keyword : undefined, status, page, pageSize };
}

/** 入参校验：新建任务路由。 */
export function validateCreateInput(input: TaskRouteCreateInput): TaskRouteCreateInput {
  if (!isNonEmptyString(input.name)) {
    throw new AdminTaskRouteError(AdminTaskRouteErrorCode.INVALID_INPUT, 'name 不能为空');
  }
  if (!isNonEmptyString(input.accountId)) {
    throw new AdminTaskRouteError(AdminTaskRouteErrorCode.INVALID_INPUT, 'accountId 不能为空');
  }
  if (!isNonEmptyString(input.terminalId)) {
    throw new AdminTaskRouteError(AdminTaskRouteErrorCode.INVALID_INPUT, 'terminalId 不能为空');
  }
  if (!isNonEmptyString(input.profileId)) {
    throw new AdminTaskRouteError(AdminTaskRouteErrorCode.INVALID_INPUT, 'profileId 不能为空');
  }
  if (!isTaskRouteStatus(input.status)) {
    throw new AdminTaskRouteError(AdminTaskRouteErrorCode.INVALID_INPUT, 'status 取值非法');
  }
  return {
    name: input.name.trim(),
    accountId: input.accountId.trim(),
    terminalId: input.terminalId.trim(),
    profileId: input.profileId.trim(),
    status: input.status,
  };
}

/** 幂等键：同一业务内容在提交中/已提交时拒绝重复提交。 */
export function buildSubmitKey(input: TaskRouteCreateInput): string {
  return [input.name, input.accountId, input.terminalId, input.profileId, input.status].join('|');
}

/** service + repo：列表查询。 */
export async function fetchTaskRoutes(
  client: ApiClient,
  query: TaskRouteListQuery,
): Promise<TaskRouteListResult> {
  const safe = validateListQuery(query);
  try {
    return await client.get<TaskRouteListResult>(API_BASE, {
      keyword: safe.keyword,
      status: safe.status === 'all' ? undefined : safe.status,
      page: safe.page,
      pageSize: safe.pageSize,
    });
  } catch (err) {
    throw new AdminTaskRouteError(
      AdminTaskRouteErrorCode.API_FAILED,
      `加载任务路由失败: ${(err as Error).message}`,
    );
  }
}

/** service + repo：新建任务路由（含幂等保护）。 */
export async function createTaskRoute(
  client: ApiClient,
  input: TaskRouteCreateInput,
  submittedKeys: Set<string>,
): Promise<AdminTaskRoute> {
  const safe = validateCreateInput(input);
  const key = buildSubmitKey(safe);
  if (submittedKeys.has(key)) {
    throw new AdminTaskRouteError(AdminTaskRouteErrorCode.DUPLICATE_SUBMIT, '重复提交，请勿重复创建');
  }
  submittedKeys.add(key);
  try {
    return await client.post<AdminTaskRoute>(API_BASE, safe);
  } catch (err) {
    submittedKeys.delete(key);
    throw new AdminTaskRouteError(
      AdminTaskRouteErrorCode.API_FAILED,
      `创建任务路由失败: ${(err as Error).message}`,
    );
  }
}

/** service + repo：切换启用状态。 */
export async function toggleTaskRouteStatus(
  client: ApiClient,
  id: string,
  status: TaskRouteStatus,
): Promise<AdminTaskRoute> {
  if (!isNonEmptyString(id)) {
    throw new AdminTaskRouteError(AdminTaskRouteErrorCode.INVALID_INPUT, 'id 不能为空');
  }
  if (!isTaskRouteStatus(status)) {
    throw new AdminTaskRouteError(AdminTaskRouteErrorCode.INVALID_INPUT, 'status 取值非法');
  }
  try {
    return await client.put<AdminTaskRoute>(`${API_BASE}/${encodeURIComponent(id)}`, { status });
  } catch (err) {
    throw new AdminTaskRouteError(
      AdminTaskRouteErrorCode.API_FAILED,
      `更新任务路由失败: ${(err as Error).message}`,
    );
  }
}

/** service + repo：删除任务路由。 */
export async function deleteTaskRoute(client: ApiClient, id: string): Promise<void> {
  if (!isNonEmptyString(id)) {
    throw new AdminTaskRouteError(AdminTaskRouteErrorCode.INVALID_INPUT, 'id 不能为空');
  }
  try {
    await client.del<{ ok: boolean }>(`${API_BASE}/${encodeURIComponent(id)}`);
  } catch (err) {
    throw new AdminTaskRouteError(
      AdminTaskRouteErrorCode.API_FAILED,
      `删除任务路由失败: ${(err as Error).message}`,
    );
  }
}

export interface AdminTaskRoutePageProps {
  client: ApiClient;
}

const EMPTY_FORM: TaskRouteCreateInput = {
  name: '',
  accountId: '',
  terminalId: '',
  profileId: '',
  status: 'enabled',
};

export function AdminTaskRoutePage({ client }: AdminTaskRoutePageProps): React.ReactElement {
  const [items, setItems] = useState<AdminTaskRoute[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [keyword, setKeyword] = useState<string>('');
  const [status, setStatus] = useState<TaskRouteStatus | 'all'>('all');
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [form, setForm] = useState<TaskRouteCreateInput>(EMPTY_FORM);
  const submittedKeys = useMemo<Set<string>>(() => new Set<string>(), []);

  const pageSize = 20;

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchTaskRoutes(client, { keyword, status, page, pageSize });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setError('');
      try {
        await createTaskRoute(client, form, submittedKeys);
        setForm(EMPTY_FORM);
        await load();
      } catch (err) {
        setError((err as Error).message);
      }
    },
    [client, form, submittedKeys, load],
  );

  const onToggle = useCallback(
    async (row: AdminTaskRoute): Promise<void> => {
      setError('');
      try {
        const next: TaskRouteStatus = row.status === 'enabled' ? 'disabled' : 'enabled';
        await toggleTaskRouteStatus(client, row.id, next);
        await load();
      } catch (err) {
        setError((err as Error).message);
      }
    },
    [client, load],
  );

  const onDelete = useCallback(
    async (row: AdminTaskRoute): Promise<void> => {
      setError('');
      if (!TASK_ROUTE_DELETE_AVAILABLE) {
        setError(TASK_ROUTE_DELETE_UNAVAILABLE);
        return;
      }
      try {
        await deleteTaskRoute(client, row.id);
        await load();
      } catch (err) {
        setError((err as Error).message);
      }
    },
    [client, load],
  );

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <section data-testid="admin-task-route-page">
      <ProtoPage
        eyebrow="SYS-02 / 账号·资料·终端任务路由"
        title="账号、资料与终端管理 · 任务路由"
        hint={
          <>
            维护「账号 / 资料 / 终端」三者的任务路由绑定。三者绑错，任务会推到别人手上——
            所以这条绑定关系是准入的一部分，不是通讯录。
          </>
        }
        tabs={[
          { label: '任务路由（本步骤）', path: '/page/admin-task-route', current: true },
          { label: '用户与权限浏览', path: '/system/role-browse' },
          { label: '操作日志', path: '/page/operation-log' },
          { label: '全部页面', path: '/pages' },
        ]}
        stepLabel={{ title: '平台链', note: '账号 → 终端 → 资料 → 绑定 → 审计' }}
        steps={[
          { title: '账号建档', owner: '管理员', state: 'done' },
          { title: '终端登记', owner: '管理员', state: 'done' },
          { title: '资料配置', owner: '管理员', state: 'done' },
          { title: '绑定任务路由', owner: '管理员', state: 'current' },
          { title: '停用与审计', owner: '管理员' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '绑定', value: `${total} 条` },
              {
                label: '已停用',
                value: `${items.filter((r) => r.status === 'disabled').length} 条`,
                tone: 'amber',
              },
              { label: '筛选', value: status === 'all' ? '全部状态' : status === 'enabled' ? '已启用' : '已停用' },
            ]}
          />
        }
      >
      <ProtoSection
        title="绑定清单"
        meta={`共 ${total} 条`}
        lead="一条绑定 = 一个名称 + 账号 + 终端 + 资料。停用是留痕动作：停用后任务不再推给这个终端，但历史记录不删。"
      >
        <form className="admin-task-route__filters" onSubmit={(e) => e.preventDefault()}>
        <input
          aria-label="关键字"
          placeholder="按名称 / 账号 / 终端搜索"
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
            setStatus(e.target.value as TaskRouteStatus | 'all');
            setPage(1);
          }}
        >
          <option value="all">全部状态</option>
          <option value="enabled">已启用</option>
          <option value="disabled">已停用</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          刷新
        </button>
      </form>

      {error ? (
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
      ) : null}

      {!TASK_ROUTE_DELETE_AVAILABLE && (
        <p className="source-missing-note" data-testid="task-route-delete-unavailable">
          {TASK_ROUTE_DELETE_UNAVAILABLE}
        </p>
      )}

      <div className="table-scroll">
      <table className="admin-task-route__table">
        <thead>
          <tr>
            <th>名称</th>
            <th>账号</th>
            <th>终端</th>
            <th>资料</th>
            <th>状态</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={7}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          ) : (
            items.map((row) => (
              <tr key={row.id}>
                <td>{row.name}</td>
                <td>{row.accountId}</td>
                <td>{row.terminalId}</td>
                <td>{row.profileId}</td>
                <td>{row.status === 'enabled' ? '已启用' : '已停用'}</td>
                <td>{row.updatedAt}</td>
                <td>
                  <button type="button" onClick={() => void onToggle(row)}>
                    {row.status === 'enabled' ? '停用' : '启用'}
                  </button>
                  <button
                    type="button"
                    disabled={!TASK_ROUTE_DELETE_AVAILABLE}
                    title={TASK_ROUTE_DELETE_AVAILABLE ? undefined : TASK_ROUTE_DELETE_UNAVAILABLE}
                    onClick={() => void onDelete(row)}
                  >
                    {TASK_ROUTE_DELETE_AVAILABLE ? '删除' : '删除（后端未提供）'}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <nav className="admin-task-route__pager">
        <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </nav>
      </ProtoSection>

      <ProtoSection title="新建任务路由" bleed={false} lead="新建就是建立一条「谁在哪个终端、用什么资料、接哪类任务」的绑定。创建前确认账号与终端都已登记，否则绑上去也推不通。">
      <form className="admin-task-route__create" onSubmit={(e) => void onSubmit(e)}>
        <input
          aria-label="名称"
          placeholder="名称"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          aria-label="账号 ID"
          placeholder="账号 ID"
          value={form.accountId}
          onChange={(e) => setForm({ ...form, accountId: e.target.value })}
        />
        <input
          aria-label="终端 ID"
          placeholder="终端 ID"
          value={form.terminalId}
          onChange={(e) => setForm({ ...form, terminalId: e.target.value })}
        />
        <input
          aria-label="资料 ID"
          placeholder="资料 ID"
          value={form.profileId}
          onChange={(e) => setForm({ ...form, profileId: e.target.value })}
        />
        <select
          aria-label="新建状态"
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value as TaskRouteStatus })}
        >
          <option value="enabled">已启用</option>
          <option value="disabled">已停用</option>
        </select>
        <button type="submit">创建</button>
      </form>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>绑定错了，任务是别人的。</strong> 账号、终端、资料三者绑在一起才决定「谁接哪类任务」。这条关系是准入的一部分，不是通讯录——改它等于改派工去向。
        </p>
        <p>
          <strong>停用不删历史。</strong> 停用后该终端不再接新任务，但已经产生的任务记录仍在。停用和删除是两件事，能停用就别删。
        </p>
      </ProtoSection>
      </ProtoPage>
    </section>
  );
}

export default AdminTaskRoutePage;
