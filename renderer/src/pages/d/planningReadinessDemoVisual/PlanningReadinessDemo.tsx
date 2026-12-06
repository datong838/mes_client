// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './planningReadinessDemo.css';

const checks=[
 {id:'material',name:'材料',status:'待补齐',summary:'6063 铝棒尚有 100 千克待确认。',detail:'计划领用铝棒 1,000 千克，已确认可用 900 千克，其余 100 千克等待采购确认到货时间。',next:'采购员核对后续到货时间，计划员再调整安排。'},
 {id:'mold',name:'模具',status:'待核对',summary:'A-01 模具可用情况待核对。',detail:'请查看模具状态及维护安排后再确定使用时间。',next:'模具管理员核对模具状态和计划使用时间。'},
 {id:'equipment',name:'设备',status:'已安排',summary:'挤压机 EX-01 已列入 11 月 25 日计划。',detail:'挤压机 EX-01 已列入 11 月 25 日计划，实际开工前仍需现场确认。',next:'生产主管与设备岗位核对当班设备情况。'},
 {id:'drawing',name:'图纸',status:'已准备',summary:'产品 A-01 图纸 R4 已列入资料。',detail:'工程资料包含产品 A-01 图纸 R4，使用前请确认适用版本。',next:'工程岗位向计划和现场确认本次适用资料。'},
 {id:'people',name:'人员',status:'待确认',summary:'当班人员安排需班组确认。',detail:'当班人员到岗情况尚未确认，请班组核对。',next:'班组长核对当班人员与任务分工。'},
];
const related={material:{check:'核对待补 100 千克的预计到货时间。',href:'#purchase-delivery-demo',action:'查看采购到货'},mold:{check:'核对模具维护安排及计划使用时间。',href:'#mold-life-demo',action:'查看模具维护'},equipment:{check:'核对挤压机的现场状态及当班安排。',href:'#dispatch-read-demo',action:'查看派工交接'},drawing:{check:'核对图纸 R4 是否为本次适用版本。',href:'#drawing-spec-demo',action:'查看图纸规格'},people:{check:'核对当班人员到岗和现场任务分工。',href:'#task-preparation-demo',action:'查看任务准备'}};
export default function PlanningReadinessDemo({onBack}){
 const [selected,setSelected]=useState('material');const [materialOpen,setMaterialOpen]=useState(true);const current=checks.find(item=>item.id===selected);
 return <main className="planning-readiness-demo"><header className="pr-head"><div><p>生产计划 / 齐套准备</p><h1>生产准备看板</h1><span>查看生产单的准备情况与待跟进事项。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#planning-journey')}>返回齐套与排程</button></header>
 <section className="pr-summary"><div><span>生产单</span><strong>SC-2026-101</strong><small>6063 型材 · 100 支</small></div><div><span>产品与数量</span><strong>6063 型材 · 100 支</strong><small>华辰制造</small></div><div><span>准备进度</span><strong>3 项待跟进</strong><small>材料、模具和人员需继续核对</small></div></section><p className="pr-note">以下为本页业务资料，查看不会生成生产单或下达派工。</p>
 <div className="pr-grid"><section className="pr-panel"><div className="pr-title"><div><h2>准备项目</h2><p>选择项目查看缺口和下一步。</p></div><small>{checks.length} 项</small></div><div className="pr-options" role="group" aria-label="选择准备项目">{checks.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.summary}</small></span><em className={item.status.startsWith('待')?'needs-review':''}>{item.status}</em></button>)}</div></section>
 <section className="pr-panel" aria-live="polite"><div className="pr-title"><div><p className="pr-kicker">生产单 SC-2026-101 / {current.name}</p><h2>{current.name}准备情况</h2></div><span className="pr-status">{current.status}</span></div><p>{current.detail}</p>{current.id==='material'&&<section className="pr-material"><button type="button" aria-expanded={materialOpen} onClick={()=>setMaterialOpen(value=>!value)}>{materialOpen?'收起材料明细':'查看材料明细'} <span aria-hidden="true">{materialOpen?'−':'+'}</span></button>{materialOpen&&<div><h3>6063 铝棒</h3><dl><div><dt>需求数量</dt><dd>1,000 千克</dd></div><div><dt>已确认可用</dt><dd>900 千克</dd></div><div><dt>待补缺口</dt><dd>100 千克</dd></div><div><dt>后续到货</dt><dd>时间待采购确认</dd></div></dl><p>交期尚未确认，计划安排需待采购反馈后核对。</p></div>}</section>}<div className="pr-next"><strong>核对重点</strong><p>{related[current.id].check}</p><strong>下一步</strong><p>{current.next}</p></div><a className="pr-related" href={related[current.id].href}>{related[current.id].action} →</a><small>进入其他页面后，请重新选择相应单据和资料。</small><a href="#planning-journey">查看齐套与排程 <span aria-hidden="true">→</span></a></section></div></main>;
}
