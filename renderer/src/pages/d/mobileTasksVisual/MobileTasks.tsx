// @ts-nocheck — 视觉稿移植（九十六节）
// 2026-12-10 Q68：原来写死两条待办 RW-2026-041「工序卡 SC-2026-102 · 班组长张师傅」、
// RW-2026-042「移动任务接力草稿 · 质检员李岚」，doc 里还有班组「甲班」与关联工序卡 SC-2026-102。
// 移动待办没有独立表，它是桌面任务的窄屏变体：真实可派工的底数是生产单 39,035 / 领用申请 4,328 / 采购单 4,070，
// 下面列最近的真生产单，不编 RW 编号、人名与班组。
import React from 'react';
import './mobileTasks.css';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';

import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');
export default function MobileTasks(){
 const [taskState,setTaskState]=React.useState({loading:true,error:'',summary:null,orders:[]});
 const [handoff,setHandoff]=useWorkspaceState('terminal-handoff-review',null);
 const [reply,setReply]=React.useState('');
 React.useEffect(()=>{let alive=true;fetch('/api/tnet/page/mobile-tasks-reality',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(!alive)return;setTaskState({loading:false,error:'',summary:d?.summary||null,orders:Array.isArray(d?.orders)?d.orders:[]});})
   .catch(e=>{if(alive)setTaskState({loading:false,error:String(e?.message||e),summary:null,orders:[]});});
  return()=>{alive=false;};},[]);
 const orders=taskState.orders;
 const rows=[
 ...(handoff?[{no:'移动交接（未编号）',item:'来料检验后续',state:handoff.reply?'已核对':'待核对',tone:'info',owner:'交接岗（未分配）',stage:'移动接续',detail:handoff.note}]:[]),
 ...orders.map(o=>({no:o.orderNo,item:`工序卡 ${o.orderNo} · ${o.itemName||o.itemCode}`,state:'待办理',tone:'warning',owner:'班组长（未分配）',stage:'现场办理',detail:`计划量 ${fmtN(o.plannedQty)} · 状态 ${o.status}；移动端查看任务，进入工作区后重新选择对应单据。`})),
 ];
 return <TodoTable title="移动交接任务 · 待办" kicker="移动作业 / 交接任务" rows={rows} doc={[['终端','移动作业 · 窄屏变体'],['班组','按登录人所属班组（未指定）'],['待办来源','生产单 / 领用申请 / 采购单（现有数据）'],['待办',taskState.loading?'读取中…':taskState.error?`读取失败：${taskState.error}`:`${rows.length} 条（生产单 ${fmtN(taskState.summary?.productionOrders)} / 领用申请 ${fmtN(taskState.summary?.requisitions)} / 采购单 ${fmtN(taskState.summary?.purchaseOrders)}）`]]} hint="移动作业是桌面任务页的窄屏变体；离线草稿仅本机暂存，不伪造已上传。">
 {handoff&&<section className="surface handoff-review-card" aria-label="移动接续">
   <h2>来料检验后续 · 交接说明</h2>
   <p>交接说明：{handoff.note}</p>
   {handoff.reply?<><p role="status">业务核对记录已交回：{handoff.reply}</p><a className="qj-btn" href="#cross-device-handoff-demo">回桌面查看核对记录</a></>:<>
     <label>移动核对备注<textarea rows="2" value={reply} onChange={e=>setReply(e.target.value)}/></label>
     <div className="qj-actions"><button type="button" disabled={!reply.trim()} onClick={()=>setHandoff({...handoff,reply:reply.trim()})}>交回业务核对记录</button></div>
   </>}
 </section>}
 {!rows.length&&!taskState.loading&&<p className="qj-hint" role="status">{taskState.error?`读取失败：${taskState.error}；不显示替代待办。`:'没有可派工的真实生产单；不摆样例待办。'}</p>}
 </TodoTable>;
}
