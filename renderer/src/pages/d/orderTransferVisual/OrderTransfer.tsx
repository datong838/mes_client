// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useCallback, useEffect, useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const CheckCircle=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M5.2 8.2l2 2 3.8-4"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './orderTransfer.css';

// 订单替代交付（原菜单名「调拨订单」2026-12-22 更名）：订单改用库存或替代规格交付。它不修改原订单数量，只是多一条交付意图。
// reserved 才占库存、shipped 才减库存（526 §4.11）。
//
// 数据来源（真实端点，无任何本地假数据）：
//   列表 GET  /api/tnet/order-transfer/list
//   批准 POST /api/tnet/order-transfer/approve  （draft → approved，占库存）
//   发货 POST /api/tnet/order-transfer/ship     （approved → shipped）
//   取消 POST /api/tnet/order-transfer/cancel   （draft/approved → cancelled）
// 准入校验（替代关系是否已发布、数量是否超库存）由后端判定，前端只显示结果。
// 库存查不到时 stockAvailable 为 null → 显示 —，不用 0 冒充。
const API = '/api/tnet/order-transfer';

const PAGE = 10;

const STATUS_TEXT = {draft: '草稿', approved: '已批准', shipped: '已发货', cancelled: '已取消'};
const SOURCE_TEXT = {stock: '成品库存', wip: '在制转成品'};
const badgeOf = s => (s === 'shipped' ? 'ok' : s === 'approved' ? 'run' : s === 'cancelled' ? 'off' : 'draft');

export default function OrderTransfer() {
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({draft: 0, approved: 0, shipped: 0, cancelled: 0});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [state, setState] = useWorkspaceState('ot.state.v1', '全部');
  const [keyword, setKeyword] = useWorkspaceState('ot.kw.v1', '');
  const [selected, setSelected] = useWorkspaceState('ot.sel.v1', '');
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState('');
  const [confirm, setConfirm] = useState(null);   // {kind:'cancel'|'approve'|'ship'}

  const load = useCallback(() => {
    setLoading(true); setErr('');
    return fetch(`${API}/list?pageSize=200`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        const list = (d.items || []).map(x => ({...x, key: x.transferNo || x.id}));
        setRows(list);
        setCounts(d.counts || {draft: 0, approved: 0, shipped: 0, cancelled: 0});
        if (list.length && !list.some(r => r.key === selected)) setSelected(list[0].key);
      })
      .catch(e => setErr(String(e.message || e)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const filtered = useMemo(() => rows.filter(r => {
    const want = state === '全部' ? '' : state === '草稿' ? 'draft' : state === '已批准' ? 'approved' : state === '已发货' ? 'shipped' : 'cancelled';
    if (want && r.status !== want) return false;
    const kw = keyword.trim().toLowerCase();
    if (kw && ![r.transferNo, r.orderNo, r.customerOrderNo, r.customerCode, r.fromSpec, r.toSpec].join(' ').toLowerCase().includes(kw)) return false;
    return true;
  }), [rows, state, keyword]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const current = rows.find(r => r.key === selected) || filtered[0] || rows[0] || null;

  const act = async (kind) => {
    if (!current) return;
    const path = kind === 'approve' ? 'approve' : kind === 'ship' ? 'ship' : 'cancel';
    setBusy(true);
    try {
      const body = kind === 'cancel' ? {id: current.transferNo, reason: '页面取消'} : {id: current.transferNo};
      const r = await fetch(`${API}/${path}`, {
        method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.message || `HTTP ${r.status}`);
      setToast(kind === 'approve'
        ? `${current.transferNo} 已批准：占用 ${current.qty} ${current.uom || ''}（reserved），原订单数量不变`
        : kind === 'ship'
          ? `${current.transferNo} 已发货：扣减 ${current.qty} ${current.uom || ''}，交付完成`
          : `${current.transferNo} 已取消：不占库存、不影响原订单`);
      setConfirm(null);
      await load();
    } catch (e) {
      setToast(`操作失败：${e.message || e}`);
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  };

  return <div className="ot">
    {/* 2026-12-22 G-WH-2 拍板归销售链（SAL-04 段）：补页内前后环节入口（全站 .doc-chain-links 范式）。
        上游=订单与批次交付（SAL-03，原订单在这确认）；下游=发货拣配出库（WH-04，批准后的库存扣减在交付执行）。 */}
    <div className="doc-chain-links ot-chain-links"><a href="#/page/sales-orders">← 上一环节：订单与批次交付</a><a href="#/page/shipping">下一环节：发货通知与拣配出库 →</a></div>
    <header className="ot-head">
      <div>
        <p className="eyebrow">SL-04 · 交付承诺</p>
        <h1>订单替代交付</h1>
        <p className="ot-sub">订单不一定按原规格生产：可以改用库存或已发布的替代规格交付，差额单独算。本页只加一条交付意图，不改原订单数量；批准才占库存，发货才减库存。</p>
      </div>
      <div className="ot-sum" role="group" aria-label="替代交付概况">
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
              onClick={() => { setState(s); setPage(1); }}>{s}<strong>{s === '全部' ? rows.length : s === '草稿' ? counts.draft : s === '已批准' ? counts.approved : s === '已发货' ? counts.shipped : counts.cancelled}</strong></button>)}
          </div>
          <label className="ot-search">查单号 / 订单 / 客户
            <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="查单号 / 订单号 / 客户编码" />
          </label>
        </div>

        <div className="ot-scroll">
          <table className="ot-table">
            <colgroup><col style={{width: '16%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /><col style={{width: '26%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '8%'}} /></colgroup>
            <thead><tr><th>替代交付单</th><th>原订单</th><th>客户</th><th>原规格 → 替代</th><th>数量</th><th>来源</th><th>状态</th></tr></thead>
            <tbody>{visible.map(r => <tr key={r.key} className={current && r.key === current.key ? 'is-selected' : ''}>
              <td><button type="button" className="ot-key" onClick={() => { setSelected(r.key); setConfirm(null); }}>{r.transferNo}</button></td>
              <td>{r.orderNo}</td>
              <td>{r.customerCode || '—'}</td>
              <td className="ot-route"><span>{r.fromSpec || '—'}</span><em>→ {r.toSpec || '—'}</em></td>
              <td className="is-num">{r.qty === null ? '—' : `${r.qty} ${r.uom || ''}`}</td>
              <td>{SOURCE_TEXT[r.sourceKind] || r.sourceKind || '—'}</td>
              <td><span className={`ot-badge is-${badgeOf(r.status)}`}>{STATUS_TEXT[r.status] || r.status}</span></td>
            </tr>)}</tbody>
          </table>
          {loading && <p className="empty-state">正在读取替代交付单…</p>}
          {!loading && err && <p className="empty-state">读取失败：{err}（未用本地假数据替代）</p>}
          {!loading && !err && !visible.length && <p className="empty-state">当前筛选没有替代交付单。</p>}
        </div>
        <Pager page={pageNo} pages={pages} total={filtered.length} size={PAGE} unit="张" label="替代交付单分页" onChange={setPage} />
      </section>

      <aside className="ot-detail" aria-label="替代交付单详情">
        {!current && <p className="ot-muted">未选中替代交付单。</p>}
        {current && <>
        <header className="ot-detail-head">
          <div><small>{current.customerCode || '客户编码未提供'} · {String(current.createdAt || '').slice(0, 10) || '—'}</small><strong>{current.transferNo}</strong></div>
          <span className={`ot-badge is-${badgeOf(current.status)}`}>{STATUS_TEXT[current.status] || current.status}</span>
        </header>
        <dl className="ot-facts">
          <div><dt>原订单</dt><dd>{current.orderNo}</dd></div>
          <div><dt>原规格</dt><dd>{current.fromSpec || '—'}</dd></div>
          <div><dt>替代规格</dt><dd>{current.toSpec || '—'}</dd></div>
          <div><dt>交付数量</dt><dd>{current.qty === null ? '—' : `${current.qty} ${current.uom || ''}`}</dd></div>
          <div><dt>可用库存</dt><dd>{current.stockAvailable === null ? '—（该规格无库存余额记录）' : `${current.stockAvailable} ${current.uom || ''}`}</dd></div>
          <div><dt>占库凭据</dt><dd>{current.reserveRef || '—'}</dd></div>
        </dl>

        <div className="ot-block">
          <p className="ot-block-head"><strong>{current.status === 'shipped' || current.status === 'cancelled' ? '单据已结束' : '准入校验'}</strong>
            <small>{current.status === 'shipped' ? '已扣减库存' : current.status === 'cancelled' ? '未占库存' : current.stockAvailable === null ? '库存未知' : '后端校验通过'}</small></p>
          {current.status === 'shipped' || current.status === 'cancelled'
            ? <p className="ot-muted">该单已结束，校验结果只作历史参考；要重新交付请新建替代交付单。</p>
            : current.stockAvailable === null
              ? <ul className="ot-issues"><li><Warning size={14} />该规格在库存平衡表中没有余额记录，可用库存未知；批准时会再复核一次。</li></ul>
              : <p className="ot-ok"><CheckCircle size={14} />替代关系已发布、数量未超库存。</p>}
        </div>

        <div className="ot-actions">
          {current.status === 'draft' && <>
            <button type="button" className="button primary ot-btn" disabled={busy} onClick={() => setConfirm({kind: 'approve'})}>批准并占库存</button>
            <button type="button" className="button ot-btn" disabled={busy} onClick={() => setConfirm({kind: 'cancel'})}>取消</button>
          </>}
          {current.status === 'approved' && <>
            <button type="button" className="button primary ot-btn" disabled={busy} onClick={() => setConfirm({kind: 'ship'})}>确认发货</button>
            <button type="button" className="button ot-btn" disabled={busy} onClick={() => setConfirm({kind: 'cancel'})}>取消并释放</button>
          </>}
          {(current.status === 'shipped' || current.status === 'cancelled') && <p className="ot-muted">该单已结束，不能再改；要重新交付请新建替代交付单。</p>}
        </div>

        {confirm && <div className="ot-confirm" role="alertdialog" aria-label="确认操作">
          <p><strong>{confirm.kind === 'approve' ? `批准 ${current.transferNo} 并占用库存？` : confirm.kind === 'ship' ? `确认 ${current.transferNo} 已发货？` : `取消 ${current.transferNo}？`}</strong>
            <small>{confirm.kind === 'approve' ? `占用 ${current.qty} ${current.uom || ''}，原订单数量不变；取消时释放。` : confirm.kind === 'ship' ? `扣减 ${current.qty} ${current.uom || ''}，实际交付以此为准。` : '取消不占库存、不改原订单；历史保留。'}</small></p>
          <div><button type="button" className="button ot-btn" disabled={busy} onClick={() => setConfirm(null)}>再想想</button>
            <button type="button" className="button primary ot-btn" disabled={busy} onClick={() => act(confirm.kind)}>{busy ? '处理中…' : '确认'}</button></div>
        </div>}

        <details className="ot-fold" open>
          <summary>为什么不是改订单</summary>
          <ul>
            <li><strong>订单是承诺</strong><span>数量与规格是客户确认过的，改订单要走变更草稿与客户确认。</span></li>
            <li><strong>替代交付是交付方式</strong><span>同一张订单可以分多次、多种规格交付，各自留痕。</span></li>
            <li><strong>差额单独算</strong><span>替代规格价差在该单结算时处理，不在本页改价。</span></li>
          </ul>
        </details>
        <details className="ot-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不改原订单</strong><span>数量、规格、交期都不在这里改。</span></li>
            <li><strong>不跨客户替代</strong><span>只服务同一订单的交付，不做客户间换货。</span></li>
            <li><strong>不直接扣账</strong><span>只有「确认发货」才减库存，批准只占用。</span></li>
          </ul>
        </details>
        </>}
      </aside>
    </div>

    {toast && <div className="ot-toast" role="status">{toast}<button type="button" onClick={() => setToast('')}>知道了</button></div>}
  </div>;
}
