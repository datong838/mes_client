import React, { useState } from 'react';
import './collaboration.css';

/**
 * MessageWorkspace —— 任务消息页（视觉稿 domains/collaboration/MessageWorkspace.jsx 原样移植）。
 *
 * 与视觉稿的差异声明：useWorkspaceState（跨页会话记忆）在业务页暂用 useState
 * （会话内状态）替代——刷新即重置，其余结构/文案/交互逐字保留视觉稿。
 * 消息为视觉稿演示数据（4 条样例），真实消息中心接口上线后替换数据源。
 */

const messages = [
  { id: 'MSG-201', type: '待处理', title: '生产单需要核对开工条件', source: '生产计划', time: '今天 09:20', document: '生产单 SC-2026-101', text: '排程已安排，请现场班组长核对设备、人员和物料情况。', href: '#/production/output-summary', action: '进入生产工作区' },
  { id: 'MSG-202', type: '待处理', title: '收货批次等待质量检验', source: '仓储收货', time: '今天 08:45', document: '收货批次 SH-2026-016', text: '收货资料已整理，请质量岗位查看本批检验安排。', href: '#/quality/inspection-pending', action: '进入检验工作区' },
  { id: 'MSG-203', type: '工作提醒', title: '客户报价资料需要查看', source: '销售需求', time: '昨天 16:10', document: '报价单 BJ-2026-052', text: '报价资料已准备，请报价负责人核对产品与数量。', href: '#/quotation/ledger', action: '进入报价工作区' },
  { id: 'MSG-204', type: '工作提醒', title: '产品规格资料待查看', source: '工程技术', time: '昨天 14:30', document: '客户需求 XQ-2026-028', text: '产品规格资料已有更新，请相关岗位查看当前版本。', href: '#/page/product-specification', action: '进入产品规格' },
];

export default function MessageWorkspace(): React.ReactElement {
  const [filter, setFilter] = useState('全部消息');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(messages[0].id);
  const [read, setRead] = useState<string[]>([]);

  const visible = messages.filter((item) =>
    (filter === '全部消息' || (filter === '未读消息' ? !read.includes(item.id) : item.type === filter))
    && [item.title, item.document, item.source].some((text) => text.includes(query.trim())));
  const active = visible.find((item) => item.id === selected) || visible[0];

  function open(item: typeof messages[number]): void {
    setSelected(item.id);
    setRead((previous) => previous.includes(item.id) ? previous : [...previous, item.id]);
  }

  return (
    <main className="collab-page message-page">
      <header className="collab-heading">
        <div>
          <p>我的工作 / 消息中心</p>
          <h1>任务消息</h1>
          <span>查看需要关注的工作提醒，进入对应工作区继续处理。</span>
        </div>
        <div className="collab-header-links">
          <a href="#/more/shift-handoff" className="collab-back">跨岗协同</a>
          <a href="#/" className="collab-back">返回我的工作</a>
        </div>
      </header>
      <section className="collab-summary" aria-label="消息概览">
        <div><span>全部消息</span><strong>{messages.length}</strong><small>当前列表中的消息</small></div>
        <div><span>未读消息</span><strong>{messages.length - read.length}</strong><small>仅在业务核对已读状态</small></div>
        <div><span>待处理</span><strong>{messages.filter((item) => item.type === '待处理').length}</strong><small>查看具体单据和办理内容</small></div>
      </section>
      <div className="collab-columns">
        <section className="collab-list">
          <header>
            <div>
              <h2>消息列表</h2>
              <p>选择消息查看详细内容 · 业务核对</p>
              <button type="button" className="collab-back" disabled={read.length === messages.length} onClick={() => setRead(messages.map((item) => item.id))}>全部标为已读</button>
            </div>
            <label>查找消息<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索生产单、批次或报价单" /></label>
          </header>
          <nav className="collab-filters" aria-label="筛选消息">
            {['全部消息', '未读消息', '待处理', '工作提醒'].map((name) => (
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
                <p>{filter === '未读消息' && !query.trim() ? '未读消息已看完。' : '没有符合条件的消息，请更换筛选或搜索内容。'}</p>
                <button type="button" className="collab-back" onClick={() => { setFilter('全部消息'); setQuery(''); }}>查看全部消息</button>
              </div>
            )}
          </div>
        </section>
        <aside className="collab-detail" aria-live="polite">
          {active ? (
            <>
              <p className="collab-kicker">消息详情 · {active.time}</p>
              <h2>{active.title}</h2>
              <span className="collab-badge">{active.type}</span>
              <dl>
                <div><dt>关联单据</dt><dd>{active.document}</dd></div>
                <div><dt>发送岗位</dt><dd>{active.source}</dd></div>
              </dl>
              <section><h3>消息内容</h3><p>{active.text}</p></section>
              <section>
                <h3>查看交接任务</h3>
                <p>可按 {active.document} 在交接任务中选择对应事项；进入后请重新选择。</p>
                <a className="collab-back" href="#/more/shift-handoff">查看交接任务</a>
              </section>
              <small>进入工作区后，请重新选择对应单据。</small>
              <a className="collab-primary" href={active.href}>{active.action}<span aria-hidden="true">→</span></a>
            </>
          ) : <p>选择消息后查看详情。</p>}
        </aside>
      </div>
    </main>
  );
}
