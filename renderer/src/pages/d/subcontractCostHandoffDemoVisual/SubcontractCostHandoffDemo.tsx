// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './subcontractCostHandoffDemo.css';

const batches = [
  {id:'first',label:'第一批回收',quantity:'60 支',price:'¥ 12 / 支',amount:'¥ 720',state:'费用待财务核对',facts:[['回收记录','第一批已回收 60 支'],['加工方','明远加工 · 协议 XY-2026-018'],['供应商费用单','待财务核对']],next:'委外协调核对第一批回收记录后，交财务核对费用依据。'},
  {id:'later',label:'第二批回收',quantity:'40 支',price:'¥ 12 / 支',amount:'¥ 480',state:'待回收后核对',facts:[['回收记录','第二批尚待回收 40 支'],['加工方','明远加工 · 协议 XY-2026-018'],['供应商费用单','待回收后核对']],next:'先核对第二批实际回收，再由委外协调和财务分别查看费用资料。'},
];

export default function SubcontractCostHandoffDemo() {
  const [selected,setSelected] = useState('first');
  const [notes,setNotes] = useState({});
  const [preview,setPreview] = useState(null);
  const current = batches.find(item=>item.id===selected);
  return <main className="sch-page">
    <header className="sch-header"><div><p>委外加工 / 费用交接</p><h1>加工费用交接与核对</h1><span>选择回收批次，查看参考金额、资料和后续岗位。</span></div><a href="#subcontract-journey">返回委外跟进</a></header>
    <div className="sch-notice">以下为本页业务资料，与工作区单据未自动关联；加工费资料不等于已付款，查看不会提交结算、生成成本或付款。</div>
    <section className="sch-summary"><div><span>加工单价</span><strong>¥ 12 / 支</strong><small>参考单价</small></div><div><span>第一批回收</span><strong>60 支 · ¥ 720</strong><small>费用待财务核对</small></div><div><span>第二批回收</span><strong>40 支 · ¥ 480</strong><small>待回收后核对</small></div></section>
    <div className="sch-layout"><section className="sch-card"><h2>选择批次</h2><p>分别查看回收及费用资料。</p><div className="sch-options" aria-label="费用核对批次">{batches.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label} · {item.quantity}</span><small>{item.state}</small></button>)}</div><div className="sch-reminder"><strong>参考金额不等于已结算</strong><p>财务需单独核对资料，付款另行办理。</p></div></section>
      <section className="sch-card sch-detail" aria-live="polite"><div className="sch-detail-head"><div><p className="sch-kicker">委外加工 / {current.label}</p><h2>{current.label}费用</h2></div><span>{current.state}</span></div><div className="sch-amount"><span>参考加工费</span><strong>{current.amount}</strong><small>{current.quantity} × {current.price}</small></div><h3>交接资料</h3><dl className="sch-facts">{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><details className="sch-draft" key={current.id}><summary>填写费用交接说明</summary><label>本批说明<textarea rows="3" value={notes[current.id]||''} onChange={event=>{setNotes(previous=>({...previous,[current.id]:event.target.value}));setPreview(null);}} placeholder="例如：请核对供应商费用单"/></label><button type="button" disabled={!(notes[current.id]||'').trim()} onClick={()=>setPreview({id:current.id,text:notes[current.id].trim()})}>预览交接说明</button>{preview?.id===current.id&&<p role="status">{current.label} · {current.amount}：{preview.text}。用于预览，未发送财务。</p>}</details><div className="sch-next"><strong>下一步</strong><p>{current.next}</p><a href="#subcontract-return-demo">查看回收批次 →</a><a href="#finance">查看财务工作区 →</a><small>回收和财务页面不自动关联本单；进入后请重新选择加工单和批次。</small></div></section></div>
  </main>;
}
