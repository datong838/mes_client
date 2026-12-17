import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

export interface MaintenanceAssignment {
  id: string;
  assetId: string;
  assetName: string;
  assignee: string;
  status: 'pending' | 'accepted' | 'in_progress' | 'done';
  scheduledAt: string;
  note?: string;
}

export interface MaintenanceJourneyApi {
  listAssignments(): Promise<MaintenanceAssignment[]>;
  acceptAssignment(id: string): Promise<MaintenanceAssignment>;
}

export interface MaintenanceJourneyProps {
  api: MaintenanceJourneyApi;
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; items: MaintenanceAssignment[] };

const STATUS_LABEL: Record<MaintenanceAssignment['status'], string> = {
  pending: '待接单',
  accepted: '已接单',
  in_progress: '进行中',
  done: '已完成',
};

const STATUS_ORDER: MaintenanceAssignment['status'][] = [
  'pending',
  'accepted',
  'in_progress',
  'done',
];

function formatTime(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return value;
  }
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 路由注入的 api 缺少 listAssignments 时的回退实现（模块级常量，引用稳定，避免 useEffect 死循环） */
const FALLBACK_API: MaintenanceJourneyApi = createHttpMaintenanceJourneyApi({ baseUrl: '' });

export function MaintenanceJourney({ api: apiProp }: MaintenanceJourneyProps): React.ReactElement {
  // 路由 generatedClient 会把通用 liveClient 塞进 api（没有 listAssignments），此时回退到内置 http 实现。
  // 必须用模块级常量：每次 render 新建对象会让 load 依赖变化 → useEffect 死循环 → 页面永远停在「加载中」。
  const api =
    typeof (apiProp as { listAssignments?: unknown } | undefined)?.listAssignments === 'function'
      ? apiProp
      : FALLBACK_API;
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    try {
      const items = await api.listAssignments();
      setState({ kind: 'ready', items });
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载维保任务失败';
      setState({ kind: 'error', message });
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const accept = useCallback(
    async (id: string): Promise<void> => {
      if (busyId !== null) {
        return;
      }
      setBusyId(id);
      setActionError(null);
      try {
        const updated = await api.acceptAssignment(id);
        setState((prev) => {
          if (prev.kind !== 'ready') {
            return prev;
          }
          return {
            kind: 'ready',
            items: prev.items.map((it) => (it.id === updated.id ? updated : it)),
          };
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : '接单失败';
        setActionError(message);
      } finally {
        setBusyId(null);
      }
    },
    [api, busyId],
  );

  const grouped = useMemo(() => {
    if (state.kind !== 'ready') {
      return [] as Array<{ status: MaintenanceAssignment['status']; items: MaintenanceAssignment[] }>;
    }
    return STATUS_ORDER.map((status) => ({
      status,
      items: state.items.filter((it) => it.status === status),
    })).filter((g) => g.items.length > 0);
  }, [state]);

  return (
    <div className="maintenance-journey" data-testid="maintenance-journey">
      <ProtoPage
        eyebrow="EQ-05 / 保养任务旅程"
        title="维保任务旅程"
        hint={<>把故障和观察说清楚：维修后双类验收、有限恢复。本步效力不代其它状态——登记了保养计划不代表这台机现在可用。</>}
        tabs={[
          { label: '设备台账与部门分布', path: '/equipment/ledger' },
          { label: '设备任务路线', path: '/equipment/task-route' },
          { label: '设备保养旅程（本步骤）', path: '/equipment/maintenance-journey', current: true },
        ]}
        stepLabel={{ title: '设备链', note: '身份定义 → 容量池 → 资格 → 维护 → 现场数据' }}
        steps={[
          { title: '身份与定义', owner: '设备', state: 'done' },
          { title: '容量与日历', owner: '设备 / 计划', state: 'done' },
          { title: '投用与资格', owner: '设备 / 质量', state: 'done' },
          { title: '维护与维修', owner: '设备', state: 'current' },
          { title: '现场数据', owner: '车间' },
        ]}
      >
        <div className="toolbar">
          <button type="button" onClick={() => void load()} disabled={state.kind === 'loading'}>
            刷新
          </button>
        </div>

      {state.kind === 'loading' && (
        <p data-testid="mj-loading" role="status">
          正在加载维保任务…
        </p>
      )}

      {state.kind === 'error' && (
        <p data-testid="mj-error" role="alert">
          加载失败：{state.message}
        </p>
      )}

      {actionError !== null && (
        <p data-testid="mj-action-error" role="alert">
          操作失败：{actionError}
        </p>
      )}

      {state.kind === 'ready' && state.items.length === 0 && (
        <ProtoSection
          title="维保任务"
          meta="口径说明"
          bleed={false}
          lead="当前没有待处理的维保任务。空不等于没有风险：设备台账里长期没有维保记录，往往说明维保没在系统里记，而不是设备不用修。"
        >
          <p data-testid="mj-empty">暂无维保任务</p>
        </ProtoSection>
      )}

      {state.kind === 'ready' &&
        grouped.map((group) => (
          <ProtoSection
            key={group.status}
            title={`${STATUS_LABEL[group.status]}（${group.items.length}）`}
            bleed={false}
            meta="维保任务"
            lead={
              group.status === 'pending'
                ? '待处理是已经到期或即将到期、还没人接的维保。这类拖不得：设备带病运行，出来的产品可能就是废品。'
                : group.status === 'in_progress'
                  ? '处理中是已派人、正在做的。做完要有人验收，不能自己说自己修好了。'
                  : '已完成要有验收结论与更换件记录。只标「已完成」而没有实际处置记录的，下次故障还得从头查。'
            }
          >
            <div data-testid={`mj-group-${group.status}`}>
            <ul>
              {group.items.map((item) => (
                <li key={item.id} data-testid={`mj-item-${item.id}`}>
                  <div className="mj-item__title">
                    {item.assetName} <span className="mj-item__asset">({item.assetId})</span>
                  </div>
                  <div className="mj-item__meta">
                    负责人：{item.assignee} · 计划时间：{formatTime(item.scheduledAt)}
                  </div>
                  {item.note !== undefined && item.note !== '' && (
                    <div className="mj-item__note">{item.note}</div>
                  )}
                  {item.status === 'pending' && (
                    <button
                      type="button"
                      data-testid={`mj-accept-${item.id}`}
                      disabled={busyId !== null}
                      onClick={() => void accept(item.id)}
                    >
                      {busyId === item.id ? '接单中…' : '接单'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            </div>
          </ProtoSection>
        ))}
      </ProtoPage>
    </div>
  );
}

export default MaintenanceJourney;

// ── 真服务接线（M4-映射台账：GET equipment/maintenance-journeys + POST …/accept）──
// 服务端 item 是 {id, ...doc}（doc 由接单接口写入）；字段名与页面不同、语义相同，做机械归一：
//   assetId ← sbbh（设备编号）、assetName ← sbmc、assignee ← assignedTo
//   scheduledAt ← 无来源（null），note ← note
// 空态说明：items 来自业务 kind equipmentMaintenanceTask，测试库暂无业务数据 → 初始为空是诚实结果。
export interface HttpMaintenanceJourneyApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpMaintenanceJourneyApi(
  options: HttpMaintenanceJourneyApiOptions,
): MaintenanceJourneyApi {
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

  const toAssignment = (r: Record<string, unknown>): MaintenanceAssignment => ({
    id: String(r.id ?? ''),
    assetId: String(r.sbbh ?? ''),
    assetName: String(r.sbmc ?? ''),
    assignee: String(r.assignedTo ?? r.assignee ?? ''),
    status: String(r.status ?? 'pending') as MaintenanceAssignment['status'],
    // 服务端没有排程时间字段；不拿创建时间冒充计划时间
    scheduledAt: r.scheduledAt == null ? '' : String(r.scheduledAt),
    note: r.note == null ? undefined : String(r.note),
  });

  return {
    async listAssignments(): Promise<MaintenanceAssignment[]> {
      const data = await call('/api/tnet/equipment/maintenance-journeys') as Record<string, unknown>;
      const raw = Array.isArray(data.items) ? data.items as Array<Record<string, unknown>> : [];
      return raw.map(toAssignment);
    },
    async acceptAssignment(rawId: string): Promise<MaintenanceAssignment> {
      const id = String(rawId ?? '').trim();
      if (!id) throw new Error('assignmentId 不能为空');
      const data = await call(`/api/tnet/equipment/maintenance-assignments/${encodeURIComponent(id)}/accept`, {
        method: 'POST', headers: { 'content-type': 'application/json', Accept: 'application/json' }, body: '{}',
      }) as Record<string, unknown>;
      return toAssignment(data);
    },
  };
}
