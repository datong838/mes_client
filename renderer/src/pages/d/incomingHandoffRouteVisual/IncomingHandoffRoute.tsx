// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useEffect,useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './incomingHandoffRoute.css';

// 2026-12-10 Q68：原来三段写死 CG-2026-018（铝棒 8,000 千克）/ SH-2026-016（1,000 千克）/ JY-2026-036（6063 铝棒）。
// 真单在库里：purchase_order 4,070 张、收货单 clrkdml 4,610 张，取各自最近一张；检验这段 0 条记录（不编检验单）。
const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');
const buildSteps = (data) => [
 {id:'purchase',title:'采购到货跟进',role:'采购员',document:data?.latestPurchase?`采购单 ${data.latestPurchase.orderNo} · ${data.latestPurchase.createdOn} · ${data.latestPurchase.status}`:`采购单暂无（共 ${fmtN(data?.summary?.purchaseOrders)} 张）`,status:'到货待核',description:'查看供应商发运及预计到货情况，核对采购资料。',next:'与供应商确认到货安排并通知仓储准备。',href:'#purchase-delivery-demo',action:'查看采购到货'},
 {id:'warehouse',title:'仓储收货',role:'仓管员',document:data?.latestInbound?`收货单 ${data.latestInbound.inboundNo} · ${data.latestInbound.receivedOn} · 供应商 ${data.latestInbound.supplierCode}`:`收货单暂无（共 ${fmtN(data?.summary?.inboundOrders)} 张）`,status:'单据与数量待核',description:'核对到货单、物料标识和数量，查看待检隔离情况。',next:'核对收货资料后交质量岗位查看检验准备。',href:'#warehouse-receiving-demo',action:'查看仓储收货'},
 {id:'quality',title:'质量检验',role:'质量检验员',document:`检验记录 ${fmtN(data?.summary?.observations)} 条 · 抽样 ${fmtN(data?.summary?.collections)} 条（尚未承接）`,status:'检验资料待核',description:'查看适用标准、样品和测量情况；到货不代表检验合格。',next:'质量岗位核对样品与测量记录，再按实际流程处理。',href:'#inspection-samples-demo',action:'查看样品测量'},
];
export default function IncomingHandoffRoute({onBack}) {
  const [data,setData]=useState(null),[loadErr,setLoadErr]=useState('');
  useEffect(()=>{let alive=true;fetch('/api/tnet/page/incoming-handoff-reality',{headers:{Accept:'application/json'}})
    .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
    .then(d=>{if(!alive)return;setData(d);})
    .catch(e=>{if(alive)setLoadErr(String(e?.message||e));});
   return()=>{alive=false;};},[]);
  const steps=buildSteps(data);
  const [selected,setSelected]=useWorkspaceState('incoming-handoff-stage',steps[0].id),[notes,setNotes]=useWorkspaceState('incoming-handoff-notes',{});
  const current=steps.find(item=>item.id===selected)||steps[0],index=steps.findIndex(item=>item.id===current.id);
  return <main className="incoming-handoff-route-demo"><header className="inroute-head"><div><p>协同工作 / 来料交接</p><h1>来料跨岗交接</h1><span>采购、仓储与质量分别查看来料待办，按环节看清当前办理岗位和下一步交接。</span></div><button type="button" onClick={()=>onBack?onBack():window.location.hash='#collaboration'}>返回跨岗协同</button></header>
    <p className="inroute-notice">本页展示业务资料，各环节单据互不关联；进入工作区后请重新选择资料。{loadErr?` 读取失败：${loadErr}，不显示替代单据。`:""}</p>
    <div className="inroute-layout"><section className="inroute-list" aria-label="选择责任岗位"><h2>责任岗位</h2>{steps.map((item,index)=><button className="inroute-step" type="button" key={item.id} aria-pressed={item.id===selected} onClick={()=>setSelected(item.id)}><span className="inroute-number">{index+1}</span><span><strong>{item.title}</strong><small>{item.role}</small></span><span className="inroute-arrow" aria-hidden="true">›</span></button>)}</section>
    <section className="inroute-detail"><div className="inroute-detail-head"><span>岗位待办</span><span className="inroute-status">{current.status}</span></div><h2>{current.title}</h2><p>{current.description}</p><dl><div><dt>对应单据</dt><dd>{current.document}</dd></div><div><dt>当前办理岗位</dt><dd>{current.role}</dd></div><div><dt>下一步交给谁</dt><dd>{current.next}</dd></div><div><dt>办完回到</dt><dd>返回来料跨岗交接，切换下一责任岗环节</dd></div></dl><section className="inroute-record"><label>待核说明<textarea rows="3" value={notes[current.id]||''} onChange={event=>{const value=event.target.value;setNotes(previous=>({...previous,[current.id]:value}));}} placeholder="填写本岗位需要核对的事项" /></label><p role="status">{notes[current.id]?.trim()||'尚未填写待核说明。'}</p><small>仅暂存在当前页面，不发送或改变交接状态；正式办理在工作区完成。</small></section><div className="inroute-switch">{index>0&&<button type="button" onClick={()=>setSelected(steps[index-1].id)}>上一步 · {steps[index-1].role}</button>}{index<steps.length-1&&<button type="button" onClick={()=>setSelected(steps[index+1].id)}>下一步交给 · {steps[index+1].role}</button>}</div><a className="inroute-primary" href={current.href}>{current.action} <span aria-hidden="true">→</span></a><p className="inroute-foot">各环节分别办理，切换责任岗位查看对应待办。</p></section></div>
  </main>;
}
