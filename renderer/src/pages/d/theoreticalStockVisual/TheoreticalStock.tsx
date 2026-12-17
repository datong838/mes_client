// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useEffect, useMemo, useRef, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 理论订单库存：订单专用料"账上应该还有多少" = 已完工入库 − 已发货。
// 数据来源：GET /api/tnet/page/theoreticalStock → orders[]
//   订单 ← orderNo（老库 khddml.wfddbh）　客户 ← customerName　产品 ← productName
//   已发货 ← shippedKg（xsfhdnr.ddbh → khddml.wfddbh，10,109 张单，实测 100% 对得上）
//   已入库/理论结存/实际占用/差异 ← madeKg/theoryKg/actualKg/diffKg **老库无源，返回 null**
//     原因：完工报工记到「型材号+工序」，不记订单（produceFinishDetails.wfddbh 填充 0/307,199；
//     排产计划已完工回写 khddcpzpgbx.ywgzl 67,379 行全为 0）。所以四列显示 —，不拿
//     「订单总重量 − 已发货」冒充理论库存（那是拿计划量当入库量，属于造假）。
const API = '/api/tnet/page/theoreticalStock';
const PAGE = 10;
const t = kg => (kg === null || kg === undefined ? null : Number((Number(kg) / 1000).toFixed(2)));

export default function TheoreticalStock() {
  const [onlyDiff, setOnlyDiff] = useWorkspaceState('ts.onlydiff.v1', false);
  const [keyword, setKeyword] = useWorkspaceState('ts.kw.v1', '');
  const [selected, setSelected] = useWorkspaceState('ts.sel.v1', '');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({orders: [], totalOrders: 0, totalShippedKg: 0, listedOrders: 0, orderNote: ''});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const firstLoad = useRef(true);

  // 关键字走服务端过滤（订单 10,109 张，前端只加载前 500 张，本地过滤会漏）
  useEffect(() => {
    let alive = true;
    const kw = keyword.trim();
    const delay = firstLoad.current ? 0 : 280;
    firstLoad.current = false;
    const timer = setTimeout(() => {
      setLoading(true); setErr('');
      fetch(`${API}?pageSize=50&keyword=${encodeURIComponent(kw)}`)
        .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
        .then(d => { if (alive) setData({orders: d.orders || [], totalOrders: d.totalOrders || 0, totalShippedKg: d.totalShippedKg || 0, listedOrders: d.listedOrders || 0, orderNote: d.orderNote || ''}); })
        .catch(e => { if (alive) setErr(String(e.message || e)); })
        .finally(() => { if (alive) setLoading(false); });
    }, delay);
    return () => { alive = false; clearTimeout(timer); };
  }, [keyword]);

  const rows = useMemo(() => (data.orders || []).map(o => ({
    id: o.orderNo,
    order: o.orderNo,
    customerOrder: o.customerOrderNo || '',
    customer: o.customerName || '',
    product: o.productName || '',
    made: t(o.madeKg),
    shipped: t(o.shippedKg),
    theory: t(o.theoryKg),
    actual: t(o.actualKg),
    diff: t(o.diffKg),
  })), [data]);

  const diffRows = rows.filter(r => r.diff !== null && r.diff !== 0);
  const filtered = useMemo(() => rows.filter(r => {
    if (onlyDiff && (r.diff === null || r.diff === 0)) return false;
    return true;
  }), [rows, onlyDiff]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const current = filtered.find(r => r.id === selected) || filtered[0] || rows[0] || null;

  const sum = key => rows.reduce((s, r) => s + (r[key] || 0), 0);
  const shortTotal = rows.reduce((s, r) => s + (r.diff !== null && r.diff > 0 ? r.diff : 0), 0);
  const overTotal = rows.reduce((s, r) => s + (r.diff !== null && r.diff < 0 ? -r.diff : 0), 0);

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">PL-03 · 订单专用料</p>
        <h1>理论订单库存</h1>
        <p className="rp-sub">订单专用料"账上应该还有多少"：<b>已完工入库 − 已发货</b>。再与按批次实际挂在该订单上的量比，差异≠0 只有三种原因——被挪用、未入库、发货记错。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="理论库存概况">
        <div><span>订单</span><strong>{loading ? '…' : `${data.totalOrders || rows.length} 张`}</strong><small>有发货记录</small></div>
        <div><span>已发货</span><strong>{loading ? '…' : `${Number((data.totalShippedKg / 1000).toFixed(2))} 吨`}</strong><small>全量发货明细</small></div>
        <div><span>理论结存</span><strong>—</strong><small>缺订单级入库</small></div>
        <div><span>账面缺口 / 多余</span><strong>—</strong><small>差异不可算</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <SendToStats page="理论订单库存" source="库存" label={onlyDiff ? "只看有差异" : "全部客户"} />
      <button type="button" className="rp-chip" aria-pressed={onlyDiff} disabled
        title="现有数据完工报工不记订单号，已入库算不出来，差异=理论-实际无法计算"
        onClick={() => { setOnlyDiff(!onlyDiff); setPage(1); }}>只看有差异<strong>—</strong></button>
      <label className="rp-search">查订单 / 客户 / 产品
        <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="如 2026090347、皇田" />
      </label>
      <span className="rp-muted">差异 = 理论结存 − 实际占用；正数是少了，负数是多了。本页差异缺数据源，见右侧说明。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '14%'}} /><col style={{width: '12%'}} /><col style={{width: '17%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '13%'}} /></colgroup>
            <thead><tr><th>订单</th><th>客户</th><th>产品</th><th>已入库</th><th>已发货</th><th>理论结存</th><th>实际占用</th><th>差异</th></tr></thead>
            <tbody>{visible.map(r => <tr key={r.id} className={`${current && r.id === current.id ? 'is-selected' : ''}${r.diff ? ' is-bad' : ''}`}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.order}</button></td>
              <td>{r.customer || '—'}</td>
              <td title={r.product}>{r.product || '—'}</td>
              <td className="is-num">{r.made === null ? '—' : r.made}</td>
              <td className="is-num">{r.shipped === null ? '—' : r.shipped}</td>
              <td className="is-num">{r.theory === null ? '—' : r.theory}</td>
              <td className="is-num">{r.actual === null ? '—' : r.actual}</td>
              <td className="is-num">{r.diff === null
                ? <span className="rp-tag">—</span>
                : r.diff === 0 ? <span className="rp-tag is-ok">平</span> : `${r.diff > 0 ? '−' : '+'}${Math.abs(r.diff)}`}</td>
            </tr>)}</tbody>
          </table>
          {!loading && !visible.length && <p className="empty-state">{err ? `取数失败：${err}` : keyword.trim() ? `没有匹配「${keyword.trim()}」的订单。` : '没有发货记录。'}</p>}
        </div>
        <Pager page={pageNo} pages={pages} total={filtered.length} size={PAGE} unit="张" label="理论库存分页" onChange={setPage} />
      </section>

      <aside className="rp-detail" aria-label="差异归因">
        {current ? <>
          <header className="rp-detail-head"><small>{current.customer || '—'} · {current.product || '—'}</small><strong>{current.order}</strong></header>
          <dl className="rp-facts">
            <div><dt>客户订单号</dt><dd>{current.customerOrder || '—'}</dd></div>
            <div><dt>已完工入库</dt><dd>{current.made === null ? '—' : `${current.made} 吨`}</dd></div>
            <div><dt>已发货</dt><dd>{current.shipped === null ? '—' : `${current.shipped} 吨`}</dd></div>
            <div><dt>理论结存</dt><dd>{current.theory === null ? '—' : `${current.theory} 吨`}</dd></div>
            <div><dt>实际占用</dt><dd>{current.actual === null ? '—' : `${current.actual} 吨`}</dd></div>
            <div><dt>差异</dt><dd>{current.diff === null ? '—' : current.diff === 0 ? '0（平）' : `${current.diff > 0 ? '少' : '多'} ${Math.abs(current.diff)} 吨`}</dd></div>
          </dl>

          <div className="rp-block">
            <p className="rp-block-head"><strong>为什么差异列是 —</strong><small>缺数据源，不是漏做</small></p>
            <p className="rp-formula">
              这页要的是「订单级入库」，现有数据把完工报工记在<b>型材号 + 工序</b>上：
              报工明细的订单号字段全量行里 没有一行有值，排产计划的「已完工重量」回写全为 0（口径见端点 note）。
              所以 <b>已入库</b> 算不出来，理论结存与实际占用跟着都没有。<br />
              已发货是准的（发货单明细带订单号，{loading ? '…' : (data.totalOrders || 0).toLocaleString('zh-CN')} 张单、与订单头 100% 对得上），
              要核对发货是否多记，看这一列即可。
            </p>
          </div>

          <div className="rp-block">
            <p className="rp-block-head"><strong>挂在这张订单上的批次</strong><small>—</small></p>
            <p className="rp-muted">现有数据没有「批次挂订单」的台账（结存 wlGyStore 只到型材号+工序+部门，没有订单维度）。</p>
          </div>

          <p className="rp-warn"><Warning size={15} />订单级入库缺失是现有系统的账，不是页面问题：新 MES 报工必须带订单号才有这一列。在此之前，差异列保持 — ，不拿计划量凑数。</p>

          <div className="rp-block">
            <p className="rp-block-head"><strong>差异看哪张单</strong><small>三种归因各指一处</small></p>
            <ul className="rp-facts" style={{border: 0, padding: 0}}>
              <div><dt>未过账发货</dt><dd><a className="rp-link" href="#shipping">发货单</a></dd></div>
              <div><dt>未入库完工</dt><dd><a className="rp-link" href="#production">完工报工</a></dd></div>
              <div><dt>挪用/串批</dt><dd><a className="rp-link" href="#inventory">批次占用</a></dd></div>
            </ul>
          </div>

          <details className="rp-fold" open>
            <summary>为什么不用总库存判断</summary>
            <ul>
              <li><strong>专用料有主</strong><span>客户专用料不能拿总库存充数，要看挂在该订单上的批次。</span></li>
              <li><strong>理论不含在制</strong><span>只算已完工入库，在制部分还没形成可交付库存。</span></li>
              <li><strong>差异有意义</strong><span>总库存对得上不代表这张订单对得上——挪用就藏在这里。</span></li>
            </ul>
          </details>
          <details className="rp-fold">
            <summary>这页不能干什么</summary>
            <ul>
              <li><strong>不调账</strong><span>只读；调账走盘点或成本调整。</span></li>
              <li><strong>不改归属</strong><span>批次挂哪张订单由收货/入库决定。</span></li>
              <li><strong>不算金额</strong><span>只算数量，金额口径在成本页。</span></li>
            </ul>
          </details>
        </> : <p className="empty-state">{loading ? '加载中…' : '没有订单数据。'}</p>}
      </aside>
    </div>
  </div>;
}
