// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState,useEffect} from 'react';
import './factorySelectorReview.css';

// F26/P2：工厂改读真库 site（1 家：XIDE-01 旭德铝制品）——不再写死三工厂。
// site 表无「位置/业务范围」列 → 如实显示「未取得」，不编东区/西区。
import {useEffect,useState} from 'react';
const API='/api/tnet/page/org-catalog';
function useFactories(){
  const [list,setList]=useState([]);
  useEffect(()=>{let alive=true;fetch(API,{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status))).then(d=>{if(alive)setList((d.sites||[]).map(s=>({id:s.code,name:s.name,location:'未取得',scope:'未取得',status:s.status||'未取得'})));}).catch(()=>{if(alive)setList([]);});return()=>{alive=false};},[]);
  return list;
}
export default function FactorySelectorReview(){const factories=useFactories();const [query,setQuery]=useState('');const [selected,setSelected]=useState('');const [confirmed,setConfirmed]=useState('');const visible=factories.filter(item=>(item.name+item.id).toLowerCase().includes(query.trim().toLowerCase()));const current=factories.find(item=>item.id===selected);const result=factories.find(item=>item.id===confirmed);return <main className="fs-page"><header className="fs-head"><div><p>工作范围 / 工厂</p><h1>选择工厂</h1><span>按名称或编号查找，核对后确认选择。</span></div><a href="#design-overview">返回界面总览</a></header><div className="fs-grid"><section className="fs-card"><div className="fs-title"><h2>工厂列表</h2><span role="status">{visible.length} 个</span></div><label className="fs-search">搜索工厂<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="输入工厂名称或编号"/></label>{visible.length?<div className="fs-list" role="group" aria-label="选择工厂">{visible.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><strong>{item.name}</strong><small>{item.id} · {item.location}</small><em>{item.status}</em></button>)}</div>:<div className="fs-empty"><strong>没有找到工厂</strong><p>请检查名称或编号。</p><button type="button" onClick={()=>setQuery('')}>清除搜索</button></div>}</section><section className="fs-card" aria-live="polite"><h2>工厂详情</h2>{current?<><h3>{current.name}</h3><dl><div><dt>工厂编号</dt><dd>{current.id}</dd></div><div><dt>位置</dt><dd>{current.location}</dd></div><div><dt>业务范围</dt><dd>{current.scope}</dd></div><div><dt>资料状态</dt><dd>{current.status}</dd></div></dl><button className="fs-confirm" type="button" onClick={()=>setConfirmed(current.id)}>确认选择 {current.name}</button></>:<div className="fs-empty"><strong>尚未选择工厂</strong><p>选择工厂后查看详情。</p></div>}<div className="fs-result"><strong>当前选择</strong>{result?<><p>{result.name} · {result.id}</p><button type="button" onClick={()=>{setConfirmed('');setSelected('');}}>清除选择</button></>:<p>尚未确认工厂</p>}<small>选择结果仅保留当前页面，具体工作范围需另行确认。</small></div></section></div></main>}
