// @ts-nocheck — 视觉稿移植（八十九节）
import '../../../components/visualShared/workspaceSourceSwitch.css';
import React from 'react';
import {useWorkspaceSnapshot,useWorkspaceState} from '../customerDemand/WorkspaceSession';
import QualityWorkspace from './QualityWorkspace';
import StandardResultDispositionIntake from './StandardResultDispositionIntake';
import SameOrderReturnIntake from './SameOrderReturnIntake';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import QualityDispositionReview from './QualityDispositionReview';
// N35 · QLT-03 隔离品用途与处置：四节点定位条（隔离品 → 处置决定 → 独立审阅 → 用途放行）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const QLT3_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '隔离品', hint: '本页：物料批次 6,413 批全「待检」，无隔离批次可处置', state: 'current' },
  { no: 2, label: '处置决定', hint: '不合格单与处置决定；新库不合格 0、处置 0', state: 'todo' },
  { no: 3, label: '独立审阅', hint: '处置范围与证据；新库范围 0、证据 0', state: 'todo' },
  { no: 4, label: '用途放行', hint: '放行与用途限定；新库放行 0', state: 'todo' },
];
export const QLT3_STEPPER_GOAL = '隔离品 → 处置决定 → 独立审阅 → 用途放行';
export const QLT3_STEPPER_HINT = '本页真口径：物料批次 6,413 批全待检、真检验单 0 张（检验表仅 1 条迁移锚点）；不合格/处置范围/证据/放行全 0（caseAvailable=false），本页只做只读核对。';
export default function QualityEntry(){
 const offer=useWorkspaceSnapshot('quality.standard-result.disposition.offer');
 const [mode,setMode]=useWorkspaceState('quality.disposition.source.mode','independent');
 return <><NodeStepper steps={QLT3_NODE_STEPS} goal={QLT3_STEPPER_GOAL} currentHint={QLT3_STEPPER_HINT} /><QualityDispositionReview /><div className="inventory-source-switch"><label>本次质量处置来源<select aria-label="本次质量处置来源" value={mode} onChange={e=>setMode(e.target.value)}>{offer&&<option value="same-result">本会话本批不通过结果 · 处置交接</option>}<option value="same-return">生产单余料退库 · 质量接收</option><option value="independent">独立隔离品与不合格处置案例</option></select></label><small>各来源分别核原件；独立案例的库存、批准或放行不能借给本单。</small>{!offer&&mode==='independent'&&<a href="#inspection">前往采样、原值与检验结果</a>}</div>{mode==='same-return'?<SameOrderReturnIntake/>:mode==='same-result'&&offer?<StandardResultDispositionIntake offer={offer}/>:<QualityWorkspace/>}</>;
}
