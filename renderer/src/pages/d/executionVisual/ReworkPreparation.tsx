// @ts-nocheck — 视觉稿移植（八十八节）
import ReworkSchedule from './ReworkSchedule';
import React,{useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {digest} from '../inspectionStandards/planCodec';
import {emptyReworkPreparation,emptyPreparationFields,preparationBinding,preparationKinds,preparationStages,stepReworkPreparation} from './reworkPreparationModel';
import './reworkPreparation.css';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';

export default function ReworkPreparation({current,receipt,readCurrent,canWrite}){
  const [saved,setSaved]=useWorkspaceState('production.rework.preparation:'+current.decision.id,()=>({state:emptyReworkPreparation(),fields:emptyPreparationFields(),role:'compiler',endpoint:'desktop',person:'',employeeCode:'',note:'',delivery:'known'}));
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const s=saved.state,f=saved.fields,pending=!!s.pending,editable=!busy&&!pending&&canWrite&&saved.role==='compiler'&&saved.endpoint==='desktop'&&!['submitted','approved'].includes(s.stage),reviewable=!busy&&!pending&&canWrite&&saved.role==='reviewer'&&['desktop','web','mobile'].includes(saved.endpoint);
  const dirty=!!s.body&&digest(f)!==digest(s.body.fields),stale=!!s.body&&s.body.binding!==preparationBinding(current,receipt);
  const edit=patch=>{setSaved({...saved,fields:{...f,...patch,...('confirmed'in patch?{confirmationBinding:patch.confirmed?preparationBinding(current,receipt):''}:{confirmed:false,confirmationBinding:''})}});setError('');};
  const row=(kind,id,patch)=>edit({[kind]:f[kind].map(x=>x.id===id?{...x,...patch}:x)});
  const run=async action=>{
    if(busy)return;setBusy(true);setError('');
    try{
      if(action!=='save'&&action!=='revise'&&action!=='return'&&action!=='recover'&&dirty)throw Error('本稿有未保存修改，请先完整保存。');
      const c=readCurrent();
      const out=stepReworkPreparation(s,action,{current:c,receipt,fields:f,person:saved.person,employeeCode:saved.employeeCode,role:saved.role,endpoint:saved.endpoint,note:saved.note,key:crypto.randomUUID(),expectedVersion:s.version,delivery:saved.delivery,canWrite});
      if(!out.ok)throw Error(out.message);
      setSaved({...saved,state:out.state,...(action==='revise'?{fields:structuredClone(out.state.body.fields)}:{})});
    }catch(e){setError(e.message);}finally{setBusy(false);}
  };
  const field=(key,label,{multiline=false,...props}={})=><label>{label}{multiline?(!editable?<p className="rework-preparation-readonly" aria-label={label}>{f[key]||'尚未填写'}</p>:<textarea aria-label={label} disabled={!editable} value={f[key]} maxLength={500} onChange={e=>edit({[key]:e.target.value})}/>):<input aria-label={label} disabled={!editable} value={f[key]} onChange={e=>edit({[key]:e.target.value})} {...props}/>}</label>;
  return <section className="msv-card rework-preparation" aria-label="本批返工准备与独立复核">
    <h2>编制本批返工准备</h2><p>{current.decision.operation} · 原决定最多{current.decision.quantity}支。准备批准不登记正式派工、预约、领料或开工。</p>
    <div className="msv-toolbar"><label>准备责任岗<select aria-label="返工准备责任岗" disabled={pending||busy} value={saved.role} onChange={e=>setSaved({...saved,role:e.target.value,person:'',employeeCode:'',note:''})}><option value="compiler">返工准备编制岗</option><option value="reviewer">独立准备复核岗</option></select></label><label>任务端<select aria-label="返工准备任务端" disabled={pending||busy} value={saved.endpoint} onChange={e=>setSaved({...saved,endpoint:e.target.value})}><option value="desktop">专业桌面</option><option value="web">Web复核</option><option value="mobile">移动复核</option><option value="touch">触摸观察</option><option value="management">经营管理观察</option><option value="device">设备同步观察</option></select></label><strong role="status">{pending?'本次准备办理结果待核':stale?'本版来源已变化，需补正或另开修订':preparationStages[s.stage]}</strong></div>
    {!pending&&<div className="msv-form"><label>本次准备办理人<input aria-label="本次准备办理人" disabled={busy} maxLength={100} value={saved.person} onChange={e=>setSaved({...saved,person:e.target.value})}/></label><label>本次准备办理员工编号<input aria-label="本次准备办理员工编号" disabled={busy} maxLength={100} value={saved.employeeCode} onChange={e=>setSaved({...saved,employeeCode:e.target.value})}/></label></div>}
    <details><summary>准备办理合成条件</summary><label>本次准备结果<select aria-label="本次准备结果情境" disabled={pending||busy} value={saved.delivery} onChange={e=>setSaved({...saved,delivery:e.target.value})}><option value="known">正常收到结果</option><option value="unknown">只办理一次，结果中断</option></select></label><p>资料及人员编号均为明确合成输入，不是正式工艺、资源、员工或批准服务的来源证明。</p></details>
    {pending?<><p role="status">只查询本次原准备结果；未确认前不展示新增批准或计划就绪。</p><button onClick={()=>run('recover')}>核对本次返工准备原结果</button></>:<>
      {!canWrite&&<p className="msv-alert">本次准备写入受限，仍保原接收与原稿；请交有权责任岗处理。</p>}
      {saved.role==='compiler'&&saved.endpoint!=='desktop'&&<p role="status">完整准备编制在专业桌面办理；本端查看原稿。</p>}
      {dirty&&<p className="msv-alert">准备内容已修改，先完整保存再核对、送审。</p>}
      {s.stage==='approved'&&<p>以下为本版准备批准时的原文；当前预约、材料预留及现场进度分别见后续记录。</p>}
      <div className="msv-form">
        {field('quantity','本次返工准备支数',{inputMode:'numeric',maxLength:9})}
        {field('routeRevision','返工工艺路线修订',{maxLength:100})}
        {field('parameterRevision','返工参数修订',{maxLength:100})}
        {field('sopRevision','返工作业指导修订',{maxLength:100})}
        {field('bomRevision','返工BOM修订',{maxLength:100})}
        {field('plannedEmployee','计划实际作业员工编号',{maxLength:100})}
        {field('startsAt','返工计划开始（北京时间）',{type:'datetime-local'})}
        {field('endsAt','返工计划结束（北京时间）',{type:'datetime-local'})}
        {field('qualificationEvidence','计划区间任职、岗位及资格依据',{multiline:true})}
        {field('sourceCustodyEvidence','原返工批位置、货权与返工用途依据',{multiline:true})}
      </div>
      <h3>本次完整资源范围</h3><label>本工序资源适用情况<select aria-label="本工序资源适用情况" disabled={!editable} value={f.resourceMode} onChange={e=>edit({resourceMode:e.target.value})}><option value="">请选择</option><option value="required">需要资源占用，逐项填写</option><option value="none">按明确政策不适用资源占用</option></select></label>
      {field('resourcePolicy','完整资源范围与适用政策',{multiline:true})}
      <div className="rework-preparation-table"><table><caption>设备、模具、人员与能力池分别保留，不只列主机</caption><thead><tr><th>类型与编号</th><th>占用方式与原量</th><th>当前能力与完整占用依据</th><th>编辑</th></tr></thead><tbody>{f.resources.map((x,i)=><tr key={x.id}><td><select aria-label={`资源${i+1}类型`} value={x.kind} disabled={!editable} onChange={e=>row('resources',x.id,{kind:e.target.value})}><option value="">请选择类型</option>{Object.entries(preparationKinds).map(([v,l])=><option value={v} key={v}>{l}</option>)}</select><input aria-label={`资源${i+1}编号`} value={x.code} disabled={!editable} maxLength={100} onChange={e=>row('resources',x.id,{code:e.target.value})}/></td><td><select aria-label={`资源${i+1}占用方式`} value={x.mode} disabled={!editable} onChange={e=>row('resources',x.id,{mode:e.target.value,quantity:'',unit:''})}><option value="">请选择</option><option value="exclusive">独占</option><option value="shared">共享</option></select>{x.mode==='shared'&&<><input aria-label={`资源${i+1}共享量`} value={x.quantity} disabled={!editable} inputMode="decimal" onChange={e=>row('resources',x.id,{quantity:e.target.value})}/><input aria-label={`资源${i+1}共享原单位`} value={x.unit} disabled={!editable} maxLength={30} onChange={e=>row('resources',x.id,{unit:e.target.value})}/></>}</td><td>{editable?<textarea aria-label={`资源${i+1}当前依据`} value={x.evidence} maxLength={500} onChange={e=>row('resources',x.id,{evidence:e.target.value})}/>:<p className="rework-preparation-readonly" aria-label={`资源${i+1}当前依据`}>{x.evidence||'尚未填写'}</p>}</td><td><button disabled={!editable} onClick={()=>edit({resources:f.resources.filter(r=>r.id!==x.id)})}>移除第{i+1}项资源</button></td></tr>)}</tbody></table></div>
      <button disabled={!editable||f.resources.length>=64} onClick={()=>edit({resources:[...f.resources,{id:crypto.randomUUID(),kind:'',code:'',mode:'',quantity:'',unit:'',evidence:''}]})}>添加本次资源</button>
      <h3>原返工批与额外投入材料</h3><p>原批返工分量与额外投入分别核；准备稿不减少隔离余额，不将预留当领料。</p><label>额外投入材料适用情况<select aria-label="额外投入材料适用情况" disabled={!editable} value={f.materialMode} onChange={e=>edit({materialMode:e.target.value})}><option value="">请选择</option><option value="required">需要额外投入，逐行核原单位</option><option value="none">按BOM与明确政策无额外投入</option></select></label>
      {f.materialMode==='none'&&field('noMaterialPolicy','BOM及无额外材料适用政策',{multiline:true})}
      <div className="rework-preparation-table"><table><caption>额外投入原材料及当前来源</caption><thead><tr><th>材料批次/余额</th><th>数量/原单位</th><th>货权、用途与当前可用依据</th><th>编辑</th></tr></thead><tbody>{f.materials.map((x,i)=><tr key={x.id}><td><input aria-label={`投入${i+1}批次`} value={x.code} disabled={!editable} maxLength={100} onChange={e=>row('materials',x.id,{code:e.target.value})}/><input aria-label={`投入${i+1}余额编号`} value={x.balanceCode} disabled={!editable} maxLength={100} onChange={e=>row('materials',x.id,{balanceCode:e.target.value})}/></td><td><input aria-label={`投入${i+1}数量`} value={x.quantity} disabled={!editable} inputMode="decimal" onChange={e=>row('materials',x.id,{quantity:e.target.value})}/><input aria-label={`投入${i+1}原单位`} value={x.unit} disabled={!editable} maxLength={30} onChange={e=>row('materials',x.id,{unit:e.target.value})}/></td><td>{editable?<textarea aria-label={`投入${i+1}当前依据`} value={x.evidence} maxLength={500} onChange={e=>row('materials',x.id,{evidence:e.target.value})}/>:<p className="rework-preparation-readonly" aria-label={`投入${i+1}当前依据`}>{x.evidence||'尚未填写'}</p>}</td><td><button disabled={!editable} onClick={()=>edit({materials:f.materials.filter(r=>r.id!==x.id)})}>移除第{i+1}项投入</button></td></tr>)}</tbody></table></div>
      <button disabled={!editable||f.materials.length>=64} onClick={()=>edit({materials:[...f.materials,{id:crypto.randomUUID(),code:'',balanceCode:'',quantity:'',unit:'',evidence:''}]})}>添加额外投入材料</button>
      <div className="msv-form">{field('reinspectionPlan','返工后复检安排',{multiline:true})}{field('reason','本次准备原因',{multiline:true})}</div>
      <label className="msv-checkbox"><input type="checkbox" aria-label="已核本批返工准备完整合成声明" disabled={!editable} checked={f.confirmed} onChange={e=>edit({confirmed:e.target.checked})}/>已核本批返工准备完整合成声明，准备批准不代正式派工、预约和领料。</label>
      <div className="msv-actions"><button disabled={!editable} onClick={()=>run('save')}>保存返工准备稿</button><button disabled={!editable||!s.body||dirty||stale} onClick={()=>run('validate')}>核完整返工准备范围</button><button disabled={!editable||s.stage!=='validated'||dirty||stale} onClick={()=>run('submit')}>送返工准备独立复核</button></div>
      {(s.stage==='submitted'||(s.stage==='approved'&&saved.role==='compiler'&&saved.endpoint==='desktop'))&&<><label>{s.stage==='approved'?'另开返工准备修订原因':'返工准备独立复核意见'}<textarea aria-label="返工准备独立意见或修订原因" value={saved.note} disabled={busy} maxLength={500} onChange={e=>setSaved({...saved,note:e.target.value})}/></label><div className="msv-actions">{s.stage==='submitted'?<><button disabled={!reviewable||dirty||stale} onClick={()=>run('approve')}>批准本版返工准备（对照）</button><button disabled={!reviewable} onClick={()=>run('return')}>退回本版返工准备</button></>:<button disabled={saved.role!=='compiler'||saved.endpoint!=='desktop'||!canWrite} onClick={()=>run('revise')}>保留原批准另开准备修订</button>}</div></>}
      {s.approval?.state==='returned'&&<p role="status">本版已退回：{s.approval.note}；修改后重新保存、核对和送审。</p>}
      {s.stage==='approved'&&<section className="same-followup-decision"><h3>本版准备批准原记录</h3><p className="rework-preparation-readonly">独立复核意见：{s.approval.note}</p><p>本版{ s.body.fields.quantity}支，原质量决定不改。排程输入、候选独审与安排在下方分别办理；现场仍须另核实际开工条件。</p><strong>本准备批准本身不生成派工、预约、预留、领料、实际执行或复检。</strong></section>}
      <details><summary>本次准备稿、历次批准与原办理记录（{s.records.length}）</summary><OriginalFacts value={s}/><pre>{JSON.stringify(s,null,2)}</pre></details>
      {s.stage==='approved'&&stale&&<p role="status" className="msv-alert">本版准备来源已变化，排程明细与当前操作暂不展示；先补正或另开准备修订。</p>}
      {s.stage==='approved'&&!stale&&<ReworkSchedule preparation={s} current={current} receipt={receipt} readCurrent={readCurrent} canWrite={canWrite}/>}
    </>}{error&&<p role="alert" className="msv-alert">{error}</p>}
  </section>;
}
