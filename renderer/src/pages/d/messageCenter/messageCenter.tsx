import React, { useEffect, useState } from 'react';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import MessageRealityReview from './MessageRealityReview';
import './collaboration.css';

// N67 · PLN-03 任务消息：四节点定位条（待办提醒 → 查来源单据 → 去办理 → 回任务关闭）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const MSG_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '待办提醒', hint: '本页：消息/通知表未建；待办提醒是各域未完成事项的聚合', state: 'current' },
  { no: 2, label: '查来源单据', hint: '按提醒点进对应来源页面核对单据', state: 'todo' },
  { no: 3, label: '去办理', hint: '办理在各业务工作区完成；消息只提醒不代办理', state: 'todo' },
  { no: 4, label: '回任务关闭', hint: '办完回协同任务本体 PATCH 关闭；已读≠已办', state: 'todo' },
];
export const MSG_STEPPER_GOAL = '待办提醒 → 查来源单据 → 去办理 → 回任务关闭';
export const MSG_STEPPER_HINT = '本页真口径：会话 0 条（消息表未建）；待办提醒来自四段真实未完成事项聚合（报工差异 1,621 / 仓储待办 13,092 / 收付款待审 1,601 / 物料需求待批 11），本页只做只读核对。';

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
      <NodeStepper steps={MSG_NODE_STEPS} goal={MSG_STEPPER_GOAL} currentHint={MSG_STEPPER_HINT} />
      <MessageRealityReview />
      <main className="collab-page message-page">
      <header className="collab-heading">
        <div>
          <p>我的工作 / 消息中心</p>
          <h1>任务消息</h1>
          <span>消息只提醒，不代办理、不写任务状态；已读≠已办。任务层来自协同任务本体，兜底层是四段前置 SQL 聚合。</span>
        </div>
        <div className="collab-header-links">
          <a href="#/page/collaboration" className="collab-back">跨岗协同</a>
          <a href="#/" className="collab-back">返回我的工作</a>
        </div>
      </header>
      <section className="collab-summary" aria-label="消息概览">
        <div><span>待办提醒</span><strong>{loading ? '…' : messages.length}</strong><small>任务层分组 + 兜底四段</small></div>
        <div><span>未读提醒</span><strong>{loading ? '…' : messages.length - readCount}</strong><small>已读状态只存本机会话</small></div>
        <div><span>任务视图待办</span><strong>{loading ? '…' : taskTotal.toLocaleString('zh-CN')}</strong><small>兜底 {loading ? '…' : fallbackTotal.toLocaleString('zh-CN')} 条（同源悬单）</small></div>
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
                  <em>{item.type}</em>
                </span>
                <span>{item.document} · {item.source}</span>
                <small>{item.time}{read.includes(item.id) ? ' · 已读' : ' · 未读'}</small>
              </button>
            ))}
            {!visible.length && (
              <div className="collab-empty">
                <p>{err ? `读取失败：${err}` : loading ? '正在读取…' : filter === '未读消息' && !query.trim() ? '未读提醒已看完。' : '没有符合条件的提醒，请更换筛选或搜索内容。'}</p>
                <button type="button" className="collab-back" onClick={() => { setFilter('全部消息'); setQuery(''); }}>查看全部消息</button>
              </div>
            )}
          </div>
        </section>
        <aside className="collab-detail" aria-live="polite">
          {active ? (
            <>
              <p className="collab-kicker">{active.layer === 'task' ? '协同任务提醒' : '待办提醒（兜底聚合）'} · 截至 {active.time}</p>
              <h2>{active.title}</h2>
              <span className="collab-badge">{active.type}</span>
              <dl>
                <div><dt>待办数量</dt><dd>{active.document}</dd></div>
                <div><dt>所属域</dt><dd>{active.source}</dd></div>
              </dl>
              <section>
                <h3>消息内容</h3>
                <p>{active.text}</p>
                <small>消息只作提醒：发送≠送达≠已读≠已办；点已读只记本机会话，不改变任务或单据状态。</small>
              </section>
              <section>
                <h3>查看交接任务</h3>
                <p>{active.layer === 'task'
                  ? `任务层来自协同任务本体（status≠done），共 ${taskTotal.toLocaleString('zh-CN')} 条；按 ${active.document} 进入跨岗协同查看当前在途任务。`
                  : `兜底层四段前置 SQL 共 ${fallbackTotal.toLocaleString('zh-CN')} 条（与任务层同源悬单，不去重相加）；可按 ${active.document} 进入来源页或跨岗协同核对。`}</p>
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
