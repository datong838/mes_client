// @ts-nocheck — 视觉稿移植（九十五节）· 数据版接线（2026-12-09）
import React, {useEffect, useState} from 'react';
import {AiPageBlock} from '../../../components/chainNav/AiPageBlock';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderJourneyVisual/orderJourney.css';
import './settlementJourney.css';
import '../qualityJourneyVisual/qualityJourney.css';

// 销售结算与收款跟进（结算 → 发票 → 收款 → 核销）
// 数据来源：GET /api/tnet/page/settlementJourney → items[]（老库结算单 xsjsdml/xsjsdnr）
//   settlementNo / customerCode / settledOn / totalAmount / totalQtyKg / invoicedAmount
//   / uninvoicedAmount / payDate / lineCount / sourceBills[]
// 实测只有 2 张结算单（合计 ¥316,193.95 / 9,549.00 kg），全部未开票 —— 这是老库的真实规模，
// 不是筛选掉了。设计版原来的 JS-2026-018 / 第一批 12 吨 / ¥96,000 全为示意，已删除。
// **核销环节老库无核销记录**：显示空态并说明。
const API = '/api/tnet/page/settlementJourney';

const money = v => (v === null || v === undefined ? '—' : `¥ ${Number(v).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`);
const ton = v => (v === null || v === undefined ? '—' : `${Number((Number(v) / 1000).toFixed(2))} 吨`);
const day = v => (v ? String(v).slice(0, 10) : '—');

export default function SettlementJourney({onOpen, onBack}) {
  const [selected, setSelected] = useWorkspaceState('settlement-journey-selected', 'settlement');
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('全部状态');

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    fetch(`${API}?pageSize=200`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => { if (alive) { setItems(d.items || []); setTotal(d.total || 0); } })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const rows = items.map(s => {
    const uninvoiced = Number(s.uninvoicedAmount || 0);
    const state = uninvoiced > 0 ? '待开票' : '已开票';
    return {
      no: s.settlementNo,
      type: '销售结算',
      object: `客户 ${s.customerCode || '—'} · ${s.lineCount ?? '—'} 行 · 来源单 ${(s.sourceBills || []).length} 张`,
      qty: ton(s.totalQtyKg),
      amount: Number(s.totalAmount || 0),
      invoiced: Number(s.invoicedAmount || 0),
      uninvoiced,
      payDate: s.payDate,
      state,
      tone: uninvoiced > 0 ? 'warning' : 'success',
      owner: '结算会计',
      due: day(s.settledOn),
      href: '#sales-settlement',
      bills: s.sourceBills || [],
    };
  }).sort((a, b) => b.amount - a.amount);

  const sumAmount = rows.reduce((s, r) => s + r.amount, 0);
  const sumUninv = rows.reduce((s, r) => s + r.uninvoiced, 0);
  const sumQty = items.reduce((s, r) => s + Number(r.totalQtyKg || 0), 0);
  const paidCount = rows.filter(r => r.payDate).length;
  const top = rows[0] || null;

  const steps = [
    {id: 'settlement', number: '01', name: '结算', state: loading ? '读取中' : `${rows.length} 单`, owner: '结算会计', title: '查看销售结算单',
      detail: `现有数据共 ${total} 张结算单，合计 ${money(sumAmount)}，数量 ${ton(sumQty)}；来源发货单已关联。`,
      facts: [['结算单', `${rows.length} 张`], ['合计金额', money(sumAmount)], ['责任岗位', '结算会计']],
      href: '#sales-settlement', action: '进入销售结算'},
    {id: 'invoice', number: '02', name: '发票', state: loading ? '读取中' : `${rows.filter(r => r.uninvoiced > 0).length} 单待开`, owner: '税务会计', title: '查看开票与红冲',
      detail: `未开票金额合计 ${money(sumUninv)}；红冲不删原票，登记冲销记录并保留原票留痕。`,
      facts: [['未开票金额', money(sumUninv)], ['已开票金额', money(rows.reduce((s, r) => s + r.invoiced, 0))], ['责任岗位', '税务会计']],
      href: '#invoice-issue', action: '进入开票工作区'},
    {id: 'receipt', number: '03', name: '收款', state: loading ? '读取中' : `${paidCount} 单有日期`, owner: '出纳', title: '查看收款登记',
      detail: `结算单登记了收款日期的有 ${paidCount} 张；结算金额是应收口径，不等于已收款，实收以银行回单为准。`,
      facts: [['已登记收款日期', `${paidCount} 张`], ['责任岗位', '出纳']],
      href: '#receipt-register', action: '进入收款登记'},
    {id: 'writeoff', number: '04', name: '核销', state: '无记录', owner: '结算会计', title: '查看核销记录',
      detail: '现有数据没有收款核销记录（应收与实收的核销关系未留痕），本环节暂无单据，不代表已核销。',
      facts: [['核销记录', '现有数据没有'], ['责任岗位', '结算会计']],
      href: '#ar-writeoff', action: '进入核销工作区'},
  ];
  const current = steps.find(s => s.id === selected) || steps[0];

  const statusOptions = ['全部状态', '待开票', '已开票'];
  const shown = rows.filter(r => (status === '全部状态' || r.state === status)
    && (!keyword.trim() || `${r.no}${r.object}${r.owner}`.includes(keyword.trim())));
  const go = href => { onOpen?.(href.slice(1)); window.location.hash = href; };

  return <main className="oj qj-ui">
    <header className="oj-header">
      <div>
        <p>财务工作台 / 结算与收款跟进</p>
        <h1>销售结算与收款跟进</h1>
        <span className="qj-header-state">
          <i className="qj-dot" data-tone="warning" />
          {loading ? '正在读取结算单…' : `结算单 ${rows.length} 张 · 未开票 ${money(sumUninv)}`}
        </span>
      </div>
      <button type="button" onClick={() => onBack ? onBack() : (window.location.hash = '#workbench')}>返回我的工作</button>
    </header>

    <section className="oj-order" aria-label="结算概况">
      <div><span>结算单</span><strong>{loading ? '…' : `${rows.length} 张`}</strong><small>现有结算单合计 {total} 张</small></div>
      <div><span>结算金额</span><strong>{loading ? '…' : money(sumAmount)}</strong><small>应收口径，不等于已收款</small></div>
      <div><span>结算数量</span><strong>{loading ? '…' : ton(sumQty)}</strong><small>按结算单汇总</small></div>
      <div><span>未开票</span><strong>{loading ? '…' : money(sumUninv)}</strong><small>{rows.filter(r => r.uninvoiced > 0).length} 张待开票</small></div>
    </section>

    <section className="qj-related" aria-label="结算单与收款明细">
      <header className="qj-related-head">
        <div><h2>结算单与收款明细</h2><span>共 {rows.length} 张 · 合计 {ton(sumQty)}</span></div>
      </header>
      <div className="qj-table-wrap">
        <table className="qj-table">
          <thead><tr><th>结算单</th><th>数量</th><th>结算日期</th><th>结算金额</th><th>未开票</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>{rows.slice(0, 5).map(r => <tr key={r.no}>
            <td data-label="结算单"><strong>{r.no}</strong></td>
            <td data-label="数量">{r.qty}</td>
            <td data-label="结算日期">{r.due}</td>
            <td data-label="结算金额">{money(r.amount)}</td>
            <td data-label="未开票">{money(r.uninvoiced)}</td>
            <td data-label="状态"><span className="qj-badge" data-tone={r.tone}>{r.state}</span></td>
            <td data-label="操作"><button type="button" className="qj-link" onClick={() => go(r.href)}>打开 →</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      {!loading && !rows.length && <p className="qj-empty">{err ? `读取失败：${err}` : '现有数据没有结算单。'}</p>}
      <p className="qj-hint">金额按含税口径逐单对照，不合并计算；结算金额为应收口径，不等于已收款。</p>
    </section>

    <section className="oj-journey">
      <header><div><h2>结算办理进度</h2><p>选择环节查看该环节的工作内容。</p></div><span>结算 → 发票 → 收款 → 核销</span></header>
      <nav aria-label="结算办理环节">{steps.map(s => <button type="button" key={s.id} aria-pressed={current.id === s.id} onClick={() => setSelected(s.id)}><b>{s.number}</b><span><strong>{s.name}</strong><small>{s.owner}</small></span><em>{s.state}</em></button>)}</nav>
    </section>

    <section id="settlementJourney-detail" className="oj-detail qj-detail" aria-live="polite">
      <header className="qj-detail-head">
        <div><span className="qj-docno">{top ? top.no : '—'} · {current.name}</span><h2>{current.title}</h2></div>
        <span className="qj-badge" data-tone="warning">{current.state}</span>
      </header>
      <dl className="qj-head-meta">
        <div><dt>责任岗位</dt><dd>{current.owner}</dd></div>
        <div><dt>要求完成</dt><dd>—</dd></div>
        <div><dt>来源环节</dt><dd>{current.number} {current.name}</dd></div>
      </dl>
      <dl className="qj-fieldgrid">{current.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        <div><dt>数据说明</dt><dd>{current.detail}</dd></div>
      </dl>

      <div className="qj-table-head"><h3>办理明细</h3><span>共 {rows.length} 条</span></div>
      <div className="qj-table-wrap">
        <table className="qj-table">
          <thead><tr><th>单据号</th><th>对象</th><th>数量</th><th>状态</th><th>责任岗位</th><th>操作</th></tr></thead>
          <tbody>{rows.map(r => <tr key={r.no}>
            <td data-label="单据号"><strong>{r.no}</strong></td>
            <td data-label="对象">{r.object}</td>
            <td data-label="数量">{r.qty}</td>
            <td data-label="状态"><span className="qj-badge" data-tone={r.tone}>{r.state}</span></td>
            <td data-label="责任岗位">{r.owner}</td>
            <td data-label="操作"><button type="button" className="qj-link" onClick={() => go(r.href)}>打开 →</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      {!loading && current.id === 'writeoff' && <p className="qj-empty">现有数据没有核销记录，本环节无可核对单据；不代表这些结算单已核销。</p>}
      <p className="qj-hint">红冲不删原票：发票红冲登记冲销记录，原票保留留痕不删除；未开票 {money(sumUninv)} 需按单核对后开票。</p>
      <footer className="qj-actions"><button type="button" className="qj-primary" onClick={() => go(current.href)}>{current.action} →</button></footer>
    </section>

    <section className="qj-related" aria-label="关联单据">
      <header className="qj-related-head">
        <div><h2>关联单据</h2><span>共 {shown.length} 条</span></div>
        <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('mes-chat-open', {detail: 'finance'}))}>打开财务协作群</button>
      </header>
      <div className="qj-filter">
        <label>单号／对象<input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="输入结算单号或客户" /></label>
        <label>状态<select value={status} onChange={e => setStatus(e.target.value)}>{statusOptions.map(t => <option key={t}>{t}</option>)}</select></label>
        <button type="button" onClick={() => { setKeyword(''); setStatus('全部状态'); }}>重置</button>
      </div>
      <div className="qj-table-wrap">
        <table className="qj-table">
          <thead><tr><th>单据号</th><th>类型</th><th>对象</th><th>数量</th><th>状态</th><th>责任岗位</th><th>交期</th><th>操作</th></tr></thead>
          <tbody>{shown.map(r => <tr key={`rel-${r.no}`}>
            <td data-label="单据号"><strong>{r.no}</strong></td>
            <td data-label="类型">{r.type}</td>
            <td data-label="对象">{r.object}</td>
            <td data-label="数量">{r.qty}</td>
            <td data-label="状态"><span className="qj-badge" data-tone={r.tone}>{r.state}</span></td>
            <td data-label="责任岗位">{r.owner}</td>
            <td data-label="交期">{r.due}</td>
            <td data-label="操作"><button type="button" className="qj-link" onClick={() => go(r.href)}>打开 →</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      {!loading && shown.length === 0 && <p className="qj-empty">
        当前条件下没有关联单据。<button type="button" onClick={() => { setKeyword(''); setStatus('全部状态'); }}>清除条件</button>后查看全部 {rows.length} 条。
      </p>}
    </section>
 <AiPageBlock ws="settlementJourneyReview" group="finance" role="结算会计岗" summary="先让 AI 核销售结算与收款"/>
  </main>;
}
