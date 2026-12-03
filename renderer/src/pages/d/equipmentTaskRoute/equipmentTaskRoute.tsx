import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface EquipmentTaskRouteItem {
  id: string;
  equipmentCode: string;
  equipmentName: string;
  taskType: 'commissioning' | 'maintenance';
  routeName: string;
  assignee: string;
  status: 'pending' | 'accepted' | 'in_progress' | 'done';
  plannedAt: string;
  updatedAt: string;
}

export interface EquipmentTaskRouteApi {
  list(): Promise<EquipmentTaskRouteItem[]>;
  accept(id: string): Promise<EquipmentTaskRouteItem>;
  recordCommissioning(id: string, payload: { note: string }): Promise<EquipmentTaskRouteItem>;
}

export type ApiError = { code: string; message: string };

export interface EquipmentTaskRoutePageProps {
  api: EquipmentTaskRouteApi;
}

export const ERROR_CODES = {
  INVALID_ID: 'E_INVALID_ID',
  INVALID_NOTE: 'E_INVALID_NOTE',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  API_FAILURE: 'E_API_FAILURE',
} as const;

export function validateId(id: unknown): ApiError | null {
  if (typeof id !== 'string' || id.trim().length === 0) {
    return { code: ERROR_CODES.INVALID_ID, message: '任务 ID 不能为空' };
  }
  return null;
}

export function validateNote(note: unknown): ApiError | null {
  if (typeof note !== 'string' || note.trim().length === 0) {
    return { code: ERROR_CODES.INVALID_NOTE, message: '调试记录不能为空' };
  }
  if (note.length > 500) {
    return { code: ERROR_CODES.INVALID_NOTE, message: '调试记录不能超过 500 字' };
  }
  return null;
}

const STATUS_LABEL: Record<EquipmentTaskRouteItem['status'], string> = {
  pending: '待接单',
  accepted: '已接单',
  in_progress: '进行中',
  done: '已完成',
};

const TASK_TYPE_LABEL: Record<EquipmentTaskRouteItem['taskType'], string> = {
  commissioning: '调试',
  maintenance: '维护',
};

export function EquipmentTaskRoutePage(props: EquipmentTaskRoutePageProps): JSX.Element {
  const { api } = props;
  const [items, setItems] = useState<EquipmentTaskRouteItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({});
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.list();
      setItems(data);
    } catch (e) {
      setError({ code: ERROR_CODES.API_FAILURE, message: (e as Error).message || '加载失败' });
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const markPending = useCallback((id: string, value: boolean): void => {
    setPendingIds((prev) => ({ ...prev, [id]: value }));
  }, []);

  const handleAccept = useCallback(
    async (id: string): Promise<void> => {
      const idErr = validateId(id);
      if (idErr) {
        setError(idErr);
        return;
      }
      if (pendingIds[id]) {
        setError({ code: ERROR_CODES.DUPLICATE_SUBMIT, message: '该任务正在处理中，请勿重复提交' });
        return;
      }
      markPending(id, true);
      setError(null);
      try {
        const updated = await api.accept(id);
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      } catch (e) {
        setError({ code: ERROR_CODES.API_FAILURE, message: (e as Error).message || '接单失败' });
      } finally {
        markPending(id, false);
      }
    },
    [api, pendingIds, markPending],
  );

  const handleRecord = useCallback(
    async (id: string): Promise<void> => {
      const idErr = validateId(id);
      if (idErr) {
        setError(idErr);
        return;
      }
      const note = noteDraft[id] ?? '';
      const noteErr = validateNote(note);
      if (noteErr) {
        setError(noteErr);
        return;
      }
      if (pendingIds[id]) {
        setError({ code: ERROR_CODES.DUPLICATE_SUBMIT, message: '该任务正在处理中，请勿重复提交' });
        return;
      }
      markPending(id, true);
      setError(null);
      try {
        const updated = await api.recordCommissioning(id, { note: note.trim() });
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
        setNoteDraft((prev) => ({ ...prev, [id]: '' }));
      } catch (e) {
        setError({ code: ERROR_CODES.API_FAILURE, message: (e as Error).message || '记录失败' });
      } finally {
        markPending(id, false);
      }
    },
    [api, noteDraft, pendingIds, markPending],
  );

  const summary = useMemo(() => {
    const total = items.length;
    const done = items.filter((it) => it.status === 'done').length;
    return { total, done, open: total - done };
  }, [items]);

  return (
    <div className="equipment-task-route-page" data-testid="equipment-task-route-page">
      <header className="page-header">
        <h1>设备维护与现场数据</h1>
        <p className="page-subtitle">设备任务路线 · 调试与维护任务统一编排</p>
      </header>

      <section className="summary-bar" data-testid="summary-bar">
        <span>任务总数：{summary.total}</span>
        <span>未完成：{summary.open}</span>
        <span>已完成：{summary.done}</span>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <table className="task-table">
        <thead>
          <tr>
            <th>设备编码</th>
            <th>设备名称</th>
            <th>任务类型</th>
            <th>路线</th>
            <th>负责人</th>
            <th>状态</th>
            <th>计划时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={8} className="empty-row">
                暂无任务
              </td>
            </tr>
          ) : null}
          {items.map((it) => (
            <tr key={it.id} data-testid={`task-row-${it.id}`}>
              <td>{it.equipmentCode}</td>
              <td>{it.equipmentName}</td>
              <td>{TASK_TYPE_LABEL[it.taskType]}</td>
              <td>{it.routeName}</td>
              <td>{it.assignee}</td>
              <td>{STATUS_LABEL[it.status]}</td>
              <td>{it.plannedAt}</td>
              <td className="actions">
                <button
                  type="button"
                  disabled={pendingIds[it.id] === true || it.status !== 'pending'}
                  onClick={() => void handleAccept(it.id)}
                >
                  接单
                </button>
                <input
                  type="text"
                  placeholder="调试记录"
                  value={noteDraft[it.id] ?? ''}
                  onChange={(e) => setNoteDraft((prev) => ({ ...prev, [it.id]: e.target.value }))}
                />
                <button
                  type="button"
                  disabled={pendingIds[it.id] === true}
                  onClick={() => void handleRecord(it.id)}
                >
                  记录调试
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default EquipmentTaskRoutePage;

// ── 真服务接线（M4-映射台账：equipment/task-routes 三条路由）─────────────────
// 服务端 item = { id, ...doc }（equipmentTask kind，由设备域写入）。字段做机械归一，
// 缺失一律空串（不编造），与 maintenanceJourney 同一套命名对照。
export interface HttpEquipmentTaskRouteApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpEquipmentTaskRouteApi(
  options: HttpEquipmentTaskRouteApiOptions,
): EquipmentTaskRouteApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function call(path: string, init?: RequestInit): Promise<unknown> {
    let res: Response;
    try { res = await fetchImpl(`${baseUrl}${path}`, init); }
    catch (err) { throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`); }
    let body: unknown;
    try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
    const o = (body ?? {}) as Record<string, unknown>;
    if (typeof o.code === 'number') {
      if (o.code !== 0) throw new Error(String(o.message ?? `业务错误码 ${o.code}`));
      return o.data;
    }
    if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));
    return body;
  }

  const toItem = (r: Record<string, unknown>): EquipmentTaskRouteItem => ({
    id: String(r.id ?? ''),
    equipmentCode: String(r.sbbh ?? r.equipmentCode ?? ''),
    equipmentName: String(r.sbmc ?? r.equipmentName ?? ''),
    taskType: (String(r.taskType ?? 'commissioning') as EquipmentTaskRouteItem['taskType']),
    routeName: String(r.routeName ?? ''),
    assignee: String(r.assignedTo ?? r.assignee ?? ''),
    status: String(r.status ?? 'pending') as EquipmentTaskRouteItem['status'],
    plannedAt: String(r.plannedAt ?? ''),
    updatedAt: String(r.updatedAt ?? ''),
  });

  return {
    async list(): Promise<EquipmentTaskRouteItem[]> {
      const data = await call('/api/tnet/equipment/task-routes') as Record<string, unknown>;
      const raw = Array.isArray(data.items) ? data.items as Array<Record<string, unknown>> : [];
      return raw.map(toItem);
    },
    async accept(rawId: string): Promise<EquipmentTaskRouteItem> {
      const id = String(rawId ?? '').trim();
      if (!id) throw new Error('任务 id 不能为空');
      const data = await call(`/api/tnet/equipment/task-routes/${encodeURIComponent(id)}/accept`, {
        method: 'POST', headers: { 'content-type': 'application/json', Accept: 'application/json' }, body: '{}',
      }) as Record<string, unknown>;
      return toItem(data);
    },
    async recordCommissioning(rawId: string, payload: { note: string }): Promise<EquipmentTaskRouteItem> {
      const id = String(rawId ?? '').trim();
      if (!id) throw new Error('任务 id 不能为空');
      const data = await call(`/api/tnet/equipment/task-routes/${encodeURIComponent(id)}/commissioning`, {
        method: 'POST', headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ note: payload?.note ?? '' }),
      }) as Record<string, unknown>;
      return toItem(data);
    },
  };
}
