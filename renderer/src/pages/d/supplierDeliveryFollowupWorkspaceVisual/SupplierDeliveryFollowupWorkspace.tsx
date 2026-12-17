// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p045）：这页原来两条批次全是编的 ——
// 两条编造批次（300 千克已到货 / 200 千克待发运）+ 编造采购单号、供应商与物料，全部作废。
// 实测真况（新端点 page/supplier-delivery-followup）：
//   purchase_order 4,070 / purchase_order_line 9,209 / goods_receipt_line 9,808（8,639 行带 purchase_order_line_id）
//   → 订购量、已收量、要求到货日、逾期行都能逐行算出来，不用编。
// 注意两处真实缺口：
//   ① 采购单自身 supplier_id 4,070/4,070 全指向迁移锚点 LEGACY_DEFAULT_business_partner，取不到真名；
//      供应商名靠老库收货头 gysdm 反查（3,539 张单可查到），查不到就留空。
//   ② 老库没有分批交货计划，所以本页不编批次号，只按采购单行看订购与到货进度。
import React, {useEffect, useState} from 'react';
import './supplierDeliveryFollowupWorkspace.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');
const fmt3 = (v) => Number(v || 0).toLocaleString('zh-CN', {maximumFractionDigits: 3});

export default function SupplierDeliveryFollowupWorkspace({onBack}) {
  const [selected, setSelected] = useState('');
  const [notes, setNotes] = useState({});
  const [preview, setPreview] = useState('');

  const [list, setList] = useState(null);
  const [total, setTotal] = useState(null);
  const [listErr, setListErr] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailErr, setDetailErr] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/supplier-delivery-followup?pageSize=30', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        if (!alive) return;
        setList(Array.isArray(d.items) ? d.items : []);
        setTotal(Number(d.total ?? 0));
        const first = (d.items || [])[0];
        if (first) setSelected(first.orderNo);
      })
      .catch((e) => { if (alive) { setListErr(String(e.message || e)); setList([]); } });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!selected) { setDetail(null); return; }
    let alive = true;
    setDetail(null); setDetailErr('');
    fetch(`/api/tnet/page/supplier-delivery-followup?orderNo=${encodeURIComponent(selected)}`, {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setDetail(d.head ? {head: d.head, lines: d.lines || []} : null); })
      .catch((e) => { if (alive) setDetailErr(String(e.message || e)); });
    return () => { alive = false; };
  }, [selected]);

  const current = (list || []).find((x) => x.orderNo === selected) || null;
  const overdueTotal = (list || []).reduce((s, x) => s + Number(x.overdueLines || 0), 0);
  const openTotal = (list || []).reduce((s, x) => s + Number(x.openQty || 0), 0);

  return <main className="supplier-delivery-followup-workspace">
    <header className="sdf-head"><div><p>采购工作 / 到货跟进</p><h1>跟进供应商交期</h1><span>按采购单查看订购量与已收量的差距，整理跟进记录。</span></div><button type="button" onClick={() => (onBack ? onBack() : (window.location.hash = '#purchase-journey'))}>返回采购跟进</button></header>

    <section className="sdf-summary">
      <div><span>采购单</span><strong>{total === null ? '…' : fmtN(total)} 张</strong><small>purchase_order 实测</small></div>
      <div><span>本页未收量</span><strong>{list === null ? '…' : fmt3(openTotal)}</strong><small>订购量 − 已收量</small></div>
      <div><span>本页逾期行</span><strong>{list === null ? '…' : fmtN(overdueTotal)} 行</strong><small>要求到货日早于今天且未收满</small></div>
    </section>

    <div className="sdf-grid">
      <section className="sdf-panel">
        <h2>采购单（最近 30 张）</h2>
        <p>{listErr ? `列表读取失败：${listErr}` : `点选一行查看逐行订购与到货。共 ${total === null ? '…' : fmtN(total)} 张。`}</p>
        <div className="sdf-options">
          {(list || []).map((item) => <button type="button" key={item.orderNo} aria-pressed={selected === item.orderNo} onClick={() => {setSelected(item.orderNo); setPreview('');}}>
            <span><strong>{item.orderNo} · 订 {fmtN(item.orderedQty)} / 收 {fmtN(item.receivedQty)}</strong>
              <small>{item.supplierName || '供应商不可得（采购单只挂迁移锚点，且无收货记录）'} · 要求到货 {item.earliestDue || '未记录'}</small></span>
            <em>{item.overdueLines > 0 ? `逾期 ${item.overdueLines} 行` : item.openQty > 0 ? `未收 ${fmt3(item.openQty)}` : '已收满'}</em>
          </button>)}
          {list !== null && list.length === 0 && !listErr && <div className="sdf-empty"><p>没有采购单。</p></div>}
        </div>
      </section>

      <section className="sdf-panel" aria-live="polite">
        {detailErr && <p className="sdf-primary-note">逐行进度读取失败：{detailErr}</p>}
        {!current ? <p>请选择一张采购单查看逐行到货。</p> : <>
          <div className="sdf-title"><h2>{current.orderNo} 到货进度</h2><span>{current.overdueLines > 0 ? `逾期 ${current.overdueLines} 行` : current.openQty > 0 ? '未收满' : '已收满'}</span></div>
          <p>{current.supplierName || '供应商不可得'} · 下单 {current.orderedOn || '未记录'} · 要求最早到货 {current.earliestDue || '未记录'} · 状态 {current.status || '未记录'}</p>
          <dl>
            <div><dt>订购量合计</dt><dd>{fmt3(current.orderedQty)}</dd></div>
            <div><dt>已收量合计</dt><dd>{fmt3(current.receivedQty)}</dd></div>
            <div><dt>未收量</dt><dd>{fmt3(current.openQty)}</dd></div>
            <div><dt>明细行</dt><dd>{current.lineCount} 行</dd></div>
          </dl>

          {detail && detail.lines.length > 0 && <div className="sdf-lines">
            <h3>逐行订购与到货</h3>
            <ul>{detail.lines.map((x) => <li key={x.lineNo}>
              第 {x.lineNo} 行 · {x.itemName || x.itemCode || '物料未记录'} · 订 {fmt3(x.quantity)} {x.uom || ''} / 收 {fmt3(x.receivedQty)} {x.uom || ''}
              {x.quantity > x.receivedQty ? ` · 未收 ${fmt3(x.quantity - x.receivedQty)}` : ' · 已收满'}
              {x.dueOn ? ` · 要求到货 ${x.dueOn}` : ''}
              {x.priceState === 'pending' ? ' · 待定价' : ''}
            </li>)}</ul>
            <small>已收量 = goods_receipt_line.received_qty 按采购行汇总；未收满的行不代表供应商违约，也不代表采购已关闭。</small>
          </div>}

          <label>跟进记录<textarea rows="4" value={notes[selected] || ''} onChange={(event) => {const value = event.target.value; setNotes((prev) => ({...prev, [selected]: value})); setPreview('');}} placeholder="填写供应商回复或待核事项"/></label>
          <button type="button" className="sdf-primary" onClick={() => setPreview(selected)}>预览跟进记录</button>
          {preview === selected && <div className="sdf-preview" role="status">
            <strong>{current.orderNo} · 跟进记录草稿</strong>
            <small>{current.supplierName || '供应商不可得'} · 订 {fmt3(current.orderedQty)} / 收 {fmt3(current.receivedQty)} / 未收 {fmt3(current.openQty)}</small>
            <p>{notes[selected]?.trim() || '尚未填写跟进记录。'}</p>
            <small>草稿不发送、不改采购单状态；实际到货以收货记录为准。</small>
          </div>}
          <a href="#purchase-delivery-demo">查看收货工作区 →</a>
          <small>进入后请重新选择采购单；现有数据没有分批交货计划，本页不编批次划分。</small>
        </>}
      </section>
    </div>
  </main>;
}
