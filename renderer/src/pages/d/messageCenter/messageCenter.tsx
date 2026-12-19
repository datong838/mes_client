import React, { useEffect, useState } from 'react';
import { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import MessageRealityReview from './MessageRealityReview';
import './collaboration.css';

// N67 · PLN-03 任务消息：四节点定位条（待办提醒 → 查来源单据 → 去办理 → 回任务关闭）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const MSG_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '待办提醒', hint: '本页：汇总各业务工作区尚未办结的待办提醒', state: 'current' },
  { no: 2, label: '查来源单据', hint: '按提醒点进对应来源页面核对单据', state: 'todo' },
  { no: 3, label: '去办理', hint: '办理在各业务工作区完成；消息只提醒不代办理', state: 'todo' },
  { no: 4, label: '回任务关闭', hint: '办完回协同任务关闭；已读不等于已办', state: 'todo' },
];
export const MSG_STEPPER_GOAL = '待办提醒 → 查来源单据 → 去办理 → 回任务关闭';
export const MSG_STEPPER_HINT = '本页汇总各业务工作区的待办提醒：报工差异 1,621 项、仓储待办 13,092 张、收付款待审 1,601 笔、物料需求待批 11 项，仅供查看。';
// P49（R35 甲档：共性方案 §3 第 39 行 /page/messages 判甲档）：4 节点全无 route、复述页内办理区；
// 改 4 段可点步骤条，任意点不强制顺序。
export const MSG_BOUNDARY = '本页汇总各业务工作区尚未办结的待办提醒；办理在对应工作区完成，消息只提醒、不改任务状态，已读不等于已办。';
export const MSG_STEP_TABS = [
  { no: 1, id: 'reminder', label: '待办提醒', note: '汇总未办结待办' },
  { no: 2, id: 'source', label: '查来源单据', note: '按提醒查对应单据' },
  { no: 3, id: 'handle', label: '去办理', note: '到对应工作区办理' },
  { no: 4, id: 'close', label: '回任务关闭', note: '办完回任务关闭' },
] as const;

/**
 * MessageWorkspace —— 任务消息页（N67）。
 *
 * 数据来源（B03，2026-12-17）：
 *  1) GET /api/tnet/page/collaboration/views?view=reminder-summary —— 待办提醒汇总派生视图：
 *     任务层 = 协同任务本体（status≠done，按承接岗位分组）；兜底层 = messageCenter 四段 SQL（唯一真源）。
 *  2) GET /api/tnet/page/messageCenter —— 兜底四段聚合（报工差异 / 仓储待办 / 收付款待审核 / 物料需求待批），
 *     与派生视图兜底层同源（pending-sources.ts），页面不重写四段口径。
 *
 * 四词边界（Q3）：消息 = 任务的通知影子，只提醒、不承载状态 —— 发送≠送达≠已读≠已办；
 * 已读状态只存本机工作会话，不发回服务端，也不写任务状态（任务状态唯一写入口=PATCH 任务）。
 */

const MC_API = '/api/tnet/page/messageCenter';
const SUMMARY_API = '/api/tnet/page/collaboration/views?view=reminder-summary';

interface MessageItem {
  id: string;
  type: string;
  title: string;
  source: string;
  time: string;
  document: string;
  text: string;
  href: string;
  action: string;
  count: number;
  unit: string;
  layer: 'task' | 'fallback';
}

interface ReminderSummary {
  asOf: string;
  items: Array<{
    source: 'task' | 'fallback'; id: string; domain: string; title: string;
    count: number; unit: string; href: string; detail: string;
  }>;
  totals: { tasks: number; fallback: number; sum: number };
  taskLayer: { total: number; byStatus: { pending: number; in_progress: number; blocked: number } };
}

export default function MessageWorkspace(): React.ReactElement {
  const [filter, setFilter] = useState('全部消息');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const [read, setRead] = useState<string[]>([]);
  const [stepNo, setStepNo] = useState(1);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [summary, setSummary] = useState<ReminderSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    Promise.all([
      fetch(MC_API).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }),
      fetch(SUMMARY_API).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }),
    ]).then(([mc, sum]: any[]) => {
      if (!alive) return;
      const s: ReminderSummary = {
        asOf: sum.asOf || '',
        items: Array.isArray(sum.items) ? sum.items : [],
        totals: sum.totals || { tasks: 0, fallback: 0, sum: 0 },
        taskLayer: sum.taskLayer || { total: 0, byStatus: { pending: 0, in_progress: 0, blocked: 0 } },
      };
      setSummary(s);
      const asOf = s.asOf ? s.asOf.slice(0, 10) : (mc.asOf || '');
      const taskMsgs: MessageItem[] = s.items.filter((i) => i.source === 'task').map((i) => ({
        id: i.id, type: '协同任务', title: i.title, source: i.domain, time: asOf,
        document: `${i.count} ${i.unit}`, text: i.detail, href: i.href,
        action: '进入办理', count: i.count, unit: i.unit, layer: 'task' as const,
      }));
      const fallbackMsgs: MessageItem[] = (mc.items || []).map((i: any) => ({
        id: i.id,
        type: i.tone === 'warn' ? '待处理' : i.tone === 'wait' ? '待处理' : '工作提醒',
        title: i.title, source: i.domain, time: mc.asOf || '', document: `${i.count} ${i.unit}`,
        text: i.detail, href: i.href, action: '进入办理', count: i.count, unit: i.unit,
        layer: 'fallback' as const,
      }));
      setMessages([...taskMsgs, ...fallbackMsgs]);
    }).catch((e: any) => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const visible = messages.filter((item) =>
    (filter === '全部消息'
      || (filter === '未读消息' ? !read.includes(item.id) : item.type === filter))
    && [item.title, item.document, item.source].some((text) => text.includes(query.trim())));
  const active = visible.find((item) => item.id === selected) || visible[0];
  const readCount = messages.filter((m) => read.includes(m.id)).length;
  const taskTotal = summary?.totals.tasks ?? 0;
  const fallbackTotal = summary?.totals.fallback ?? messages.filter((m) => m.layer === 'fallback').reduce((x, m) => x + (m.count || 0), 0);

  function open(item: MessageItem): void {
    setSelected(item.id);
    setRead((previous) => previous.includes(item.id) ? previous : [...previous, item.id]);
  }

  return (
    <>
      <p className="collab-boundary" data-testid="msg-boundary">{MSG_BOUNDARY}</p>
      <div className="compact-tabs msg-step-tabs" role="tablist" aria-label="本页办理步骤">
        {MSG_STEP_TABS.map((t) => (
          <button key={t.no} type="button" role="tab" aria-selected={stepNo === t.no} onClick={() => setStepNo(t.no)}>
            <strong>{t.no}. {t.label}</strong>
            <small>{t.note}</small>
          </button>
        ))}
      </div>
      <DesignTool title="任务消息页技术核查说明"><p>域编号 PLN-03；原 4 节点子链路（待办提醒 → 查来源单据 → 去办理 → 回任务关闭，全无 route）已改 4 段可点步骤条；协同/消息挂 planning 链第 4 段的挂链语义属域级待拍板，本页未改 businessChainMap。</p></DesignTool>
      <MessageRealityReview />
      <main className="collab-page message-page">
      <header className="collab-heading">
        <div>
          <p>我的工作 / 消息中心</p>
          <h1>任务消息</h1>
          <span>消息只提醒、不代办理，也不会改变任务状态；已读不等于已办。待办来自协同任务和各业务工作区尚未办结的事项。</span>
        </div>
        <div className="collab-header-links">
          <a href="#/page/collaboration" className="collab-back">跨岗协同</a>
          <a href="#/" className="collab-back">返回我的工作</a>
        </div>
      </header>
      <section className="collab-summary" aria-label="消息概览">
        <div><span>待办提醒</span><strong>{loading ? '…' : messages.length}</strong><small>协同任务 + 各工作区待办</small></div>
        <div><span>未读提醒</span><strong>{loading ? '…' : messages.length - readCount}</strong><small>标记已读仅在本页生效</small></div>
        <div><span>未办结协同任务</span><strong>{loading ? '…' : taskTotal.toLocaleString('zh-CN')}</strong><small>各工作区待办 {loading ? '…' : fallbackTotal.toLocaleString('zh-CN')} 条（不重复相加）</small></div>
      </section>
      <div className="collab-columns">
        <section className="collab-list">
          <header>
            <div>
              <h2>消息列表</h2>
              <p>选择消息查看详细内容 · 业务核对</p>
              <button type="button" className="collab-back" disabled={readCount === messages.length} onClick={() => setRead(messages.map((item) => item.id))}>全部标为已读</button>
            </div>
            <label>查找消息<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索协同任务、岗位或单据" /></label>
          </header>
          <nav className="collab-filters" aria-label="筛选消息">
            {['全部消息', '未读消息', '待处理', '工作提醒', '协同任务'].map((name) => (
              <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>{name}</button>
            ))}
          </nav>
          <div className="collab-items">
            {visible.map((item) => (
              <button type="button" className="collab-item" aria-pressed={active?.id === item.id} onClick={() => open(item)} key={item.id}>
                <span className="collab-item-top">
                  <strong>{!read.includes(item.id) && <i className="message-unread" aria-label="未读" />}{item.title}</strong>
                  <span className="collab-item-meta">{item.document} · {item.source} · {item.time}{read.includes(item.id) ? ' · 已读' : ' · 未读'}</span>
                  <em>{item.type}</em>
                </span>
              </button>
            ))}
            {!visible.length && (
              <div className="collab-empty">
                <p>{err ? `获取失败：${err}` : loading ? '正在读取…' : filter === '未读消息' && !query.trim() ? '未读提醒已看完。' : '没有符合条件的提醒，请更换筛选或搜索内容。'}</p>
                <button type="button" className="collab-back" onClick={() => { setFilter('全部消息'); setQuery(''); }}>查看全部消息</button>
              </div>
            )}
          </div>
        </section>
        <aside className="collab-detail" aria-live="polite">
          {active ? (
            <>
              <p className="collab-kicker">{active.layer === 'task' ? '协同任务提醒' : '待办提醒'} · 截至 {active.time}</p>
              <h2>{active.title}</h2>
              <span className="collab-badge">{active.type}</span>
              <dl>
                <div><dt>待办数量</dt><dd>{active.document}</dd></div>
                <div><dt>所属域</dt><dd>{active.source}</dd></div>
              </dl>
              <section>
                <h3>消息内容</h3>
                <p>{active.text}</p>
                <small>消息只作提醒：已读不等于已办；标记已读仅在本页生效，不改变任务或单据状态。</small>
              </section>
              <section>
                <h3>查看交接任务</h3>
                <p>{active.layer === 'task'
                  ? `协同任务当前未办结共 ${taskTotal.toLocaleString('zh-CN')} 条；按 ${active.document} 进入跨岗协同查看当前在途任务。`
                  : `各业务工作区未办结待办共 ${fallbackTotal.toLocaleString('zh-CN')} 条（与协同任务来自同一批业务单据，不重复相加）；可按 ${active.document} 进入来源页或跨岗协同核对。`}</p>
                <a className="collab-back" href="#/page/collaboration">查看交接任务</a>
              </section>
              <small>进入工作区后，请重新选择对应单据。</small>
              <a className="collab-primary" href={active.href}>{active.action}<span aria-hidden="true">→</span></a>
            </>
          ) : <p>选择消息后查看详情。</p>}
        </aside>
      </div>
      </main>
    </>
  );
}
