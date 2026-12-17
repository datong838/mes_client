import { useEffect, useState } from 'react';

// N66 · PLN-03 跨岗协同 —— 真口径只读 hook。
// 接 collaboration-handoff-reality / collaboration/tasks / orderSecondDelivery/list（只读，不写任何业务状态）。
// 协作任务（collaborationTask）0 行；真交接事实来自五类业务真单（生产单/规格/收货单/报价 0/未交订单）。

export interface HandoffRealitySummary {
  productionOrders: number;
  specs: number;
  receipts: number;
  receiptLines: number;
  quotes: number;
  requisitions: number;
  purchaseOrders: number;
}

export interface HandoffRealityTask {
  id: string;
  title: string;
  fromRole: string;
  toRole: string;
  status: string;
  note: string;
}

export interface CollaborationRealityState {
  loading: boolean;
  error: string | null;
  handoffSummary: HandoffRealitySummary | null;
  handoffNote: string | null;
  tasksTotal: number | null;
  tasks: HandoffRealityTask[];
  secondDeliveryTotal: number | null;
}

export function useCollaborationReality(): CollaborationRealityState {
  const [state, setState] = useState<CollaborationRealityState>({
    loading: true,
    error: null,
    handoffSummary: null,
    handoffNote: null,
    tasksTotal: null,
    tasks: [],
    secondDeliveryTotal: null,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) setState((s) => ({ ...s, loading: false, error: '当前环境不支持请求' }));
          return;
        }
        const [handoffRes, tasksRes, secondRes] = await Promise.all([
          fetch('/api/tnet/page/collaboration-handoff-reality'),
          fetch('/api/tnet/page/collaboration/tasks?pageSize=5'),
          fetch('/api/tnet/page/orderSecondDelivery/list?pageSize=1'),
        ]);
        if (!handoffRes.ok) throw new Error(`collaboration-handoff-reality HTTP ${handoffRes.status}`);
        const handoffData = (await handoffRes.json()) as {
          summary?: HandoffRealitySummary;
          note?: string;
        };
        const tasksData = tasksRes.ok
          ? ((await tasksRes.json()) as {
              items?: Array<Record<string, unknown>>;
              total?: number;
            })
          : null;
        const secondData = secondRes.ok ? ((await secondRes.json()) as { total?: number }) : null;
        if (!alive) return;
        const items = Array.isArray(tasksData?.items) ? tasksData!.items! : [];
        setState({
          loading: false,
          error: null,
          handoffSummary: handoffData.summary ?? null,
          handoffNote: handoffData.note ?? null,
          tasksTotal: typeof tasksData?.total === 'number' ? tasksData.total : items.length,
          tasks: items.map((t) => ({
            id: String(t.id ?? ''),
            title: String(t.title ?? ''),
            fromRole: String(t.fromRole ?? '—'),
            toRole: String(t.toRole ?? '—'),
            status: String(t.status ?? '—'),
            note: String(t.note ?? ''),
          })),
          secondDeliveryTotal: typeof secondData?.total === 'number' ? secondData.total : null,
        });
      } catch (e) {
        if (alive) {
          setState((s) => ({
            ...s,
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
          }));
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
