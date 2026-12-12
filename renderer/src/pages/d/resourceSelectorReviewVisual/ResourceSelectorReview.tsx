// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './resourceSelectorReview.css';

// 2026-12-10 Q68：原来列的是编造设备（挤压机 EX-01 / EX-02 / 一车间挤压资源池）。
// 实测 equipment 102 台、状态全 active，但台账编码是数字编号（001 / 1001…）且 schedule_assignment 0 行
// —— 既没有可读设备名，也没有任何计划占用，所以本页不列具体设备，只给真底数。
const resources = [];

export default function ResourceSelectorReview() {
  const [selected,setSelected] = useState(null),[query,setQuery]=useState(''),[confirmed,setConfirmed]=useState(null);
  const [dev,setDev]=useState(null);
  React.useEffect(()=>{let alive=true;fetch('/api/tnet/page/equipment-reality-summary',{headers:{Accept:'application/json'}})
    .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
    .then(d=>{if(alive)setDev(d?.summary||null);})
    .catch(()=>{});
   return()=>{alive=false;};},[]);
  const visible=resources.filter(item=>[item.name,item.pool,item.plan,item.actual].some(value=>value.toLowerCase().includes(query.trim().toLowerCase())));
  const current = resources.find(item=>item.id===selected);
  return <main className="rsr-page">
    <header className="rsr-header"><div><p>设计基础 / 排程资源选择</p><h1>选择设备或资源池</h1><span>查看计划状态与现场待核情况，预览所选资源。</span></div><a href="#design-overview">返回设计总览</a></header>
    <div className="rsr-notice">本页为参考的业务对照；选择不代表资源已预留或设备实际空闲，也不会提交排程。</div>
    <section className="rsr-summary"><div><span>设备台账</span><strong>{dev?`${dev.devices} 台`:'—'}</strong><small>{dev?`在用 ${dev.active} 台 · 停机 ${dev.downtime} 条 · 计划占用 ${dev.assignments} 条`:'读取中…'}</small></div><div><span>计划时段</span><strong>待核对</strong><small>请结合排程资料查看</small></div><div><span>现场情况</span><strong>待现场确认</strong><small>设备实际状态另行核对</small></div></section>
    <div className="rsr-layout"><section className="rsr-card"><h2>设备与资源池</h2><p>选择一项查看计划和现场状态。</p><label className="rsr-search">搜索资源<input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="输入设备或资源池" /></label><p role="status">显示 {visible.length} 项资源</p><div className="rsr-options" aria-label="设备与资源池">{!visible.length&&<p role="status">本页不列具体设备：台账编码是数字编号（001/1001…），没有可读名称；也没有资源池与计划占用（schedule_assignment 0 行）。共 {dev?dev.devices:'—'} 台在用台账可去设备工作区核对。</p>}{visible.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.name}</span><small>{item.pool}</small><small>{item.plan} / {item.actual}</small></button>)}</div>{!visible.length&&<div className="rsr-empty"><strong>没有找到资源</strong><p>请更换关键词或查看全部。</p><button type="button" onClick={()=>setQuery('')}>清除搜索</button></div>}</section>
      <section className="rsr-card rsr-preview" aria-live="polite"><div className="rsr-preview-head"><div><p className="rsr-kicker">排程资源 / 业务对照</p><h2>选择预览</h2></div><span>未预留</span></div>{current ? <><h3>{current.name}</h3><dl><div><dt>所属资源池</dt><dd>{current.pool}</dd></div><div><dt>计划状态</dt><dd>{current.plan}</dd></div><div><dt>现场状态</dt><dd>{current.actual}</dd></div></dl><div className="rsr-actions"><button type="button" onClick={()=>setConfirmed(current.id)}>确认选择</button><button type="button" onClick={()=>{setSelected(null);setConfirmed(null);}}>清除选择</button></div>{confirmed&&<div className="rsr-result" role="status"><strong>本地选择结果</strong><p>{resources.find(item=>item.id===confirmed)?.name}</p><small>仅本页选择，未预留设备。</small></div>}<div className="rsr-note"><strong>请分别核对计划与现场</strong><p>本地选择不会预约设备，也不代表实际空闲。</p></div></> : <div className="rsr-empty"><strong>请选择设备或资源池</strong><p>选择后可查看计划和现场待核状态。</p></div>}</section></div>
  </main>;
}
