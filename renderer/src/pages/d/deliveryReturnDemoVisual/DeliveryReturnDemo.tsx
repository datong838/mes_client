// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './deliveryReturnDemo.css';

const stages = [
  {id:'transport',label:'运输交接',status:'退回运输待核',title:'查看退回运输交接',quantity:'2 吨',detail:'客户拟退回 2 吨，运输交接信息待物流人员核对。',next:'物流岗位核对承运车辆、交接时间和退回数量。',role:'物流调度 赵琳'},
  {id:'receiving',label:'退回接收',status:'待仓储接收',title:'查看退回接收准备',quantity:'2 吨',detail:'客户退回 2 吨，仓储尚未确认接收，也未入库。',next:'仓管核对实到数量和质量情况，再按工作区流程处理。',role:'仓管 李敏 / 质量 王工'},
];

export default function DeliveryReturnDemo() {
  const [selected,setSelected] = useState('transport');
  const current = stages.find(item=>item.id===selected);
  return <main className="drt-page">
    <header className="drt-header"><div><p>仓储与交付 / 客户退回</p><h1>查看客户退回跟进</h1><span>分别查看运输交接和仓储接收准备。</span></div><a href="#warehouse-journey">返回库存与交付跟进</a></header>
    <div className="drt-notice">以下为本页业务资料；查看不办理运输、不确认接收，也不改变库存。</div>
    <section className="drt-summary"><div><span>原发货</span><strong>FH-2026-018</strong><small>6063 型材 · 发出 12 吨</small></div><div><span>拟退回数量</span><strong>2 吨</strong><small>客户 华辰制造 · 待确认</small></div><div><span>仓储状态</span><strong>待接收</strong><small>不代表已入库</small></div></section>
    <div className="drt-layout"><section className="drt-card"><h2>退回环节</h2><p>选择运输交接或退回接收查看。</p><div className="drt-options" aria-label="退回环节">{stages.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.status}</small></button>)}</div><div className="drt-reminder"><strong>待接收不等于已入库</strong><p>实际接收和库存状态需在相应工作区核对。</p></div></section>
      <section className="drt-card drt-detail" aria-live="polite"><div className="drt-detail-head"><div><p className="drt-kicker">原发货 FH-2026-018 / {current.label}</p><h2>{current.title}</h2></div><span>{current.status}</span></div><div className="drt-quantity"><span>拟退回数量</span><strong>{current.quantity}</strong><small>原发货数量 12 吨</small></div><p className="drt-description">{current.detail}</p><dl className="drt-facts"><div><dt>后续岗位</dt><dd>{current.role}</dd></div><div><dt>待核事项</dt><dd>{current.next}</dd></div></dl><a className="drt-link" href={selected==='transport'?'#transport-delivery':'#warehouse'}>{selected==='transport'?'查看运输交付工作区':'查看收货工作区'} →</a><small className="drt-hint">进入工作区后请重新选择单据，页面不会自动带入。</small></section></div>
  </main>;
}
