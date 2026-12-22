// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useEffect, useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import SendToStats from '../../../components/visualShared/SendToStats';
// 2026-12-22 前后承接链入口样式（全站 .doc-chain-links 范式，与现货平衡页同参）。
// 模块级不能碰 document（node 环境导入会炸），在 useEffect 内惰性创建。
const CHAIN_CSS = '.rp-chain-links{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 6px;font-size:11.5px}.rp-chain-links a{color:#27489c;text-decoration:none;white-space:nowrap}.rp-chain-links a:hover{text-decoration:underline}@media(max-width:820px){.rp-chain-links a{white-space:normal}}';

// 未产订单余量：已接单但还没投产的量，按两个口径看——
//   型材口径：还欠多少支、多少吨（客户要的）
//   棒量口径：要备多少铝棒（采购要的）= 型材吨 ÷ 成品率，不是简单按 1:1 估
// 这两个数必须能互相推回来，否则采购按错的量下单。
// 数据来源：GET /api/tnet/page/unstartedDemand（真实物料需求明细，iState=01 未批）
//   订单 ← boundOrderNo（关联预投单）；规格 ← spec；材质 ← grade；支数 ← barCount（老库 rolCount）
//   单支重 ← product_unit_weight(code_kind='item')；成品率 ← 尚无产品关联，返回 null
//   单支重或成品率缺失时，型材吨与折棒量返回 null → 页面显示 —，不估算
const API = '/api/tnet/page/unstartedDemand';

const PAGE = 10;

export default function UnstartedDemand() {
  const [view, setView] = useWorkspaceState('ud.view.v1', 'profile');   // profile 型材 / billet 棒量
  const [state, setState] = useWorkspaceState('ud.state.v1', '全部');
  const [keyword, setKeyword] = useWorkspaceState('ud.kw.v1', '');
  const [selected, setSelected] = useWorkspaceState('ud.sel.v1', '');
  const [page, setPage] = useState(1);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    const el = document.createElement('style');
    el.textContent = CHAIN_CSS;
    document.head.append(el);
    return () => el.remove();
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    fetch(`${API}?pageSize=200`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        if (!alive) return;
        setData((d.items || []).map(x => ({
          id: x.id,
          materialCode: x.materialCode || '',
          order: x.boundOrderNo || x.demandNo || '',
          demandNo: x.demandNo || '',
          customer: '',
          spec: x.spec || '',
          mat: x.grade || '',
          pcs: Number(x.barCount || 0),
          kgPer: x.unitWeightKg === null || x.unitWeightKg === undefined ? null : Number(x.unitWeightKg),
          rate: x.standardRate === null || x.standardRate === undefined ? null : Number(x.standardRate) / 100,
          state: x.status === 'not_started' ? '未排产' : x.status,
          due: x.needDate || '',
        })));
      })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 换算：型材吨 = 支数 × 单支重 ÷ 1000；棒量 = 型材吨 ÷ 成品率
  // 任一项缺源就返回 null（页面显示 —），绝不用估算值填充
  const rows = useMemo(() => data.map(r => {
    const ton = r.kgPer !== null && r.pcs > 0 ? Number((r.pcs * r.kgPer / 1000).toFixed(2)) : null;
    const billet = ton !== null && r.rate !== null && r.rate > 0 ? Number((ton / r.rate).toFixed(2)) : null;
    return {...r, ton, billet, yield: r.rate};
  }), [data]);

  const filtered = useMemo(() => rows.filter(r => {
    if (state !== '全部' && r.state !== state) return false;
    const kw = keyword.trim().toLowerCase();
    return !kw || [r.order, r.demandNo, r.customer, r.spec, r.mat].join(' ').toLowerCase().includes(kw);
  }), [rows, state, keyword]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const current = filtered.find(r => r.id === selected) || filtered[0] || rows[0];

  const sumOrNull = (arr) => (arr.some(v => v !== null) ? arr.reduce((s, v) => s + (v ?? 0), 0) : null);
  const tonAll = sumOrNull(rows.map(r => r.ton));
  const billetAll = sumOrNull(rows.map(r => r.billet));
  const pcsAll = rows.reduce((s, r) => s + r.pcs, 0);
  const fmt = (v, d = 1) => (v === null ? '—' : v.toFixed(d));

  // 单支重录入（表空则型材吨/折棒量永远算不出来，故就地补录）
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({kg: '', from: today});
  const openForm = () => { setEditing(true); setMsg(''); setForm({kg: '', from: today}); };
  const reload = async () => {
    const rr = await fetch(`${API}?pageSize=200`);
    const dd = await rr.json();
    setData((dd.items || []).map(x => ({
      id: x.id,
      materialCode: x.materialCode || '',
      order: x.boundOrderNo || x.demandNo || '',
      demandNo: x.demandNo || '',
      customer: '',
      spec: x.spec || '',
      mat: x.grade || '',
      pcs: Number(x.barCount || 0),
      kgPer: x.unitWeightKg === null || x.unitWeightKg === undefined ? null : Number(x.unitWeightKg),
      rate: x.standardRate === null || x.standardRate === undefined ? null : Number(x.standardRate) / 100,
      state: x.status === 'not_started' ? '未排产' : x.status,
      due: x.needDate || '',
    })));
  };
  const saveWeight = async () => {
    if (!current?.materialCode) { setMsg('缺少物料代码，无法保存'); return; }
    const kg = Number(form.kg);
    if (!Number.isFinite(kg) || kg <= 0) { setMsg('单支重必须是正数'); return; }
    setSaving(true); setMsg('');
    try {
      const r = await fetch('/api/tnet/product-process-standard/weight-upsert', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          productCode: current.materialCode,
          codeKind: 'item',
          unitWeightKg: kg,
          effectiveFrom: form.from,
          note: '未产需求页就地补录',
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.message || `HTTP ${r.status}`);
      setEditing(false);
      setMsg(`${current.materialCode} 单支重已保存为 ${kg} kg（生效 ${form.from}）`);
      await reload();
    } catch (e) {
      setMsg(`保存失败：${e.message || e}`);
    } finally {
      setSaving(false);
    }
  };

  // 棒量视角：按材质汇总（采购按材质买棒，不按订单买）
  const byMat = useMemo(() => {
    const map = new Map();
    rows.forEach(r => {
      const cur = map.get(r.mat) || {mat: r.mat, pcs: 0, ton: 0, billet: 0, orders: new Set()};
      cur.pcs += r.pcs;
      if (r.ton !== null) cur.ton = (cur.ton ?? 0) + r.ton;
      if (r.billet !== null) cur.billet = (cur.billet ?? 0) + r.billet;
      cur.orders.add(r.order);
      map.set(r.mat, cur);
    });
    return [...map.values()].map(x => ({...x,
      ton: x.ton === null ? null : Number(x.ton.toFixed(2)),
      billet: x.billet === null ? null : Number(x.billet.toFixed(2)),
      orders: x.orders.size}))
      .sort((a, b) => (b.billet ?? -1) - (a.billet ?? -1));
  }, [rows]);

  return <div className="rp">
    {/* 2026-12-22 前后承接：本页「未产需棒」是现货平衡（当日）的扣减项。
        入口常驻页头之前，按型材/按棒量两个口径视图都能直接点到；
        与现货平衡页「← 上一环节：未产订单余量」互为对向。 */}
    <div className="doc-chain-links rp-chain-links"><a href="#/page/spot-balance">拿着这些需棒量去看当日现货缺口 →</a></div>
    <header className="rp-head">
      <div>
        <p className="eyebrow">PL-02 · 计划与备料</p>
        <h1>未产订单型材与棒量</h1>
        <p className="rp-sub">已接单还没投产的余量，两个口径一起看：客户要的是<b>型材</b>（多少支、多少吨），采购要备的是<b>棒</b>（多少吨铝棒）。棒量 = 型材吨 ÷ 成品率，不是按 1:1 估——用 1:1 会少买 14%。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="未产余量概况">
        <div><span>未产订单</span><strong>{rows.length} 张</strong><small>{pcsAll.toLocaleString()} 支未交</small></div>
        <div><span>未产型材</span><strong>{tonAll === null ? '—' : `${tonAll.toFixed(1)} 吨`}</strong><small>{tonAll === null ? '缺单支重，无法折算' : '按单支重 × 支数'}</small></div>
        <div><span>折棒量</span><strong>{billetAll === null ? '—' : `${billetAll.toFixed(1)} 吨`}</strong><small>{billetAll === null ? '缺单支重与标准成品率' : '÷ 标准成品率'}</small></div>
        <div><span>最晚交期</span><strong>{rows.map(r => r.due).filter(Boolean).sort().at(-1) || '—'}</strong><small>未排产 {rows.filter(r => r.state === '未排产').length} 张需先排</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="口径切换">
        <button type="button" className="rp-chip" aria-pressed={view === 'profile'} onClick={() => { setView('profile'); setPage(1); }}>按型材<strong>{tonAll === null ? '—' : `${tonAll.toFixed(0)} 吨`}</strong></button>
        <button type="button" className="rp-chip" aria-pressed={view === 'billet'} onClick={() => { setView('billet'); setPage(1); }}>按棒量<strong>{billetAll === null ? '—' : `${billetAll.toFixed(0)} 吨`}</strong></button>
      </div>
      <SendToStats page="未产订单余量" source="客户订单" label={view === "billet" ? "按棒量" : "按型材 · " + state} />
      {view === 'profile' && <>
        <div className="rp-chips" role="group" aria-label="按状态筛选">
          {['全部', '未排产', '已排产未开工', '在制未完成'].map(s => <button type="button" key={s} className="rp-chip" aria-pressed={state === s}
            onClick={() => { setState(s); setPage(1); }}>{s}<strong>{s === '全部' ? rows.length : rows.filter(r => r.state === s).length}</strong></button>)}
        </div>
        <label className="rp-search">查订单 / 客户 / 规格
          <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="查订单号 / 申请单号 / 规格" />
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
              <tbody>{visible.map(r => <tr key={r.id} className={current && r.id === current.id ? 'is-selected' : ''}>
                <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.order || '—'}</button></td>
                <td>{r.customer || '—'}</td>
                <td>{r.spec || '—'}</td>
                <td className="is-num">{r.pcs || '—'}</td>
                <td className="is-num">{r.ton === null ? '—' : r.ton}</td>
                <td className="is-num">{r.yield === null ? '—' : `${(r.yield * 100).toFixed(1)}%`}</td>
                <td className="is-num">{r.billet === null ? '—' : r.billet}</td>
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
                <td className="is-num">{m.pcs || '—'}</td>
                <td className="is-num">{m.ton === null ? '—' : m.ton}</td>
                <td className="is-num">{m.billet === null ? '—' : m.billet}</td>
                <td className="is-num">{m.billet === null || !billetAll ? '—' : `${Math.round(m.billet / billetAll * 100)}%`}</td>
              </tr>)}</tbody>
            </table>
          )}
          {loading && <p className="empty-state">正在读取未产需求…</p>}
          {!loading && err && <p className="empty-state">读取失败：{err}（未用本地假数据替代）</p>}
          {!loading && !err && view === 'profile' && !visible.length && <p className="empty-state">当前筛选没有未产订单。</p>}
        </div>
        {view === 'profile' && <Pager page={pageNo} pages={pages} total={filtered.length} size={PAGE} unit="张" label="未产订单分页" onChange={setPage} />}
        {view === 'billet' && <p className="rp-muted">棒量合计 {billetAll === null ? '—（缺单支重与标准成品率，无法折算）' : `${billetAll.toFixed(1)} 吨`}：采购按这个数备棒，再扣在途与安全库存才是建议采购量。</p>}
      </section>

      <aside className="rp-detail" aria-label="换算与说明">
        <header className="rp-detail-head"><small>{view === 'profile' && current ? `${current.order || '—'} · ${current.customer || '客户未提供'}` : '按材质汇总'}</small><strong>{view === 'profile' && current ? (current.spec || '规格未提供') : '棒量口径'}</strong></header>

        {view === 'profile' ? (current ? <>
          <dl className="rp-facts">
            <div><dt>未交支数</dt><dd>{current.pcs ? `${current.pcs} 支` : '—'}</dd></div>
            <div><dt>单支重</dt><dd>{current.kgPer === null ? '—（未建档）' : `${current.kgPer} kg`}</dd></div>
            <div><dt>型材吨</dt><dd>{current.ton === null ? '—' : `${current.ton} 吨`}</dd></div>
            <div><dt>成品率</dt><dd>{current.yield === null ? '—（未维护标准）' : `${(current.yield * 100).toFixed(1)}%`}</dd></div>
            <div><dt>折棒量</dt><dd>{current.billet === null ? '—' : `${current.billet} 吨`}</dd></div>
            <div><dt>交期</dt><dd>{current.due || '—'}</dd></div>
          </dl>
          <div className="rp-block">
            <p className="rp-block-head"><strong>怎么算出来的</strong><small>两步</small></p>
            {current.ton === null || current.billet === null
              ? <>
                  <p className="rp-formula">缺单支重或标准成品率，型材吨与折棒量都不计算——不用估算值填充，也不用 1:1 代替。</p>
                  {!editing && current.kgPer === null && (
                    <button type="button" className="button primary" onClick={openForm}>为物料 {current.materialCode || '—'} 设置单支重</button>
                  )}
                  {editing && <div className="rp-form">
                    <label>单支重（kg/支）<input inputMode="decimal" value={form.kg} onChange={e => setForm({...form, kg: e.target.value})} placeholder="如 2.42" /></label>
                    <label>生效日<input type="date" value={form.from} onChange={e => setForm({...form, from: e.target.value})} /></label>
                    <div>
                      <button type="button" className="button primary" disabled={saving} onClick={saveWeight}>{saving ? '保存中…' : '保存'}</button>
                      <button type="button" className="button" disabled={saving} onClick={() => setEditing(false)}>取消</button>
                    </div>
                  </div>}
                  {msg && <p className="rp-muted" role="status">{msg}</p>}
                </>
              : <p className="rp-formula">
                  型材吨 = {current.pcs} 支 × {current.kgPer} kg ÷ 1000 = <b>{current.ton} 吨</b><br />
                  折棒量 = {current.ton} ÷ {(current.yield * 100).toFixed(1)}% = <b>{current.billet} 吨</b>
                </p>}
            <p className="rp-muted">成品率来自工艺标准（product_yield_standard），不是常数。用 1:1 估会少买棒料。</p>
          </div>
        </> : <p className="rp-muted">未选中需求行。</p>) : <>
          <dl className="rp-facts">
            {byMat.map(m => <div key={m.mat}><dt>{m.mat}</dt><dd>{m.billet} 吨 / {m.orders} 张</dd></div>)}
          </dl>
          <div className="rp-block">
            <p className="rp-block-head"><strong>这些数怎么用</strong><small>备料</small></p>
            <p className="rp-formula">棒量合计 <b>{billetAll === null ? '—（缺单支重与标准成品率，无法折算）' : `${billetAll.toFixed(1)} 吨`}</b> − 在途 − 安全库存 = 建议采购量。在途与库存要看 <a className="rp-link" href="#/page/spot-balance">现货平衡（当日）→</a> 与库存页，不能只看本页。</p>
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
