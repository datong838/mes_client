// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './transportHandoffDemo.css';

const trips = [
  {id:'loading',label:'待装车',number:'YS-2026-018',cargo:'6063 型材 · 8 吨',vehicle:'车辆与司机待确认',handoff:'仓储与物流待核对第二批发货单、包装和装车时间。',next:'核对可发数量、车辆与司机后，再按实际流程交接；装车完成前不算已发运。'},
  {id:'transit',label:'运输中',number:'YS-2026-016',batch:'XS-2026-018-B1',cargo:'铝型材 A-01 · 12 吨',vehicle:'沪 A·F2318 · 司机 陈师傅',handoff:'运输单已交物流跟进，客户签收资料尚待核对。',next:'物流跟进到货情况并回收签收资料；签收前订单仍为在途。'},
];

export default function TransportHandoffDemo() {
  const [selected,setSelected] = useWorkspaceState('transport-handoff-selected','loading');
  const [vehicle,setVehicle] = useWorkspaceState('transport-handoff-vehicle','');
  const [arrival,setArrival] = useWorkspaceState('transport-handoff-arrival','');
  const [receiptNote,setReceiptNote] = useWorkspaceState('transport-handoff-receipt-note','');
  const current = trips.find(item=>item.id===selected);
  return <main className="thd-page">
    <header className="thd-header"><div><p>仓储与交付 / 运输交接</p><h1>查看配车与运输交接</h1><span>按运输单查看待装车和在途的车辆、货物与交接待办。</span></div><a href="#warehouse-journey">返回库存与交付跟进</a></header>
    <div className="thd-notice">以下为本页业务资料；查看不安排车辆、不执行运输，也不确认签收。</div>
    <section className="thd-summary"><div><span>查看范围</span><strong>运输交接</strong><small>YS-2026-018、YS-2026-016</small></div><div><span>待装车</span><strong>1 单</strong><small>车辆与货物待核</small></div><div><span>运输中</span><strong>1 单</strong><small>签收资料待核</small></div></section>
    <div className="thd-layout"><section className="thd-card"><h2>选择运输单</h2><p>分别查看待装车和运输中的运输单。</p><div className="thd-options" aria-label="选择运输单">{trips.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label} · {item.number}</span><small>{item.cargo}</small></button>)}</div></section>
      <section className="thd-card thd-detail" aria-live="polite"><div className="thd-detail-head"><div><p className="thd-kicker">运输单 {current.number}</p><h2>{current.label}</h2></div><span>{current.label}</span></div><dl className="thd-facts">{current.batch&&<div><dt>关联订单批次</dt><dd>{current.batch}</dd></div>}<div><dt>货物与数量</dt><dd>{current.cargo}</dd></div><div><dt>配车信息</dt><dd>{current.vehicle}</dd></div><div><dt>签收状态</dt><dd>{selected==='loading'?'尚未装车':'待客户签收'}</dd></div></dl><div className="thd-block"><strong>交接内容</strong><p>{current.handoff}</p></div>{selected==='loading' && <div className="thd-planning"><h3>配车安排预览</h3><p>填写车辆和预计到厂时间，查看交接信息。</p><div className="thd-fields"><label>车牌号<input value={vehicle} onChange={event=>setVehicle(event.target.value)} placeholder="例如 沪 A·12345" /></label><label>预计到厂时间<input type="datetime-local" value={arrival} onChange={event=>setArrival(event.target.value)} /></label></div><div className="thd-preview"><strong>交接预览</strong><p>{vehicle.trim() || '车辆待填写'} · {arrival ? arrival.replace('T',' ') : '到厂时间待填写'} · {current.cargo}</p><small>填写内容只保留在本次页面，不会安排车辆。</small>{(vehicle||arrival)&&<button type="button" className="thd-clear" onClick={()=>{setVehicle('');setArrival('');}}>清除配车填写</button>}</div></div>}{selected==='transit'&&<details className="thd-receipt"><summary>填写签收跟进说明</summary><p>运输单 {current.number} 的签收资料仍待核对。</p><label>跟进说明<textarea rows="3" value={receiptNote} onChange={event=>setReceiptNote(event.target.value)} placeholder="例如：与客户核对签收资料" /></label><div className="thd-receipt-preview" role="status"><strong>跟进内容预览</strong><p>{receiptNote.trim()||'尚未填写跟进说明'}</p><small>只供查看，不确认签收或发送消息。</small></div></details>}<div className="thd-block"><strong>交接责任未转移</strong><p>{selected==='loading'?'尚未装车：货物仍在成品仓，保管责任在仓储；填写配车只作预览，不构成交接。':'已装车在途、客户未签收：货物随承运转移，但交付责任未完成；客户签收后才算完成交接。'}</p></div><div className="thd-next"><h3>下一步</h3><p>{current.next}</p><a href="#transport-delivery">查看运输交付工作区 →</a><small>进入工作区后请重新选择运输单，页面不会自动带入。</small></div></section></div>
  </main>;
}
