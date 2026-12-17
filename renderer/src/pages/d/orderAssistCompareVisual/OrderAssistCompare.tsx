// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import './orderAssistCompare.css';

// 原先编造的「第一批已发 / 第二批待安排」沟通原文与建议已按用户要求删除：
// 本页只做「原文 vs 建议」的核对工具，没有选定真实订单时不产生任何文字。
const original = '';
const suggestion = '';
export default function OrderAssistCompare({ onBack }) {
  const [view, setView] = useState('compare');
  const [draft, setDraft] = useState(original);
  const [confirmed, setConfirmed] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(true);
  return <main className="assist-compare">
    <header className="ac-head"><div><p>销售工作台 / 订单沟通</p><h1>核对沟通建议</h1><span>未选择真实订单 · 交付沟通草稿</span></div><button type="button" onClick={() => onBack ? onBack() : window.location.hash = '#order-journey'}>返回订单跟进</button></header>
    <p className="ac-notice">建议须人工核对，尚未发送；本页不预置任何订单文字。</p>
    <nav className="ac-tabs" aria-label="查看内容"><button type="button" aria-pressed={view === 'compare'} onClick={() => setView('compare')}>原文与建议</button><button type="button" aria-pressed={view === 'confirm'} onClick={() => setView('confirm')}>人工核对</button></nav>
    {view === 'compare' ? <><div className="ac-grid"><section className="ac-card"><p className="ac-label">原内容</p><h2>当前沟通草稿</h2><p className="ac-copy">{original || '当前没有可核对的沟通草稿：请先在订单页选定一张真实订单。'}</p></section><section className="ac-card ac-suggestion"><p className="ac-label">建议内容</p><h2>补充交付数量和下一步</h2><p className="ac-copy">{suggestion}</p><p className="ac-detail">变化：选定真实订单后，按该单的实际批次补充数量与后续沟通安排。</p><button className="ac-source-toggle" type="button" aria-expanded={sourceOpen} onClick={() => setSourceOpen(value => !value)}>{sourceOpen ? '收起参考资料' : '查看参考资料'}</button>{sourceOpen && <div className="ac-source"><strong>业务对照资料 · 待人工核对</strong><p>现有数据没有可对照的分批交付记录。</p><small>请先到订单页选定一张真实订单，再核对数量与交付状态。</small></div>}</section></div><button className="ac-primary" type="button" onClick={() => setView('confirm')}>继续人工核对</button></> : <section className="ac-card ac-confirm"><h2>人工核对沟通内容</h2><p>请根据订单实际情况填写；确认只改变本页的核对提示。</p><label htmlFor="ac-draft">待核对的沟通内容</label><textarea id="ac-draft" rows="6" value={draft} onChange={event => { setDraft(event.target.value); setConfirmed(false); }} /><div className="ac-actions"><button type="button" onClick={() => { setDraft(suggestion); setConfirmed(false); }}>使用建议作为草稿</button><button className="ac-primary" type="button" disabled={!draft.trim()} onClick={() => setConfirmed(true)}>确认已核对</button></div><p className="ac-result" role="status">{confirmed ? '已在本页标记核对；内容未发送，也未提交。' : '尚未确认，建议内容不会自动替换原文。'}</p></section>}
  </main>;
}
