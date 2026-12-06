// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 未产订单余量：已接单但还没投产的量，按两个口径看——
//   型材口径：还欠多少支、多少吨（客户要的）
//   棒量口径：要备多少铝棒（采购要的）= 型材吨 ÷ 成品率，不是简单按 1:1 估
// 这两个数必须能互相推回来，否则采购按错的量下单。
const ROWS = [
  {id: 'U1', order: 'XS-2026-041', customer: '华辰建材', spec: '6063 型材 6m', mat: '6063', len: 6, pcs: 1200, kgPer: 2.42, yield: 0.86, state: '在制未完成', due: '2026-11-24'},
  {id: 'U2', order: 'XS-2026-044', customer: '金鹏门窗', spec: '6063 型材 6m', mat: '6063', len: 6, pcs: 1500, kgPer: 2.42, yield: 0.86, state: '在制未完成', due: '2026-11-20'},
  {id: 'U3', order: 'XS-2026-045', customer: '华辰建材', spec: '6005 型材 6.5m', mat: '6005', len: 6.5, pcs: 480, kgPer: 2.75, yield: 0.85, state: '已排产未开工', due: '2026-11-26'},
  {id: 'U4', order: 'XS-2026-046', customer: '明远幕墙', spec: '6005 型材 6.5m', mat: '6005', len: 6.5, pcs: 300, kgPer: 2.75, yield: 0.85, state: '未排产', due: '2026-11-28'},
  {id: 'U5', order: 'XS-2026-047', customer: '明远幕墙', spec: '6061 型材 6m', mat: '6061', len: 6, pcs: 260, kgPer: 2.38, yield: 0.86, state: '在制未完成', due: '2026-11-25'},
  {id: 'U6', order: 'XS-2026-048', customer: '恒达铝业', spec: '6061 型材 6m', mat: '6061', len: 6, pcs: 420, kgPer: 2.38, yield: 0.86, state: '未排产', due: '2026-11-29'},
  {id: 'U7', order: 'XS-2026-049', customer: '明远幕墙', spec: '6061 型材 6m', mat: '6061', len: 6, pcs: 360, kgPer: 2.38, yield: 0.86, state: '已排产未开工', due: '2026-11-23'},
  {id: 'U8', order: 'XS-2026-050', customer: '金鹏门窗', spec: '6063 型材 6m', mat: '6063', len: 6, pcs: 800, kgPer: 2.42, yield: 0.86, state: '未排产', due: '2026-11-30'},
  {id: 'U9', order: 'XS-2026-053', customer: '金鹏门窗', spec: '6061 型材 6m', mat: '6061', len: 6, pcs: 300, kgPer: 2.38, yield: 0.86, state: '未排产', due: '2026-12-02'},
  {id: 'U10', order: 'XS-2026-054', customer: '华辰建材', spec: '6063 型材 6m', mat: '6063', len: 6, pcs: 880, kgPer: 2.42, yield: 0.86, state: '在制未完成', due: '2026-12-03'},
  {id: 'U11', order: 'XS-2026-055', customer: '明远幕墙', spec: '6005 型材 6.5m', mat: '6005', len: 6.5, pcs: 240, kgPer: 2.75, yield: 0.85, state: '未排产', due: '2026-12-05'},
  {id: 'U12', order: 'XS-2026-057', customer: '金鹏门窗', spec: '6063 型材 6m', mat: '6063', len: 6, pcs: 380, kgPer: 2.42, yield: 0.86, state: '未排产', due: '2026-12-06'},
];

const PAGE = 10;

export default function UnstartedDemand() {
  const [view, setView] = useWorkspaceState('ud.view.v1', 'profile');   // profile 型材 / billet 棒量
  const [state, setState] = useWorkspaceState('ud.state.v1', '全部');
  const [keyword, setKeyword] = useWorkspaceState('ud.kw.v1', '');
  const [selected, setSelected] = useWorkspaceState('ud.sel.v1', 'U1');
  const [page, setPage] = useState(1);

  // 换算：型材吨 = 支数 × 单支重 ÷ 1000；棒量 = 型材吨 ÷ 成品率（成品率来自工艺参数，不是常数）
  const rows = useMemo(() => ROWS.map(r => {
    const ton = r.pcs * r.kgPer / 1000;
    const billet = ton / r.yield;
    return {...r, ton: Number(ton.toFixed(2)), billet: Number(billet.toFixed(2))};
  }), []);

  const filtered = useMemo(() => rows.filter(r => {
    if (state !== '全部' && r.state !== state) return false;
    const kw = keyword.trim().toLowerCase();
    return !kw || [r.order, r.customer, r.spec, r.mat].join(' ').toLowerCase().includes(kw);
  }), [rows, state, keyword]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const current = filtered.find(r => r.id === selected) || filtered[0] || rows[0];

  const tonAll = rows.reduce((s, r) => s + r.ton, 0);
  const billetAll = rows.reduce((s, r) => s + r.billet, 0);
  const pcsAll = rows.reduce((s, r) => s + r.pcs, 0);

  // 棒量视角：按材质汇总（采购按材质买棒，不按订单买）
  const byMat = useMemo(() => {
    const map = new Map();
    rows.forEach(r => {
      const cur = map.get(r.mat) || {mat: r.mat, pcs: 0, ton: 0, billet: 0, orders: new Set()};
      cur.pcs += r.pcs; cur.ton += r.ton; cur.billet += r.billet; cur.orders.add(r.order);
      map.set(r.mat, cur);
    });
    return [...map.values()].map(x => ({...x, ton: Number(x.ton.toFixed(2)), billet: Number(x.billet.toFixed(2)), orders: x.orders.size}))
      .sort((a, b) => b.billet - a.billet);
  }, [rows]);

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">PL-02 · 计划与备料</p>
        <h1>未产订单型材与棒量</h1>
        <p className="rp-sub">已接单还没投产的余量，两个口径一起看：客户要的是<b>型材</b>（多少支、多少吨），采购要备的是<b>棒</b>（多少吨铝棒）。棒量 = 型材吨 ÷ 成品率，不是按 1:1 估——用 1:1 会少买 14%。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="未产余量概况">
        <div><span>未产订单</span><strong>{rows.length} 张</strong><small>{pcsAll.toLocaleString()} 支未交</small></div>
        <div><span>未产型材</span><strong>{tonAll.toFixed(1)} 吨</strong><small>按单支重 × 支数</small></div>
        <div><span>折棒量</span><strong>{billetAll.toFixed(1)} 吨</strong><small>÷ 成品率 0.85–0.86</small></div>
        <div><span>最晚交期</span><strong>{rows.map(r => r.due).sort().at(-1)}</strong><small>未排产 {rows.filter(r => r.state === '未排产').length} 张需先排</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="口径切换">
        <button type="button" className="rp-chip" aria-pressed={view === 'profile'} onClick={() => { setView('profile'); setPage(1); }}>按型材<strong>{tonAll.toFixed(0)} 吨</strong></button>
        <button type="button" className="rp-chip" aria-pressed={view === 'billet'} onClick={() => { setView('billet'); setPage(1); }}>按棒量<strong>{billetAll.toFixed(0)} 吨</strong></button>
      </div>
      <SendToStats page="未产订单余量" source="客户订单" label={view === "billet" ? "按棒量" : "按型材 · " + state} />
      {view === 'profile' && <>
        <div className="rp-chips" role="group" aria-label="按状态筛选">
          {['全部', '未排产', '已排产未开工', '在制未完成'].map(s => <button type="button" key={s} className="rp-chip" aria-pressed={state === s}
            onClick={() => { setState(s); setPage(1); }}>{s}<strong>{s === '全部' ? rows.length : rows.filter(r => r.state === s).length}</strong></button>)}
        </div>
        <label className="rp-search">查订单 / 客户 / 规格
          <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="如 XS-2026-041、华辰" />
        </label>
      </>}
      {view === 'billet' && <span className="rp-muted">按材质汇总：采购按材质买棒，不按订单买。</span>}
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          {view === 'profile' ? (
            <table className="rp-table">
              <colgroup><col style={{width: '15%'}} /><col style={{width: '13%'}} /><col style={{width: '17%'}} /><col style={{width: '11%'}} /><col style={{width: '10%'}} /><col style={{width: '10%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /></colgroup>
              <thead><tr><th>订单</th><th>客户</th><th>规格</th><th>未交支数</th><th>型材吨</th><th>成品率</th><th>折棒量</th><th>状态</th></tr></thead>
              <tbody>{visible.map(r => <tr key={r.id} className={r.id === current.id ? 'is-selected' : ''}>
                <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.order}</button></td>
                <td>{r.customer}</td>
                <td>{r.spec}</td>
                <td className="is-num">{r.pcs}</td>
                <td className="is-num">{r.ton}</td>
                <td className="is-num">{r.yield}</td>
                <td className="is-num">{r.billet}</td>
                <td><span className={`rp-tag is-${r.state === '未排产' ? 'bad' : r.state === '在制未完成' ? 'run' : 'wait'}`}>{r.state}</span></td>
              </tr>)}</tbody>
            </table>
          ) : (
            <table className="rp-table">
              <colgroup><col style={{width: '16%'}} /><col style={{width: '16%'}} /><col style={{width: '17%'}} /><col style={{width: '17%'}} /><col style={{width: '17%'}} /><col style={{width: '17%'}} /></colgroup>
              <thead><tr><th>材质</th><th>涉及订单</th><th>未交支数</th><th>型材吨</th><th>折棒量</th><th>占棒量比</th></tr></thead>
              <tbody>{byMat.map(m => <tr key={m.mat}>
                <td>{m.mat}</td>
                <td>{m.orders} 张</td>
                <td className="is-num">{m.pcs}</td>
                <td className="is-num">{m.ton}</td>
                <td className="is-num">{m.billet}</td>
                <td className="is-num">{Math.round(m.billet / billetAll * 100)}%</td>
              </tr>)}</tbody>
            </table>
          )}
          {view === 'profile' && !visible.length && <p className="empty-state">当前筛选没有未产订单。</p>}
        </div>
        {view === 'profile' && <Pager page={pageNo} pages={pages} total={filtered.length} size={PAGE} unit="张" label="未产订单分页" onChange={setPage} />}
        {view === 'billet' && <p className="rp-muted">棒量合计 {billetAll.toFixed(1)} 吨：采购按这个数备棒，再扣在途与安全库存才是建议采购量。</p>}
      </section>

      <aside className="rp-detail" aria-label="换算与说明">
        <header className="rp-detail-head"><small>{view === 'profile' ? `${current.order} · ${current.customer}` : '按材质汇总'}</small><strong>{view === 'profile' ? current.spec : '棒量口径'}</strong></header>

        {view === 'profile' ? <>
          <dl className="rp-facts">
            <div><dt>未交支数</dt><dd>{current.pcs} 支</dd></div>
            <div><dt>单支重</dt><dd>{current.kgPer} kg</dd></div>
            <div><dt>型材吨</dt><dd>{current.ton} 吨</dd></div>
            <div><dt>成品率</dt><dd>{current.yield}（工艺参数）</dd></div>
            <div><dt>折棒量</dt><dd>{current.billet} 吨</dd></div>
            <div><dt>交期</dt><dd>{current.due}</dd></div>
          </dl>
          <div className="rp-block">
            <p className="rp-block-head"><strong>怎么算出来的</strong><small>两步</small></p>
            <p className="rp-formula">
              型材吨 = {current.pcs} 支 × {current.kgPer} kg ÷ 1000 = <b>{current.ton} 吨</b><br />
              折棒量 = {current.ton} ÷ {current.yield} = <b>{current.billet} 吨</b>
            </p>
            <p className="rp-muted">成品率来自工艺参数（挤压 0.85–0.86），不是常数。用 1:1 估会少买约 14% 的棒。</p>
          </div>
        </> : <>
          <dl className="rp-facts">
            {byMat.map(m => <div key={m.mat}><dt>{m.mat}</dt><dd>{m.billet} 吨 / {m.orders} 张</dd></div>)}
          </dl>
          <div className="rp-block">
            <p className="rp-block-head"><strong>这些数怎么用</strong><small>备料</small></p>
            <p className="rp-formula">棒量合计 <b>{billetAll.toFixed(1)} 吨</b> − 在途 − 安全库存 = 建议采购量。在途与库存要看 <b>#spot-balance</b> 与库存页，不能只看本页。</p>
          </div>
        </>}

        <details className="rp-fold" open>
          <summary>两个口径为什么都要看</summary>
          <ul>
            <li><strong>型材口径</strong><span>对客户：还欠多少支、什么时候能交。</span></li>
            <li><strong>棒量口径</strong><span>对采购：要买多少铝棒，按材质分。</span></li>
            <li><strong>换算桥梁</strong><span>是成品率，不是 1:1；成品率变了，棒量跟着变。</span></li>
          </ul>
        </details>
        <details className="rp-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不改订单</strong><span>数量与交期在订单页改。</span></li>
            <li><strong>不下采购单</strong><span>只给建议量，采购申请另办。</span></li>
            <li><strong>不含已投产在制</strong><span>在制未完成只算未交部分，已投产已报工的量不重复计。</span></li>
          </ul>
        </details>
        <p className="rp-muted"><Info size={13} /> 单位不同（支/吨）不要跨行相加。</p>
      </aside>
    </div>
  </div>;
}
