// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './schedulingConflictDemo.css';

const cases=[
 {id:'no-solution',name:'排程方案无解',status:'待调整',resource:'挤压机 EX-01',reason:'挤压机 EX-01 在 11 月 25 日 08:00–12:00 已被保养预约占用，与 SC-2026-101 挤压工序计划时段冲突。',impact:'当前条件下，SC-2026-101 的 100 支挤压工序暂无法安排在 EX-01。',owner:'计划员 / 设备岗位',next:'计划员与设备岗位核对 EX-01 保养结束时间与 EX-02 可用时段，由排程员调整候选 A/B。'},
 {id:'missing',name:'待补资料',status:'资料未齐',resource:'6063 铝棒',reason:'6063 铝棒尚缺 100 千克，采购到货时间未确认。',impact:'SC-2026-101 的 100 支生产暂无法确认何时具备齐套条件。',owner:'采购员 / 计划员',next:'采购员核对 100 千克铝棒到货时间，计划员补齐后由排程员重新查看 11 月 25 日安排。'},
];
export default function SchedulingConflictDemo({onBack}){
 const [selected,setSelected]=useState('no-solution');const current=cases.find(item=>item.id===selected);
 return <main className="scheduling-conflict-demo"><header className="sc-head"><div><p>生产计划 / 排程核对</p><h1>排程受阻情况</h1><span>查看冲突原因、受影响资源和跟进岗位。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#planning-journey')}>返回齐套与排程</button></header>
 <section className="sc-summary"><div><span>生产单</span><strong>SC-2026-101</strong><small>6063 型材 · 100 支</small></div><div><span>产品与数量</span><strong>6063 型材 · 100 支</strong><small>生产安排待核</small></div><div><span>当前查看</span><strong>{current.name}</strong><small>{current.status}</small></div></section><p className="sc-note">以下为本页业务资料，查看不会生成生产单或下达派工。</p>
 <div className="sc-grid"><section className="sc-panel"><h2>选择受阻情况</h2><p>查看不同问题的影响和处理方向。</p><div className="sc-options" role="group" aria-label="选择排程受阻情况">{cases.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.resource}</small></span><em>{item.status}</em></button>)}</div></section>
 <section className="sc-panel" aria-live="polite"><div className="sc-title"><div><p className="sc-kicker">生产单 SC-2026-101</p><h2>{current.name}</h2></div><span className="sc-status">{current.status}</span></div><div className="sc-warning"><strong>原因</strong><p>{current.reason}</p></div><dl className="sc-facts"><div><dt>受影响资源</dt><dd>{current.resource}</dd></div><div><dt>对安排的影响</dt><dd>{current.impact}</dd></div><div><dt>跟进岗位</dt><dd>{current.owner}</dd></div></dl><div className="sc-next"><strong>下一步</strong><p>{current.next}</p><a className="sc-related" href={selected==='no-solution'?'#resource-load-demo':'#purchase-delivery-demo'}>{selected==='no-solution'?'查看设备日程':'查看采购到货'} →</a><small>页面资料独立，进入后需重新选择。</small></div><small>仿真不等于释放排程，候选不等于已承诺；进入计划工作区后请重新选择生产单和资源。</small><a href="#planning-journey">查看齐套与排程 <span aria-hidden="true">→</span></a></section></div></main>;
}
