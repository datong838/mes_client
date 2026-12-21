// @ts-nocheck — 视觉稿移植（八十九节）
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import '../../../components/visualShared/workspaceSourceSwitch.css';
import MethodStandardVisualExampleWorkspace from './MethodStandardVisualExampleWorkspace';
import MethodStandardVisualWorkspace from './MethodStandardVisualWorkspace';
import FixedMethodHandoff from '../qualityFull/FixedMethodHandoff.tsx';
import React, { useState } from 'react';
import {useWorkspaceSnapshot,useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {readProductionPlanIntake} from '../productionSourcesVisual/productionPlanIntake';
import SameOrderInspectionTask from '../qualityFull/SameOrderInspectionTask';
import InspectionStandardsWorkspace from './InspectionStandardsWorkspace';
import {useInspectionStandardSummary} from './useInspectionStandard';
import { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import QualityStandardReview from './QualityStandardReview';
// N33 · QLT-01 标准与检验准备：四节点定位条（检验项类型 → 标准编制 → 检验准备 → 待检任务）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const QLT_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '检验项类型', hint: '本页：检验项类型 7 个、标准 0 条（检验项表只有结构无数据）', state: 'current' },
  { no: 2, label: '标准编制', hint: '标准清单与质量计划版本；新库全 0', state: 'todo' },
  { no: 3, label: '检验准备', hint: '检验单 1 行占位、检验结果 0', state: 'todo' },
  { no: 4, label: '待检任务', hint: '生产批次待检准备；无实际待检行', state: 'todo' },
];
export const QLT_STEPPER_GOAL = '检验项类型 → 标准编制 → 检验准备 → 待检任务';
export const QLT_STEPPER_HINT = '本页真口径：检验项类型字典 7 个是真的；标准清单 0 条、质量计划/特性版本全 0、检验单仅占位，本页只做只读核对。';
// P39（R35 甲档：共性方案 §3 第 12 行 /page/inspection-standards 判甲档→改可点 4 段步骤条）：
// 4 节点（检验项类型/标准编制/检验准备/待检任务）在页内承接：1→「工序标准集」页签、2→「标准发布与检验准备」办理区、3→同区检验准备段、4→「生产批次待检任务」按钮；
export const QLT_BOUNDARY = '本页先核检验项类型与标准来源，再编制检验标准并做发布与检验准备；生产批次的待检任务在独立页签办理，采样与测量在检验工作区另行办理。';
export default function InspectionStandardsRoot(){
 const stdSum=useInspectionStandardSummary();
 const methodVisualHandoff=useWorkspaceSnapshot('quality.method-standard.visual-handoff');
 const production=useWorkspaceSnapshot('pln01-production-sources-v1'),intake=readProductionPlanIntake(production),order=intake.productionOrderId||'unavailable',report=useWorkspaceSnapshot('pln07-actual-report:'+order);
 const[mode,setMode]=useWorkspaceState('quality.source.mode.v1',()=>report?.receipts?.length?'same-order':'independent');
 // R20：4 段步骤条是本页唯一的页内导航（原第二排「质量标准与批次任务」按钮与它重复，已并入步骤条）：
 // 1 检验项类型→编制草稿(工序标准集)；2 标准编制→发布与检验准备(工序标准集)；3 检验准备→发布与检验准备(检验准备)；
 // 4 待检任务→本单待检；本会话有固定方法交接时多一段 5 本方法标准编制。
 const [stepNo,setStepNo]=useState(()=>mode==='same-order'?4:mode==='method-standard-visual'?5:1);
 const [readyArea,setReadyArea]=useState(()=>mode==='same-order'?'preparation':'draft');const [focusSeq,setFocusSeq]=useState(0);
 const pickStep=n=>{setStepNo(n);setFocusSeq(s=>s+1);if(n===4){setMode('same-order');return;}if(n===5){setMode('method-standard-visual');return;}if(mode!=='independent')setMode('independent');setReadyArea(n===1?'draft':'preparation');};
 const focusResource=stepNo===3?'inspection':stepNo===1||stepNo===2?'plan':'';
 const syncArea=a=>{setReadyArea(a);setStepNo(a==='draft'?1:2);};
 const syncResource=r=>{if(readyArea==='draft')return;setStepNo(r==='inspection'?3:2);};
 return <><p className="qs-boundary" data-testid="qlt-boundary">{QLT_BOUNDARY}</p><div className="compact-tabs qs-step-tabs" role="tablist" aria-label="本页办理步骤">{[{no:1,id:'plan',label:'检验项类型',note:'工序标准集'},{no:2,id:'prepare',label:'标准编制',note:'发布与检验准备'},{no:3,id:'prepare-2',label:'检验准备',note:'检验准备段'},{no:4,id:'same-order',label:'待检任务',note:'生产批次待检'},...(methodVisualHandoff?[{no:5,id:'method-visual',label:'本方法标准编制',note:'本会话固定方法'}]:[])].map(t=><button key={t.no} type="button" role="tab" aria-selected={stepNo===t.no} onClick={()=>pickStep(t.no)}><strong>{t.no}. {t.label}</strong><small>{t.note}</small></button>)}</div><QualityStandardReview /><p className="inventory-source-context">现有数据检验项类型 {stdSum.loading?'…':stdSum.error?'—':stdSum.itemTypes} 个 · 检验标准 {stdSum.loading?'…':stdSum.error?'—':stdSum.standards} 条（这批检验项目前没有登记标准）｜当前任务：{({'method-standard-visual':'固定方法检验标准编制','standard-visual-example':'数值检验标准编制','same-order':'生产批次待检准备','method-original':'已签发方法原件核对',independent:'独立标准与检验准备'})[mode]}</p><DesignTool title="质量标准来源验证"><div className="inventory-source-switch"><label>本次质量任务来源<select value={mode} onChange={e=>setMode(e.target.value)}>{methodVisualHandoff&&<option value="method-standard-visual">本会话新固定方法 · 标准编制对照</option>}<option value="standard-visual-example">独立数值标准 · 完整交互案例</option><option value="same-order">本会话挤压产出 · 待检任务</option><option value="method-original">本会话已签发固定方法 · 原件核对</option><option value="independent">独立标准、方法与检验准备案例</option></select></label><small>同单任务沿原实际产出；标准编制与其他独立案例各保原记录。</small></div><details><summary>设计核查说明</summary><p>域编号 QLT-01；子链路 4 节点（检验项类型/标准编制/检验准备/待检任务）已改为 4 段可点步骤条；原「新库全 0 / 真口径」hint 不再渲染；规格与路线版本按业务说法「按当前生效的规格与路线版本」展示。</p></details></DesignTool>{mode==='standard-visual-example'?<MethodStandardVisualExampleWorkspace/>:mode==='method-standard-visual'&&methodVisualHandoff?<MethodStandardVisualWorkspace handoff={methodVisualHandoff}/>:mode==='same-order'?<SameOrderInspectionTask key={order} order={order}/>:mode==='method-original'?<FixedMethodHandoff/>:<InspectionStandardsWorkspace initialArea={readyArea} focusResource={focusResource} focusSeq={focusSeq} onAreaChange={syncArea} onResourceChange={syncResource}/>}</>;
}
