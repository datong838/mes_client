import React, { useEffect, useState } from 'react';
import './collaboration.css';

/**
 * MessageWorkspace —— 任务消息页。
 *
 * 数据来源：GET /api/tnet/page/messageCenter（老库没有消息/通知表，服务端把各域**真实未完成事项**
 * 聚合成待办提醒：报工差异项目 / 仓储单据待办 / 收付款待审核 / 物料需求待批）。
 * 已读状态只存本机工作会话（useState），不写服务端 —— 旧稿 4 条 MSG-201~204 是视觉稿演示数据，已删除。
 */

const API = '/api/tnet/page/messageCenter';

export default function MessageWorkspace(): React.ReactElement {
  const [filter, setFilter] = useState('全部消息');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const [read, setRead] = useState<string[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    fetch(API).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        setMessages((d.items || []).map((i: any) => ({
          id: i.id, type: i.tone === 'warn' ? '待处理' : i.tone === 'wait' ? '待处理' : '工作提醒',
          title: i.title, source: i.domain, time: d.asOf || '', document: `${i.count} ${i.unit}`,
          text: i.detail, href: i.href, action: '进入办理', count: i.count, unit: i.unit,
        })));
      })
      .catch((e: any) => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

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
        <div><span>待办提醒</span><strong>{loading ? '…' : messages.length}</strong><small>各域真实未完成事项</small></div>
        <div><span>未读提醒</span><strong>{loading ? '…' : messages.length - read.length}</strong><small>已读状态只存本机会话</small></div>
        <div><span>合计待办量</span><strong>{loading ? '…' : messages.reduce((x, m) => x + (m.count || 0), 0).toLocaleString('zh-CN')}</strong><small>各域计数相加（口径各异，仅作规模参照）</small></div>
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
                <p>{err ? `读取失败：${err}` : loading ? '正在读取…' : filter === '未读消息' && !query.trim() ? '未读提醒已看完。' : '没有符合条件的提醒，请更换筛选或搜索内容。'}</p>
                <button type="button" className="collab-back" onClick={() => { setFilter('全部消息'); setQuery(''); }}>查看全部消息</button>
              </div>
            )}
          </div>
        </section>
        <aside className="collab-detail" aria-live="polite">
          {active ? (
            <>
              <p className="collab-kicker">待办提醒 · 截至 {active.time}</p>
              <h2>{active.title}</h2>
              <span className="collab-badge">{active.type}</span>
              <dl>
                <div><dt>待办数量</dt><dd>{active.document}</dd></div>
                <div><dt>所属域</dt><dd>{active.source}</dd></div>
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
