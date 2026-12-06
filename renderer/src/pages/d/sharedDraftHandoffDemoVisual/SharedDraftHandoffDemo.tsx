// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './sharedDraftHandoffDemo.css';

const people=[{id:'chen',name:'陈师傅',role:'白班班组'},{id:'lin',name:'林师傅',role:'夜班班组'}];
export default function SharedDraftHandoffDemo({onBack}){
 const [current,setCurrent]=useState('chen'),[draft,setDraft]=useState('检查设备后继续核对生产数量。'),[confirm,setConfirm]=useState(false);const person=people.find(item=>item.id===current),other=people.find(item=>item.id!==current);
 return <main className="shared-draft-handoff-demo"><header className="shd-head"><div><p>共享工作台 / 人员切换</p><h1>换人前核对草稿</h1><span>查看当前人员和未提交内容的归属。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#endpoint-overview')}>返回多端总览</button></header>
 <p className="shd-note">本页为业务对照，不实现登录或权限变更；切换人员不代表提交草稿。</p><div className="shd-grid"><section className="shd-panel"><p className="shd-kicker">共享车间终端 01</p><h2>当前人员</h2><div className="shd-person"><span aria-hidden="true">人</span><div><strong>{person.name}</strong><small>{person.role}</small></div></div><p>换人前请核对当前页面的未提交内容。</p>{!confirm?<button className="shd-primary" type="button" onClick={()=>setConfirm(true)}>查看换人提示</button>:<div className="shd-confirm"><strong>切换为 {other.name}？</strong><p>草稿仍标记为陈师傅的未提交内容，不会因换人而提交。</p><div className="shd-actions"><button className="shd-primary" type="button" onClick={()=>{setCurrent(other.id);setConfirm(false);}}>确认切换显示</button><button type="button" onClick={()=>setConfirm(false)}>继续当前查看</button></div></div>}</section>
 <section className="shd-panel" aria-live="polite"><div className="shd-title"><div><p className="shd-kicker">生产记录 · 草稿</p><h2>未提交的处理说明</h2></div><span>未提交</span></div><dl className="shd-facts"><div><dt>草稿归属</dt><dd>陈师傅 · 白班班组</dd></div><div><dt>当前显示人员</dt><dd>{person.name} · {person.role}</dd></div></dl><label className="shd-field">草稿内容<textarea value={draft} onChange={event=>setDraft(event.target.value)} rows={4} disabled={current!=='chen'}/></label>{current!=='chen'&&<div className="shd-warning" role="status"><strong>保留原人员草稿</strong><p>当前显示为林师傅；陈师傅的草稿用于查看，尚未提交。</p></div>}<small>输入仅保留在本页；不代表真实任务保存或交接。</small></section></div></main>;
}
