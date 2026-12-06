// @ts-nocheck — 视觉稿移植（九十节）
import React,{useRef,useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {publicationView} from './publicationCase.mjs';
import PublicationCasePanel from './PublicationCasePanel';
import ReconciliationCasePanel from './ReconciliationCasePanel';
import './reconciliationCase.css';
// These are readonly getters supplied by the same session provider. Never
// initialize a parent workspace key here, and never clone an archived owner.
export default function PayrollSettlementCaseWorkspace({getWage,getPublication,getClearing}){
 const[task,setTask]=useWorkspaceState('hr03-owned-task-route.1',()=> 'publication'),[message,setMessage]=useState(''),status=useRef(null);
 function openClearing(){try{if(!getClearing?.()){const p=publicationView(getPublication());if(p.kind!=='readable'||p.stage!=='published')throw Error('先在工资责任页完成原请求号核实并确认发布，再接本次原款核对。');}setTask('clearing');setMessage('');}catch{setMessage('当前工资发布尚未确认或不可读。先在责任页处理原回执或读取职责，现有输入已保留。');requestAnimationFrame(()=>status.current?.focus());}}
 return <div className="hr03-owned-workspace"><nav className="clearing-task-tabs" aria-label="工资责任与原款核实任务"><button className="button" aria-current={task==='publication'?'page':undefined} onClick={()=>{setTask('publication');setMessage('');}}>工资责任与发布</button><button className="button" aria-current={task==='clearing'?'page':undefined} onClick={openClearing}>原款与清偿核实</button></nav>{message&&<div className="surface" role="status" tabIndex={-1} ref={status}>{message}</div>}{task==='publication'?<PublicationCasePanel getParent={getWage}/>:<ReconciliationCasePanel getWage={getWage} getPublication={getPublication} onReturnPublication={()=>setTask('publication')}/>}</div>;
}
