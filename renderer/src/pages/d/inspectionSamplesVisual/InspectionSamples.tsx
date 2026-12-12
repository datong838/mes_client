// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10 Q68：原来写死来料检验单 JY-2026-036、收货批次 SH-2026-036、物料 6063 铝棒、供应商华源材料、
// 样品 YP-01～03（600.2 / 40.02 等实测值）、检验员李岚、质量负责人陈工。
// 实测 quality_sampling_* 全 0 行、quality_observation 0、quality_measurement_attempt 0
// → 一条抽样与测量原值都没有；可核对真资料是收货单 4,610 / 批次 6,413。
import React, {useEffect, useState} from 'react';
import './inspectionSamples.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');
const EMPTY = {collections:0,requirements:0,observations:0,attempts:0,characteristics:0,receipts:0,lots:0};
const samples=[];
export default function InspectionSamples({onBack}){
 const [summary,setSummary]=useState(EMPTY),[loadErr,setLoadErr]=useState('');
 const [selected,setSelected]=useState(''),[filter,setFilter]=useState('全部'),[draft,setDraft]=useState({length:'',diameter:''}),[preview,setPreview]=useState(false);
 useEffect(()=>{let alive=true;fetch('/api/tnet/page/inspection-samples-reality',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(!alive)return;setSummary({...EMPTY,...(d?.summary||{})});})
   .catch(e=>{if(alive)setLoadErr(String(e?.message||e));});
  return()=>{alive=false;};},[]);
 const visible=samples.filter(item=>filter==='全部'||item.status===filter);
 const current=visible.find(item=>item.id===selected)||visible[0];
 return <main className="inspection-samples-demo"><header className="is-head"><div><p>质量工作台 / 样品测量</p><h1>检验样品测量</h1><span>选择样品查看尺寸和测量记录。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#quality-journey')}>返回来料质量跟进</button></header>
 <section className="is-summary"><div><span>来料检验单</span><strong>{loadErr?'读取失败':'0 张'}</strong><small>{loadErr?loadErr:`抽样记录 ${fmtN(summary.collections)} 条 · 抽样要求 ${fmtN(summary.requirements)} 条`}</small></div><div><span>检验物料</span><strong>未指定</strong><small>可核对：收货单 {fmtN(summary.receipts)} 张 · 批次 {fmtN(summary.lots)} 批</small></div><div><span>样品进度</span><strong>0 件</strong><small>测量原值 {fmtN(summary.observations)} 条 · 测量尝试 {fmtN(summary.attempts)} 条</small></div></section><p className="is-note">不提交检验判定或客诉结果。</p>
 <div className="is-grid"><section className="is-panel"><div className="is-title"><div><h2>样品列表</h2><p>选择一件样品查看测量记录。</p></div><small>{visible.length} 件</small></div><nav className="is-filters" aria-label="筛选样品">{['全部','待测量','已测量'].map(name=><button type="button" key={name} aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name}（{name==='全部'?samples.length:samples.filter(item=>item.status===name).length}）</button>)}</nav><div className="is-options" role="group" aria-label="选择检验样品">{visible.length===0&&<p className="is-empty">{loadErr?`读取失败：${loadErr}；不显示替代样品。`:'还没有任何检验样品：抽样记录 0 条，测量原值 0 条。缺测保持空白，空白不等于 0，也不拿样例尺寸顶替。'}</p>}{visible.map(item=><button type="button" key={item.id} aria-pressed={current&&current.id===item.id} onClick={()=>setSelected(item.id)}><span><strong>样品 {item.id}</strong><small>长度 {item.length||'尚未测量'} · 外径 {item.diameter||'尚未测量'}</small></span><em className={item.status==='待测量'?'pending':''}>{item.status}</em></button>)}</div></section>
 <section className="is-panel" aria-live="polite">{current?<><div className="is-title"><div><p className="is-kicker">来料检验单 · 样品 {current.id}</p><h2>样品 {current.id}</h2></div><span className="is-status">{current.status}</span></div><dl className="is-values"><div><dt>长度</dt><dd>{current.length||'尚未测量'}</dd></div><div><dt>外径</dt><dd>{current.diameter||'尚未测量'}</dd></div></dl><div className="is-record"><strong>测量记录</strong><p>{current.record}</p></div></>:<><div className="is-title"><div><p className="is-kicker">来料检验单 · 无记录</p><h2>当前没有可查看的样品</h2></div><span className="is-status">无记录</span></div><dl className="is-values"><div><dt>抽样记录</dt><dd>{fmtN(summary.collections)} 条</dd></div><div><dt>测量原值</dt><dd>{fmtN(summary.observations)} 条</dd></div></dl><p className="is-missing" role="status">没有样品就没有可测原值；空白不等于 0，不作任何合格判定。需要真实测量时，先在检验工作区按抽样要求落记录。</p></>}<small>质量结论需在检验工作区另行核对。</small><a href="#quality-journey">查看来料质量跟进 <span aria-hidden="true">→</span></a></section></div></main>;
}
