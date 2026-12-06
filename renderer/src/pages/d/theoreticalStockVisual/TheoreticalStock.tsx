// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 理论订单库存：订单专用料"账上应该还有多少" = 已完工入库 − 已发货。
// 再与实际占用（按批次挂在该订单上的量）比，差异≠0 就说明有挪用、未入库或发货记错。
const ROWS = [
  {id: 'T1', order: 'XS-2026-041', customer: '华辰建材', product: '6063 型材 6m', made: 30, shipped: 18, actual: 12, batches: [['XS-2026-041-01', 12]]},
  {id: 'T2', order: 'XS-2026-044', customer: '金鹏门窗', product: '6063 型材 6m', made: 22, shipped: 4, actual: 16, batches: [['XS-2026-044-01', 10], ['XS-2026-044-02', 6]]},
  {id: 'T3', order: 'XS-2026-045', customer: '华辰建材', product: '6005 型材 6.5m', made: 12, shipped: 3, actual: 9, batches: [['XS-2026-045-01', 9]]},
  {id: 'T4', order: 'XS-2026-047', customer: '明远幕墙', product: '6061 型材 6m', made: 8, shipped: 0, actual: 6, batches: [['XS-2026-047-01', 6]]},
  {id: 'T5', order: 'XS-2026-049', customer: '明远幕墙', product: '6061 型材 6m', made: 14, shipped: 9, actual: 5, batches: [['XS-2026-049-01', 5]]},
  {id: 'T6', order: 'XS-2026-051', customer: '恒达铝业', product: '6063 型材 6m', made: 18, shipped: 18, actual: 0, batches: []},
  {id: 'T7', order: 'XS-2026-052', customer: '恒达铝业', product: '6063 型材 6m', made: 10, shipped: 4, actual: 4, batches: [['XS-2026-052-01', 4]]},
  {id: 'T8', order: 'XS-2026-056', customer: '恒达铝业', product: '6061 型材 6m', made: 16, shipped: 10, actual: 9, batches: [['XS-2026-056-01', 9]]},
  {id: 'T9', order: 'XS-2026-058', customer: '华辰建材', product: '6063 型材 6m', made: 20, shipped: 20, actual: 2, batches: [['XS-2026-058-01', 2]]},
  {id: 'T10', order: 'XS-2026-060', customer: '恒达铝业', product: '6063 型材 6m', made: 24, shipped: 12, actual: 12, batches: [['XS-2026-060-01', 12]]},
];

const PAGE = 10;

export default function TheoreticalStock() {
  const [onlyDiff, setOnlyDiff] = useWorkspaceState('ts.onlydiff.v1', false);
  const [keyword, setKeyword] = useWorkspaceState('ts.kw.v1', '');
  const [selected, setSelected] = useWorkspaceState('ts.sel.v1', 'T1');
  const [page, setPage] = useState(1);

  const rows = useMemo(() => ROWS.map(r => ({
    ...r,
    theory: r.made - r.shipped,
    diff: (r.made - r.shipped) - r.actual,
  })), []);
  const diffRows = rows.filter(r => r.diff !== 0);
  const filtered = useMemo(() => rows.filter(r => {
    if (onlyDiff && r.diff === 0) return false;
    const kw = keyword.trim().toLowerCase();
    return !kw || [r.order, r.customer, r.product].join(' ').toLowerCase().includes(kw);
  }), [rows, onlyDiff, keyword]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const current = filtered.find(r => r.id === selected) || filtered[0] || rows[0];

  const shortTotal = rows.reduce((s, r) => s + (r.diff > 0 ? r.diff : 0), 0);
  const overTotal = rows.reduce((s, r) => s + (r.diff < 0 ? -r.diff : 0), 0);

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">PL-03 · 订单专用料</p>
        <h1>理论订单库存</h1>
        <p className="rp-sub">订单专用料"账上应该还有多少"：<b>已完工入库 − 已发货</b>。再与按批次实际挂在该订单上的量比，差异≠0 只有三种原因——被挪用、未入库、发货记错。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="理论库存概况">
        <div><span>订单</span><strong>{rows.length} 张</strong><small>有专用料挂账</small></div>
        <div><span>理论结存</span><strong>{rows.reduce((s, r) => s + r.theory, 0)} 托</strong><small>已入库 − 已发货</small></div>
        <div><span>账面缺口</span><strong>{shortTotal} 托</strong><small>理论有、实际无</small></div>
        <div><span>账面多余</span><strong>{overTotal} 托</strong><small>实际比理论多</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <SendToStats page="理论订单库存" source="库存" label={onlyDiff ? "只看有差异" : "全部客户"} />
      <button type="button" className="rp-chip" aria-pressed={onlyDiff} onClick={() => { setOnlyDiff(!onlyDiff); setPage(1); }}>只看有差异<strong>{diffRows.length}</strong></button>
      <label className="rp-search">查订单 / 客户 / 产品
        <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="如 XS-2026-044、金鹏" />
      </label>
      <span className="rp-muted">差异 = 理论结存 − 实际占用；正数是少了，负数是多了。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '14%'}} /><col style={{width: '12%'}} /><col style={{width: '17%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '13%'}} /></colgroup>
            <thead><tr><th>订单</th><th>客户</th><th>产品</th><th>已入库</th><th>已发货</th><th>理论结存</th><th>实际占用</th><th>差异</th></tr></thead>
            <tbody>{visible.map(r => <tr key={r.id} className={`${r.id === current.id ? 'is-selected' : ''}${r.diff !== 0 ? ' is-bad' : ''}`}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.order}</button></td>
              <td>{r.customer}</td>
              <td>{r.product}</td>
              <td className="is-num">{r.made}</td>
              <td className="is-num">{r.shipped}</td>
              <td className="is-num">{r.theory}</td>
              <td className="is-num">{r.actual}</td>
              <td className={`is-num ${r.diff > 0 ? 'is-neg' : r.diff < 0 ? 'is-pos' : ''}`}>
                {r.diff === 0 ? <span className="rp-tag is-ok">平</span> : `${r.diff > 0 ? '−' : '+'}${Math.abs(r.diff)} 托`}
              </td>
            </tr>)}</tbody>
          </table>
          {!visible.length && <p className="empty-state">当前筛选没有记录。</p>}
        </div>
        <Pager page={pageNo} pages={pages} total={filtered.length} size={PAGE} unit="张" label="理论库存分页" onChange={setPage} />
      </section>

      <aside className="rp-detail" aria-label="差异归因">
        <header className="rp-detail-head"><small>{current.customer} · {current.product}</small><strong>{current.order}</strong></header>
        <dl className="rp-facts">
          <div><dt>已完工入库</dt><dd>{current.made} 托</dd></div>
          <div><dt>已发货</dt><dd>{current.shipped} 托</dd></div>
          <div><dt>理论结存</dt><dd>{current.theory} 托</dd></div>
          <div><dt>实际占用</dt><dd>{current.actual} 托</dd></div>
          <div><dt>差异</dt><dd>{current.diff === 0 ? '0（平）' : `${current.diff > 0 ? '少' : '多'} ${Math.abs(current.diff)} 托`}</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>这个差异怎么解释</strong><small>{current.diff === 0 ? '无需处置' : '三种可能'}</small></p>
          {current.diff === 0 ? <p className="rp-muted">理论结存与实际占用一致，说明该订单的料没被挪用也没记错。</p> : <p className="rp-formula">
            {current.diff > 0
              ? <>理论有 {current.theory} 托、实际只挂 {current.actual} 托，<b>少了 {current.diff} 托</b>：<br />① 被别的订单挪用；② 已完工但没入库；③ 发货多记。</>
              : <>实际挂 {current.actual} 托、理论只 {current.theory} 托，<b>多了 {-current.diff} 托</b>：<br />① 入库多记；② 发货少记；③ 别的订单的料挂到这张订单上。</>}
          </p>}
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>挂在这张订单上的批次</strong><small>{current.batches.length} 批</small></p>
          {current.batches.length
            ? <ul className="rp-facts" style={{border: 0, padding: 0}}>{current.batches.map(([no, qty]) => <div key={no}><dt>{no}</dt><dd>{qty} 托</dd></div>)}</ul>
            : <p className="rp-muted">没有任何批次挂在这张订单上——若理论结存&gt;0，先查是不是入库没挂订单。</p>}
        </div>

        {current.diff !== 0 && <p className="rp-warn"><Warning size={15} />差异先查单据再定责：本页只反映差额，不自动调账；确属实物差走盘点，单据错走更正。</p>}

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
      </aside>
    </div>
  </div>;
}
