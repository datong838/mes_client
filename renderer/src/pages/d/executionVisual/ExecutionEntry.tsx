// @ts-nocheck — 视觉稿移植（八十八节）；N17（SHOP-01 现场任务扫码与实际执行）增量改造：
//   顶部节点条（B08 共享件）+ 真作业核对区（接 /page/shop-floor 与 shop-floor/tasks）；
//   原办理分支（来源切换 / ExecutionWorkspace / 返工接手）整段保留，不改路由、不删能力。
import React from 'react';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import {useWorkspaceSnapshot,useWorkspaceState} from '../customerDemand/WorkspaceSession';
import ExecutionWorkspace from './ExecutionWorkspace';
import ReworkDispositionIntake from './ReworkDispositionIntake';
import ShopFloorWorklist from './ShopFloorWorklist';
import '../../../components/visualShared/workspaceSourceSwitch.css';
import {useExecutionSummary,describeExecution} from './useExecutionSummary';

// P24：四节点子链路（派工任务=跨域/扫码开工=本页自指/报工=相邻段换名；本页仅「实际执行」）
// 整条不画；本页位置由本域办理流程与主干链表达，办理由页内「本单现场执行」4 步承接。
export const EXECUTION_BOUNDARY = '本页只核对现场工序作业与完工任务，并办理本单现场执行；派工派单、报工登记与质量放行在各自页面另行办理。';

function ExRealSummary(){
 const real=useExecutionSummary();
 return <section className="execution-current-step" role="status" aria-label="现有数据现场执行口径">
  <strong>{describeExecution(real)}</strong>
  <p>报工与工单是真的，但现场执行的排产占用、资源与阶段完成投影都无记录；本页的执行段落、占用交接与阶段推进在现有数据均无记录，本页不展示此类条目。</p>
 </section>;
}

export default function ExecutionEntry(){
  const [shop01Stage]=useWorkspaceState('shop01.stage.tab.v1','start');
  const offer=useWorkspaceSnapshot('production.quality-rework.offer');
  const [mode,setMode]=useWorkspaceState('production.entry.mode','existing');
  return <>
   <p className="execution-boundary" data-testid="execution-boundary">{EXECUTION_BOUNDARY}</p>
   <ExRealSummary/>
   {shop01Stage!=='route'&&<ShopFloorWorklist/>}
   {(offer||mode==='quality-rework')&&<div className="inventory-source-switch"><label>本次生产办理来源<select aria-label="本次生产办理来源" value={mode} onChange={e=>setMode(e.target.value)}>{offer&&<option value="quality-rework">本会话原质量决定 · 指定返工接手</option>}<option value="existing">生产单现场执行</option></select></label><small>返工按本次质量决定办理；生产单现场沿原安排、领料和接单记录办理。</small></div>}
   {mode==='quality-rework'?<ReworkDispositionIntake key={offer?.decisionId||'missing'} offer={offer}/>:<ExecutionWorkspace/>}
   <DesignTool title="现场执行页技术核查说明"><p>域编号 SHOP-01（现场执行）、SHOP-02（报工与纠正）、PLN-03（派工分解）只在设计核查区出现；工序作业 69,322 道、完工任务 643 组、生产工单 39,037 张、报工 290,635 条为真实数据口径；子链路 4 节点已整条移除。</p></DesignTool>
  </>;
}
