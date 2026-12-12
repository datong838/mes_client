// @ts-nocheck — 视觉稿移植（八十八节）
import React from 'react';
import {useWorkspaceSnapshot,useWorkspaceState} from '../customerDemand/WorkspaceSession';
import ExecutionWorkspace from './ExecutionWorkspace';
import ReworkDispositionIntake from './ReworkDispositionIntake';
import '../../../components/visualShared/workspaceSourceSwitch.css';
import {useExecutionSummary,describeExecution} from './useExecutionSummary';

function ExRealSummary(){
 const real=useExecutionSummary();
 return <section className="execution-current-step" role="status" aria-label="真库现场执行口径">
  <strong>{describeExecution(real)}</strong>
  <p>报工与工单是真的，但现场执行的排产占用、资源与阶段完成投影都是 0；本页的执行段落、占用交接与阶段推进在真库均为 0 条，本页不展示此类条目。</p>
 </section>;
}

export default function ExecutionEntry(){
  const offer=useWorkspaceSnapshot('production.quality-rework.offer');
  const [mode,setMode]=useWorkspaceState('production.entry.mode','existing');
  return <><ExRealSummary/>{(offer||mode==='quality-rework')&&<div className="inventory-source-switch"><label>本次生产办理来源<select aria-label="本次生产办理来源" value={mode} onChange={e=>setMode(e.target.value)}>{offer&&<option value="quality-rework">本会话原质量决定 · 指定返工接手</option>}<option value="existing">生产单现场执行</option></select></label><small>返工按本次质量决定办理；生产单现场沿原安排、领料和接单记录办理。</small></div>}{mode==='quality-rework'?<ReworkDispositionIntake key={offer?.decisionId||'missing'} offer={offer}/>:<ExecutionWorkspace/>}</>;
}
