// @ts-nocheck — 视觉稿移植（九十六节）
import React from 'react';
import './mobileTasks.css';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {terminalHandoffSample as sample} from '../../../components/visualShared/terminalHandoffSample';

import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function MobileTasks(){
 const [handoff,setHandoff]=useWorkspaceState(sample.stateKey,null);
 const [reply,setReply]=React.useState('');
 return <TodoTable title="移动交接任务 · 待办" kicker="移动作业 / 交接任务" rows={[
 ...(handoff?[{no:sample.number,item:'来料检验后续',state:handoff.reply?'已核对':'待核对',tone:'info',owner:sample.owner,stage:'移动接续',detail:handoff.note}]:[]),
 {no:'RW-2026-041',item:'移动交接任务 · 工序卡 SC-2026-102',state:'待办理',tone:'warning',owner:'班组长 张师傅',stage:'现场办理',detail:'移动端查看任务，进入工作区后重新选择对应单据。'},
 {no:'RW-2026-042',item:'移动任务接力草稿',state:'待提交',tone:'info',owner:'质检员 李岚',stage:'草稿',detail:'草稿仅本机暂存，提交后按单号流转。'},
]} doc={[['终端','移动作业 · 窄屏变体'],['班组','甲班'],['关联工序卡','SC-2026-102'],['待办',handoff?'3 条':'2 条']]} hint="移动作业是桌面任务页的窄屏变体；离线草稿仅本机暂存，不伪造已上传。">
 {handoff&&<section className="surface handoff-review-card" aria-label="移动接续">
   <h2>{sample.number} · {sample.inspection}</h2>
   <p>交接说明：{handoff.note}</p>
   {handoff.reply?<><p role="status">业务核对记录已交回：{handoff.reply}</p><a className="qj-btn" href="#cross-device-handoff-demo">回桌面查看核对记录</a></>:<>
     <label>移动核对备注<textarea rows="2" value={reply} onChange={e=>setReply(e.target.value)}/></label>
     <div className="qj-actions"><button type="button" disabled={!reply.trim()} onClick={()=>setHandoff({...handoff,reply:reply.trim()})}>交回业务核对记录</button></div>
   </>}
 </section>}
 </TodoTable>;
}
