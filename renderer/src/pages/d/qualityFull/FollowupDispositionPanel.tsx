// @ts-nocheck — 视觉稿移植（八十九节）
import React from 'react';
import {followupTypes,unassignedDispositionQuantity} from './followupDispositionModel';

export default function FollowupDispositionPanel({state:s,fields:f,onEdit,canCompile,canReview,allowed,onAction,onHandoff,handoffDecisionId,note,onNote}){
  const remaining=unassignedDispositionQuantity(s),d=s.followupDraft,a=s.followupApproval;
  const dirty=!!d&&!f.followupConfirmed||!!d&&[['followupType','type'],['followupQuantity','quantity'],['followupIsolated','isolated'],['followupUnassigned','unassigned'],['followupEvidence','evidence'],['followupConditions','conditions'],['followupReason','reason']].some(([key,body])=>f[key]!==d[body])||!!d&&d.type==='rework'&&f.followupOperation!==d.operation;
  const editable=canCompile&&a?.state!=='pending',current=!!d&&d.binding.epoch===s.epoch&&d.binding.releaseCount===s.releases.length;
  const input=(key,label,{multiline=false,...props}={})=><label>{label}{multiline?<textarea aria-label={label} value={f[key]||''} disabled={!editable} onChange={e=>onEdit({[key]:e.target.value,followupConfirmed:false})} maxLength={500} {...props}/>:<input aria-label={label} value={f[key]||''} disabled={!editable} onChange={e=>onEdit({[key]:e.target.value,followupConfirmed:false})} {...props}/>}</label>;
  return <section className="msv-card" aria-label="本批剩余缺陷处置">
    <h2>继续处置本批剩余缺陷</h2>
    <p>尚未分配处置决定：<strong>{String(remaining)}支</strong>。原让步决定及已放行分量保留；新决定不自动返工、报废、退供或解除隔离。</p>
    {(s.followupDecisions||[]).map(x=><article className="same-followup-decision" key={x.id}><h3>{followupTypes[x.type].label} · 已批准{x.quantity}支</h3><p>{x.operation?`指定返工任务：${x.operation}`:'仅按本次批准处置用途办理。'}</p><p>{x.conditions}</p><p>{followupTypes[x.type].next}</p>{x.type==='rework'&&<div className="msv-actions"><button disabled={!canReview||!allowed} onClick={()=>onHandoff(x)}>交本次返工决定给生产工程</button>{handoffDecisionId===x.id&&<a href="#production">前往本批返工接手</a>}</div>}<details><summary>本次处置决定与批准依据</summary><dl className="same-disposition-facts"><dt>处置证据</dt><dd>{x.evidence}</dd><dt>决定原因</dt><dd>{x.reason}</dd><dt>独立审核意见</dt><dd>{x.reviewNote}</dd></dl></details></article>)}
    {remaining>0n&&<>
      <div className="msv-form"><label>本次剩余处置方式<select aria-label="本次剩余处置方式" value={f.followupType||''} disabled={!editable} onChange={e=>onEdit({followupType:e.target.value,followupOperation:'',followupConfirmed:false})}><option value="">请选择处置方式</option>{Object.entries(followupTypes).map(([key,x])=><option key={key} value={key}>{x.label}</option>)}</select></label>
        {input('followupQuantity','本次剩余处置支数',{inputMode:'numeric',maxLength:9})}
        {input('followupIsolated','本次核对当前隔离支数',{inputMode:'numeric',maxLength:9})}
        {input('followupUnassigned','本次核对尚未分配处置支数',{inputMode:'numeric',maxLength:9})}
        {f.followupType==='rework'&&input('followupOperation','指定返工工序任务编号',{maxLength:100})}
        {input('followupEvidence','当前来源、完整后继与处置证据',{multiline:true})}
        {input('followupConditions','本次剩余处置附加条件',{multiline:true})}
        {input('followupReason','本次剩余处置原因',{multiline:true})}
      </div>
      <label className="msv-checkbox"><input type="checkbox" aria-label="已核本次剩余处置完整业务来源" disabled={!editable} checked={!!f.followupConfirmed} onChange={e=>onEdit({followupConfirmed:e.target.checked})}/>已核本次剩余处置完整业务来源；不把旧让步批准用于新处置。</label>
      {dirty&&<p className="msv-alert">剩余处置意见有未保存修改，先完整保存。</p>}
      {d&&!current&&<p className="msv-alert">本次核对后来源或执行分量已变化，请重新保存当前来源再送审。</p>}
      {a?.state==='returned'&&<p role="status">本稿已退回：{a.note}。由编制岗修订后重新核对、送审。</p>}
      <div className="msv-actions"><button disabled={!editable||!allowed} onClick={()=>onAction('followup_save')}>保存本次剩余处置意见</button><button disabled={!editable||!allowed||!d||dirty||!current} onClick={()=>onAction('followup_validate')}>核对剩余处置范围</button><button disabled={!editable||!allowed||!s.followupValidation||dirty||!current} onClick={()=>onAction('followup_submit')}>送剩余处置独立审核</button></div>
      {a?.state==='pending'&&<div className="same-followup-decision"><h3>独立审核本次剩余处置</h3><p>{followupTypes[d.type].label} · {d.quantity}支；批准只分配处置责任，不执行库存动作。</p><label>本次剩余处置审核意见<textarea aria-label="本次剩余处置审核意见" value={note||''} disabled={!canReview} onChange={e=>onNote(e.target.value)} maxLength={500}/></label><div className="msv-actions"><button disabled={!canReview||!allowed||dirty||!current} onClick={()=>onAction('followup_review','approve')}>批准本次剩余处置（对照）</button><button disabled={!canReview||!allowed} onClick={()=>onAction('followup_review','return')}>退回本次剩余处置</button></div></div>}
      <p>编制岗补当前完整来源，独立质量岗审核；新的返工、仓储、采购及财务执行仍由各自责任岗办理。没有本次证据不能自动填余额或默认批准。</p>
    </>}
    {remaining===0n&&<p role="status">确认缺陷已有对应处置决定；仍须分别完成各决定的实际执行、复检及其它质量义务，不能据此结案。</p>}
  </section>;
}
