// useEngagementChain.ts —— 客户工程 10 步链路的真端点数据层（P16 §43，2026-12-14）
//
// 数据全部来自 page/customerEngagement/*（后端 customer-engagement.page.ts）：
//   GET  page/customerEngagement/list           22 份文档的链路总览（每单走到哪步）
//   GET  page/customerEngagement/{}/timeline    单份文档的完整事件流
//   POST page/customerEngagement/{}/action      办理一步（软依赖：跳步填责任声明）
//
// 设计要点（用户 2026-12-14 21:13 定）：
//   每节点挂岗位（销售/技术岗）；跳步不冻结——填 responsibilityNote 即可继续，声明原话留痕。
import { useEffect, useRef, useState } from 'react';

export interface ChainActionDef {
  key: string;
  no: number;
  label: string;
  role: string;
  prev: string | null;
}

export interface ChainEvent {
  docId: string;
  action: string;
  actionNo: number;
  actionLabel: string;
  role: string;
  by: string;
  note: string;
  responsibilityNote: string;
  skippedPrev: boolean;
  at: string;
}

export interface ChainOverviewRow {
  docId: string;
  caption: string;
  flow: string;
  reviewState: string;
  /** 产品名 / 客户 / 材质 / 颜色：同来自 wlmz 客户产品资料行（customerEngagement/list 的 items）。 */
  product: string;
  customer: string;
  material: string;
  color: string;
  stepsDone: number;
  lastAction: { key: string; label: string; at: string; by: string } | null;
  nextAction: { key: string; label: string; role: string } | null;
  complete: boolean;
}

export interface TimelineState {
  loading: boolean;
  error: string;
  docId: string | null;
  events: ChainEvent[];
  stepsDone: number;
  nextAction: { key: string; label: string; role: string } | null;
  complete: boolean;
  reload: () => void;
}

/** 10 步定义（与后端 ACTIONS 一致；首次从 list 端点取，取不到用这份兜底）。 */
export const FALLBACK_ACTIONS: ChainActionDef[] = [
  { key: 'freeze', no: 1, label: '冻结送审资料包', role: '技术岗', prev: null },
  { key: 'response', no: 2, label: '登记客户原回复', role: '销售', prev: 'freeze' },
  { key: 'verify', no: 3, label: '核验客户响应', role: '技术岗', prev: 'response' },
  { key: 'evaluate', no: 4, label: '评价一项客户条件', role: '销售', prev: 'verify' },
  { key: 'apply', no: 5, label: '采用已核证决定', role: '销售', prev: 'evaluate' },
  { key: 'caseControl', no: 6, label: '办理案件限制', role: '销售', prev: 'apply' },
  { key: 'activate', no: 7, label: '启用已核证授权', role: '技术岗', prev: 'apply' },
  { key: 'authorityControl', no: 8, label: '办理授权限制', role: '销售', prev: 'activate' },
  { key: 'claim', no: 9, label: '登记客户授权声明', role: '销售', prev: 'activate' },
  { key: 'qualify', no: 10, label: '独立核验客户授权', role: '技术岗', prev: 'claim' },
];

export interface OverviewState {
  loading: boolean;
  error: string;
  actions: ChainActionDef[];
  rows: ChainOverviewRow[];
  /** 服务端分页口径：total=905 全量条数，page 为当前页（1 起），pageSize 为每页条数。 */
  total: number;
  page: number;
  pageSize: number;
}

/** 列表总览：服务端分页（page / pageSize），不一次拉全量 905 条。 */
export function useEngagementOverview(pageNo = 1, pageSize = 50): OverviewState & { reload: () => void } {
  const [s, setS] = useState<OverviewState>({ loading: true, error: '', actions: FALLBACK_ACTIONS, rows: [], total: 0, page: pageNo, pageSize });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setS((prev) => ({ ...prev, loading: true, error: '' }));
    fetch(`/api/tnet/page/customerEngagement/list?page=${pageNo}&pageSize=${pageSize}`, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        if (!alive) return;
        const items: ChainOverviewRow[] = Array.isArray(d?.items) ? d.items : [];
        const actions: ChainActionDef[] = Array.isArray(d?.actions) && d.actions.length ? d.actions : FALLBACK_ACTIONS;
        setS({
          loading: false, error: '', actions, rows: items,
          total: Number(d?.total ?? items.length),
          page: Number(d?.page ?? pageNo),
          pageSize: Number(d?.pageSize ?? pageSize),
        });
      })
      .catch((e) => alive && setS((prev) => ({ ...prev, loading: false, error: String(e?.message ?? e) })));
    return () => { alive = false; };
  }, [pageNo, pageSize, tick]);
  return { ...s, reload: () => setTick((t) => t + 1) };
}

export function useEngagementTimeline(docId: string | null): TimelineState {
  const [events, setEvents] = useState<ChainEvent[]>([]);
  const [meta, setMeta] = useState<{ stepsDone: number; nextAction: TimelineState['nextAction']; complete: boolean }>({ stepsDone: 0, nextAction: null, complete: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const lastDoc = useRef<string | null>(null);
  useEffect(() => {
    if (!docId) { setEvents([]); setMeta({ stepsDone: 0, nextAction: null, complete: false }); return; }
    let alive = true;
    setLoading(true); setError('');
    fetch(`/api/tnet/page/customerEngagement/${encodeURIComponent(docId)}/timeline`, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        if (!alive) return;
        setEvents(Array.isArray(d?.events) ? d.events : []);
        setMeta({ stepsDone: Number(d?.stepsDone ?? 0), nextAction: d?.nextAction ?? null, complete: !!d?.complete });
        lastDoc.current = docId;
      })
      .catch((e) => alive && setError(String(e?.message ?? e)))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [docId, tick]);
  return {
    loading, error, docId, events,
    stepsDone: meta.stepsDone, nextAction: meta.nextAction, complete: meta.complete,
    reload: () => setTick((t) => t + 1),
  };
}

export interface ActRequest {
  docId: string;
  action: string;
  by: string;
  note: string;
  responsibilityNote?: string;
}

export interface ActResult {
  ok: boolean;
  replayed: boolean;
  message: string;
}

/** 办理一步。失败原样返回 message（含 E_NEED_RESPONSIBILITY 提示），不伪造成功。 */
export async function postEngagementAction(req: ActRequest): Promise<ActResult> {
  try {
    const res = await fetch(`/api/tnet/page/customerEngagement/${encodeURIComponent(req.docId)}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        action: req.action, by: req.by, note: req.note,
        ...(req.responsibilityNote ? { responsibilityNote: req.responsibilityNote } : {}),
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, replayed: false, message: String(json?.message ?? `HTTP ${res.status}`) };
    if (json?.replayed) return { ok: true, replayed: true, message: `该步骤此前已由 ${json?.by ?? '—'} 于 ${String(json?.at ?? '').slice(0, 16).replace('T', ' ')} 办理（幂等回放，未重复写入）。` };
    return { ok: true, replayed: false, message: `「${json?.actionLabel ?? req.action}」已办理（工号 ${json?.by ?? '—'}${json?.skippedPrev ? '，跳步已留声明' : ''}）。` };
  } catch (e) {
    return { ok: false, replayed: false, message: '请求失败：' + String((e as Error)?.message ?? e) };
  }
}
