// @ts-nocheck — 视觉稿移植（九十六节）· 数据版接线（2026-12-09）
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './salesTaskRoute.css';

// 从客户需求到销售订单（导航型页面 + 真实待交付规模）
// 数据来源：GET /api/tnet/page/salesTaskRoute → items[]
//   taskNo(订单号) / customerName / remainQty(未发数量 kg) / deliveredRate / dueAt / status
// 本页原本只做导航（"进入后按权限查看"），按纪律服务必须调：这里把**待交付任务规模**放到卡片与副标题，
// 不展示客户明细、不改导航性质。
const API = '/api/tnet/page/salesTaskRoute';

const ton = v => (v === null || v === undefined ? '—' : `${Number((Number(v) / 1000).toFixed(2))} 吨`);

export default function SalesTaskRoute({onOpen, onBack}) {
  const [ready, setReady] = useWorkspaceState('sales-route-preparation', {});
  const [focus, setFocus] = useWorkspaceState('sales-route-focus.v1', 'customer-demand');
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({remainKg: 0, orders: 0});
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    // 取 1 条只为拿「最近到期一张」；「未发合计 X 吨」用后端全量 sum（stats），
    // 不能拿当页 200 张去加——6,366 张只加到 200 张，吨数严重少报。
    fetch(`${API}?pageSize=1`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        if (!alive) return;
        setItems(d.items || []); setTotal(d.total || 0);
        setStats(d.stats || {remainKg: 0, orders: 0});
      })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const list = [['client', '客户名称与联系方式'], ['product', '产品规格与数量'], ['delivery', '交货时间及要求']];
  const routeDetails = {
    'customer-demand': {title: '客户需求核对', document: '客户需求单', checks: ['核对客户、产品规格和需求数量', '确认期望交期及客户提出的要求'], next: '整理需求资料后，进入报价工作区核对报价。'},
    quotation: {title: '报价资料核对', document: '报价单', checks: ['查看产品明细、数量、单位和价格', '核对报价适用条件及客户反馈'], next: '报价资料准备后，查看客户确认事项。'},
    'customer-engineering': {title: '客户确认资料', document: '客户工程确认资料', checks: ['查看客户对图纸和规格的意见', '核对反馈对应的资料版本和内部跟进'], next: '客户意见核对后，进入订单工作区核对安排。'},
    'sales-orders': {title: '销售订单核对', document: '销售订单', checks: ['核对客户、产品和订单数量', '查看交期及订单当前状态'], next: '按订单当前状态继续办理，并跟进交付。'},
  };
  const detail = routeDetails[focus] || routeDetails['customer-demand'];
  const readyCount = list.filter(([id]) => ready[id]).length;
  const remainKg = Number(stats.remainKg || 0);
  const top = items[0] || null;

  return <main className="sales-route" aria-labelledby="sales-route-title">
    <header className="sales-route-header">
      <div>
        <p className="sales-route-kicker">销售工作台 / 需求与报价</p>
        <h1 id="sales-route-title">从客户需求到销售订单</h1>
        <p>{err ? `读取失败：${err}` : loading ? '正在读取待交付任务…' : `待交付任务 ${total} 张 · 未发合计 ${ton(remainKg)}（全库）· 选择事项，进入工作区核对资料。`}</p>
      </div>
      {onBack && <button type="button" className="sales-route-back" onClick={onBack}>返回我的工作</button>}
    </header>

    <details className="sales-route-prepare">
      <summary><span><strong>办理前准备</strong><small>客户、产品和交货资料</small></span><b>{readyCount} / {list.length} 项已勾选</b></summary>
      <div>
        <p>根据手头资料勾选，方便进入工作区前检查。</p>
        <ul>{list.map(([id, label]) => <li key={id}><label><input type="checkbox" checked={!!ready[id]} onChange={event => setReady(previous => ({...previous, [id]: event.target.checked}))} /><span>{label}</span></label></li>)}</ul>
        <small>勾选用于整理准备情况；进入工作区后仍需选择并核对具体资料。</small>
      </div>
    </details>

    <div className="sales-route-boundary"><strong>分别核对资料</strong><span>进入需求、报价或订单工作区后，请选择并核对相应资料。</span></div>

    <nav className="sales-route-focus" aria-label="选择本次查看环节">
      <span>本次查看</span>
      {[['customer-demand', '客户需求'], ['quotation', '报价单'], ['customer-engineering', '客户确认'], ['sales-orders', '销售订单']].map(([id, label]) => <button key={id} type="button" aria-pressed={focus === id} onClick={() => setFocus(id)}>{label}</button>)}
    </nav>

    <section className="sales-route-current" aria-live="polite">
      <div>
        <span>当前环节 · {detail.document}</span>
        <h2>{detail.title}</h2>
        <ul>{detail.checks.map(check => <li key={check}>{check}</li>)}</ul>
      </div>
      <div><strong>下一步</strong><p>{detail.next}</p><a href={`#${focus}`} onClick={() => onOpen?.(focus)}>进入{detail.document}工作区 →</a></div>
    </section>

    <div className="sales-route-layout">
      <section className="sales-route-flow" aria-label="需求与报价工作入口">
        <article className="sales-route-step" data-focused={focus === 'customer-demand'}>
          <div className="sales-route-number">01</div>
          <div className="sales-route-body">
            <div className="sales-route-title"><div><p className="sales-route-kicker">客户需求</p><h2>核对需求</h2></div><span className="sales-route-status">进入后核对</span></div>
            <div className="sales-route-object"><span>客户需求</span><strong>进入后按权限查看</strong></div>
            <p>查看客户需求、用途和来源，继续草稿或授权事项。</p>
            <a className="sales-route-primary" href="#customer-demand" onClick={() => { setFocus('customer-demand'); onOpen?.('customer-demand'); }}>需求工作区 <span aria-hidden="true">→</span></a>
          </div>
        </article>
        <article className="sales-route-step" data-focused={focus === 'quotation'}>
          <div className="sales-route-number">02</div>
          <div className="sales-route-body">
            <div className="sales-route-title"><div><p className="sales-route-kicker">报价与审价</p><h2>核对报价</h2></div><span className="sales-route-status">进入后核对</span></div>
            <div className="sales-route-object"><span>报价单</span><strong>进入后按权限查看</strong></div>
            <p>查看报价内容和原依据，继续编制或审价事项。</p>
            <a className="sales-route-primary" href="#quotation" onClick={() => { setFocus('quotation'); onOpen?.('quotation'); }}>报价工作区 <span aria-hidden="true">→</span></a>
          </div>
        </article>
        <article className="sales-route-step" data-focused={focus === 'customer-engineering'}>
          <div className="sales-route-number">03</div>
          <div className="sales-route-body">
            <div className="sales-route-title"><div><p className="sales-route-kicker">客户确认</p><h2>核对客户意见</h2></div><span className="sales-route-status">进入后核对</span></div>
            <div className="sales-route-object"><span>图纸与规格</span><strong>进入后选择资料</strong></div>
            <p>查看客户意见、对应版本及内部跟进。</p>
            <a className="sales-route-primary" href="#customer-engineering" onClick={() => { setFocus('customer-engineering'); onOpen?.('customer-engineering'); }}>客户确认工作区 <span aria-hidden="true">→</span></a>
          </div>
        </article>
        <article className="sales-route-step" data-focused={focus === 'sales-orders'}>
          <div className="sales-route-number">04</div>
          <div className="sales-route-body">
            <div className="sales-route-title"><div><p className="sales-route-kicker">销售订单</p><h2>核对订单</h2></div><span className="sales-route-status">进入后核对</span></div>
            <div className="sales-route-object"><span>销售订单</span><strong>{loading ? '正在读取…' : `待交付 ${total} 张 · 未发 ${ton(remainKg)}`}</strong></div>
            <p>{top ? `当前最近：${top.taskNo} · ${top.customerName || '—'} · 未发 ${ton(top.remainQty)}` : '查看客户、产品、交期和订单状态，继续订单编制或确认。'}</p>
            <a className="sales-route-primary" href="#sales-orders" onClick={() => { setFocus('sales-orders'); onOpen?.('sales-orders'); }}>订单工作区 <span aria-hidden="true">→</span></a>
          </div>
        </article>
      </section>
      <aside className="sales-route-aside">
        <h2>继续办理</h2>
        <p>进入工作区后按该事项的当前状态操作；返回此页可继续选择其他工作区。</p>
        <div><strong>需求 → 报价</strong><p>尚未核实是否同一来源接上，请在各工作区分别核对。</p></div>
        <div><strong>报价 → 订单</strong><p>报价发布或客户接受不自动确认订单。</p></div>
        <small>本页只读取待交付任务规模，不读取事项明细、不创建任务或授予权限。</small>
      </aside>
    </div>
  </main>;
}
