import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.toolingTaskRoute — 模具资料、借还与维护 页面
 * 模块 TNET / 域 page
 *
 * 页面职责：
 *  - 展示模具资料（mold profile）
 *  - 展示借还记录（borrow / return）
 *  - 展示维护任务（maintenance task）
 *  - 通过类型化 HTTP 客户端接真 API（不 mock）
 */

export type ToolingTaskKind = 'borrow' | 'return' | 'maintenance';

export type ToolingTaskStatus = 'pending' | 'in_progress' | 'done' | 'cancelled';

export interface MoldProfile {
  moldId: string;
  moldCode: string;
  moldName: string;
  location: string;
  /**
   * 2026-12-04 实测：后端 molds 来自 mjsyjl，status 是老库码值（如 "03"），
   * 不是前端英文枚举。放宽为字符串，未知码值如实显示，不编中文名。
   */
  status: string;
}

export interface ToolingTask {
  taskId: string;
  moldId: string;
  kind: ToolingTaskKind;
  status: ToolingTaskStatus;
  operator: string;
  createdAt: string;
  dueAt?: string;
  remark?: string;
}

export interface ToolingTaskRouteData {
  molds: MoldProfile[];
  tasks: ToolingTask[];
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface ToolingTaskRouteProps {
  /** 注入的类型化 HTTP 客户端；未注入时使用默认 fetch 实现 */
  client?: HttpClient;
  /** 数据源基地址，默认 /api */
  baseUrl?: string;
}

export const TOOLING_TASK_ROUTE_PATH = '/api/tnet/tooling-task-route';

/**
 * 2026-12-04 实测：`POST /api/tnet/tooling-task-route/tasks` 返回
 * `404 NO_CONTRACT — this REST path exists in no contract domain`（后端只有 `GET tooling-task-route`）。
 * 表单保留（版式与视觉稿一致）但不可提交，页内写明来源缺失；后端补接口后改 true 即恢复。
 */
export const TOOLING_TASK_WRITE_AVAILABLE = false;
export const TOOLING_TASK_WRITE_UNAVAILABLE =
  '后端当前只提供模具资料/借还查询接口，未提供建单接口（来源缺失）——新建表单暂不可提交，清单只读。';

export const TASK_KIND_LABEL: Record<ToolingTaskKind, string> = {
  borrow: '借用',
  return: '归还',
  maintenance: '维护',
};

export const TASK_STATUS_LABEL: Record<ToolingTaskStatus, string> = {
  pending: '待处理',
  in_progress: '进行中',
  done: '已完成',
  cancelled: '已取消',
};

/** 老库 mjzt 码值映射（部分推断，未知码值原样显示，不编中文名） */
export const MOLD_STATUS_LABEL: Record<string, string> = {
  available: '可用',
  in_use: '使用中',
  maintenance: '维护中',
  retired: '已报废',
  '01': '在用',
  '02': '待用',
  '03': '技术处置',
  '08': '商务处置',
  '14': '已报废',
};

function moldStatusText(status: string): string {
  return MOLD_STATUS_LABEL[status] ?? status;
}

/** 默认 fetch 客户端实现（真实网络请求，不 mock） */
export function createFetchClient(baseUrl: string): HttpClient {
  const join = (path: string, query?: Record<string, string | number | boolean>): string => {
    const url = `${baseUrl.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
    if (!query) return url;
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) params.set(k, String(v));
    const qs = params.toString();
    return qs ? `${url}?${qs}` : url;
  };

  return {
    async get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T> {
      const res = await fetch(join(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`GET ${path} failed: ${res.status}`);
      }
      return (await res.json()) as T;
    },
    async post<T>(path: string, body?: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`POST ${path} failed: ${res.status}`);
      }
      return (await res.json()) as T;
    },
  };
}

/** 入参校验：校验服务端返回的数据结构，非法则抛错（错误码 E_DATA_INVALID） */
export function validateRouteData(input: unknown): ToolingTaskRouteData {
  if (typeof input !== 'object' || input === null) {
    throw new Error('E_DATA_INVALID: response is not an object');
  }
  const obj = input as Record<string, unknown>;
  if (!Array.isArray(obj.molds)) {
    throw new Error('E_DATA_INVALID: molds is not an array');
  }
  if (!Array.isArray(obj.tasks)) {
    throw new Error('E_DATA_INVALID: tasks is not an array');
  }
  const molds: MoldProfile[] = obj.molds.map((raw, idx) => {
    if (typeof raw !== 'object' || raw === null) {
      throw new Error(`E_DATA_INVALID: molds[${idx}] is not an object`);
    }
    const m = raw as Record<string, unknown>;
    if (typeof m.moldId !== 'string' || m.moldId.length === 0) {
      throw new Error(`E_DATA_INVALID: molds[${idx}].moldId invalid`);
    }
    if (typeof m.moldCode !== 'string') {
      throw new Error(`E_DATA_INVALID: molds[${idx}].moldCode invalid`);
    }
    if (typeof m.moldName !== 'string') {
      throw new Error(`E_DATA_INVALID: molds[${idx}].moldName invalid`);
    }
    if (typeof m.location !== 'string') {
      throw new Error(`E_DATA_INVALID: molds[${idx}].location invalid`);
    }
    const status = m.status;
    if (typeof status !== 'string' || status.length === 0) {
      throw new Error(`E_DATA_INVALID: molds[${idx}].status invalid`);
    }
    return {
      moldId: m.moldId,
      moldCode: m.moldCode,
      moldName: m.moldName,
      location: m.location,
      status,
    };
  });

  const tasks: ToolingTask[] = obj.tasks.map((raw, idx) => {
    if (typeof raw !== 'object' || raw === null) {
      throw new Error(`E_DATA_INVALID: tasks[${idx}] is not an object`);
    }
    const t = raw as Record<string, unknown>;
    if (typeof t.taskId !== 'string' || t.taskId.length === 0) {
      throw new Error(`E_DATA_INVALID: tasks[${idx}].taskId invalid`);
    }
    if (typeof t.moldId !== 'string' || t.moldId.length === 0) {
      throw new Error(`E_DATA_INVALID: tasks[${idx}].moldId invalid`);
    }
    const kind = t.kind;
    if (kind !== 'borrow' && kind !== 'return' && kind !== 'maintenance') {
      throw new Error(`E_DATA_INVALID: tasks[${idx}].kind invalid`);
    }
    const status = t.status;
    if (
      status !== 'pending' &&
      status !== 'in_progress' &&
      status !== 'done' &&
      status !== 'cancelled'
    ) {
      throw new Error(`E_DATA_INVALID: tasks[${idx}].status invalid`);
    }
    if (typeof t.operator !== 'string') {
      throw new Error(`E_DATA_INVALID: tasks[${idx}].operator invalid`);
    }
    if (typeof t.createdAt !== 'string') {
      throw new Error(`E_DATA_INVALID: tasks[${idx}].createdAt invalid`);
    }
    const task: ToolingTask = {
      taskId: t.taskId,
      moldId: t.moldId,
      kind,
      status,
      operator: t.operator,
      createdAt: t.createdAt,
    };
    if (typeof t.dueAt === 'string') task.dueAt = t.dueAt;
    if (typeof t.remark === 'string') task.remark = t.remark;
    return task;
  });

  return { molds, tasks };
}

/** 幂等键：同一模具 + 类型 + 操作人 视为同一提交 */
export function buildIdempotencyKey(moldId: string, kind: ToolingTaskKind, operator: string): string {
  return `${moldId}::${kind}::${operator}`;
}

export interface CreateTaskInput {
  moldId: string;
  kind: ToolingTaskKind;
  operator: string;
  remark?: string;
}

/** 入参校验：创建任务请求 */
export function validateCreateTaskInput(input: unknown): CreateTaskInput {
  if (typeof input !== 'object' || input === null) {
    throw new Error('E_INPUT_INVALID: input is not an object');
  }
  const o = input as Record<string, unknown>;
  if (typeof o.moldId !== 'string' || o.moldId.trim().length === 0) {
    throw new Error('E_INPUT_INVALID: moldId required');
  }
  if (o.kind !== 'borrow' && o.kind !== 'return' && o.kind !== 'maintenance') {
    throw new Error('E_INPUT_INVALID: kind invalid');
  }
  if (typeof o.operator !== 'string' || o.operator.trim().length === 0) {
    throw new Error('E_INPUT_INVALID: operator required');
  }
  const out: CreateTaskInput = {
    moldId: o.moldId.trim(),
    kind: o.kind,
    operator: o.operator.trim(),
  };
  if (typeof o.remark === 'string' && o.remark.trim().length > 0) {
    out.remark = o.remark.trim();
  }
  return out;
}

/** 幂等提交器：同一 key 只提交一次，重复提交直接返回首次结果 */
export class IdempotentSubmitter {
  private readonly inflight = new Map<string, Promise<ToolingTask>>();
  private readonly done = new Map<string, ToolingTask>();

  constructor(private readonly client: HttpClient) {}

  async submit(input: CreateTaskInput): Promise<ToolingTask> {
    const key = buildIdempotencyKey(input.moldId, input.kind, input.operator);
    const cached = this.done.get(key);
    if (cached) return cached;
    const running = this.inflight.get(key);
    if (running) return running;
    const p = this.client
      .post<ToolingTask>(`${TOOLING_TASK_ROUTE_PATH}/tasks`, input)
      .then((task) => {
        this.done.set(key, task);
        this.inflight.delete(key);
        return task;
      })
      .catch((err: unknown) => {
        this.inflight.delete(key);
        throw err;
      });
    this.inflight.set(key, p);
    return p;
  }
}

/** 拉取页面数据（真实 API） */
export async function fetchRouteData(client: HttpClient): Promise<ToolingTaskRouteData> {
  const raw = await client.get<unknown>(TOOLING_TASK_ROUTE_PATH);
  return validateRouteData(raw);
}

export function ToolingTaskRoutePage(props: ToolingTaskRouteProps): React.ReactElement {
  const client = useMemo<HttpClient>(() => {
    if (props.client) return props.client;
    return createFetchClient(props.baseUrl ?? '');
  }, [props.client, props.baseUrl]);

  const [data, setData] = useState<ToolingTaskRouteData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [moldId, setMoldId] = useState<string>('');
  const [kind, setKind] = useState<ToolingTaskKind>('borrow');
  const [operator, setOperator] = useState<string>('');
  const [remark, setRemark] = useState<string>('');
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);

  const submitter = useMemo(() => new IdempotentSubmitter(client), [client]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await fetchRouteData(client);
      setData(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitMsg(null);
      setError(null);
      if (!TOOLING_TASK_WRITE_AVAILABLE) {
        setError(TOOLING_TASK_WRITE_UNAVAILABLE);
        return;
      }
      try {
        const input = validateCreateTaskInput({ moldId, kind, operator, remark });
        const task = await submitter.submit(input);
        setSubmitMsg(`已提交任务 ${task.taskId}`);
        setRemark('');
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [moldId, kind, operator, remark, submitter, load],
  );

  const moldNameById = useMemo(() => {
    const map = new Map<string, string>();
    if (data) for (const m of data.molds) map.set(m.moldId, `${m.moldCode} ${m.moldName}`);
    return map;
  }, [data]);

  return (
    <div data-testid="tooling-task-route-page">
      <ProtoPage
        eyebrow="MD-07 / 模具资料·借还·维护"
        title="模具资料、借还与维护"
        hint={
          <>
            模具资料、借还任务与维护任务一并看。借出与归还是两步——借出只说明「出去了」，
            归还要记清回到哪个库位、状态有没有变。
          </>
        }
        tabs={[
          { label: '资料与借还（本步骤）', path: '/page/tooling-task-route', current: true },
          { label: '模具台账', path: '/more/tooling' },
          { label: '工装寿命', path: '/page/tooling-lifecycle' },
          { label: '外发加工', path: '/more/mold-out' },
        ]}
        stepLabel={{ title: '模具链', note: '建档 → 借出 → 归还 → 维护 → 复验' }}
        steps={[
          { title: '建档', owner: '模具岗', state: 'done' },
          { title: '借出', owner: '车间 / 仓库', state: 'current' },
          { title: '归还', owner: '车间 → 仓库' },
          { title: '维护', owner: '维修' },
          { title: '复验', owner: '质量' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '模具', value: `${data?.molds?.length ?? 0} 套` },
              { label: '任务', value: `${data?.tasks?.length ?? 0} 条`, tone: 'blue' },
            ]}
          />
        }
      >
      {loading && <p data-testid="loading">加载中…</p>}
      {error && (
        <div className="notice" data-testid="error">
          <span>{error}</span>
        </div>
      )}
      {submitMsg && <div className="notice positive" data-testid="submit-msg">{submitMsg}</div>}

      <ProtoSection
        title="模具资料"
        meta={`${data?.molds?.length ?? 0} 套`}
        lead="模具编码、名称、库位与状态。库位说明「现在在哪」，状态说明「能不能用」——两者都要，缺一不可。"
      >
        <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>模具编码</th>
              <th>名称</th>
              <th>库位（现有数据没有）</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {(data?.molds ?? []).map((m) => (
              <tr key={m.moldId} data-testid={`mold-${m.moldId}`}>
                <td>{m.moldCode}</td>
                <td>{m.moldName}</td>
                <td>{m.location || '来源缺失'}</td>
                <td>{moldStatusText(m.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </ProtoSection>

      <ProtoSection
        title="借还与维护任务"
        meta={`${data?.tasks?.length ?? 0} 条`}
        lead="任务类型分借用/归还/维护，状态说明办到哪一步。借出未归还是未结清的占用，别当成已还。"
      >
        <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>任务号</th>
              <th>模具</th>
              <th>类型</th>
              <th>状态</th>
              <th>操作人</th>
              <th>创建时间</th>
            </tr>
          </thead>
          <tbody>
            {(data?.tasks ?? []).map((t) => (
              <tr key={t.taskId} data-testid={`task-${t.taskId}`}>
                <td>{t.taskId}</td>
                <td>{moldNameById.get(t.moldId) ?? t.moldId}</td>
                <td>{TASK_KIND_LABEL[t.kind]}</td>
                <td>{TASK_STATUS_LABEL[t.status]}</td>
                <td>{t.operator}</td>
                <td>{t.createdAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </ProtoSection>

      <ProtoSection
        title="新建借还 / 维护任务"
        bleed={false}
        lead="登记一次借出、归还或维护。归还时要确认回到哪个库位、状态有没有变——只记「还了」不记状态，下次用还是不知道能不能用。"
      >
        {!TOOLING_TASK_WRITE_AVAILABLE && (
          <p className="source-missing-note" data-testid="tooling-task-write-unavailable">
            {TOOLING_TASK_WRITE_UNAVAILABLE}
          </p>
        )}
        <form className="toolbar" onSubmit={onSubmit} data-testid="create-form">
          <input
            aria-label="模具ID"
            placeholder="模具ID"
            value={moldId}
            onChange={(e) => setMoldId(e.target.value)}
          />
          <select
            aria-label="任务类型"
            value={kind}
            onChange={(e) => setKind(e.target.value as ToolingTaskKind)}
          >
            <option value="borrow">借用</option>
            <option value="return">归还</option>
            <option value="maintenance">维护</option>
          </select>
          <input
            aria-label="操作人"
            placeholder="操作人"
            value={operator}
            onChange={(e) => setOperator(e.target.value)}
          />
          <input
            aria-label="备注"
            placeholder="备注"
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
          />
          <button
            type="submit"
            disabled={!TOOLING_TASK_WRITE_AVAILABLE}
            title={TOOLING_TASK_WRITE_AVAILABLE ? undefined : TOOLING_TASK_WRITE_UNAVAILABLE}
          >
            提交{TOOLING_TASK_WRITE_AVAILABLE ? '' : '（后端未提供接口）'}
          </button>
        </form>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>借出 ≠ 归还。</strong> 借出只是模具离开了仓库；归还要记清回到哪个库位、状态有没有变。借出未归还的是未结清占用。
        </p>
        <p>
          <strong>库位和状态是两个维度。</strong> 库位说明「在哪」，状态说明「能不能用」。知道在哪但不知道能不能用，等于还要再查一遍。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ToolingTaskRoutePage;
