// @ts-nocheck — 视觉稿移植（九十节）
// Versioned FX entry; preserves old .1/.2 owners and their original decoder/key.
import React,{useRef,useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {publicationView} from './publicationCase.mjs';
import PublicationPanel from './PublicationGuidedPresentationPanel';
import LegacyPanel from './ReconciliationLegacyPresentationPanel';
import CashPanel from './ReconciliationExtendedPanel';
import FxPanel from './ReconciliationFxPanel';
import './reconciliationCase.css';
export default function PayrollSettlementFxWorkspace({getWage,getPublication,getFxClearing,getClearing,getLegacyClearing}){
 const[task,setTask]=useWorkspaceState('hr03-fx-task-route.1',()=> 'publication'),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),status=useRef(null);
 function openClearing(){try{
  if([getFxClearing,getClearing,getLegacyClearing].some(g=>typeof g!=='function'))throw Error('原任务读取接口尚未接齐，请保留原回执，暂不新建清偿任务。');
  const present=[['fx',getFxClearing()],['cash',getClearing()],['legacy',getLegacyClearing()]].filter(([,value])=>value);
  if(present.length>1)throw Error('同发布有多个清偿会话记录，请保原任务核对，不能另建当前头。');
  if(present.length){setTask(present[0][0]);setNotice(present[0][0]==='fx'?'':'此发布沿原版本任务和原请求号接续，不能另建异币任务替换。');return;}
  const publication=getPublication?.();if(!publication)throw Error('先在工资责任页完成发布并核实原回执，再接原款与双币清偿。');
  const view=publicationView(publication);if(view.kind!=='readable')throw Error('当前发布结果读取职责未开放，请先返回工资责任页核对。');
  if(view.stage==='unknown')throw Error('工资发布结果待核实，请先在工资责任页核实原回执，再接清偿。');
  if(view.stage!=='published')throw Error('先在工资责任页完成整批独立复核、批准和发布，再接原款与双币清偿。');
  setTask('fx');setNotice('');
 }catch(e){setNotice(e.message);requestAnimationFrame(()=>status.current?.focus());}}
 return <div className="hr03-owned-workspace"><nav className="clearing-task-tabs" aria-label="工资责任与双币清偿"><button className="button" disabled={busy} aria-current={task==='publication'?'page':undefined} onClick={()=>{setTask('publication');setNotice('');}}>工资责任与发布</button><button className="button" disabled={busy} aria-current={task!=='publication'?'page':undefined} onClick={openClearing}>原款与双币清偿核实</button></nav>{notice&&<div className="surface" role="status" tabIndex={-1} ref={status}>{notice}<button className="button" onClick={()=>setTask('publication')}>返回工资责任与原回执</button></div>}{task==='publication'?<PublicationPanel getParent={getWage} getCurrent={getPublication} onBusyChange={setBusy}/>:task==='legacy'?<LegacyPanel getCurrent={getLegacyClearing} onBusyChange={setBusy} getWage={getWage} getPublication={getPublication} onReturnPublication={()=>setTask('publication')}/>:task==='cash'?<CashPanel getCurrent={getClearing} onBusyChange={setBusy} getWage={getWage} getPublication={getPublication} onReturnPublication={()=>setTask('publication')}/>:<FxPanel getCurrent={getFxClearing} getWage={getWage} getPublication={getPublication} onBusyChange={setBusy} onReturnPublication={()=>setTask('publication')}/>}</div>;
}
