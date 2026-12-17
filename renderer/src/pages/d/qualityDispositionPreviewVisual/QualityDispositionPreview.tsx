// @ts-nocheck — 视觉稿移植（九十六节）
// 2026-12-10（Q68 · p053）：这页原来整套不合格处置是编的 ——
// 检验批次 JY-2026-018、物料 6063 铝棒、待处理 40 支、仓储隔离中，数量上限也写死 40。
// 实测真况（page/quality-reality-summary）：inspection 1 行（探针）/ inspection_result 0；
// nonconformance 0 / quality_disposition_decision 0 / quality_disposition_scope 0 /
// quality_disposition_evidence 0 / inventory_dimension_hold_transfer 0 —— 没有不合格批次、没有隔离、没有处置。
// 「返工 / 让步接收 / 继续隔离」三种处置语义与交接规则保留；批次与数量改为真数 + 本地草稿。
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderChangePreviewVisual/orderChangePreview.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

const choices = {
  rework: {label: '返工处理', next: '质量人员与生产班组确认返工内容，再安排复检。'},
  concession: {label: '申请让步接收', next: '质量负责人核对用途和客户要求，再安排审阅。'},
  hold: {label: '继续隔离', next: '仓储保持隔离，等待质量人员进一步核对。'},
};

export default function QualityDispositionPreview({onOpen}) {
  const [choice, setChoice] = useWorkspaceState('quality-disposition-preview-choice', 'rework');
  const [quantity, setQuantity] = useWorkspaceState('quality-disposition-preview-quantity', '');
  const [show, setShow] = useWorkspaceState('quality-disposition-preview-visible', false);
  const [real, setReal] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/quality-reality-summary', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setReal(d.summary || null); })
      .catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);

  const item = choices[choice];
  const valid = quantity !== '' && Number.isInteger(Number(quantity)) && Number(quantity) >= 0 && Number(quantity) < 1000000;

  return <main className="oc-preview">
    <header><div><p>质量工作台 / 不合格处理</p><h1>查看质量处置建议</h1><span>填写本次处理建议并预览交接内容。</span></div><a href="#quality-journey">返回质量跟进</a></header>

    <section className="oc-order">
      <div><span>检验批次</span><strong>无（检验结果 无记录）</strong><small>inspection_result 实测</small></div>
      <div><span>待处理数量</span><strong>未产生</strong><small>不合格 无记录 · 隔离转移 无记录</small></div>
      <div><span>当前状态</span><strong>无批次待处理</strong><small>处置决定 无记录</small></div>
    </section>

    <p role="status" style={{margin: '10px 0', color: '#687a91', lineHeight: 1.7}}>
      {err
        ? `质量口径读取失败（${err}），本页不摆任何编造的检验批次与待处理数量。`
        : `现有数据口径：检验单 ${real ? fmtN(real.inspections) : '…'} 行（探针）、检验结果 ${real ? fmtN(real.inspectionResults) : '…'} 行；不合格 ${real ? fmtN(real.cases ? real.cases.cases : 0) : '…'} 件、处置决定与隔离转移都是 0 —— 没有批次需要处置。本页的处置建议只在本页预览，不提交、不改变任何批次状态。`}
    </p>

    <div className="oc-columns">
      <section className="oc-card">
        <h2>填写处理建议</h2>
        <p>选择处理方式及建议数量（本地草稿，不落库）。</p>
        <label>处理方式<select value={choice} onChange={(event) => {setChoice(event.target.value); setShow(false);}}>
          <option value="rework">返工处理</option>
          <option value="concession">申请让步接收</option>
          <option value="hold">继续隔离</option>
        </select></label>
        <label>建议数量<input type="number" min="0" value={quantity} onChange={(event) => {setQuantity(event.target.value); setShow(false);}} placeholder="按现场原件填写"/></label>
        <button type="button" disabled={!valid} onClick={() => setShow(true)}>预览处置建议</button>
        {!valid && <small>请填写不小于 0 的建议数量；实际可处理数量以真实批次为准（本库无批次）。</small>}
      </section>

      <section className="oc-card">
        <h2>交接内容预览</h2>
        {show ? <>
          <table><thead><tr><th>项目</th><th>内容</th></tr></thead>
            <tbody>
              <tr><td>处理方式</td><td>{item.label}</td></tr>
              <tr><td>建议数量</td><td>{Number(quantity)}</td></tr>
              <tr><td>关联批次</td><td>无（本库没有不合格批次）</td></tr>
              <tr><td>下一步</td><td>{item.next}</td></tr>
            </tbody></table>
          <small>草稿不提交、不生成处置决定；返工、让步接收与继续隔离三者的证据要求不同，不能互相顶替。</small>
        </> : <p>选择处理方式、填写建议数量后点「预览处置建议」。</p>}
      </section>
    </div>
  </main>;
}
