import { useEffect, useState } from 'react';

// N67 · PLN-03 任务消息 —— 真口径只读 hook。
// 接 conversations / page/messageCenter / reminder-summary（只读，不写任何业务状态）。
// 消息/通知表未建立（business_notice 0 / inbox_event 0 / conversation kind 0）；
// 页面展示的是各域真实未完成事项的聚合提醒（4 段 SQL 计数），不是消息流。

export interface MessageCenterItem {
  id: string;
  domain: string;
  title: string;
  count: number;
  unit: string;
  tone: string;
}

export interface MessageRealityState {
  loading: boolean;
  error: string | null;
  conversationsTotal: number | null;
  messageCenterTotal: number | null;
  messageItems: MessageCenterItem[];
  reminderTasks: number | null;
  reminderFallback: number | null;
  reminderSum: number | null;
  messageNote: string | null;
}

export function useMessageReality(): MessageRealityState {
  const [state, setState] = useState<MessageRealityState>({
    loading: true,
    error: null,
    conversationsTotal: null,
    messageCenterTotal: null,
    messageItems: [],
    reminderTasks: null,
    reminderFallback: null,
    reminderSum: null,
    messageNote: null,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) setState((s) => ({ ...s, loading: false, error: '当前环境不支持请求' }));
          return;
        }
        const [convRes, mcRes, sumRes] = await Promise.all([
          fetch('/api/tnet/conversations'),
          fetch('/api/tnet/page/messageCenter'),
          fetch('/api/tnet/page/collaboration/views?view=reminder-summary'),
        ]);
        if (!mcRes.ok) throw new Error(`page/messageCenter HTTP ${mcRes.status}`);
        const convData = convRes.ok ? ((await convRes.json()) as { items?: unknown[] }) : null;
        const mcData = (await mcRes.json()) as {
          items?: Array<Record<string, unknown>>;
          total?: number;
          note?: string;
        };
        const sumData = sumRes.ok
          ? ((await sumRes.json()) as {
              totals?: { tasks?: number; fallback?: number; sum?: number };
            })
          : null;
        if (!alive) return;
        const items = Array.isArray(mcData.items) ? mcData.items : [];
        setState({
          loading: false,
          error: null,
          conversationsTotal: Array.isArray(convData?.items) ? convData!.items!.length : null,
          messageCenterTotal:
            typeof mcData.total === 'number' ? mcData.total : sumData?.totals?.sum ?? null,
          messageItems: items.map((i) => ({
            id: String(i.id ?? ''),
            domain: String(i.domain ?? '—'),
            title: String(i.title ?? ''),
            count: typeof i.count === 'number' ? i.count : 0,
            unit: String(i.unit ?? ''),
            tone: String(i.tone ?? ''),
          })),
          reminderTasks: typeof sumData?.totals?.tasks === 'number' ? sumData.totals.tasks : null,
          reminderFallback:
            typeof sumData?.totals?.fallback === 'number' ? sumData.totals.fallback : null,
          reminderSum: typeof sumData?.totals?.sum === 'number' ? sumData.totals.sum : null,
          messageNote: mcData.note ?? null,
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
