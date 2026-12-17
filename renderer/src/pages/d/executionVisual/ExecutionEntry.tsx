// @ts-nocheck — 视觉稿移植（八十八节）；N17（SHOP-01 现场任务扫码与实际执行）增量改造：
//   顶部节点条（B08 共享件）+ 真作业核对区（接 /page/shop-floor 与 shop-floor/tasks）；
//   原办理分支（来源切换 / ExecutionWorkspace / 返工接手）整段保留，不改路由、不删能力。
import React from 'react';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import {useWorkspaceSnapshot,useWorkspaceState} from '../customerDemand/WorkspaceSession';
import ExecutionWorkspace from './ExecutionWorkspace';
import ReworkDispositionIntake from './ReworkDispositionIntake';
import ShopFloorWorklist from './ShopFloorWorklist';
import '../../../components/visualShared/workspaceSourceSwitch.css';
import {useExecutionSummary,describeExecution} from './useExecutionSummary';

// N17 · SHOP-01 现场执行：四节点定位条（派工任务 → 扫码开工 → 实际执行 → 报工）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const EXECUTION_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '派工任务', hint: 'PLN-03 派工分解与资源材料承诺：已发布派工单与派工项', state: 'done', route: '/page/dispatch-commitments' },
  { no: 2, label: '扫码开工', hint: '现场识别对象与开工依据；扫码不代替员工身份', state: 'done', route: '/page/production' },
  { no: 3, label: '实际执行', hint: '本页：核对工序作业与完工任务真对象，按实际登记执行段落与占用', state: 'current' },
  { no: 4, label: '报工', hint: 'SHOP-02 人工自动报工与纠正：按真实产出、耗料与劳动办理报工', state: 'todo', route: '/page/reporting' },
];
export const EXECUTION_STEPPER_GOAL = '派工任务 → 扫码开工 → 实际执行 → 报工';
export const EXECUTION_STEPPER_HINT = '本页核对现场真对象：工序作业 work_operation 69,322 道、老库按工序聚合任务 643 组；排产占用、占用资源、阶段完成投影仍为 0，执行段落尚未落地时本页不展示此类记录。';

function ExRealSummary(){
 const real=useExecutionSummary();
 return <section className="execution-current-step" role="status" aria-label="现有数据现场执行口径">
  <strong>{describeExecution(real)}</strong>
  <p>报工与工单是真的，但现场执行的排产占用、资源与阶段完成投影都无记录；本页的执行段落、占用交接与阶段推进在现有数据均无记录，本页不展示此类条目。</p>
 </section>;
}

export default function ExecutionEntry(){
  const offer=useWorkspaceSnapshot('production.quality-rework.offer');
  const [mode,setMode]=useWorkspaceState('production.entry.mode','existing');
  return <>
   <NodeStepper steps={EXECUTION_NODE_STEPS} goal={EXECUTION_STEPPER_GOAL} currentHint={EXECUTION_STEPPER_HINT} />
   <ExRealSummary/>
   <ShopFloorWorklist/>
   {(offer||mode==='quality-rework')&&<div className="inventory-source-switch"><label>本次生产办理来源<select aria-label="本次生产办理来源" value={mode} onChange={e=>setMode(e.target.value)}>{offer&&<option value="quality-rework">本会话原质量决定 · 指定返工接手</option>}<option value="existing">生产单现场执行</option></select></label><small>返工按本次质量决定办理；生产单现场沿原安排、领料和接单记录办理。</small></div>}
   {mode==='quality-rework'?<ReworkDispositionIntake key={offer?.decisionId||'missing'} offer={offer}/>:<ExecutionWorkspace/>}
  </>;
}
