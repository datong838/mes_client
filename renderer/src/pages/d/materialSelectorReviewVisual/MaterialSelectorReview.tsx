// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useEffect,useState} from 'react';
import { useMasterFacts } from '../../../components/visualShared/useMasterFacts';
import './materialSelectorReview.css';
import {useWorkspaceSnapshot,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';


export default function MaterialSelectorReview({onBack}){
 const masters=useMasterFacts();
 const materials=masters.items.map(x=>({id:x.code,name:x.name,spec:'（规格以主数据为准）',unit:''}));
 const request=useWorkspaceSnapshot('purchase-step-material-request');
 const [fromPurchase]=useState(Boolean(request));
 const draft=useWorkspaceSnapshot('purchase-step-review-draft');
 const navigate=useWorkspaceNavigationState();
 useEffect(()=>{if(fromPurchase)navigate('purchase-step-material-request',null);},[fromPurchase,navigate]);
 function returnToPurchase(material) {
  if(material&&draft)navigate('purchase-step-review-draft',{
   ...draft,material:material.name,materialId:material.id,unit:material.unit,
   quantity:draft.unit===material.unit?draft.quantity:'',
  });
  window.location.hash='#purchase-step-form-demo';
 }
 const [query,setQuery]=useState(''),[selected,setSelected]=useState(''),[confirmed,setConfirmed]=useState('');const visible=materials.filter(item=>[item.id,item.name,item.spec].some(value=>value.toLowerCase().includes(query.trim().toLowerCase()))),current=materials.find(item=>item.id===selected);
 return <main className="material-selector-review"><header className="ms-head"><div><p>采购申请 / 物料选择</p><h1>选择采购物料</h1><span>搜索并查看物料编号、规格和单位。</span></div><button type="button" onClick={()=>fromPurchase?returnToPurchase():onBack?onBack():(window.location.hash='#design-overview')}>{fromPurchase?'取消并返回申请':'返回设计总览'}</button></header>
 <p className="ms-note">以下为独立业务对照；选择不会修改物料主数据或提交采购申请。</p>{masters.loading&&<p role="status">物料主数据读取中…</p>}{masters.error&&<p role="status">物料主数据读取失败：{masters.error}</p>}{!masters.loading&&!materials.length&&!masters.error&&<p role="status">现有数据没有物料主数据。</p>}<div className="ms-selection" role="status"><div><strong>本次选择</strong><p>{confirmed ? `${materials.find(item=>item.id===confirmed).name} · ${confirmed}` : '尚未确认物料'}</p></div>{confirmed&&<button type="button" onClick={()=>{setConfirmed('');setSelected('');}}>清除选择</button>}</div><div className="ms-grid"><section className="ms-panel"><div className="ms-title"><div><h2>物料列表</h2><p aria-live="polite">显示 {visible.length} 项物料</p></div></div><label className="ms-field">搜索物料<input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="输入编号、名称或规格"/></label><div className="ms-options" role="group" aria-label="选择物料">{visible.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.id} · {item.spec}</small></span><em>{item.unit}</em></button>)}</div>{!visible.length&&<div className="ms-empty" role="status"><strong>没有找到相关物料</strong><p>请检查编号或尝试其他名称。</p><button type="button" onClick={()=>setQuery('')}>清除搜索</button></div>}</section>
 <section className="ms-panel" aria-live="polite"><h2>所选物料预览</h2>{current?<><p>请核对物料资料后再回到申请。</p><dl className="ms-facts"><div><dt>物料编号</dt><dd>{current.id}</dd></div><div><dt>物料名称</dt><dd>{current.name}</dd></div><div><dt>规格</dt><dd>{current.spec}</dd></div><div><dt>单位</dt><dd>{current.unit}</dd></div></dl><button type="button" className="ms-confirm" onClick={()=>fromPurchase?returnToPurchase(current):setConfirmed(current.id)}>{fromPurchase?'带回采购申请':'确认选择此物料'}</button><div className="ms-next"><strong>下一步</strong><p>采购岗位核对物料与申请数量后，按实际流程填写申请。</p></div><small>这里仅预览，不会写入采购申请。</small></>:<div className="ms-empty"><strong>尚未选择物料</strong><p>从列表中选择一项，查看编号、规格和单位。</p></div>}</section></div></main>;
}
