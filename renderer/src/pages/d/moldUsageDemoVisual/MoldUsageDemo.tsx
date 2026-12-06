// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import './moldUsageDemo.css';

const molds=[
 {id:'MJ-2026-018',name:'平面型材挤压模',used:'8,400 次',limit:'10,000 次',percent:84,state:'接近维护提醒',description:'在挤压车间 1 号机旁，由班组长王磊保管；近期使用集中，距维护参考值还差 1,600 次。',history:[['11 月 11 日','挤压使用 SC-2026-026','200 次'],['11 月 08 日','挤压使用 SC-2026-025','180 次'],['11 月 03 日','挤压使用 SC-2026-023','160 次']]},
 {id:'MJ-2026-026',name:'角型材挤压模',used:'3,200 次',limit:'10,000 次',percent:32,state:'正常跟进',description:'在模具库 A 区 2 号架，由模具管理员张建国保管；使用次数较少，距维护参考值还差 6,800 次。',history:[['11 月 10 日','挤压使用 SC-2026-022','150 次'],['11 月 06 日','挤压使用 SC-2026-019','120 次'],['10 月 30 日','挤压使用 SC-2026-015','130 次']]},
];
export default function MoldUsageDemo(){
 const [selected,setSelected]=useState(molds[0].id);const [record,setRecord]=useState(null);const mold=molds.find(item=>item.id===selected);
 return <main className="mud-page"><header className="mud-header"><div><p>模具管理 / 使用与寿命</p><h1>模具使用与维护提醒</h1><span>按模具查看累计使用次数、当前位置与距维护参考值的差距。</span></div><a href="#tooling-journey">返回模具跟进</a></header>
 <div className="mud-notice">以下为本页业务资料，使用次数与维护提醒不改变模具资格或生产安排。</div>
 <div className="mud-layout"><section className="mud-card"><h2>选择模具</h2><p>按编号选择模具，查看保管位置、累计次数与维护差距。</p><div className="mud-list">{molds.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);setRecord(null)}}><span><strong>{item.name}</strong><small>{item.id}</small></span><em>{item.state}</em></button>)}</div></section>
 <section className="mud-card mud-detail" aria-live="polite"><div className="mud-title"><div><p>{mold.id}</p><h2>{mold.name}</h2></div><span>{mold.state}</span></div><div className="mud-stats"><div><span>累计使用</span><strong>{mold.used}</strong></div><div><span>维护参考值</span><strong>{mold.limit}</strong></div><div><span>距参考值</span><strong>{(10000-Number(mold.used.replace(/[^0-9]/g,''))).toLocaleString('zh-CN')} 次</strong></div></div><div className="mud-bar" role="progressbar" aria-label="累计使用占维护参考值" aria-valuemin="0" aria-valuemax="100" aria-valuenow={mold.percent}><span style={{width:mold.percent+'%'}}/></div><p>{mold.description}</p><h3>近期使用记录</h3><div className="mud-history">{mold.history.map(([date,type,count],index)=><button type="button" key={date} className="mud-record-choice" aria-pressed={record===index} onClick={()=>setRecord(index)}><span>{date}</span><strong>{type}</strong><b>{count}</b></button>)}</div>{record!==null&&<section className="mud-record-detail" aria-live="polite"><h3>使用记录详情</h3><p>{mold.id} · {mold.history[record][0]}</p><p>{mold.history[record][1]} · 本次 {mold.history[record][2]}</p><small>合成记录；查看不登记生产次数，也不改变模具状态。</small><button type="button" onClick={()=>setRecord(null)}>收起详情</button></section>}<div className="mud-next"><strong>当前核对与下一步</strong><p>{mold.state==='接近维护提醒'?'模具管理员张建国核对磨损后安排维护；维护本身不改变模具资格。':'班组长王磊继续使用，累计到 9,000 次前安排检查；资格需另行确认。'}</p><a href="#mold-life-demo">查看寿命与维护 →</a></div></section></div></main>;
}
