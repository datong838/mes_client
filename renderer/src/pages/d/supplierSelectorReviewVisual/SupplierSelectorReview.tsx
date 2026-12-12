// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import { useMasterFacts } from '../../../components/visualShared/useMasterFacts';
import './supplierSelectorReview.css';



export default function SupplierSelectorReview() {
  const masters = useMasterFacts();
  const suppliers = masters.partners.map(x=>({id:x.id,name:x.name,code:x.code,scope:'（以供应商主数据为准）',status:'主数据在库'}));
  const [query,setQuery] = useState('');
  const [selected,setSelected] = useState(null);
  const [confirmed,setConfirmed] = useState(null);
  const results = suppliers.filter(item=>(item.name+item.code).toLowerCase().includes(query.trim().toLowerCase()));
  const current = suppliers.find(item=>item.id===selected);
  const result = suppliers.find(item=>item.id===confirmed);
  return <main className="ssr-page">
    <header className="ssr-header"><div><p>设计基础 / 供应商选择</p><h1>选择供应商</h1><span>按名称查找，查看物料范围并预览所选供应商。</span></div><a href="#design-overview">返回设计总览</a></header>
    <div className="ssr-notice">本页为参考的业务对照；选择不会写入采购或供应商资料，也不代表资格已审批。</div>{masters.loading&&<div role="status">供应商主数据读取中…</div>}{masters.error&&<div role="status">供应商主数据读取失败：{masters.error}</div>}
    <div className="ssr-layout"><section className="ssr-card"><div className="ssr-heading"><div><h2>供应商列表</h2><p>按名称或编号筛选后选择一项查看。</p></div><span aria-live="polite">{results.length} 家</span></div><label className="ssr-search">供应商名称或编号<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="输入名称或编号" /></label>{results.length ? <div className="ssr-options" aria-label="供应商列表">{results.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.name}</span><small>{item.code} · {item.status}</small><small>物料范围：{item.scope}</small></button>)}</div> : <div className="ssr-empty"><strong>没有找到供应商</strong><p>试试其他名称或编号。</p><button type="button" onClick={()=>setQuery('')}>查看全部供应商</button></div>}</section>
      <section className="ssr-card ssr-preview" aria-live="polite"><div className="ssr-preview-head"><div><p className="ssr-kicker">采购资料 / 业务对照</p><h2>选择预览</h2></div><span>未写入</span></div>{current ? <><h3>{current.name}</h3><dl><div><dt>供应商编号</dt><dd>{current.code}</dd></div><div><dt>物料范围</dt><dd>{current.scope}</dd></div><div><dt>资料状态</dt><dd>{current.status}</dd></div></dl><button className="ssr-confirm" type="button" onClick={()=>setConfirmed(current.id)}>确认选择 {current.name}</button><div className="ssr-note"><strong>资料与资格需另行核对</strong><p>本页选择不代表供应商资格或采购条件已确认。</p></div></> : <div className="ssr-empty"><strong>请选择供应商</strong><p>选择后可查看物料范围和资料状态。</p></div>}<div className="ssr-result"><strong>本页选择结果</strong>{result?<><p>{result.name} · {result.code}</p><button type="button" onClick={()=>{setConfirmed(null);setSelected(null);}}>清除选择</button></>:<p>尚未确认供应商</p>}<small>结果仅保留在本页，不写入采购或供应商资料。</small></div></section></div>
  </main>;
}
