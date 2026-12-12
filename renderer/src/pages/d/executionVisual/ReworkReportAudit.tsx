// @ts-nocheck — 视觉稿移植（八十八节）
import React,{useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {emptyReportAudit,stepReportAudit,validateOriginalReport} from './reworkReportAuditModel';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';
export default function ReworkReportAudit({report,canRead,canWrite}){
 const [v,setV]=useWorkspaceState('production.rework.report-audit:'+report.id,()=>({state:emptyReportAudit(),role:'claimant',actor:'',compiler:'',evidenceRef:'',evidenceDigest:'',reason:'',reviewNote:'',unknown:false,read:true}));const [error,setError]=useState('');const s=v.state,read=canRead&&v.read;
 let originalError='';try{validateOriginalReport(report);}catch(e){originalError=e.message;}
 const run=action=>{const r=stepReportAudit(s,action,{report,fields:v,actor:v.actor,role:v.role,canRead:read,canWrite,unknown:v.unknown});if(r.ok){setV({...v,state:r.state});setError('');}else setError(r.message);};
 const field=(key,label,enabled=true)=><label>{label}{!enabled?<p className="rework-preparation-readonly">{v[key]||'尚未填写'}</p>:<input aria-label={label} disabled={!!s.pending||!canWrite} value={v[key]} onChange={e=>{setV({...v,[key]:e.target.value,...(['compiler','evidenceRef','evidenceDigest','reason'].includes(key)?{state:{...s,draft:null}}:{})});setError('');}}/>}</label>;
 if(originalError)return <p role="alert">{originalError}</p>;
 if(report.compilation)return <p>原报工编制：{report.compilation.by}；独立复核：{report.approval.by}；登记：{report.actor}。均沿本报告原记录。</p>;
 return <details className="rework-report-audit"><summary>核对本报告编制记录{s.records.length?' · 已追加后补声明':' · 原字段缺漏'}</summary><p>原报告未保存编制员工字段。下列补记保留声明人、证据引用、当前补记时刻与独立核查，不改原报告，不冒原始签名，也不补造当时权限。</p><label className="msv-checkbox"><input aria-label="读取本报告编制补记" type="checkbox" checked={v.read} onChange={e=>setV({...v,read:e.target.checked})}/>读取本报告编制补记</label>
 {!read?<p role="status">补记声明与证据已遮蔽，恢复后只查同次。</p>:s.pending?<><p role="status">补记结果待核，不能换编号重记。</p><button onClick={()=>run('recover')}>查询本报告原补记结果</button></>:<>
 {s.records.map(r=><section key={r.id}><h4>已追加编制人后补声明</h4><p>声明原编制员工：{r.compiler}；独立核查：{r.reviewedBy}。本次记录时刻：{r.recordedAt}。</p><p className="rework-preparation-readonly">证据：{r.evidenceRef}；原字节摘要：{r.evidenceDigest}。</p><p>{r.reviewNote}</p><strong>这是事后核查声明；原报告、耗用、产出、劳动和原检验均不改。</strong></section>)}
 {!s.records.length&&<><div className="msv-form"><label>补记责任岗<select aria-label="返工报工补记责任岗" value={v.role} onChange={e=>setV({...v,role:e.target.value,actor:'',reviewNote:''})}><option value="claimant">原编制声明岗</option><option value="reviewer">独立补记复核岗</option></select></label>{field('actor','本次补记员工编号')}{field('compiler','所声明原报工编制员工编号',v.role==='claimant')}{field('evidenceRef','原编制证据引用',v.role==='claimant')}{field('evidenceDigest','原编制证据原字节摘要',v.role==='claimant')}{field('reason','本次编制补记原因',v.role==='claimant')}</div><button disabled={v.role!=='claimant'||!canWrite} onClick={()=>run('claim')}>提出本报告编制补记声明</button>{s.draft&&<p role="status">本份编制声明已提出，待不同员工独立核查。</p>}{field('reviewNote','本份编制补记独立核查意见',v.role==='reviewer')}<label className="msv-checkbox"><input aria-label="对照编制补记结果中断" type="checkbox" checked={v.unknown} onChange={e=>setV({...v,unknown:e.target.checked})}/>对照编制补记结果中断</label><button disabled={v.role!=='reviewer'||!s.draft||!canWrite} onClick={()=>run('confirm')}>独立核查并追加本份编制补记</button></>}
 <details><summary>本报告编制补记原记录（{s.records.length}）</summary><OriginalFacts value={s}/><pre>{JSON.stringify(s,null,2)}</pre></details></>}{error&&read&&<p role="alert" className="msv-alert">{error}</p>}</details>;
}
