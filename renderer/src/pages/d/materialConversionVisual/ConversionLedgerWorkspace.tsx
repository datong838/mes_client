// @ts-nocheck — 视觉稿移植（八十六节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {projectLedger,previewAllocations} from './conversionLedgerModel';
import {matrixObservation,matrixIntent,measurement,processingProof} from './conversionLedgerFixtures';
import './conversionLedger.css';

const unit = id => ({piece:'件',kg:'kg',t:'t'})[id] || id;
const amount = (value,uom) => value===null?'待核 / NULL':`${value} ${unit(uom)}`;
const initial = () => ({observation:matrixObservation(),intent:matrixIntent(),nextKey:5});
export default function ConversionLedgerWorkspace(){
  const [state,setState]=useWorkspaceState('material-conversion.dual-ledger.v1',initial);
  const {observation,intent}=state,ledger=projectLedger(observation);
  const preview=previewAllocations(observation,intent.allocations,intent.processingSelections,intent.outputBalance,intent.processingBalanceObservations);
  const change=(key,field,value)=>setState(old=>({...old,intent:{...old.intent,
    allocations:old.intent.allocations.map(a=>a.clientAllocationKey===key?{...a,[field]:value}:a)}}));
  const process=(key,field,value)=>setState(old=>({...old,intent:{...old.intent,
    processingSelections:old.intent.processingSelections.map(p=>p.sourceClientKey===key?{...p,[field]:value}:p)}}));
  const processBalance=(allocation,field,value)=>setState(old=>{
    const rows=old.intent.processingBalanceObservations||[],found=rows.find(p=>p.sourceClientKey===allocation.clientAllocationKey);
    const changed={...(found||{sourceClientKey:allocation.clientAllocationKey,inputId:allocation.inputId,balanceUomId:allocation.balanceUomId,newlyBalance:'',alreadyBalance:'',measurement:measurement()}),[field]:value};
    return {...old,intent:{...old.intent,processingBalanceObservations:[...rows.filter(p=>p.sourceClientKey!==allocation.clientAllocationKey),changed]}};
  });
  const choose=(key,id)=>setState(old=>{
    const input=old.observation.inputs.find(i=>i.id===id);
    return {...old,intent:{...old.intent,allocations:old.intent.allocations.map(a=>a.clientAllocationKey===key?{...a,inputId:id,nativeInputUomId:input.nativeUomId,balanceUomId:input.balanceUomId}:a),
      processingSelections:old.intent.processingSelections.map(p=>p.sourceClientKey===key?{...p,inputId:id}:p),processingBalanceObservations:(old.intent.processingBalanceObservations||[]).filter(p=>p.sourceClientKey!==key)}};
  });
  const remove=key=>setState(old=>({...old,intent:{...old.intent,allocations:old.intent.allocations.filter(a=>a.clientAllocationKey!==key),processingSelections:old.intent.processingSelections.filter(p=>p.sourceClientKey!==key),processingBalanceObservations:(old.intent.processingBalanceObservations||[]).filter(p=>p.sourceClientKey!==key)}}));
  const add=()=>setState(old=>{
    const key=`LOCAL-ALLOCATION-${old.nextKey}`,input=old.observation.inputs[0];
    return {...old,nextKey:old.nextKey+1,intent:{...old.intent,allocations:[...old.intent.allocations,{clientAllocationKey:key,inputId:input.id,nativeInputQuantity:'1',nativeInputUomId:input.nativeUomId,balanceInputQuantity:'1',balanceOutputQuantity:'1',balanceUomId:input.balanceUomId,evidence:measurement()}],
      processingSelections:[...old.intent.processingSelections,{sourceClientKey:key,inputId:input.id,newlyRecordedPhysicalProcessingNative:'1',alreadyProcessedBindingNative:'0',newProcessingEvidence:processingProof(),existingProcessingEvidence:processingProof()}]}};
  });
  return <section className="conversion-ledger surface" aria-label="多来源双量纲核对">
    <header><div><small>业务资料观察 · P13.04</small><h2>逐投入看清责任与实际加工</h2><p>本方两种原料与外方自加料分开核。原生件数、重量各守单位，投入与产出的平衡量保留独立实测。</p></div><span className="conversion-ledger-badge">数量预览 · 不产生业务回执</span></header>
    <details><summary>展开双量纲预算与逐行归属</summary>
      <div className="conversion-ledger-guide"><strong>先看完整来源 → 核每个原投入 → 解释新加工/已有加工 → 交正式任务复核</strong><p>责任余量 R = 原投入 − 已释放 − 净归属 − 净损耗；未加工 P = 原投入 − 已释放 − 实际已加工。反向归属不恢复原料或资格。差额留待解释，不能自动转损耗。</p><small>本段只做数量核对。准确草稿、批次登记、新实收/原绑定、纠正与批准继续沿下方任务办理；这里的预览不填入正式来源或回执。</small></div>
      <label className="conversion-ledger-source">指定业务来源场景<select value={observation.coverage.sourceEventCompetitors} onChange={e=>{const value=e.target.value;setState(old=>({...old,observation:{...old.observation,coverage:{...old.observation.coverage,sourceEventCompetitors:value}}}));}}><option value="complete">本例跨批/跨单原事件竞争集合已观察</option><option value="partial">竞争来源缺页 · 待核</option><option value="denied">竞争来源无权读取 · 待核</option><option value="unknown">竞争来源未知 · 待核</option></select></label>
      <p className="conversion-ledger-caption">{observation.sourceDescription}</p>
      <div className="conversion-ledger-scroll" tabIndex={0} aria-label="逐投入双量纲预算表，可横向滚动"><table><thead><tr><th>原投入与来源</th><th>原生单位 / 平衡单位</th><th>责任余量 R</th><th>实际未加工 P</th><th>已加工未归属</th></tr></thead><tbody>{ledger.rows.map(row=>{const input=observation.inputs.find(i=>i.id===row.id);return <tr key={row.id}><th scope="row">{input.label}<small>{row.id}<br/>{row.sourceKind==='supplier_added'?'外方原事件 / 不造本方库存':`原派出 ${input.dispatchLineId}`}</small></th><td>{input.native.allocated} {unit(row.nativeUomId)}<br/>{input.balance.allocated} {unit(row.balanceUomId)}<small>固定原测量；不推平均件重</small></td>{['responsibility','unprocessed','processedUnattributed'].map(key=><td key={key}>{amount(row.native[key],row.nativeUomId)}<br/>{amount(row.balance[key],row.balanceUomId)}</td>)}</tr>;})}</tbody></table></div>
      {ledger.issues.length>0&&<div className="conversion-ledger-errors" role="status">{ledger.issues.map(x=><p key={x}>{x}</p>)}<p>来源不完整时所有可用预算保留 NULL；补核后沿原输入继续。</p></div>}
      <div className="conversion-ledger-subhead"><div><h3>本次归属分量</h3><p>同一原投入可拆多行；系统按原投入合并核 R、P 和已有加工预算。</p></div><button className="button" onClick={add} disabled={intent.allocations.length>=500}>增加归属行</button></div>
      <div className="conversion-ledger-allocations">{intent.allocations.map(a=>{const p=intent.processingSelections.find(x=>x.sourceClientKey===a.clientAllocationKey);return <fieldset key={a.clientAllocationKey}><legend>{a.clientAllocationKey}</legend><label>原投入<select value={a.inputId} onChange={e=>choose(a.clientAllocationKey,e.target.value)}>{observation.inputs.map(i=><option key={i.id} value={i.id}>{i.label}</option>)}</select></label><div className="conversion-ledger-fields">{[['nativeInputQuantity',`原生投入分量（${unit(a.nativeInputUomId)}）`],['balanceInputQuantity','投入平衡量（kg）'],['balanceOutputQuantity','产出平衡量（kg）']].map(([key,label])=><label key={key}>{label}<input inputMode="decimal" value={a[key]} onChange={e=>change(a.clientAllocationKey,key,e.target.value)}/></label>)}</div><div className="conversion-ledger-fields">{[['newlyRecordedPhysicalProcessingNative','本次新记加工'],['alreadyProcessedBindingNative','绑定已有加工']].map(([key,label])=><label key={key}>{label}（{unit(a.nativeInputUomId)}）<input inputMode="decimal" value={p[key]} onChange={e=>process(a.clientAllocationKey,key,e.target.value)}/></label>)}<div className="conversion-ledger-remove"><button className="button" onClick={()=>remove(a.clientAllocationKey)} aria-label={`移除归属 ${a.clientAllocationKey}`}>移除此行</button></div></div>{a.nativeInputUomId!==a.balanceUomId&&((p.newlyRecordedPhysicalProcessingNative!=='0'&&p.alreadyProcessedBindingNative!=='0')||(intent.processingBalanceObservations||[]).some(x=>x.sourceClientKey===a.clientAllocationKey))&&<div className="conversion-ledger-fields">{[['newlyBalance','新加工独立平衡实测（kg）'],['alreadyBalance','已有加工独立平衡实测（kg）']].map(([key,label])=><label key={key}>{label}<input inputMode="decimal" value={(intent.processingBalanceObservations||[]).find(x=>x.sourceClientKey===a.clientAllocationKey)?.[key]??''} onChange={e=>processBalance(a,key,e.target.value)}/></label>)}<small>独立量测观察，不夹入原六字段加工选择。不填则待核，不能按件数比例猜kg。</small></div>}<div className="conversion-ledger-fields">{[['newProcessingEvidence','本次新加工原证'],['existingProcessingEvidence','已有加工原证']].map(([key,label])=><label key={key}>{label}<select value={p[key]?'sample':'missing'} onChange={e=>process(a.clientAllocationKey,key,e.target.value==='sample'?processingProof():null)}><option value="sample">本例指定合成原证引用</option><option value="missing">缺原证 · 待核</option></select></label>)}</div><small>固定合成分配量测与加工原证分别保留。已有加工不再扣第二次投入；外方自加料不造本方采购、库存或质量来源。</small></fieldset>;})}</div>
      <label className="conversion-ledger-output">本次独立实测产出平衡量（kg）<input inputMode="decimal" value={intent.outputBalance} onChange={e=>{const value=e.target.value;setState(old=>({...old,intent:{...old.intent,outputBalance:value}}));}}/></label>
      <div className={`conversion-ledger-status ${preview.decision==='preview_valid'?'is-valid':''}`} role="status"><strong>{preview.decision==='preview_valid'?'数量检查通过 · 正式来源、质量与批准仍待核':'数量或来源待核 · 保留各行输入'}</strong><p>逐行产出平衡合计 {preview.outputBalance??'待核'} kg。投入平衡量和产出平衡量可不同，不自动补损耗或推算费用。</p>{preview.errors.map((error,index)=><p key={index}>{error}</p>)}</div>
      <details className="conversion-ledger-technical"><summary>查看本地观察与分量原字段</summary><p>以下是本地观察与 allocations / processingSelections 子结构。尚未装配完整 receiveOutput 九字段 B，未发行正式 Schema、报告、回执或 R。</p><pre>{JSON.stringify({observation,intent,preview},null,2)}</pre></details>
    </details>
  </section>;
}
