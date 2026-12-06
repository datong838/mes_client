// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import './subcontractQualityDemo.css';

const batches = [
  { id: '第一批回收', date: '11 月 10 日', quantity: '60 支', result: '58 支合格 · 2 支待返工', title: '第一批质量处理', detail: '第一批 60 支表面处理后，2 支出现色差并记录为待返工；其余 58 支合格，可继续后续交接。', steps: ['回收 60 支', '检查 60 支', '2 支待返工', '等待返工结果'] },
  { id: '第二批回收', date: '11 月 12 日', quantity: '40 支', result: '待检查', title: '第二批等待检查', detail: '第二批 40 支已到厂登记，质量检查尚未完成，暂不预设合格数量；待检不等于判废。', steps: ['回收 40 支', '等待质量检查', '确认检查结果', '交接后续处理'] },
];

export default function SubcontractQualityDemo() {
  const [selected, setSelected] = useState(0);
  const [notes,setNotes] = useState({});
  const [preview,setPreview] = useState(null);
  const batch = batches[selected];
  return <main className="sqd-page">
    <header className="sqd-header"><div><p>采购与委外 / 回收质量</p><h1>委外回收质量与返工</h1><span>按回收批次查看检查情况和后续处理。</span></div><a href="#subcontract-journey">返回委外跟进</a></header>
    <div className="sqd-notice">质量待核不等于判废，切换批次不会提交检查或返工。</div>
    <section className="sqd-summary"><div><span>加工任务</span><strong>表面处理</strong><small>明远加工 · 协议 XY-2026-018</small></div><div><span>计划回收</span><strong>100 支</strong><small>分两批回收</small></div><div><span>待返工</span><strong>2 支</strong><small>第一批色差</small></div><div><span>待检查</span><strong>40 支</strong><small>第二批</small></div></section>
    <div className="sqd-layout"><section className="sqd-card"><h2>回收批次</h2><p>选择批次查看质量进展</p><div className="sqd-batches">{batches.map((item,index)=><button type="button" key={item.id} aria-pressed={selected===index} onClick={()=>setSelected(index)}><strong>{item.id}</strong><span>{item.date} · {item.quantity}</span><small>{item.result}</small></button>)}</div></section>
      <section className="sqd-card sqd-detail" aria-live="polite"><div className="sqd-title"><div><p>{batch.id} / 质量跟进</p><h2>{batch.title}</h2></div><span>{selected===0?'待返工':'待检查'}</span></div><p>{batch.detail}</p><details><summary>查看本批质量资料</summary><dl><div><dt>加工单 / 协议</dt><dd>WW-2026-018 / XY-2026-018</dd></div><div><dt>加工方</dt><dd>明远加工</dd></div><div><dt>回收批次</dt><dd>{batch.id}</dd></div><div><dt>回收日期</dt><dd>{batch.date}</dd></div><div><dt>回收数量</dt><dd>{batch.quantity}</dd></div><div><dt>检查情况</dt><dd>{batch.result}</dd></div></dl><p>具体检验记录请在质量工作区重新选择。</p></details><div className="sqd-progress">{batch.steps.map((step,index)=><div key={step}><b>{index+1}</b><span>{step}</span></div>)}</div><details className="sqd-draft" key={batch.id}><summary>填写本批检查备注</summary><label>检查备注<textarea rows="3" value={notes[batch.id]||''} onChange={event=>{setNotes(previous=>({...previous,[batch.id]:event.target.value}));setPreview(null);}} placeholder="填写需要核对的情况"/></label><button type="button" disabled={!(notes[batch.id]||'').trim()} onClick={()=>setPreview({id:batch.id,text:notes[batch.id].trim()})}>预览检查备注</button>{preview?.id===batch.id&&<p role="status">{batch.id}：{preview.text}。用于预览，不登记检验结论。</p>}</details><div className="sqd-next"><strong>下一步</strong><p>{selected===0?'与加工方确认返工安排，回收后再次检查。':'由质量人员检查第二批，并记录检查结果。'}</p></div><div className="sqd-links"><a href="#subcontract-rework-demo">查看返工跟进 →</a><a href="#quality-journey">查看质量跟进 →</a><a href="#subcontract-return-demo">查看分次回收 →</a></div><small className="sqd-independent">以上页面不自动关联本批次；进入后请重新选择资料。</small></section></div>
  </main>;
}
