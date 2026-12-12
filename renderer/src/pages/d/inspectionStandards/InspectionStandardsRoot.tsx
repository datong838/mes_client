// @ts-nocheck — 视觉稿移植（八十九节）
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import '../../../components/visualShared/workspaceSourceSwitch.css';
import MethodStandardVisualExampleWorkspace from './MethodStandardVisualExampleWorkspace';
import MethodStandardVisualWorkspace from './MethodStandardVisualWorkspace';
import FixedMethodHandoff from '../qualityFull/FixedMethodHandoff.tsx';
import React from 'react';
import {useWorkspaceSnapshot,useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {readProductionPlanIntake} from '../productionSourcesVisual/productionPlanIntake';
import SameOrderInspectionTask from '../qualityFull/SameOrderInspectionTask';
import InspectionStandardsWorkspace from './InspectionStandardsWorkspace';
import {useInspectionStandardSummary} from './useInspectionStandard';
export default function InspectionStandardsRoot(){
 const stdSum=useInspectionStandardSummary();
 const methodVisualHandoff=useWorkspaceSnapshot('quality.method-standard.visual-handoff');
 const production=useWorkspaceSnapshot('pln01-production-sources-v1'),intake=readProductionPlanIntake(production),order=intake.productionOrderId||'unavailable',report=useWorkspaceSnapshot('pln07-actual-report:'+order);
 const[mode,setMode]=useWorkspaceState('quality.source.mode.v1',()=>report?.receipts?.length?'same-order':'independent');
 return <><nav className="business-work-areas" aria-label="质量标准与批次任务"><button type="button" aria-pressed={mode==='independent'} onClick={()=>setMode('independent')}>独立标准与检验准备</button><button type="button" aria-pressed={mode==='same-order'} onClick={()=>setMode('same-order')}>生产批次待检任务</button>{methodVisualHandoff&&<button type="button" aria-pressed={mode==='method-standard-visual'} onClick={()=>setMode('method-standard-visual')}>本方法的标准编制</button>}</nav><p className="inventory-source-context">老库检验项类型 {stdSum.loading?'…':stdSum.error?'—':stdSum.itemTypes} 个 · 检验标准 {stdSum.loading?'…':stdSum.error?'—':stdSum.standards} 条（检验项表只有结构无数据）｜当前任务：{({'method-standard-visual':'固定方法检验标准编制','standard-visual-example':'数值检验标准编制','same-order':'生产批次待检准备','method-original':'已签发方法原件核对',independent:'独立标准与检验准备'})[mode]}</p><DesignTool title="质量标准来源验证"><div className="inventory-source-switch"><label>本次质量任务来源<select value={mode} onChange={e=>setMode(e.target.value)}>{methodVisualHandoff&&<option value="method-standard-visual">本会话新固定方法 · 标准编制对照</option>}<option value="standard-visual-example">独立数值标准 · 完整交互案例</option><option value="same-order">本会话挤压产出 · 待检任务</option><option value="method-original">本会话已签发固定方法 · 原件核对</option><option value="independent">独立标准、方法与检验准备案例</option></select></label><small>同单任务沿原实际产出；标准编制与其他独立案例各保原记录。</small></div></DesignTool>{mode==='standard-visual-example'?<MethodStandardVisualExampleWorkspace/>:mode==='method-standard-visual'&&methodVisualHandoff?<MethodStandardVisualWorkspace handoff={methodVisualHandoff}/>:mode==='same-order'?<SameOrderInspectionTask key={order} order={order}/>:mode==='method-original'?<FixedMethodHandoff/>:<InspectionStandardsWorkspace/>}</>;
}
