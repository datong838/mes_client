// @ts-nocheck — 视觉稿移植（九十节）
import React,{useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import * as a from './assignmentCase';
import {captureAssignmentMaterialSeed} from './assignmentMaterialCase';
import AssignmentResolutionPanel from './AssignmentResolutionPanel';
import {hasAssignmentResolution} from './assignmentResolutionCase';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';
export default function LinkedAssignmentPanel({material,flow,busy,perform,resultsOnly=false}){
 const [s,set]=useWorkspaceState('hr01-linked-assignment-'+material.caseId,()=>null),[p,setPrepared]=useWorkspaceState('hr01-linked-assignment-prepared-'+material.caseId,()=>null),[loseResponse,setLoseResponse]=useState(false);
 const owned=s&&a.ownsAssignment(s),current=owned?a.assignmentCurrent(s):null,transferred=owned&&hasAssignmentResolution(s.caseId),attempt=owned?s.attempts[0]:null;
 return <section aria-label="同员首次任职登记"><h4>首次任职登记</h4><details><summary>任职登记说明</summary><p>使用该员工已核验的合同、雇主、岗位和时段登记任职。原合同与历史记录保留；账号、工资和开工分别办理。</p></details>
 {!s&&!resultsOnly&&<button className="button" disabled={busy} onClick={()=>perform(async()=>set(a.createAssignmentFromMaterialSeed(captureAssignmentMaterialSeed(material,flow))))}>领取首次任职登记任务</button>}
 {s&&!owned&&<p role="status">原任职任务当前不可达，保留原结果；不从归档或相同材料重建。</p>}
 {owned&&<><p>员工：{s.employee.label}。当前任职：{current.kind==='unknown'?'原结果待核，仅查原请求号':current.assignmentCount?(transferred?'首次登记时已完成；当前处理见下方任务':'首次任职已登记'):'尚未登记首次任职'}。</p>
 {!attempt&&!resultsOnly&&<><button className="button" disabled={busy} onClick={()=>perform(async()=>setPrepared(await a.prepareAssignment(s,'register',a.initialAssignmentInput(s))))}>核对首次任职资料</button>{p&&<><details><summary>首次登记的来源核对</summary><p>已核完整经营日、原因及12项必需字段，首次控制为确证缺行；本次准备不带未来控制ID或0版本。</p></details><details><summary>完整登记业务输入与用源</summary><OriginalFacts value={p}/><pre className="people-flow-assignment-prepared">{JSON.stringify(p,null,2)}</pre></details><DesignTool title="首次任职响应恢复验证"><label className="assignment-check"><input type="checkbox" checked={loseResponse} disabled={busy} onChange={e=>setLoseResponse(e.target.checked)}/>提交后响应丢失，随后只查原请求号</label></DesignTool><button className="button primary" disabled={busy} onClick={()=>perform(async()=>set(await a.executeAssignment(s,p,{loseResponse})))}>登记首次任职</button></>}</>}
 {attempt&&<><p>{attempt.status==='unknown'?'本次原请求号结果未知，不换键补做、不显示成功。':'已取得本次任职登记结果；原员工档案、合同和历史劳动工资保持。'}</p><button className="button" disabled={busy} onClick={()=>perform(async()=>set(a.lookupAssignment(s,attempt.key)))}>查询首次任职办理结果</button><details><summary>本次任职完整原输入与结果</summary><OriginalFacts value={attempt}/><pre className="people-flow-assignment-original">{JSON.stringify(attempt,null,2)}</pre></details></>}
 <details><summary>首次登记时的控制与全帧</summary><OriginalFacts value={current}/><pre className="people-flow-assignment-current">{JSON.stringify(current,null,2)}</pre></details>{attempt?.status==='recorded'&&<AssignmentResolutionPanel registration={s} material={material} flow={flow} busy={busy} perform={perform} resultsOnly={resultsOnly}/>}</>}
 </section>;
}
