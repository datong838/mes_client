// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './schedulingConflict.css';

// 2026-12-10（Q68）：原来两张卡写死 SC-2026-101（6063 型材 100 支）、挤压机 EX-01 保养占用
// 11-25 08:00–12:00、6063 铝棒缺 100 千克。
// 库里 schedule_* 十几张表（assignment / input_task / simulation / blocker / booking_disposition…）全 0 行，
// 说明一次排产都没跑过 —— 没有排产就没有冲突可列。
const cases=[
 {id:'no-solution',name:'排程方案无解',status:'无排产记录',resource:'未指定设备',
  reason:'排程无解是指在同一时段设备、模具、人员、材料四类资源凑不出一组可行解。本库没有排产运行记录，所以没有具体冲突时段。',
  impact:'当前没有受影响的生产单可列：schedule_assignment 0 行，说明没有派工被排过。',
  owner:'计划员 / 设备岗',next:'先跑一次排产（schedule_input_task + simulation），才谈得上有没有无解与卡在哪个资源。'},
 {id:'missing',name:'待补资料',status:'无齐套数据',resource:'未指定物料',
  reason:'待补资料指齐套检查缺件：材料不足、工程版未定或质量未放行。本库没有齐套检查记录。',
  impact:'无法列出缺什么、缺多少：schedule_input_material 0 行。',
  owner:'采购员 / 计划员',next:'先有齐套输入（BOM + 库存 + 在途），才能算出缺件。'},
];

export default function SchedulingConflict({onBack}){
 const [selected,setSelected]=useState('no-solution');const current=cases.find(item=>item.id===selected);
 return <main className="scheduling-conflict-demo"><header className="sc-head"><div><p>生产计划 / 排程核对</p><h1>排程受阻情况</h1><span>查看冲突原因、受影响资源和跟进岗位；本页只讲规则，库里没有排产记录。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#planning-journey')}>返回齐套与排程</button></header>
 <section className="sc-summary"><div><span>排产运行</span><strong>0 次</strong><small>schedule_simulation 实测 0 行</small></div><div><span>派工安排</span><strong>0 条</strong><small>schedule_assignment 实测 0 行</small></div><div><span>当前查看</span><strong>{current.name}</strong><small>{current.status}</small></div></section><p className="sc-note">真库口径：排产、派工、仿真、冲突、齐套输入十几张表全是 0 行；生产工单 39,035 张是真的，但没有一张被排进过时段。所以本页没有生产单号、没有设备占用时段、没有缺件数量。</p>
 <div className="sc-grid"><section className="sc-panel"><h2>选择受阻情况</h2><p>查看不同问题的影响和处理方向。</p><div className="sc-options" role="group" aria-label="选择排程受阻情况">{cases.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.resource}</small></span><em>{item.status}</em></button>)}</div></section>
 <section className="sc-panel" aria-live="polite"><div className="sc-title"><div><p className="sc-kicker">本页不指定生产单</p><h2>{current.name}</h2></div><span className="sc-status">{current.status}</span></div><div className="sc-warning"><strong>原因</strong><p>{current.reason}</p></div><dl className="sc-facts"><div><dt>受影响资源</dt><dd>{current.resource}</dd></div><div><dt>对安排的影响</dt><dd>{current.impact}</dd></div><div><dt>跟进岗位</dt><dd>{current.owner}</dd></div></dl><div className="sc-next"><strong>下一步</strong><p>{current.next}</p><a className="sc-related" href={selected==='no-solution'?'#resource-load-demo':'#purchase-delivery-demo'}>{selected==='no-solution'?'查看设备日程':'查看采购到货'} →</a><small>页面资料独立，进入后需重新选择。</small></div><small>仿真不等于释放排程，候选不等于已承诺；进入计划工作区后请重新选择生产单和资源。</small><a href="#planning-journey">查看齐套与排程 <span aria-hidden="true">→</span></a></section></div></main>;
}
