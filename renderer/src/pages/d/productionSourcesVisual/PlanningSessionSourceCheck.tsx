// @ts-nocheck — 视觉稿移植（八十五节）
import React,{useEffect,useState} from 'react';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import {useWorkspaceSnapshot} from '../customerDemand/WorkspaceSession';
import {inspectLocalOrderLifecycle} from '../salesOrders/localOrderLifecycle';
import {createPlanningEngineeringHandoff} from './planningEngineeringHandoff';
import {assessPlanningOrderEngineering} from './planningOrderEngineeringMatch';

const messages={engineering_unavailable:'工程资料当前不可用，请回工程发布岗重新核对交接。',confirmed_order_unavailable:'订单当前不可读、办理中或没有确定的确认结果，请回订单岗核对原结果。',different_tenant:'工程与订单不属于同一租户，请分别核对原件。',confirmation_original_unavailable:'未取得对应版本的确认原回执，请回订单岗核对。',order_line_unavailable:'订单行已不可用，请重新选择原行。',different_engineering_spec:'订单行与工程规格版本不同，请回工程或订单岗核对。',product_customer_identity_unavailable:'工程资料的产品或客户身份未核齐，请联系工程岗。',different_product_item:'订单行与工程产品不一致，请回责任岗核对。',different_product_customer:'订单与工程客户不一致，请回责任岗核对。'};

export default function PlanningSessionSourceCheck(){
 const engineering=useWorkspaceSnapshot('engineering-published-basis-inbox-v1')||[];
 const orders=useWorkspaceSnapshot('sales.order.local.lifecycle.v1')?.items||[];
 const candidates=engineering.filter(x=>x.grant?.purpose==='planning_basis');
 const [selectedEngineering,setSelectedEngineering]=useState(null),[selectedOrder,setSelectedOrder]=useState(null),[lineId,setLineId]=useState(''),[result,setResult]=useState(null);
 const ei=candidates.indexOf(selectedEngineering),oi=orders.indexOf(selectedOrder);
 const entry=oi<0?null:selectedOrder;
 const order=entry?inspectLocalOrderLifecycle(entry.handle):null;
 const lines=order?.state==='readable'&&!order.pending&&!order.inflight&&order.order?.state==='confirmed'?order.lines||[]:[];
 useEffect(()=>{if(selectedEngineering&&ei<0){setSelectedEngineering(null);setResult(null);}if(selectedOrder&&oi<0){setSelectedOrder(null);setLineId('');setResult(null);}},[selectedEngineering,selectedOrder,ei,oi]);
 useEffect(()=>{const clear=()=>setResult(null);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);return()=>{window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);};},[]);
 function check(){
  setResult(null);
  if(ei<0||oi<0||!lineId||!selectedEngineering||!selectedOrder){setResult({state:'selection_required'});return;}
  const handoff=createPlanningEngineeringHandoff(selectedEngineering.reader);
  if(!handoff.ok){setResult({state:'engineering_unavailable'});return;}
  setResult(assessPlanningOrderEngineering(handoff.handle,selectedOrder.handle,lineId));
 }
 return <section className="surface sources-session-check" aria-label="同会话订单与工程来源核对"><h2>核对本会话的订单与工程资料</h2><p>选择工程岗交来的资料和销售岗已确认的订单行，核对本次来源身份。这里不创建生产来源，也不占用订单额度。</p><p className="inline-note">订单行与工程资料须按原来源分别核对；来源不一致时请回销售岗或工程发布岗处理。本页核对不创建生产来源。</p><DesignTool title="来源核查设计边界"><p className="inline-note">当前核对中的订单和工程资料分别建立，同一来源的订单编制尚未接通；核对不一致时须回原责任岗，不能把独立案例当作同一张订单。</p></DesignTool>
 {!candidates.length&&<p>本会话尚无交给计划岗的工程资料。请先由工程发布岗交接，计划岗读取并核对。 <a href="#engineering-bundle">前往工程工作区</a></p>}
 {!orders.length&&<p>本会话尚无订单办理事项。请先由销售岗办理并确认订单。 <a href="#sales-orders">前往销售订单办理</a></p>}
 <div className="sources-form-grid"><label>工程交接<select value={ei<0?'':ei} onChange={e=>{setSelectedEngineering(e.target.value===''?null:candidates[Number(e.target.value)]);setResult(null);}}><option value="">选择工程资料</option>{candidates.map((x,i)=><option key={x.grant.id} value={i}>工程交接 {i+1} · 有效期至 {new Date(x.grant.expiresAt).toLocaleString('zh-CN')}</option>)}</select></label><label>订单事项<select value={oi<0?'':oi} onChange={e=>{setSelectedOrder(e.target.value===''?null:orders[Number(e.target.value)]);setLineId('');setResult(null);}}><option value="">选择订单事项</option>{orders.map((x,i)=><option key={i} value={i}>来源组{x.group} · 事项{x.caseId}</option>)}</select></label><label>确认订单行<select value={lineId} onChange={e=>{setLineId(e.target.value);setResult(null);}} disabled={!lines.length}><option value="">选择订单原行</option>{lines.map((x,i)=><option key={x.id} value={x.id}>第{i+1}行 · {x.clientLineKey}</option>)}</select></label></div>
 {entry&&!lines.length&&<p>该事项当前没有可选的已确认原行；请回订单岗核对读取权、办理状态与原结果。</p>}
 <button className="button" onClick={check}>重新读取并核对来源</button>
 {result&&result.state!=='selection_required'&&ei>=0&&oi>=0&&<div className="sources-alert" role="status">{result.state==='same_spec_observed'?<><strong>本次读取：订单行与工程身份相符</strong><p>这只是本次观察，不等于当前额度、客户生产用途、场地物料、材料、权限、校验或独立批准已通过。继续办理前须重新读取并逐项核对；本页尚不能用该订单编制或发布生产来源。</p></>:<p>{messages[result.state]||'来源当前无法核对，请回原责任岗检查交接与原件。'}</p>}</div>}
 {result?.state==='selection_required'&&<p role="status">请先选择工程资料、订单事项和订单原行。</p>}
 </section>;
}
