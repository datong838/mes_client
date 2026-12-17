// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p054）：这页原来整套领料是编的 ——
// 生产单 SC-2026-026、6063 型材 100 支、材料需求 1,000 千克、已领 600 / 未领 400 千克、「一车间甲班」，
// 拟领数量上限也写死 400。
// 实测真况（page/finance-reality-summary）：material_requisition 4,328 张 / material_requisition_line 9,408 行是真的；
// material_requirement 有 668 行但只覆盖 2 张生产单。本页不绑定具体生产单，只给真数与本地草稿。
import React, {useEffect, useState} from 'react';
import './shopMaterialPickDraft.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function ShopMaterialPickDraft() {
  const [quantity, setQuantity] = useState('');
  const [preview, setPreview] = useState(false);
  const [real, setReal] = useState(null);
  const [err, setErr] = useState('');
  const valid = quantity !== '' && Number.isFinite(Number(quantity)) && Number(quantity) > 0;

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/finance-reality-summary', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setReal(d.summary || null); })
      .catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);

  return <main className="smp-page">
    <header className="smp-head"><div><p>生产现场 / 领料核对</p><h1>现场领料草稿</h1><span>填写拟领数量并查看剩余需求。</span></div><a href="#production-journey">返回生产跟进</a></header>

    <p className="smp-note">{err
      ? `领料口径读取失败（${err}），本页不摆任何编造的生产单与需求数量。`
      : `现有数据口径：领料申请 ${real ? fmtN(real.requisitions) : '…'} 张、领料明细 ${real ? fmtN(real.requisitionLines) : '…'} 行（material_requisition）。本页不绑定某一张生产单，也不预设「已领 / 未领」；不提交报工或执行真实交班，预览不会实际领料、扣减库存或提交单据。`}</p>

    <section className="smp-summary">
      <div><span>领料申请</span><strong>{real ? `${fmtN(real.requisitions)} 张` : '…'}</strong><small>material_requisition 实测</small></div>
      <div><span>领料明细</span><strong>{real ? `${fmtN(real.requisitionLines)} 行` : '…'}</strong><small>material_requisition_line 实测</small></div>
      <div><span>本页草稿</span><strong>未提交</strong><small>不落库、不扣库存</small></div>
    </section>

    <div className="smp-grid">
      <section className="smp-card">
        <h2>填写拟领数量</h2>
        <p>本次拟领数量的上限要按真实领料单与剩余需求核，本页不预设上限。</p>
        <label>拟领数量<input type="number" min="0" step="any" inputMode="decimal" value={quantity} onChange={(e) => {setQuantity(e.target.value); setPreview(false);}} placeholder="按领料单原件填写"/></label>
        <button type="button" disabled={!valid} onClick={() => setPreview(true)}>预览领料草稿</button>
        {preview && !valid && <p className="smp-error" role="status">请输入大于 0 的数量。</p>}
      </section>

      <section className="smp-card" aria-live="polite">
        <h2>草稿预览</h2>
        {preview && valid
          ? <>
            <dl>
              <div><dt>拟领数量</dt><dd>{Number(quantity)}</dd></div>
              <div><dt>关联生产单</dt><dd>不指定（本页不绑定单据）</dd></div>
              <div><dt>剩余需求</dt><dd>无法计算：需要真实领料单与物料需求行才能算</dd></div>
              <div><dt>库存影响</dt><dd>无（草稿不动库存）</dd></div>
            </dl>
            <small>草稿只在本页，不生成领料单；库存扣减必须由仓储按真实领料单过账。</small>
          </>
          : <p>填写拟领数量后点「预览领料草稿」。</p>}
      </section>
    </div>
  </main>;
}
