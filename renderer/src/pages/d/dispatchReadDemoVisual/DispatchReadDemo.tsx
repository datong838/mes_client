// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './dispatchReadDemo.css';

const tasks = [
  {id:'extrusion',label:'挤压',number:'PG-2026-101',quantity:'100 支',time:'11 月 25 日 08:00–12:00',equipment:'挤压机 EX-01',material:'6063 铝棒 · 计划领用 1,000 千克',person:'一车间 · 甲班',actual:'待现场核对',handoff:'开工前由一车间甲班班组长核对挤压机 EX-01、模具 MJ-2026-031 与 6063 铝棒准备情况，交接记录交计划员复核。'},
  {id:'cutting',label:'切割',number:'PG-2026-102',quantity:'100 支',time:'11 月 25 日 13:00–15:00',equipment:'切割机 CUT-03',material:'挤压半成品 · 计划接收 100 支',person:'一车间 · 乙班',actual:'待现场核对',handoff:'交班时由一车间乙班核对挤压半成品 100 支、定尺要求与切割机 CUT-03 状态，交计划员复核。'},
];

export default function DispatchReadDemo() {
  const [selected,setSelected] = useState('extrusion');
  const [handoffView,setHandoffView] = useState('equipment');
  const [checks,setChecks] = useState({});
  const marked=checks[selected]||[];
  const toggleCheck=id=>setChecks(previous=>{const values=previous[selected]||[];return {...previous,[selected]:values.includes(id)?values.filter(value=>value!==id):[...values,id]};});
  const current = tasks.find(item=>item.id===selected);
  return <main className="drd-page">
    <header className="drd-header"><div><p>计划与排程 / 派工交接</p><h1>查看派工安排与现场交接</h1><span>选择工序，查看计划设备、材料、班组和交接提示。</span></div><a href="#planning-journey">返回计划跟进</a></header>
    <div className="drd-notice">以下为本页业务资料，查看不会生成生产单或下达派工。</div>
    <section className="drd-summary"><div><span>生产任务</span><strong>SC-2026-101</strong><small>6063 型材 · 100 支</small></div><div><span>计划数量</span><strong>100 支</strong><small>按工序查看安排</small></div><div><span>现场实际</span><strong>待现场核对</strong><small>计划安排不代表实际开工</small></div></section>
    <div className="drd-layout"><section className="drd-card"><h2>选择工序任务</h2><p>查看每道工序的计划和交接。</p><div className="drd-options" aria-label="工序任务">{tasks.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label} · {item.quantity}</span><small>{item.number}　/　计划已安排</small></button>)}</div></section>
      <section className="drd-card drd-detail" aria-live="polite"><div className="drd-detail-head"><div><p className="drd-kicker">生产单 SC-2026-101 / {current.number}</p><h2>{current.label}任务</h2></div><span className="drd-status">计划已安排</span></div><h3>计划安排</h3><dl className="drd-facts"><div><dt>计划时间</dt><dd>{current.time}</dd></div><div><dt>计划设备</dt><dd>{current.equipment}</dd></div><div><dt>计划材料</dt><dd>{current.material}</dd></div><div><dt>计划班组</dt><dd>{current.person}</dd></div></dl><div className="drd-actual"><span>现场实际状态</span><strong>{current.actual}</strong><p>计划安排不等于现场开工；设备、人员与材料情况请以现场核对为准，人工与资源池保留。</p></div><div className="drd-next"><h3>交接提示</h3><p>{current.handoff}</p><nav className="drd-handoff-tabs" aria-label="交接核对视角">{[['equipment','设备'],['person','人员'],['material','材料']].map(([id,label])=><button key={id} type="button" aria-pressed={handoffView===id} onClick={()=>setHandoffView(id)}>{label}</button>)}</nav><div className="drd-handoff-detail" aria-live="polite"><strong>{handoffView==='equipment'?'计划设备':handoffView==='person'?'计划班组':'计划材料'}</strong><p>{current[handoffView]}</p><small>{handoffView==='equipment'?'预约不等于设备实际空闲，现场设备状态与占用待核对。':handoffView==='person'?'实际到岗人员与交接待核对。':'实际到料数量和可用状态待核对。'}</small></div><div className="drd-checklist"><strong>交接核对记录</strong><p>针对 {current.number} 勾选已查看的内容：{marked.length} / 3</p>{[['equipment','设备与现场状态'],['person','班组与到岗人员'],['material','材料数量与可用状态']].map(([id,label])=><label key={id}><input type="checkbox" checked={marked.includes(id)} onChange={()=>toggleCheck(id)}/>{label}</label>)}<small>勾选用于当前页面核对，不代表现场确认或派工下达。</small></div><a href="#shop-floor">查看现场任务 →</a><small>进入工作区后请重新选择生产单；页面不会自动带入。</small></div></section></div>
  </main>;
}
