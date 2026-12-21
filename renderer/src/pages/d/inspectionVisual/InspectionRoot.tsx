// @ts-nocheck — 视觉稿移植（八十九节）
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import '../../../components/visualShared/workspaceSourceSwitch.css';
import React, { useState } from 'react';
import {useWorkspaceSnapshot,useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {readProductionPlanIntake} from '../productionSourcesVisual/productionPlanIntake';
import SameOrderSamplingCollection from '../qualityFull/SameOrderSamplingCollection';
import InspectionWorkspace from './InspectionWorkspace';
import PublishedStandardInspection from './PublishedStandardInspection';
import InspectionIndicator from './InspectionIndicator';
import { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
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
// P40（R35 甲档：共性方案 §3 第 11 行 /page/inspection 判甲档→改可点 4 段步骤条）：
// 页面现有三来源模式（独立 / 生产批次 / 已发布标准）与页内步骤承接 4 段：1/2/3→独立采样测量案例，4→生产批次待检；
export const QLT2_BOUNDARY = '本页只对照原值与测量，不登记检验结果、不改原值；采样、测量尝试、观察原值与检验结果四段在本页对应查看，正式检验在其他页办理。';
export const QLT2_STEP_TABS = [
  { no: 1, id: 'sample', label: '采样', note: '检验任务与来源' },
  { no: 2, id: 'attempt', label: '测量尝试', note: '实际测量' },
  { no: 3, id: 'observe', label: '观察原值', note: '原值查看' },
  { no: 4, id: 'result', label: '检验结果', note: '结果选择与放行' },
] as const;
export default function InspectionRoot(){
 const offer=useWorkspaceSnapshot('quality.standard-inspection.offer');
 const purchase=useWorkspaceSnapshot('purchase-order.session.v1'),arrival=useWorkspaceSnapshot('receiving.purchase-arrival-preparation.v1');
 const released=purchase?.mode==='normal'?purchase.released:null;
 const expected=released?JSON.stringify({id:released.id,version:released.version,supplier:released.supplier,lines:released.lines,snapshot:released.snapshot}):null;
 const inbound=expected&&arrival?.fingerprint===expected&&arrival.result?.preparation?.orderId===released.id&&arrival.result?.preparation?.orderVersion===released.version&&released.lines.filter(x=>x.lineId===arrival.result.preparation.lineId).length===1?arrival.result:null;
 const production=useWorkspaceSnapshot('pln01-production-sources-v1'),intake=readProductionPlanIntake(production),order=intake.productionOrderId||'unavailable',task=useWorkspaceSnapshot('pln09-inspection-task:'+order);
 const[mode,setMode]=useWorkspaceState('quality.sampling.source.mode.v1',()=>task?.receipts?.some(x=>x.commandCode==='quality.openInspection')?'same-order':'independent');
 const[,setInspTab]=useWorkspaceState('quality.inspection.tab.v1','sample');
 const[,setSurface]=useWorkspaceState('quality.inspection.surface.v2','physical');
 // R20：步骤条与「本次采样与测量来源」下拉双向同步——步骤 1/2/3 落到检验原值工作面（样件与保管 / 实际尝试 / 原观察与选择），
 // 步骤 4 落本单待检；下拉切到本单待检时步骤跟到 4，切回独立案例时步骤回到 1，不再出现「步骤停在 1、内容却是本单待检」。
 const [stepNo,setStepNo]=useState(()=>mode==='same-order'?4:1);
 const pickStep=n=>{setStepNo(n);if(n===4){setMode('same-order');return;}if(mode!=='independent')setMode('independent');setInspTab({1:'sample',2:'attempt',3:'values'}[n]||'sample');setSurface('legacy');};
 const changeMode=m=>{setMode(m);if(m==='same-order')setStepNo(4);else if(m==='independent')setStepNo(1);};
 return <><p className="inspection-boundary" data-testid="inspection-boundary">{QLT2_BOUNDARY}</p><div className="compact-tabs qlt2-step-tabs" role="tablist" aria-label="本页办理步骤">{QLT2_STEP_TABS.map(t=><button key={t.no} type="button" role="tab" aria-selected={stepNo===t.no} onClick={()=>pickStep(t.no)}><strong>{t.no}. {t.label}</strong><small>{t.note}</small></button>)}</div>{inbound&&<section className="surface" style={{padding:'20px',marginBottom:'20px'}} aria-label="本单来料待检资料"><h2>本单来料待检资料</h2><p>采购单 {inbound.preparation.orderId} / {inbound.preparation.lineId} · {inbound.preparation.item} · {inbound.preparation.draft.quantity} {inbound.preparation.unit} · 批次 {inbound.preparation.draft.lot}</p><p>试算暂收 {inbound.id}；当前隔离。该批检验任务与结果须在对应任务中办理和查看，其他案例不能代替本批。{offer?' 本会话有标准交接，请质量标准岗核对标准版本、物料和检验用途，确认适用于本批。':' 本页尚未取得检验准备所需的标准资料；请质量标准岗先核对本批适用版本。 标准工作区中的独立案例或生产批次任务不代表本批适用，须核对来源和适用范围。'}</p>{offer?<button className="button primary" type="button" onClick={()=>setMode('published-standard')}>查看本会话标准，核对本批适用性</button>:<a className="button" href="#inspection-standards">核对检验标准与来源</a>} <a className="button" href="#warehouse">返回该收货资料</a></section>}{mode!=='independent'&&<p className="inventory-source-context">当前任务：{({'published-standard':'已发布标准的批次检验','same-order':'生产批次采样与测量',independent:'独立采样与测量案例'})[mode]}</p>}{mode==='independent'&&inbound&&<p className="inventory-source-context">下方对照不关联上方来料批次，请分别核对。</p>}<div className="inventory-source-switch"><label>本次采样与测量来源<select value={mode} onChange={e=>changeMode(e.target.value)}>{offer&&<option value="published-standard">本会话新发布标准 · 批次检验准备</option>}<option value="same-order">本会话原检验任务 · 实际样件</option><option value="independent">独立采样、物理测量与原值案例</option></select></label><small>本单实际样件与独立测量案例分别留原件，不互相补作已完成。</small></div><DesignTool title="采样原值页技术核查说明"><p>域编号 QLT-02；子链路 4 节点（采样/测量尝试/观察原值/检验结果）已改为 4 段可点步骤条；原 hint 的旧库锚点口径不再渲染。</p></DesignTool>{mode==='published-standard'?<PublishedStandardInspection key={offer?.publicationId||'missing'} offer={offer} inbound={inbound}/>:mode==='same-order'?<SameOrderSamplingCollection key={order} order={order}/>:<InspectionWorkspace/>}<InspectionIndicator/></>;
}
