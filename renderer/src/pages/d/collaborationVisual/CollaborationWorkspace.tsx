// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useMemo} from 'react';
import {useWorkbenchFacts} from '../shared/useWorkbenchFacts';
import {useWorkspaceState,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';
import './collaboration.css';
import {useHandoffFacts, buildHandoffs} from './handoffFacts';

// 2026-12-11 Q73：原来这里 5 条交接全写死（编造的生产单号、客户需求号、收货批次、报价单与销售订单，
// 还带「首批已发 XX 吨、仍未发 XX 吨」这类编造数量）。
// 真库没有交接事项表（0 行）→ 五条按各自业务域的最近一张真单取数，见 handoffFacts.ts。
export { dueBucket } from './handoffFacts';

export default function CollaborationWorkspace(){
  // P10/F33：业务数字一律现算（workbench-facts），取不到显示「—」。
  const wfFacts = useWorkbenchFacts();
  const F = (k: string): string => { const v = wfFacts.facts?.[k]; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };
  const L = (k: string): string => { const lk = wfFacts.facts?.legacyKinds; const v = lk && typeof lk === 'object' ? lk[k] : undefined; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };

 const navigate=useWorkspaceNavigationState();
 const facts=useHandoffFacts();
 const handoffs=React.useMemo(()=>buildHandoffs(facts),[facts]);
 const detailRef=React.useRef(null);
 const [filter,setFilter]=useWorkspaceState('handoff-filter','全部事项');
 const [query,setQuery]=useWorkspaceState('handoff-query','');
 const [selected,setSelected]=useWorkspaceState('handoff-selected','CO-101');
 const [perspective,setPerspective]=useWorkspaceState('handoff-perspective','receive');
 const [notes,setNotes]=useWorkspaceState('handoff-local-notes',{});
 const visible=useMemo(()=>handoffs.filter(item=>(filter==='全部事项'||item.category===filter)&&[item.id,item.title,item.document,item.from,item.to].some(text=>text.toLowerCase().includes(query.trim().toLowerCase()))),[filter,query,handoffs]);
 const active=visible.find(item=>item.id===selected)||visible[0];
 return <main className="collab-page">
  <header className="collab-heading"><div><p>协同工作 / 交接事项</p><h1>跨岗协同</h1><span>前岗交来的事项在这里集中查看，明确当前要处理的内容和下一步。五条交接按各业务域最近一张真单取数；现有数据没有交接状态表，所以状态一律「待核对」。</span></div><div className="collab-header-links"><a href="#task-search" className="collab-back">查找任务</a><a href="#task-handoff-timeline-demo" className="collab-back">查看交接路线</a><button type="button" className="collab-back" onClick={()=>window.dispatchEvent(new Event('mes-chat-open'))}>工作对话</button><a href="#messages" className="collab-back">任务消息</a><a href="#workbench" className="collab-back">返回我的工作</a></div></header>
  <section className="collab-summary" aria-label="交接事项概览" role="status"><div><span>全部交接</span><strong>{handoffs.length}</strong><small>需关注</small></div><div><span>待核对</span><strong>{handoffs.filter(item=>item.category==='待核对').length}</strong><small>待岗位确认</small></div><div><span>处理中</span><strong>{handoffs.filter(item=>item.category==='处理中').length}</strong><small>跟进中</small></div></section><p className="collab-return-note" role="status">{facts.loading?'正在读取各业务域最近一张真单…':facts.error?`真单读取失败：${facts.error}，不显示替代单据。`:`五条交接按真单取数：生产单 ${F('productionOrders')} 张、产品规格 ${F('productSpecs')} 条、收货单 ${F('receipts')} 张、客户报价 ${F('customerQuotes')} 张、未交订单按实际明细合计；现有数据没有交接状态表，状态只写「待核对」，不编「处理中」。`}</p>
  <section className="collab-route-examples"><div><h2>按交接事项跟进</h2><p>按订单变更、采购延期等场景，查看当前责任岗位与下一步。</p></div><div><a href="#order-change-handoff">订单变更 →</a><a href="#purchase-delay-handoff">采购延期 →</a><a href="#quality-exception-journey">质量异常 →</a><a href="#equipment-fault-journey">设备故障 →</a></div></section>
  <div className="collab-columns"><section className="collab-list"><header><div><h2>交接事项</h2><p>选择一项，查看交接说明</p></div><label>查找事项<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索事项编号、生产单或岗位" /></label></header><nav className="collab-filters" aria-label="筛选交接事项">{['全部事项','待核对','处理中'].map(name=><button key={name} type="button" aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name}</button>)}</nav>
   <div className="collab-items">{visible.map(item=><button type="button" className="collab-item" aria-pressed={active?.id===item.id} onClick={()=>{setSelected(item.id);if(window.matchMedia('(max-width: 800px)').matches) requestAnimationFrame(()=>detailRef.current?.scrollIntoView({behavior:'smooth',block:'start'}));}} key={item.id}><span className="collab-item-top"><strong>{item.title}</strong><em>{item.category}</em></span><span>{item.document}</span><small>{item.from} → {item.to}{notes[item.id]?.trim()?' · 已填写待核说明':''}</small></button>)}{!visible.length&&<div className="collab-empty"><p>没有找到相关交接事项。请换一个单号、关键词或筛选条件。</p><button type="button" className="collab-back" onClick={()=>{setFilter('全部事项');setQuery('');}}>查看全部交接事项</button></div>}</div>
  </section><aside ref={detailRef} className="collab-detail" aria-live="polite">{active?<><p className="collab-kicker">交接详情 · {active.id}</p><h2>{active.title}</h2><span className="collab-badge">{active.category}</span><dl><div><dt>关联单据</dt><dd>{active.document}</dd></div><div><dt>交出岗位</dt><dd>{active.from}</dd></div><div><dt>接收岗位</dt><dd>{active.to}</dd></div></dl><section><h3>交接内容</h3><p>{active.content}</p></section><section><h3>下一步 · {active.to}</h3><p>{active.next}</p></section><section aria-label="当前办理与去向"><h3>现在等谁办、办完去哪</h3><div className="collab-filters" role="group" aria-label="选择查看角度"><button type="button" aria-pressed={perspective==='send'} onClick={()=>setPerspective('send')}>交出方说明</button><button type="button" aria-pressed={perspective==='receive'} onClick={()=>setPerspective('receive')}>接收方办理</button></div><p>{perspective==='send'?`${active.from} 已交给 ${active.to}：${active.content}`:`现在由 ${active.to} 办理：${active.next}`}</p><small>办完后回到对应工作区继续；切换上方只是换一种查看角度，不改变责任岗位和事项状态。</small></section><details className="collab-local-note"><summary>记录待核说明</summary><label>待核说明<textarea rows="3" value={notes[active.id]||''} onChange={event=>{const value=event.target.value;setNotes(previous=>({...previous,[active.id]:value}));}} placeholder="填写需要继续核对的内容" /></label><div role="status"><strong>本次填写</strong><p>{notes[active.id]?.trim()||'尚未填写待核说明。'}</p><small>仅保留当前工作会话，不发送交接或改变事项状态。</small></div><button type="button" onClick={()=>setNotes(previous=>({...previous,[active.id]:''}))}>清空本条说明</button></details><small className="collab-return-note">进入工作区后，请重新选择对应单据。</small><a className="collab-primary" href={active.href} onClick={()=>{
  if(active.id==='CO-105')navigate('order-journey-batch','delay');
  navigate('role-task-handoff',{
  ...active,roleName:active.to,status:active.category,
  sourceLabel:'跨岗交接',returnHref:'#collaboration',returnLabel:'返回跨岗协同',
 });}}>{active.action} <span aria-hidden="true">→</span></a></>:<p>选择左侧事项后查看详情。</p>}</aside></div>
 </main>;
}
