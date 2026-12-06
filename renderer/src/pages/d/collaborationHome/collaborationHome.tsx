import React, { useMemo, useRef, useState } from 'react';
import './collaboration.css';

/**
 * CollaborationWorkspace —— 跨岗协同页（视觉稿 domains/collaboration/CollaborationWorkspace.jsx 原样移植）。
 *
 * 差异声明（诚实记录）：
 *  - useWorkspaceState/useWorkspaceNavigationState（跨页会话记忆）暂用 useState 替代（刷新重置）；
 *  - 顶部「工作对话」按钮 dispatch 的 mes-chat-open 事件在业务页无协同对话组件接收——保留按钮（视觉稿形态）；
 *  - 交接事项为视觉稿演示数据（5 条 handoffs 原数据），真实交接接口上线后替换数据源；
 *  - quotationReviewSample.number 直接内联为视觉稿同值（BJ-2026-052）。
 */

const handoffs = [
  { id: 'CO-101', title: '核对生产单的现场开工条件', from: '生产计划', to: '现场班组长', category: '待核对', document: '生产单 SC-2026-101', content: '排程已形成，现场还需核对设备、人员和物料是否具备开工条件。', next: '核对现场条件后，在生产工作区继续办理。', href: '#/production/output-summary', action: '查看生产任务' },
  { id: 'CO-102', title: '确认产品规格与工艺资料', from: '客户需求', to: '工程技术', category: '待核对', document: '客户需求 XQ-2026-028', content: '客户需求已整理，请工程岗核对产品规格和适用工艺资料。', next: '查看规格资料，确认后交计划岗使用。', href: '#/page/product-specification', action: '查看产品规格' },
  { id: 'CO-103', title: '查看来料检验结果', from: '仓储收货', to: '质量检验', category: '处理中', document: '收货批次 SH-2026-036', content: '仓储已整理收货资料，质量岗需查看本批检验进度。', next: '在质量工作区查看检验记录及后续处理。', href: '#/page/quality-journey', action: '查看来料质量跟进' },
  { id: 'CO-104', title: '核对客户报价', from: '销售需求', to: '报价负责人', category: '处理中', document: '报价单 BJ-2026-052', content: '报价资料已准备，请查看产品、数量及报价内容。', next: '在报价工作区继续完善报价资料。', href: '#/quotation/ledger', action: '进入报价工作区' },
  { id: 'CO-105', title: '安排订单第二批发货', from: '销售跟单', to: '仓储发货', category: '待核对', document: '销售订单 XS-2026-018', content: '该订单共 20 吨，第一批 12 吨已发；请查看第二批 8 吨的发货安排。', next: '核对第二批数量、交期及由谁确认改期。', href: '#/more/order-journey', action: '查看第二批交付' },
];

interface Handoff {
  id: string; title: string; from: string; to: string; category: string;
  document: string; content: string; next: string; href: string; action: string;
}

export default function CollaborationWorkspace(): React.ReactElement {
  const detailRef = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState('全部事项');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(handoffs[0].id);
  const [perspective, setPerspective] = useState<'send' | 'receive'>('receive');
  const [notes, setNotes] = useState<Record<string, string>>({});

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
          <span>前岗交来的事项在这里集中查看，明确当前要处理的内容和下一步。本页为当前可查资料，非线上真实数据。</span>
        </div>
        <div className="collab-header-links">
          <a href="#/page/task-search" className="collab-back">查找任务</a>
          <button type="button" className="collab-back" onClick={() => window.dispatchEvent(new Event('mes-chat-open'))}>工作对话</button>
          <a href="#/page/messages" className="collab-back">任务消息</a>
          <a href="#/" className="collab-back">返回我的工作</a>
        </div>
      </header>
      <section className="collab-summary" aria-label="交接事项概览">
        <div><span>全部交接</span><strong>{handoffs.length}</strong><small>需关注</small></div>
        <div><span>待核对</span><strong>{handoffs.filter((item) => item.category === '待核对').length}</strong><small>待岗位确认</small></div>
        <div><span>处理中</span><strong>{handoffs.filter((item) => item.category === '处理中').length}</strong><small>跟进中</small></div>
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
                <p>没有找到相关交接事项。请换一个单号、关键词或筛选条件。</p>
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
