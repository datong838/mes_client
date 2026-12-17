// @ts-nocheck — 视觉稿移植（九十五节）；2026-12-10 接真数据
/**
 * 查看采购到货与催交 —— 数据来自 /api/tnet/page/purchaseDelivery（9,209 条采购行）
 *
 * 真实字段：采购单号 / 供应商 / 物料 / 订购量 / 已到量 / 预计到货 / 状态
 * 状态实测只有两种：delivered（已到货）/ overdue（超期未到），映射为中文；出现新值原样显示。
 * 跟进记录是用户输入，只存本页，不发送、不登记收货（保持原设计）。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useWorkspaceState } from '../customerDemand/WorkspaceSession';
import './purchaseDelivery.css';

const STATUS_CN = { delivered: '已到货', overdue: '超期未到' };
const dash = (v) => (v === null || v === undefined || v === '' ? '来源缺失' : String(v));

export default function PurchaseDelivery() {
  const followupRef = useRef(null), noteRef = useRef(null);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useWorkspaceState('purchase-delivery-selected', '');
  const [view, setView] = useWorkspaceState('purchase-delivery-view', 'supplier');
  const [notes, setNotes] = useWorkspaceState('purchase-delivery-notes', {});
  const [preview, setPreview] = useWorkspaceState('purchase-delivery-preview', '');
  const pageSize = 20;

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch(`/api/tnet/page/purchaseDelivery?page=${page}&pageSize=${pageSize}`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => {
        if (!alive) return;
        setItems(d.items || []); setTotal(d.total || 0);
        const first = (d.items || [])[0];
        if (first && !(d.items || []).some((x) => x.id === selected)) setSelected(first.id);
      })
      .catch((e) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [page]);

  const current = items.find((x) => x.id === selected) || items[0] || null;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const arrivedCount = useMemo(() => items.filter((x) => x.status === 'delivered').length, [items]);
  const st = (s) => STATUS_CN[s] || dash(s);

  return <main className="pdd-page">
    <header className="pdd-header"><div><p>采购与供应 / 分批到货</p><h1>查看采购到货与催交</h1><span>按采购行查看订购量、已到量、预计到货与超期情况。共 {total.toLocaleString()} 条采购行。</span></div><a href="#purchase-journey">返回采购跟进</a></header>
    <div className="pdd-notice">到货数量取自现有数据采购行原值；本页不发送消息，也不登记到货。本页 {arrivedCount} / {items.length} 条已到货。</div>

    <div className="pdd-layout">
      <section className="pdd-card">
        <h2>到货批次</h2>
        <p>第 {page} / {pageCount} 页 · 本页 {items.length} 条。选择一行查看交付进展。</p>
        <div className="pdd-options" aria-label="采购到货行">{items.map((item) => <button key={item.id} type="button" aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>
          <span>{dash(item.purchaseOrderNo)} · {dash(item.materialName)}</span>
          <small>{dash(item.expectedDate)}　/　{st(item.status)}</small>
          <small>订购 {item.orderedQty ?? '—'} · 已到 {item.deliveredQty ?? '—'}</small>
          {notes[item.id]?.trim() && <small>草稿：{notes[item.id].trim()}（未发送）</small>}
        </button>)}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>上一页</button>
          <button type="button" disabled={page >= pageCount || loading} onClick={() => setPage((p) => Math.min(pageCount, p + 1))}>下一页</button>
        </div>
        {loading && <p>正在读取采购到货…</p>}
        {error && <p>读取失败：{error}</p>}
      </section>

      {current && <section className="pdd-card pdd-detail" aria-live="polite">
        <div className="pdd-detail-head"><div><p className="pdd-kicker">采购单 {dash(current.purchaseOrderNo)} / {dash(current.materialName)}</p><h2>到货行明细</h2></div><span className="pdd-status">{st(current.status)}</span></div>
        <dl className="pdd-facts">
          <div><dt>订购数量</dt><dd>{current.orderedQty == null ? '来源缺失' : String(current.orderedQty)}</dd></div>
          <div><dt>已到数量</dt><dd>{current.deliveredQty == null ? '来源缺失' : String(current.deliveredQty)}</dd></div>
          <div><dt>预计到货</dt><dd>{dash(current.expectedDate)}</dd></div>
          <div><dt>供应商</dt><dd>{dash(current.supplierName)}</dd></div>
        </dl>
        <nav className="pdd-view-tabs" aria-label="到货交接视角">{([['supplier', '供应商承诺'], ['arrival', '到货核对'], ['warehouse', '仓储交接']]).map(([id, label]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}</nav>
        <div className="pdd-feedback" aria-live="polite">
          <strong>{view === 'supplier' ? '供应商与承诺' : view === 'arrival' ? '到货待核' : '仓储交接待办'}</strong>
          <p>{view === 'supplier'
            ? `供应商 ${dash(current.supplierName)}，预计到货 ${dash(current.expectedDate)}；现有数据没有承诺变更记录，以采购单原件为准。`
            : view === 'arrival'
              ? (current.status === 'delivered' ? `已到 ${current.deliveredQty ?? '—'} / 订购 ${current.orderedQty ?? '—'}，需到收货工作区核对收货单与来料检验。` : '尚未到货，实际到货时间与数量待核。')
              : '仓储核对需另行选择收货单；本页不登记收货。'}</p>
          <small>跟进记录只保存在本页，不发送给供应商，也不登记收货。</small>
          <a className="pdd-related" href={view === 'supplier' ? '#purchase-order' : view === 'arrival' ? '#mobile-receiving' : '#warehouse-receiving-demo'}>{view === 'supplier' ? '查看采购单工作区' : view === 'arrival' ? '查看移动收货' : '查看仓储收货'} →</a>
          <small>相关页面需重新选择单据，本行不会自动带入。</small>
        </div>
        <details className="pdd-followup" key={current.id} ref={followupRef}><summary>填写本行跟进记录</summary>
          <label>跟进内容<textarea ref={noteRef} rows="3" value={notes[current.id] || ''} onChange={(event) => { const value = event.target.value; setNotes((previous) => ({ ...previous, [current.id]: value })); setPreview(''); }} placeholder="例如：核对预计发运时间" /></label>
          <button type="button" onClick={() => setPreview(current.id)}>预览跟进记录</button>
          {preview === current.id && <div role="status"><strong>{dash(current.purchaseOrderNo)} · {dash(current.materialName)}</strong><small>{dash(current.supplierName)} · 订购 {current.orderedQty ?? '—'} · 已到 {current.deliveredQty ?? '—'} · 预计到货 {dash(current.expectedDate)}</small><p>{notes[current.id]?.trim() || '尚未填写跟进内容'}</p><small>跟进记录只保存在本页，不发送给供应商，也不登记到货。</small></div>}
        </details>
        <div className="pdd-next"><h3>下一步</h3><p>{current.status === 'delivered' ? '到收货工作区核对收货单、数量与来料状态。' : '与供应商核对发运时间并跟进到货。'}</p><button type="button" onClick={() => { followupRef.current.open = true; noteRef.current.focus(); }}>填写本行跟进</button><a href={current.status === 'delivered' ? '#warehouse' : '#purchase-order'}>{current.status === 'delivered' ? '查看收货工作区' : '查看采购单工作区'} →</a><small>进入工作区后请重新选择单据；页面不会自动带入。</small></div>
      </section>}
    </div>
  </main>;
}
