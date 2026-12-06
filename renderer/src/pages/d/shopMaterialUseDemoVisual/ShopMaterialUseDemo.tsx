// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './shopMaterialUseDemo.css';

const sources=[
 {id:'direct',name:'直接领料',source:'领料单 LL-2026-018',quantity:'600 千克',status:'待核对',detail:'领料单 LL-2026-018 指向本次生产用料，实际使用情况需另行核对。',next:'仓储与班组核对领料单、批次和实际使用量。'},
 {id:'custody',name:'现场保管',source:'保管交接 BJ-2026-021',quantity:'200 千克',status:'待核对',detail:'保管交接 BJ-2026-021 的材料由一车间甲班保管，保管数量不等于已耗用。',next:'班组核对保管人和现场实物后，再查看耗用记录。'},
 {id:'remainder',name:'现场余料',source:'余料记录 YL-2026-008',quantity:'80 千克',status:'待核对',detail:'余料记录 YL-2026-008 的余料仍在现场，去向和数量需核对。',next:'班组与仓储核对余料，再按实际流程安排。'},
];
const checks={direct:['核对领料单、材料批次及领用数量。','实际使用量需与现场记录另行核对。'],custody:['核对保管交接记录、保管人员和现场实物。','保管数量不作为实际耗用数量。'],remainder:['核对现场余料数量和批次。','余料去向由班组与仓储另行确认。']};
export default function ShopMaterialUseDemo({onBack}){
 const [selected,setSelected]=useState('direct');const current=sources.find(item=>item.id===selected);
 return <main className="shop-material-use-demo"><header className="sm-head"><div><p>生产现场 / 耗料来源</p><h1>现场用料来源查看</h1><span>分别查看领料、保管和现场余料。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#production-journey')}>返回生产单跟进</button></header>
 <p className="sm-note">以下为本页业务资料，不提交报工或执行真实交班。领料、保管、余料是三种不同来源，数量不能相加当作同一笔耗料；查看不会扣减库存。</p><div className="sm-grid"><section className="sm-panel"><h2>选择来源</h2><p>选择一项查看数量、状态和下一步。</p><div className="sm-options" role="group" aria-label="选择现场用料来源">{sources.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.source}</small></span><em>{item.status}</em></button>)}</div></section>
 <section className="sm-panel" aria-live="polite"><div className="sm-title"><div><p className="sm-kicker">生产单 SC-2026-026 · 挤压工序 · 一车间甲班</p><h2>{current.name}</h2></div><span className="sm-status">{current.status}</span></div><p>{current.detail}</p><dl className="sm-facts"><div><dt>来源记录</dt><dd>{current.source}</dd></div><div><dt>记录数量</dt><dd>{current.quantity}</dd></div><div><dt>当前状态</dt><dd>{current.status}</dd></div></dl><details className="sm-check" key={current.id}><summary>查看{current.name}核对明细</summary><ul>{checks[current.id].map(check=><li key={check}>{check}</li>)}</ul></details><div className="sm-next"><strong>下一步</strong><p>{current.next}</p></div><div className="sm-links"><a href="#warehouse">查看仓储工作区 →</a><a href="#reporting">查看现场报工 →</a></div><small>进入各页面后请重新选择生产单和来源记录。</small><a href="#production-journey">查看生产单跟进 <span aria-hidden="true">→</span></a></section></div></main>;
}
