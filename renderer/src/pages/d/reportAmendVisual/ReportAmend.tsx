// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p047）：这页原来整套报工更正是编的 ——
// 生产单 SC-2026-026、6063 型材 / 挤压工序 / 一车间甲班、原报工 60 支（张师傅作业）、默认拟更正数量 57。
// 实测真况（page/report-correction-reality-summary）：
//   production_report 290,635 行（报工本身是真的）
//   correction_application 0 / correction_payload_revision 0 / correction_scope 0 /
//   business_correction_plan 0 / report_completion_reversal 0
// → 一次报工更正都没有发生过。所以没有原记录可对照，也没有更正申请单。
// 表单保留（拟更正数量 + 原因 → 本地对照），但「原数量」必须由办理人填（库里没有本次更正的原记录锚点）。
import React, {useEffect, useState} from 'react';
import './reportAmend.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function ReportAmend() {
  const [origin, setOrigin] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [preview, setPreview] = useState(null);
  const [real, setReal] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/report-correction-reality-summary', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setReal(d.summary || null); })
      .catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);

  const originOk = origin !== '' && Number.isInteger(Number(origin)) && Number(origin) >= 0;
  const valid = quantity !== '' && Number.isInteger(Number(quantity)) && Number(quantity) >= 0 && reason.trim() && originOk;
  const delta = preview ? preview.quantity - preview.origin : 0;

  return <main className="rad-page">
    <header className="rad-header"><div><p>生产现场 / 报工更正</p><h1>查看报工更正草稿</h1><span>填写原报工数量与拟更正数量，并说明原因后查看对照。</span></div><a href="#production-journey">返回生产跟进</a></header>

    <div className="rad-notice">{err
      ? `报工更正口径读取失败（${err}），本页不摆任何编造的生产单与报工数量。`
      : `现有数据口径：报工记录 ${real ? fmtN(real.productionReports) : '…'} 行是真的；但更正申请 ${real ? fmtN(real.correctionApplications) : '…'} 条、更正载荷 ${real ? fmtN(real.payloadRevisions) : '…'} 条、更正范围 ${real ? fmtN(real.correctionScopes) : '…'} 条、完工反冲 ${real ? fmtN(real.completionReversals) : '…'} 条 —— 一次更正都没发生过。本页不提交报工、不执行交班；原记录原样保留，预览不会修改原记录或调整库存。`}</div>

    <section className="rad-summary">
      <div><span>报工记录</span><strong>{real ? fmtN(real.productionReports) : '…'} 行</strong><small>production_report 实测</small></div>
      <div><span>更正申请</span><strong>{real ? fmtN(real.correctionApplications) : '…'} 条</strong><small>correction_application 实测</small></div>
      <div><span>当前状态</span><strong>无更正记录</strong><small>草稿只在本页，不落库</small></div>
    </section>

    <div className="rad-layout">
      <section className="rad-card">
        <h2>填写拟更正内容</h2>
        <p>这三个字段都由办理人按现场原件填写；库里没有本次更正的原记录锚点。</p>
        <div className="rad-fields">
          <label>原报工数量 <span>（支）</span><input type="number" min="0" step="1" inputMode="numeric" value={origin} onChange={(event) => {setOrigin(event.target.value); setPreview(null);}} placeholder="按报工单原件填写"/></label>
          <label>拟更正数量 <span>（支）</span><input type="number" min="0" step="1" inputMode="numeric" value={quantity} onChange={(event) => {setQuantity(event.target.value); setPreview(null);}} placeholder="按复核结果填写"/></label>
          <label>更正原因<textarea rows="4" maxLength="500" value={reason} onChange={(event) => {setReason(event.target.value); setPreview(null);}} placeholder="填写需要更正的原因"/></label>
        </div>
        <button className="rad-primary" type="button" disabled={!valid} onClick={() => setPreview({origin: Number(origin), quantity: Number(quantity), reason: reason.trim()})}>预览更正对照</button>
        {!valid && <p className="rad-hint">请输入不小于 0 的原数量与拟更正数量，并填写更正原因。</p>}
      </section>

      <section className="rad-card rad-preview" aria-live="polite">
        <div className="rad-preview-head"><div><p className="rad-kicker">报工更正 / 本地对照</p><h2>原记录与草稿</h2></div><span>未提交</span></div>
        {preview ? <>
          <div className="rad-compare">
            <div><span>原报工数量</span><strong>{preview.origin} </strong><small>本页填写</small></div>
            <div><span>拟更正数量</span><strong>{preview.quantity} </strong><small>更正草稿</small></div>
          </div>
          <div className="rad-difference"><strong>数量变化</strong><p>{delta === 0 ? '与原数量相同' : `${delta > 0 ? '增加' : '减少'} ${Math.abs(delta)}`}</p><small>原记录保持不变，差额用于对照。</small></div>
          <div className="rad-reason"><strong>更正原因</strong><p>{preview.reason}</p></div>
          <p className="rad-hint">草稿用于核对，不提交、不生成更正申请单；真要更正需走 correction_application（本库 0 条）。</p>
        </> : <p className="rad-hint">填写原数量、拟更正数量与原因后点「预览更正对照」。</p>}
      </section>
    </div>
  </main>;
}
