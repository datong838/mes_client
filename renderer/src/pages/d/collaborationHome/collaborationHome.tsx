import React, { useEffect, useMemo, useRef, useState } from 'react';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import CollaborationRealityReview from './CollaborationRealityReview';
import './collaboration.css';

// N66 · PLN-03 跨岗协同：四节点定位条（交接事项 → 承接认领 → 跨岗办理 → 关闭闭环）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const COLLAB_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '交接事项', hint: '本页：协作任务 0 条；交接事实按五类业务真单取数', state: 'current' },
  { no: 2, label: '承接认领', hint: '岗位池任务先由承接岗位认领/承接', state: 'todo' },
  { no: 3, label: '跨岗办理', hint: '按来源单据办理；消息/会话只提醒不写任务状态', state: 'todo' },
  { no: 4, label: '关闭闭环', hint: '办完回任务本体 PATCH 关闭（done 不可改）', state: 'todo' },
];
export const COLLAB_STEPPER_GOAL = '交接事项 → 承接认领 → 跨岗办理 → 关闭闭环';
export const COLLAB_STEPPER_HINT = '本页真口径：协作任务（collaborationTask）0 条；交接事实按各业务域最近真单取数（生产单 39,037 / 规格 10,473 / 收货单 4,610 / 采购单 4,070 / 报价 0），在用模具 6,212 副、未结采购行 688 条、待处理单据 18 张，本页只做只读核对。';

/**
 * CollaborationWorkspace —— 跨岗协同页（视觉稿 domains/collaboration/CollaborationWorkspace.jsx 移植）。
 *
 * 真实口径（B02/B03，2026-12-17）：
 *  - 顶部聚合 `GET page/collaboration` → 任务总数/状态分布（records_data kind=collaborationTask）与真实 backlog；
 *  - 左侧交接事项列表改读派生视图 `GET page/collaboration/views?view=in-flight`（全部交接中：
 *    status IN (pending,in_progress) 且挂跨域来源 sourceKind、fromRole≠toRole）——待办/交接是任务本体的
 *    只读投影，不建新表；列表按视图分页取前 50 条并显示总数；
 *  - 每条事项的来源去向（sourceHref/sourceTitle/segment）由服务端按四段口径给出，前端不重写映射；
 *  - "记录待核说明"仍只保留本机工作会话，不发送交接、不改事项状态（任务状态唯一写入口=PATCH 任务）。
 *  - 顶部「工作对话」按钮 dispatch 的 mes-chat-open 事件目前无业务页接收（会话→任务的挂载在
 *    task-discussion 视图侧，collaboration-conversation-workspace 尚未接回任务）；保留按钮但如实记录。
 */

const API = '/api/tnet/page/collaboration';
const VIEWS_API = '/api/tnet/page/collaboration/views';

interface Handoff {
  id: string; title: string; from: string; to: string; category: string;
  document: string; content: string; next: string; href: string; action: string;
}

interface InFlightTask {
  id: string; title: string; fromRole: string; toRole: string; status: string; note: string;
  sourceKind: string | null; sourceId: string | null; sourceTitle: string | null; sourceHref: string | null;
  dueAt: string | null; claimedBy: string | null;
}

interface InFlightView {
  total: number; items: InFlightTask[];
  byStatus: { pending: number; in_progress: number };
  byToRole: Array<{ role: string; count: number }>;
  note: string;
}

const EMPTY_VIEW: InFlightView = {
  total: 0, items: [], byStatus: { pending: 0, in_progress: 0 }, byToRole: [], note: '',
};

function toHandoff(t: InFlightTask): Handoff {
  const category = t.status === 'in_progress' ? '处理中' : t.status === 'blocked' ? '受阻' : '待核对';
  const srcLabel = t.sourceTitle || t.sourceKind || '来源未取得';
  return {
    id: t.id,
    title: t.title || '协同任务',
    from: t.fromRole || '—',
    to: t.toRole || '—',
    category,
    document: `${srcLabel}${t.sourceId ? ` · ${t.sourceId}` : ''}`,
    content: t.note || '任务本体记录（交接=任务事件，当前在途未完成）。',
    next: t.claimedBy
      ? '已认领：按来源单据办理后，回任务本体 PATCH 关闭（消息/会话不写任务状态）。'
      : '岗位池任务：先由承接岗位认领/承接，再按来源单据办理；办完回任务本体关闭。',
    href: t.sourceHref || '#/page/collaboration',
    action: t.sourceHref ? '去来源单据' : '查看协同任务',
  };
}

export default function CollaborationWorkspace(): React.ReactElement {
  const detailRef = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState('全部事项');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const [perspective, setPerspective] = useState<'send' | 'receive'>('receive');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [handoffs, setHandoffs] = useState<Handoff[]>([]);
  const [view, setView] = useState<InFlightView>(EMPTY_VIEW);
  const [board, setBoard] = useState<any>({ total: 0, byStatus: {}, backlog: {}, note: '' });
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    Promise.all([
      fetch(API).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }),
      fetch(`${VIEWS_API}?view=in-flight&limit=50`).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }),
    ]).then(([d, v]: any[]) => {
      if (!alive) return;
      setBoard({ total: d.total ?? 0, byStatus: d.byStatus || {}, backlog: d.backlog || {}, note: d.note || '' });
      const iv: InFlightView = {
        total: v.total ?? 0,
        items: Array.isArray(v.items) ? v.items : [],
        byStatus: v.byStatus || { pending: 0, in_progress: 0 },
        byToRole: Array.isArray(v.byToRole) ? v.byToRole : [],
        note: v.note || '',
      };
      setView(iv);
      setHandoffs(iv.items.map(toHandoff));
    }).catch((e) => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const visible = useMemo(() => handoffs.filter((item: Handoff) =>
    (filter === '全部事项' || item.category === filter)
    && [item.id, item.title, item.document, item.from, item.to].some((text) => text.toLowerCase().includes(query.trim().toLowerCase()))), [handoffs, filter, query]);
  const active = visible.find((item) => item.id === selected) || visible[0];

  return (
    <>
      <NodeStepper steps={COLLAB_NODE_STEPS} goal={COLLAB_STEPPER_GOAL} currentHint={COLLAB_STEPPER_HINT} />
      <CollaborationRealityReview />
      <main className="collab-page">
      <header className="collab-heading">
        <div>
          <p>协同工作 / 交接事项</p>
          <h1>跨岗协同</h1>
          <span>{loading ? '正在读取协同待办…' : err ? `读取失败：${err}` : `交接中 ${view.total} 条（待核对 ${view.byStatus.pending ?? 0} / 处理中 ${view.byStatus.in_progress ?? 0}），来自任务本体派生视图「全部交接中」；协同任务共 ${board.total} 条（待办 ${board.byStatus.pending ?? 0} / 进行中 ${board.byStatus.in_progress ?? 0}）。下方数字是真实未完成单据：在用模具 ${board.backlog.moldsInUse ?? '—'} 副、未结采购行 ${board.backlog.openPurchaseLines ?? '—'} 条、待处理单据 ${board.backlog.pendingDocs ?? '—'} 张。`}</span>
        </div>
        <div className="collab-header-links">
          <a href="#/page/task-search" className="collab-back">查找任务</a>
          <button type="button" className="collab-back" onClick={() => window.dispatchEvent(new Event('mes-chat-open'))}>工作对话</button>
          <a href="#/page/messages" className="collab-back">任务消息</a>
          <a href="#/" className="collab-back">返回我的工作</a>
        </div>
      </header>
      <section className="collab-summary" aria-label="交接事项概览">
        <div><span>交接中</span><strong>{loading ? '…' : view.total}</strong><small>协同任务共 {board.total} 条</small></div>
        <div><span>在用模具</span><strong>{loading ? '…' : (board.backlog.moldsInUse ?? '—')}</strong><small>未退模，真实计数</small></div>
        <div><span>未结采购行</span><strong>{loading ? '…' : (board.backlog.openPurchaseLines ?? '—')}</strong><small>未收货/未关闭</small></div>
      </section>
      <section className="collab-route-examples">
        <div>
          <h2>按交接事项跟进</h2>
          <p>交接=任务事件（可多次），终态 done 不可改；当前列表是任务本体的在途视图，不是新表。</p>
        </div>
        <div>
          <a href="#/page/order-change-scope">订单变更 →</a>
          <a href="#/purchase/delay-handoff">采购延期 →</a>
          <a href="#/page/complaint-journey">质量异常 →</a>
          <a href="#/page/maintenance-journey">设备故障 →</a>
        </div>
      </section>
      <div className="collab-columns">
        <section className="collab-list">
          <header>
            <div>
              <h2>交接事项</h2>
              <p>交接中 {view.total} 条{view.total > handoffs.length ? `（当前显示前 ${handoffs.length} 条）` : ''} · 选择一项，查看交接说明</p>
            </div>
            <label>查找事项<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索事项编号、生产单或岗位" /></label>
          </header>
          <nav className="collab-filters" aria-label="筛选交接事项">
            {['全部事项', '待核对', '处理中'].map((name) => (
              <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>{name}</button>
            ))}
          </nav>
          <div className="collab-items">
            {visible.map((item: Handoff) => (
              <button type="button" className="collab-item" aria-pressed={active?.id === item.id}
                onClick={() => { setSelected(item.id); if (window.matchMedia('(max-width: 800px)').matches) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }}
                key={item.id}>
                <span className="collab-item-top"><strong>{item.title}</strong><em>{item.category}</em></span>
                <span>{item.document}</span>
                <small>{item.from} → {item.to}{notes[item.id]?.trim() ? ' · 已填写待核说明' : ''}</small>
              </button>
            ))}
            {!visible.length && (
              <div className="collab-empty">
                <p>{loading ? '正在读取…' : err ? `读取失败：${err}` : handoffs.length
                  ? '当前筛选/搜索下没有交接中任务，请更换筛选或搜索内容。'
                  : `当前没有交接中任务（协同任务共 ${board.total} 条，待办 ${board.byStatus.pending ?? 0} 条）；待处理单据 ${board.backlog.pendingDocs ?? 0} 张，可在各自工作区查看。`}</p>
                {handoffs.length ? (
                  <button type="button" className="collab-back" onClick={() => { setFilter('全部事项'); setQuery(''); }}>查看全部交接事项</button>
                ) : (
                  <div className="collab-empty-links">
                    <a className="collab-back" href="#/page/messages">去任务消息看来源计数</a>
                    <a className="collab-back" href="#/page/dispatch-read">派工单</a>
                    <a className="collab-back" href="#/page/warehouse-task-route">仓储待办</a>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
        <aside ref={detailRef} className="collab-detail" aria-live="polite">
          {active ? (
            <>
              <p className="collab-kicker">交接详情 · {active.id}</p>
              <h2>{active.title}</h2>
              <span className="collab-badge">{active.category}</span>
              <dl>
                <div><dt>关联单据</dt><dd>{active.document}</dd></div>
                <div><dt>交出岗位</dt><dd>{active.from}</dd></div>
                <div><dt>接收岗位</dt><dd>{active.to}</dd></div>
              </dl>
              <section><h3>交接内容</h3><p>{active.content}</p></section>
              <section><h3>下一步 · {active.to}</h3><p>{active.next}</p></section>
              <section aria-label="当前办理与去向">
                <h3>现在等谁办、办完去哪</h3>
                <div className="collab-filters" role="group" aria-label="选择查看角度">
                  <button type="button" aria-pressed={perspective === 'send'} onClick={() => setPerspective('send')}>交出方说明</button>
                  <button type="button" aria-pressed={perspective === 'receive'} onClick={() => setPerspective('receive')}>接收方办理</button>
                </div>
                <p>{perspective === 'send' ? `${active.from} 已交给 ${active.to}：${active.content}` : `现在由 ${active.to} 办理：${active.next}`}</p>
                <small>办完后回到对应工作区继续；切换上方只是换一种查看角度，不改变责任岗位和事项状态。</small>
              </section>
              <details className="collab-local-note">
                <summary>记录待核说明</summary>
                <label>待核说明<textarea rows={3} value={notes[active.id] || ''} onChange={(event) => { const value = (event.target as HTMLTextAreaElement).value; setNotes((previous) => ({ ...previous, [active.id]: value })); }} placeholder="填写需要继续核对的内容" /></label>
                <div role="status"><strong>本次填写</strong><p>{notes[active.id]?.trim() || '尚未填写待核说明。'}</p><small>仅保留当前工作会话，不发送交接或改变事项状态。</small></div>
                <button type="button" onClick={() => setNotes((previous) => ({ ...previous, [active.id]: '' }))}>清空本条说明</button>
              </details>
              <small className="collab-return-note">进入来源工作区后，请重新选择对应单据；消息/会话只提醒，不写任务状态。</small>
              <a className="collab-primary" href={active.href}>{active.action} <span aria-hidden="true">→</span></a>
            </>
          ) : <p>选择左侧事项后查看详情。</p>}
        </aside>
      </div>
      </main>
    </>
  );
}
