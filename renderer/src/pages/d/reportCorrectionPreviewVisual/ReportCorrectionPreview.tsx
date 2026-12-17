// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p050）：这页原来与 reportAmend 同一套编造数据 ——
// 生产单 SC-2026-026、铝型材 A-01、原报工 60 支、现场复核默认 58 支。
// 实测真况（page/report-correction-reality-summary）：production_report 290,635 行是真的，
// 但 correction_application / payload_revision / correction_scope / business_correction_plan /
// report_completion_reversal 全是 0 —— 一次报工更正都没发生过。
// 「填写拟更正 / 更正前后对比」结构保留；原报工数量改由办理人填（库里没有本次更正的原记录锚点）。
import React, {useEffect, useState} from 'react';
import '../orderChangePreviewVisual/orderChangePreview.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function ReportCorrectionPreview() {
  const [origin, setOrigin] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [show, setShow] = useState(false);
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

  const originNum = Number(origin);
  const quantityNum = Number(quantity);
  const canCompare = origin !== '' && quantity !== '' && Number.isInteger(originNum) && Number.isInteger(quantityNum)
    && originNum >= 0 && quantityNum >= 0 && reason.trim();
  const delta = quantityNum - originNum;

  return <main className="oc-preview">
    <header><div><p>生产现场 / 报工记录</p><h1>查看报工数量更正</h1><span>对照原报工和拟更正数量，准备交相关岗位核对。</span></div><a href="#correction-journey">返回记录差异跟进</a></header>

    <section className="oc-order">
      <div><span>报工记录</span><strong>{real ? `${fmtN(real.productionReports)} 行` : '…'}</strong><small>production_report 实测</small></div>
      <div><span>更正申请</span><strong>{real ? `${fmtN(real.correctionApplications)} 条` : '…'}</strong><small>correction_application 实测</small></div>
      <div><span>现场复核</span><strong>未产生</strong><small>本页填写，不落库</small></div>
    </section>

    <p className="oc-preview-note" role="status" style={{margin: '10px 0', color: '#687a91', lineHeight: 1.7}}>
      {err
        ? `报工更正口径读取失败（${err}），本页不摆任何编造的生产单与报工数量。`
        : `现有数据口径：报工记录 ${real ? fmtN(real.productionReports) : '…'} 行是真的；更正申请 ${real ? fmtN(real.correctionApplications) : '…'} 条、更正载荷 ${real ? fmtN(real.payloadRevisions) : '…'} 条、更正范围 ${real ? fmtN(real.correctionScopes) : '…'} 条、完工反冲 ${real ? fmtN(real.completionReversals) : '…'} 条 —— 一次更正都没发生过。本页仅为核对，不会提交或改写报工记录。`}
    </p>

    <div className="oc-columns">
      <section className="oc-card">
        <h2>填写拟更正内容</h2>
        <p>原报工数量与拟更正数量都按现场原件填写；库里没有本次更正的原记录锚点。</p>
        <label>原报工数量（支）<input type="number" min="0" value={origin} placeholder="按报工单原件填写" onChange={(event) => {setOrigin(event.target.value); setShow(false);}}/></label>
        <label>拟更正数量（支）<input type="number" min="0" value={quantity} placeholder="按复核结果填写" onChange={(event) => {setQuantity(event.target.value); setShow(false);}}/></label>
        <label>更正说明<input value={reason} placeholder="填写更正原因" onChange={(event) => {setReason(event.target.value); setShow(false);}}/></label>
        <button type="button" disabled={!canCompare} onClick={() => setShow(true)}>查看更正对比</button>
        {!canCompare && <small>请填写原数量、拟更正数量与更正说明。</small>}
      </section>

      <section className="oc-card">
        <h2>更正前后对比</h2>
        {show ? <>
          <table><thead><tr><th>记录内容</th><th>原报工</th><th>拟更正</th></tr></thead>
            <tbody><tr><td>生产数量</td><td>{originNum} 支</td><td>{quantityNum} 支</td></tr>
              <tr><td>数量变化</td><td colSpan={2}>{delta === 0 ? '与原记录相同' : `${delta > 0 ? '增加' : '减少'} ${Math.abs(delta)} 支`}</td></tr></tbody></table>
          <p>更正说明：{reason.trim()}</p>
          <small>草稿不提交、不生成更正申请单；原记录原样保留。</small>
        </> : <p>填写左侧三个字段后点「查看更正对比」。</p>}
      </section>
    </div>
  </main>;
}
