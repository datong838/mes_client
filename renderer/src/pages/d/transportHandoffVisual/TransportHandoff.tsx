// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useEffect,useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './transportHandoff.css';

// 2026-12-10 Q68：原来写死两个运输单号、批次、车牌沪A·F2318、司机姓氏与吨数。改为读真未交订单
// （page/orderSecondDelivery/list，实测 5,369 单未交）；车辆与司机在老库没有字段，一律显示待确认。
const fmtN=(v)=>Number(v||0).toLocaleString('zh-CN',{maximumFractionDigits:2});
const buildTrips=(rows)=>rows.slice(0,2).map((r,i)=>({
 id:i===0?'loading':'transit',
 label:i===0?'待装车':'运输中',
 number:r.orderNo,
 cargo:`${r.customerName||'客户未标'} · 未交 ${fmtN(r.pendingQty)}`,
 vehicle:'车辆与司机待确认',
 handoff:i===0?'仓储与物流待核对本次发货单、包装和装车时间。':'发货资料已交物流跟进，客户签收资料尚待核对。',
 next:i===0?'核对可发数量、车辆与司机后，再按实际流程交接；装车完成前不算已发运。':'物流跟进到货情况并回收签收资料；签收前订单仍为在途。',
}));

export default function TransportHandoff() {
  const [rows,setRows] = useState([]),[loadErr,setLoadErr] = useState('');
  useEffect(()=>{let alive=true;fetch('/api/tnet/page/orderSecondDelivery/list?pageSize=2',{headers:{Accept:'application/json'}})
    .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
    .then(d=>{if(!alive)return;setRows(Array.isArray(d?.rows)?d.rows:[]);})
    .catch(e=>{if(alive)setLoadErr(String(e?.message||e));});
   return()=>{alive=false;};},[]);
  const trips = buildTrips(rows);
  const [selected,setSelected] = useWorkspaceState('transport-handoff-selected','loading');
  const [vehicle,setVehicle] = useWorkspaceState('transport-handoff-vehicle','');
  const [arrival,setArrival] = useWorkspaceState('transport-handoff-arrival','');
  const [receiptNote,setReceiptNote] = useWorkspaceState('transport-handoff-receipt-note','');
  const EMPTY_TRIP={id:'none',label:'未取得',number:'—',cargo:'—',vehicle:'—',handoff:'没有可交接的运输单。',next:'先在有未交订单后回到本页核对。'};
  const current = trips.find(item=>item.id===selected)||trips[0]||EMPTY_TRIP;
  const hasTrip = trips.length>0;
  return <main className="thd-page">
    <header className="thd-header"><div><p>仓储与交付 / 运输交接</p><h1>查看配车与运输交接</h1><span>按运输单查看待装车和在途的车辆、货物与交接待办。</span></div><a href="#warehouse-journey">返回库存与交付跟进</a></header>
    <div className="thd-notice">查看不安排车辆、不执行运输，也不确认签收。</div>
    <section className="thd-summary"><div><span>查看范围</span><strong>运输交接</strong><small>{trips.length?trips.map(t=>t.number).join("、"):(loadErr?"读取失败："+loadErr:"无未交订单")}</small></div><div><span>待装车</span><strong>{trips.filter(t=>t.id==="loading").length} 单</strong><small>车辆与货物待核</small></div><div><span>运输中</span><strong>{trips.filter(t=>t.id==="transit").length} 单</strong><small>签收资料待核</small></div></section>
    <div className="thd-layout"><section className="thd-card"><h2>选择运输单</h2><p>分别查看待装车和运输中的运输单。</p><div className="thd-options" aria-label="选择运输单">{!trips.length&&<p role="status">没有未交订单可交接{loadErr?"（读取失败："+loadErr+"）":""}；不摆样例运输单。</p>}{trips.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label} · {item.number}</span><small>{item.cargo}</small></button>)}</div></section>
      <section className="thd-card thd-detail" aria-live="polite">{!hasTrip&&<p role="status">当前没有可查看的运输交接。</p>}<div className="thd-detail-head"><div><p className="thd-kicker">运输单 {current.number}</p><h2>{current.label}</h2></div><span>{current.label}</span></div><dl className="thd-facts">{current.batch&&<div><dt>关联订单批次</dt><dd>{current.batch}</dd></div>}<div><dt>货物与数量</dt><dd>{current.cargo}</dd></div><div><dt>配车信息</dt><dd>{current.vehicle}</dd></div><div><dt>签收状态</dt><dd>{selected==='loading'?'尚未装车':'待客户签收'}</dd></div></dl><div className="thd-block"><strong>交接内容</strong><p>{current.handoff}</p></div>{hasTrip && selected==='loading' && <div className="thd-planning"><h3>配车安排预览</h3><p>填写车辆和预计到厂时间，查看交接信息。</p><div className="thd-fields"><label>车牌号<input value={vehicle} onChange={event=>setVehicle(event.target.value)} placeholder="例如 沪 A·12345" /></label><label>预计到厂时间<input type="datetime-local" value={arrival} onChange={event=>setArrival(event.target.value)} /></label></div><div className="thd-preview"><strong>交接预览</strong><p>{vehicle.trim() || '车辆待填写'} · {arrival ? arrival.replace('T',' ') : '到厂时间待填写'} · {current.cargo}</p><small>填写内容只保留在本次页面，不会安排车辆。</small>{(vehicle||arrival)&&<button type="button" className="thd-clear" onClick={()=>{setVehicle('');setArrival('');}}>清除配车填写</button>}</div></div>}{selected==='transit'&&<details className="thd-receipt"><summary>填写签收跟进说明</summary><p>运输单 {current.number} 的签收资料仍待核对。</p><label>跟进说明<textarea rows="3" value={receiptNote} onChange={event=>setReceiptNote(event.target.value)} placeholder="例如：与客户核对签收资料" /></label><div className="thd-receipt-preview" role="status"><strong>跟进内容预览</strong><p>{receiptNote.trim()||'尚未填写跟进说明'}</p><small>只供查看，不确认签收或发送消息。</small></div></details>}<div className="thd-block"><strong>交接责任未转移</strong><p>{selected==='loading'?'尚未装车：货物仍在成品仓，保管责任在仓储；填写配车只作预览，不构成交接。':'已装车在途、客户未签收：货物随承运转移，但交付责任未完成；客户签收后才算完成交接。'}</p></div><div className="thd-next"><h3>下一步</h3><p>{current.next}</p><a href="#transport-delivery">查看运输交付工作区 →</a><small>进入工作区后请重新选择运输单，页面不会自动带入。</small></div></section></div>
  </main>;
}
