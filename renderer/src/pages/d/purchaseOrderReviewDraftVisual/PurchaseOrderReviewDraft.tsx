// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p052）：这页原来整套审核资料是编的 ——
// 采购单 CG-2026-026、供应商「华源材料」、参考金额 21,850 元、物料 6063 铝棒 1,000 千克、
// 单价 21.85 元/千克、要求交期 2026-12-10。
// 实测真况：purchase_order 4,070 张是真的，page/purchase-orders 能按单给 status/供应商/行数/金额，
// page/purchase-orders/{单号} 能给逐行物料、数量、单价、要求交期 —— 直接接真数据，不用编。
// 注意：采购单自身 supplier_id 多为迁移锚点，供应商名常取不到；单价也有「待定价」行，页面照实显示。
import React, {useEffect, useState} from 'react';
import './purchaseOrderReviewDraft.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function PurchaseOrderReviewDraft() {
  const [decision, setDecision] = useState('需补充');
  const [note, setNote] = useState('');
  const [preview, setPreview] = useState(false);
  const [list, setList] = useState(null);
  const [total, setTotal] = useState(null);
  const [detail, setDetail] = useState(null);
  const [err, setErr] = useState('');
  const valid = note.trim();

  useEffect(() => {
    let alive = true;
    const get = (u) => fetch(u, {headers: {Accept: 'application/json'}}).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    get('/api/tnet/page/purchase-orders?pageSize=1')
      .then((d) => {
        if (!alive) return;
        const first = (d.items || [])[0];
        setList(first || null);
        setTotal(Number(d.total ?? 0));
        if (first) return get(`/api/tnet/page/purchase-orders/${encodeURIComponent(first.orderNo)}`).then((x) => { if (alive) setDetail(x); });
        return null;
      })
      .catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);

  const lines = (detail && detail.lines) || [];
  const first = lines[0];

  return <main className="por-page">
    <header className="por-head"><div><p>采购工作台 / 采购单审核</p><h1>采购单审核意见</h1><span>核对采购单明细，填写审核意见。</span></div><a href="#purchase-journey">返回采购跟进</a></header>

    <section className="por-summary">
      <div><span>采购单</span><strong>{list ? list.orderNo : '…'}</strong><small>{list ? `状态 ${list.status || '未记录'} · 下单 ${list.orderedOn || '未记录'}` : '正在读取'}</small></div>
      <div><span>供应商</span><strong>{list ? (list.supplier || '不可得') : '…'}</strong><small>{list ? (list.supplierNote || '按采购单 supplier_id') : '读取中'}</small></div>
      <div><span>金额</span><strong>{list ? `¥ ${fmtN(list.amount)}` : '…'}</strong><small>{list ? (list.amountNote || `含价行 ${list.pricedLines} / 共 ${list.lineCount} 行`) : '读取中'}</small></div>
    </section>

    <p className="por-note" role="status" style={{margin: '10px 0 14px', color: '#687a91', lineHeight: 1.7}}>
      {err
        ? `采购单读取失败（${err}），本页不摆任何编造的采购单与金额。`
        : `现有数据口径：采购单共 ${total === null ? '…' : fmtN(total)} 张，本页取最新一张（${list ? list.orderNo : '…'}）。单价与金额只有「有价行」才有；待定价行按实显示，不补默认价。审核意见只在本页留痕，不改变采购单状态。`}
    </p>

    <div className="por-grid">
      <section className="por-card">
        <h2>采购单明细</h2>
        <dl>
          <div><dt>物料</dt><dd>{first ? `${first.itemName || first.itemCode}（${first.itemCode}）` : (detail ? '无明细行' : '读取中…')}</dd></div>
          <div><dt>数量</dt><dd>{first ? `${fmtN(first.quantity)} ${first.uom || ''}` : '—'}</dd></div>
          <div><dt>参考单价</dt><dd>{first ? (first.unitPrice === null ? '待定价（源无价）' : `¥ ${fmtN(first.unitPrice)} / ${first.uom || '单位'}`) : '—'}</dd></div>
          <div><dt>要求交期</dt><dd>{first ? (first.dueOn || '未记录') : '—'}</dd></div>
          <div><dt>明细行 / 状态</dt><dd>{detail ? `${lines.length} 行 · ${list ? list.status || '未记录' : ''}` : '—'}</dd></div>
        </dl>
        {lines.length > 1 && <p>其余行：{lines.slice(1, 6).map((x) => `${x.itemName || x.itemCode} ${fmtN(x.quantity)} ${x.uom || ''}`).join('；')}{lines.length > 6 ? ` 等 ${lines.length} 行` : ''}</p>}
        <p>请核对数量、价格和交期等资料。</p>
      </section>

      <section className="por-card">
        <h2>填写审核意见</h2>
        <label>处理建议<select value={decision} onChange={(e) => {setDecision(e.target.value); setPreview(false);}}><option>需补充</option><option>建议通过</option><option>建议退回</option></select></label>
        <label>审核说明<textarea rows="4" value={note} onChange={(e) => {setNote(e.target.value); setPreview(false);}} placeholder="填写审核说明"/></label>
        <button type="button" className="por-primary" disabled={!valid} onClick={() => setPreview(true)}>预览审核意见</button>
        {!valid && <small>请填写审核说明。</small>}
        {preview && <div className="por-preview" role="status">
          <strong>审核意见草稿 · 未提交</strong>
          <p>采购单：{list ? list.orderNo : '—'} · 处理建议：{decision}</p>
          <p>审核说明：{note.trim()}</p>
          <small>草稿不提交、不改采购单状态；采购单当前状态为「{list ? list.status || '未记录' : '—'}」。</small>
        </div>}
      </section>
    </div>
  </main>;
}
