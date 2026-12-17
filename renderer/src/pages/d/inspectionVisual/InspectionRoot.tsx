// @ts-nocheck — 视觉稿移植（八十九节）
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import '../../../components/visualShared/workspaceSourceSwitch.css';
import React from 'react';
import {useWorkspaceSnapshot,useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {readProductionPlanIntake} from '../productionSourcesVisual/productionPlanIntake';
import SameOrderSamplingCollection from '../qualityFull/SameOrderSamplingCollection';
import InspectionWorkspace from './InspectionWorkspace';
import PublishedStandardInspection from './PublishedStandardInspection';
import InspectionIndicator from './InspectionIndicator';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
// N34 · QLT-02 采样、原值与检验结果：四节点定位条（采样 → 测量尝试 → 观察原值 → 检验结果）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const QLT2_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '采样', hint: '本页：采样 0、需求 0；可对照收货 4,610 / 批次 6,413', state: 'current' },
  { no: 2, label: '测量尝试', hint: '测量尝试 0、质量特性 1（占位）', state: 'todo' },
  { no: 3, label: '观察原值', hint: '质量观察 0、真实检验 0（inspection 1 条 LEGACY 锚点）', state: 'todo' },
  { no: 4, label: '检验结果', hint: '检验结果 0、放行 0', state: 'todo' },
];
export const QLT2_STEPPER_GOAL = '采样 → 测量尝试 → 观察原值 → 检验结果';
export const QLT2_STEPPER_HINT = '本页真口径：可对照收货 4,610 张、批次 6,413 个是真的；采样/需求/观察/尝试/检验结果全 0，质量特性与检验单各 1 条占位，本页只做只读核对。';
export default function InspectionRoot(){
 const offer=useWorkspaceSnapshot('quality.standard-inspection.offer');
 const purchase=useWorkspaceSnapshot('purchase-order.session.v1'),arrival=useWorkspaceSnapshot('receiving.purchase-arrival-preparation.v1');
 const released=purchase?.mode==='normal'?purchase.released:null;
 const expected=released?JSON.stringify({id:released.id,version:released.version,supplier:released.supplier,lines:released.lines,snapshot:released.snapshot}):null;
 const inbound=expected&&arrival?.fingerprint===expected&&arrival.result?.preparation?.orderId===released.id&&arrival.result?.preparation?.orderVersion===released.version&&released.lines.filter(x=>x.lineId===arrival.result.preparation.lineId).length===1?arrival.result:null;
 const production=useWorkspaceSnapshot('pln01-production-sources-v1'),intake=readProductionPlanIntake(production),order=intake.productionOrderId||'unavailable',task=useWorkspaceSnapshot('pln09-inspection-task:'+order);
 const[mode,setMode]=useWorkspaceState('quality.sampling.source.mode.v1',()=>task?.receipts?.some(x=>x.commandCode==='quality.openInspection')?'same-order':'independent');
 return <><NodeStepper steps={QLT2_NODE_STEPS} goal={QLT2_STEPPER_GOAL} currentHint={QLT2_STEPPER_HINT} />{inbound&&<section className="surface" style={{padding:'20px',marginBottom:'20px'}} aria-label="本单来料待检资料"><h2>本单来料待检资料</h2><p>采购单 {inbound.preparation.orderId} / {inbound.preparation.lineId} · {inbound.preparation.item} · {inbound.preparation.draft.quantity} {inbound.preparation.unit} · 批次 {inbound.preparation.draft.lot}</p><p>试算暂收 {inbound.id}；当前隔离。该批检验任务与结果须在对应任务中办理和查看，其他案例不能代替本批。{offer?' 本会话有标准交接，请质量标准岗核对标准版本、物料和检验用途，确认适用于本批。':' 本页尚未取得检验准备所需的标准资料；请质量标准岗先核对本批适用版本。 标准工作区中的独立案例或生产批次任务不代表本批适用，须核对来源和适用范围。'}</p>{offer?<button className="button primary" type="button" onClick={()=>setMode('published-standard')}>查看本会话标准，核对本批适用性</button>:<a className="button" href="#inspection-standards">核对检验标准与来源</a>} <a className="button" href="#warehouse">返回该收货资料</a></section>}{mode!=='independent'&&<p className="inventory-source-context">当前任务：{({'published-standard':'已发布标准的批次检验','same-order':'生产批次采样与测量',independent:'独立采样与测量案例'})[mode]}</p>}{mode==='independent'&&inbound&&<p className="inventory-source-context">下方对照不关联上方来料批次，请分别核对。</p>}<div className="inventory-source-switch"><label>本次采样与测量来源<select value={mode} onChange={e=>setMode(e.target.value)}>{offer&&<option value="published-standard">本会话新发布标准 · 批次检验准备</option>}<option value="same-order">本会话原检验任务 · 实际样件</option><option value="independent">独立采样、物理测量与原值案例</option></select></label><small>本单实际样件与独立测量案例分别留原件，不互相补作已完成。</small></div>{mode==='published-standard'?<PublishedStandardInspection key={offer?.publicationId||'missing'} offer={offer} inbound={inbound}/>:mode==='same-order'?<SameOrderSamplingCollection key={order} order={order}/>:<InspectionWorkspace/>}<InspectionIndicator/></>;
}
