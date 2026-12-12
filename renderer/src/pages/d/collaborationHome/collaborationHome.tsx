import React, { useEffect, useMemo, useRef, useState } from 'react';
import './collaboration.css';

/**
 * CollaborationWorkspace —— 跨岗协同页（视觉稿 domains/collaboration/CollaborationWorkspace.jsx 原样移植）。
 *
 * 差异声明（诚实记录）：
 *  - useWorkspaceState/useWorkspaceNavigationState（跨页会话记忆）暂用 useState 替代（刷新重置）；
 *  - 顶部「工作对话」按钮 dispatch 的 mes-chat-open 事件在业务页无协同对话组件接收——保留按钮（视觉稿形态）；
 *  - 交接事项已改为真实来源：老库无协作任务表 → 列表空态 + 说明；数字改用真实 backlog（在用模具/未结采购行/待处理单据）；
 *  - quotationReviewSample.number 直接内联为视觉稿同值（BJ-2026-052）。
 */

/**
 * 事项来源：老库没有协作任务表（page/collaboration 返回 total=0 / byStatus 全 0，
 * note 明确「老库无协作任务表」），所以「交接事项」列表显示空态；
 * 真正有数的是 backlog —— 未完成的模具/采购行/单据，来自真实表计数，作为「有多少事在等」的参照。
 */
const API = '/api/tnet/page/collaboration';

interface Handoff {
  id: string; title: string; from: string; to: string; category: string;
  document: string; content: string; next: string; href: string; action: string;
}

export default function CollaborationWorkspace(): React.ReactElement {
  const detailRef = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState('全部事项');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const [perspective, setPerspective] = useState<'send' | 'receive'>('receive');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [handoffs, setHandoffs] = useState<Handoff[]>([]);
  const [board, setBoard] = useState<any>({total: 0, byStatus: {}, backlog: {}, note: ''});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    fetch(API).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => { if (alive) setBoard({total: d.total ?? 0, byStatus: d.byStatus || {}, backlog: d.backlog || {}, note: d.note || ''}); })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const visible = useMemo(() => handoffs.filter((item: Handoff) =>
    (filter === '全部事项' || item.category === filter)
    && [item.id, item.title, item.document, item.from, item.to].some((text) => text.toLowerCase().includes(query.trim().toLowerCase()))), [filter, query]);
  const active = visible.find((item) => item.id === selected) || visible[0];

  return (
    <main className="collab-page">
      <header className="collab-heading">
        <div>
          <p>协同工作 / 交接事项</p>
          <h1>跨岗协同</h1>
          <span>{loading ? '正在读取协同待办…' : err ? `读取失败：${err}` : `老库没有协作任务表（交接事项 ${board.total} 条）；下方数字是真实未完成单据：在用模具 ${board.backlog.moldsInUse ?? '—'} 副、未结采购行 ${board.backlog.openPurchaseLines ?? '—'} 条、待处理单据 ${board.backlog.pendingDocs ?? '—'} 张。`}</span>
        </div>
        <div className="collab-header-links">
          <a href="#/page/task-search" className="collab-back">查找任务</a>
          <button type="button" className="collab-back" onClick={() => window.dispatchEvent(new Event('mes-chat-open'))}>工作对话</button>
          <a href="#/page/messages" className="collab-back">任务消息</a>
          <a href="#/" className="collab-back">返回我的工作</a>
        </div>
      </header>
      <section className="collab-summary" aria-label="交接事项概览">
        <div><span>全部交接</span><strong>{loading ? '…' : board.total}</strong><small>老库无协作任务表</small></div>
        <div><span>在用模具</span><strong>{loading ? '…' : (board.backlog.moldsInUse ?? '—')}</strong><small>未退模，真实计数</small></div>
        <div><span>未结采购行</span><strong>{loading ? '…' : (board.backlog.openPurchaseLines ?? '—')}</strong><small>未收货/未关闭</small></div>
      </section>
      <section className="collab-route-examples">
        <div>
          <h2>按交接事项跟进</h2>
          <p>按订单变更、采购延期等场景，查看当前责任岗位与下一步。</p>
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
              <p>选择一项，查看交接说明</p>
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
                <p>{loading ? '正在读取…' : `老库没有协作任务表，交接事项为空（待处理单据 ${board.backlog.pendingDocs ?? 0} 张，可在各自工作区查看）。`}</p>
                <button type="button" className="collab-back" onClick={() => { setFilter('全部事项'); setQuery(''); }}>查看全部交接事项</button>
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
              <small className="collab-return-note">进入工作区后，请重新选择对应单据。</small>
              <a className="collab-primary" href={active.href}>{active.action} <span aria-hidden="true">→</span></a>
            </>
          ) : <p>选择左侧事项后查看详情。</p>}
        </aside>
      </div>
    </main>
  );
}
