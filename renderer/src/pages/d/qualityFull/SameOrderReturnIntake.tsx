// @ts-nocheck — 视觉稿移植（八十九节）
import React from 'react';
import {useWorkspaceSnapshot,useWorkspaceState,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';
import {readProductionPlanIntake} from '../productionSourcesVisual/productionPlanIntake';
import {readReturnIntake} from './sameOrderReturnIntakeModel';

// This is a receipt of historical information, not a current-stock observation or quality decision.
export default function SameOrderReturnIntake(){
 const navigate=useWorkspaceNavigationState();
 const production=useWorkspaceSnapshot('pln01-production-sources-v1');
 const intake=readProductionPlanIntake(production),order=intake.productionOrderId||'unavailable';
 const returned=useWorkspaceSnapshot('pln08-material-return:'+order);
 const report=useWorkspaceSnapshot('pln07-actual-report:'+order);
 const issues=useWorkspaceSnapshot('pln03-material-issues:'+order);
 const facts=readReturnIntake(intake,returned,report,issues);
 const [ack,setAck]=useWorkspaceState('quality.return-intake:'+order,null);
 const known=facts.status==='known',receipt=known?returned.receipts[0]:null,reportReceipt=known?report.receipts[0]:null;
 const received=known&&ack?.receiptId===facts.receiptId&&ack?.returnDigest===receipt.integrityDigest&&ack?.reportId===facts.reportId&&ack?.reportDigest===reportReceipt.integrityDigest;
 return <main className="method-standard-workspace" aria-label="生产单余料质量交接"><header><div><small>仓储 → 质量 · 同单历史交接</small><h1>接收退库余料资料</h1><p>先核仓储原退料记录，再由质量岗另核当前隔离实物和检验要求。</p></div><div className="same-return-actions"><a className="button" href="#workbench">返回岗位工作台</a><a className="button" href="#inventory" onClick={()=>navigate('inventory.source.mode.v1','same-order')}>返回本单余料退库</a></div></header>
 <section className="msv-card"><h2>退料原记录</h2>{known?<><dl className="same-disposition-facts"><dt>退入隔离位的原量</dt><dd>{facts.returnedQuantity}{facts.unit} · {facts.returnedPieceCount}根</dd><dt>退料发生时间</dt><dd>{facts.asOf}</dd><dt>记录性质</dt><dd>当次退库历史；尚未核当前库存与后继。</dd></dl>{received?<p role="status">质量岗已收到这份历史交接；当前隔离实物、检验与处置仍须另核。</p>:<button className="button primary" onClick={()=>setAck({receiptId:facts.receiptId,returnDigest:receipt.integrityDigest,reportId:facts.reportId,reportDigest:reportReceipt.integrityDigest})}>确认收到这份退料资料</button>}<p>此确认仅记录业务核对中的资料接收，不建立检验任务、不改变库存或授予用途；质量岗位权限为核对条件，非企业授权。</p></>:<><p role="status">{facts.status==='restricted'?'原件读取受限，已遮蔽数量与交接记录。':facts.status==='pending'?'原办理结果待核，请先沿原编号查询，不重复退料。':facts.status==='none'?'本单尚无可读取的退料原回执。':'生产单、原报工、受领或退料原件尚未核齐，暂不能接收。'}</p><p>请回仓储核对本单原结果；不套用独立库存案例。</p></>}</section></main>;
}
