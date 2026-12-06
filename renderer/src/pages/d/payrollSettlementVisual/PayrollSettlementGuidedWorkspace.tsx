// @ts-nocheck — 视觉稿移植（九十节）
// Successor UI only: missing parent is a normal prerequisite, not a corrupt private head.
import React,{useRef,useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {publicationView} from './publicationCase.mjs';
import PublicationCasePanel from './PublicationPresentationPanel';
import AdoptedReconciliationPanel from './ReconciliationLegacyPresentationPanel';
import ReconciliationExtendedPanel from './ReconciliationExtendedPanel';
import './reconciliationCase.css';

// New tasks select the extended decoder. An existing .1 owner keeps its own
// key/decoder and original unknown; never initialize another head to upgrade it.
export default function PayrollSettlementGuidedWorkspace({getWage,getPublication,getClearing,getLegacyClearing}){
 const[task,setTask]=useWorkspaceState('hr03-extended-task-route.1',()=> 'publication'),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),status=useRef(null);
 function openClearing(){try{const current=getClearing?.(),legacy=getLegacyClearing?.();if(current&&legacy)throw Error('同发布发现两个会话记录，请保原任务核对，不能另建当前头。');if(legacy){setTask('legacy');setNotice('本发布已有原版本清偿任务，沿原身份与原请求号继续；现金后继不会替换已成立的原任务。');return;}if(!current){const published=getPublication?.();if(!published)throw Error('先在工资责任页完成发布并核实原回执，再接原款与现金签收。');const p=publicationView(published);if(p.kind!=='readable'||p.stage!=='published')throw Error('先在工资责任页完成发布及原请求号核实，再接原款与现金签收。');}setTask('clearing');setNotice('');}catch(e){setNotice(e.message);requestAnimationFrame(()=>status.current?.focus());}}
 return <div className="hr03-owned-workspace"><nav className="clearing-task-tabs" aria-label="工资责任与指定现金后继"><button className="button" disabled={busy} aria-current={task==='publication'?'page':undefined} onClick={()=>{setTask('publication');setNotice('');}}>工资责任与发布</button><button className="button" disabled={busy} aria-current={task!=='publication'?'page':undefined} onClick={openClearing}>原款与清偿核实</button></nav>{notice&&<div className="surface" role="status" tabIndex={-1} ref={status}>{notice}</div>}{task==='publication'?<PublicationCasePanel getParent={getWage} getCurrent={getPublication} onBusyChange={setBusy}/>:task==='legacy'?<AdoptedReconciliationPanel getCurrent={getLegacyClearing} onBusyChange={setBusy} getWage={getWage} getPublication={getPublication} onReturnPublication={()=>setTask('publication')}/>:<ReconciliationExtendedPanel getCurrent={getClearing} getWage={getWage} getPublication={getPublication} onBusyChange={setBusy} onReturnPublication={()=>setTask('publication')}/>}</div>;
}
