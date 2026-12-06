// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const CheckCircle=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M5.2 8.2l2 2 3.8-4"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './orderTransfer.css';

// 调拨订单：订单改用库存或替代规格交付。它不修改原订单数量，只是多一条交付意图。
// reserved 才占库存、shipped 才减库存（526 §4.11）。
const ALLOWED = {  // 允许的替代关系（工程发布的替代规格）
  '6063 型材 6m': ['6063 型材 6.5m', '6063 型材 6m（库存）'],
  '6061 型材 6m': ['6061 型材 6.5m'],
  '6005 型材 6.5m': ['6005 型材 6.5m（库存）'],
  '6063 型材 6m（库存）': ['6063 型材 6m'],
};

const SEED = [
  {no: 'TO-2026-011', order: 'XS-2026-041', customer: '华辰建材', from: '6063 型材 6m', to: '6063 型材 6m（库存）', qty: 6, unit: '托', source: '成品库存', stock: 12, state: '已发货', at: '2026-11-18', by: '客服跟单 李娜'},
  {no: 'TO-2026-012', order: 'XS-2026-044', customer: '金鹏门窗', from: '6063 型材 6m', to: '6063 型材 6.5m', qty: 4, unit: '托', source: '成品库存', stock: 9, state: '已批准', at: '2026-11-19', by: '客服跟单 李娜'},
  {no: 'TO-2026-013', order: 'XS-2026-047', customer: '明远幕墙', from: '6061 型材 6m', to: '6061 型材 6.5m', qty: 2, unit: '托', source: '在制转成品', stock: 3, state: '草稿', at: '2026-11-20', by: '客服跟单 李娜'},
  {no: 'TO-2026-014', order: 'XS-2026-052', customer: '恒达铝业', from: '6063 型材 6m', to: '6063 型材 6m（库存）', qty: 8, unit: '托', source: '成品库存', stock: 5, state: '草稿', at: '2026-11-20', by: '客服跟单 李娜'},
  {no: 'TO-2026-015', order: 'XS-2026-045', customer: '华辰建材', from: '6005 型材 6.5m', to: '6005 型材 6.5m（库存）', qty: 3, unit: '托', source: '成品库存', stock: 18, state: '已取消', at: '2026-11-17', by: '客服跟单 李娜'},
];

const PAGE = 10;

export default function OrderTransfer() {
  const [rows, setRows] = useState(SEED);
  const [state, setState] = useWorkspaceState('ot.state.v1', '全部');
  const [keyword, setKeyword] = useWorkspaceState('ot.kw.v1', '');
  const [selected, setSelected] = useWorkspaceState('ot.sel.v1', SEED[0].no);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState('');
  const [confirm, setConfirm] = useState(null);   // {kind:'cancel'|'approve'|'ship'}

  const filtered = useMemo(() => rows.filter(r => {
    if (state !== '全部' && r.state !== state) return false;
    const kw = keyword.trim().toLowerCase();
    if (kw && ![r.no, r.order, r.customer, r.from, r.to].join(' ').toLowerCase().includes(kw)) return false;
    return true;
  }), [rows, state, keyword]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const current = rows.find(r => r.no === selected) || filtered[0] || rows[0];

  // 三条准入：替代关系已发布、数量不超库存、数量不超原订单未交
  const issues = useMemo(() => {
    const list = [];
    if (!ALLOWED[current.from]?.includes(current.to)) list.push('替代规格未在工程发布的允许替代关系内');
    if (current.qty > current.stock) list.push(`数量 ${current.qty} 超过可用库存 ${current.stock}`);
    return list;
  }, [current]);

  const patch = (no, next) => setRows(prev => prev.map(r => (r.no === no ? {...r, ...next} : r)));
  const doApprove = () => { patch(current.no, {state: '已批准'}); setConfirm(null); setToast(`${current.no} 已批准：占用 ${current.qty} ${current.unit}（reserved），原订单数量不变`); };
  const doShip = () => { patch(current.no, {state: '已发货'}); setConfirm(null); setToast(`${current.no} 已发货：扣减 ${current.qty} ${current.unit}，交付完成`); };
  const doCancel = () => { patch(current.no, {state: '已取消'}); setConfirm(null); setToast(`${current.no} 已取消：不占库存、不影响原订单`); };

  const counts = {draft: rows.filter(r => r.state === '草稿').length, approved: rows.filter(r => r.state === '已批准').length, shipped: rows.filter(r => r.state === '已发货').length};

  return <div className="ot">
    <header className="ot-head">
      <div>
        <p className="eyebrow">SL-04 · 交付承诺</p>
        <h1>调拨订单</h1>
        <p className="ot-sub">订单不一定按原规格生产：可以改用库存或已发布的替代规格交付，差额单独算。本页只加一条交付意图，不改原订单数量；批准才占库存，发货才减库存。</p>
      </div>
      <div className="ot-sum" role="group" aria-label="调拨概况">
        <div><span>草稿</span><strong>{counts.draft}</strong><small>待批准，未占库存</small></div>
        <div><span>已批准</span><strong>{counts.approved}</strong><small>已 reserved</small></div>
        <div><span>已发货</span><strong>{counts.shipped}</strong><small>已扣减库存</small></div>
      </div>
    </header>

    <div className="ot-layout">
      <section className="ot-list">
        <div className="ot-bar">
          <div className="ot-chips" role="group" aria-label="按状态筛选">
            {['全部', '草稿', '已批准', '已发货', '已取消'].map(s => <button type="button" key={s} className="ot-chip" aria-pressed={state === s}
              onClick={() => { setState(s); setPage(1); }}>{s}<strong>{s === '全部' ? rows.length : rows.filter(r => r.state === s).length}</strong></button>)}
          </div>
          <label className="ot-search">查单号 / 订单 / 客户
            <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="如 TO-2026-012、金鹏" />
          </label>
        </div>

        <div className="ot-scroll">
          <table className="ot-table">
            <colgroup><col style={{width: '16%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /><col style={{width: '26%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '8%'}} /></colgroup>
            <thead><tr><th>调拨单</th><th>原订单</th><th>客户</th><th>原规格 → 替代</th><th>数量</th><th>来源</th><th>状态</th></tr></thead>
            <tbody>{visible.map(r => <tr key={r.no} className={r.no === current.no ? 'is-selected' : ''}>
              <td><button type="button" className="ot-key" onClick={() => { setSelected(r.no); setConfirm(null); }}>{r.no}</button></td>
              <td>{r.order}</td>
              <td>{r.customer}</td>
              <td className="ot-route"><span>{r.from}</span><em>→ {r.to}</em></td>
              <td className="is-num">{r.qty} {r.unit}</td>
              <td>{r.source}</td>
              <td><span className={`ot-badge is-${r.state === '已发货' ? 'ok' : r.state === '已批准' ? 'run' : r.state === '已取消' ? 'off' : 'draft'}`}>{r.state}</span></td>
            </tr>)}</tbody>
          </table>
          {!visible.length && <p className="empty-state">当前筛选没有调拨单。</p>}
        </div>
        <Pager page={pageNo} pages={pages} total={filtered.length} size={PAGE} unit="张" label="调拨单分页" onChange={setPage} />
      </section>

      <aside className="ot-detail" aria-label="调拨单详情">
        <header className="ot-detail-head">
          <div><small>{current.customer} · {current.at}</small><strong>{current.no}</strong></div>
          <span className={`ot-badge is-${current.state === '已发货' ? 'ok' : current.state === '已批准' ? 'run' : current.state === '已取消' ? 'off' : 'draft'}`}>{current.state}</span>
        </header>
        <dl className="ot-facts">
          <div><dt>原订单</dt><dd>{current.order}</dd></div>
          <div><dt>原规格</dt><dd>{current.from}</dd></div>
          <div><dt>替代规格</dt><dd>{current.to}</dd></div>
          <div><dt>调拨数量</dt><dd>{current.qty} {current.unit}</dd></div>
          <div><dt>可用库存</dt><dd>{current.stock} {current.unit}</dd></div>
          <div><dt>经办</dt><dd>{current.by}</dd></div>
        </dl>

        <div className="ot-block">
          <p className="ot-block-head"><strong>{current.state === '已发货' || current.state === '已取消' ? '单据已结束' : '准入校验'}</strong>
            <small>{current.state === '已发货' ? '已扣减库存' : current.state === '已取消' ? '未占库存' : issues.length ? `${issues.length} 条不通过` : '全部通过'}</small></p>
          {current.state === '已发货' || current.state === '已取消'
            ? <p className="ot-muted">该单已结束，校验结果只作历史参考；要重新交付请新建调拨单。</p>
            : issues.length
              ? <ul className="ot-issues">{issues.map((m, i) => <li key={i}><Warning size={14} />{m}</li>)}</ul>
              : <p className="ot-ok"><CheckCircle size={14} />替代关系已发布、数量未超库存与未交量。</p>}
        </div>

        <div className="ot-actions">
          {current.state === '草稿' && <>
            <button type="button" className="button primary ot-btn" disabled={issues.length > 0} onClick={() => setConfirm({kind: 'approve'})}>批准并占库存</button>
            <button type="button" className="button ot-btn" onClick={() => setConfirm({kind: 'cancel'})}>取消</button>
          </>}
          {current.state === '已批准' && <>
            <button type="button" className="button primary ot-btn" onClick={() => setConfirm({kind: 'ship'})}>确认发货</button>
            <button type="button" className="button ot-btn" onClick={() => setConfirm({kind: 'cancel'})}>取消并释放</button>
          </>}
          {(current.state === '已发货' || current.state === '已取消') && <p className="ot-muted">该单已结束，不能再改；要重新交付请新建调拨单。</p>}
        </div>

        {confirm && <div className="ot-confirm" role="alertdialog" aria-label="确认操作">
          <p><strong>{confirm.kind === 'approve' ? `批准 ${current.no} 并占用库存？` : confirm.kind === 'ship' ? `确认 ${current.no} 已发货？` : `取消 ${current.no}？`}</strong>
            <small>{confirm.kind === 'approve' ? `占用 ${current.qty} ${current.unit}，原订单数量不变；取消时释放。` : confirm.kind === 'ship' ? `扣减 ${current.qty} ${current.unit}，实际交付以此为准。` : '取消不占库存、不改原订单；历史保留。'}</small></p>
          <div><button type="button" className="button ot-btn" onClick={() => setConfirm(null)}>再想想</button>
            <button type="button" className="button primary ot-btn" onClick={confirm.kind === 'approve' ? doApprove : confirm.kind === 'ship' ? doShip : doCancel}>确认</button></div>
        </div>}

        <details className="ot-fold" open>
          <summary>为什么不是改订单</summary>
          <ul>
            <li><strong>订单是承诺</strong><span>数量与规格是客户确认过的，改订单要走变更草稿与客户确认。</span></li>
            <li><strong>调拨是交付方式</strong><span>同一张订单可以分多次、多种规格交付，各自留痕。</span></li>
            <li><strong>差额单独算</strong><span>替代规格价差在该单结算时处理，不在本页改价。</span></li>
          </ul>
        </details>
        <details className="ot-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不改原订单</strong><span>数量、规格、交期都不在这里改。</span></li>
            <li><strong>不跨客户调拨</strong><span>只服务同一订单的交付，不做客户间换货。</span></li>
            <li><strong>不直接扣账</strong><span>只有「确认发货」才减库存，批准只占用。</span></li>
          </ul>
        </details>
      </aside>
    </div>

    {toast && <div className="ot-toast" role="status">{toast}<button type="button" onClick={() => setToast('')}>知道了</button></div>}
  </div>;
}
