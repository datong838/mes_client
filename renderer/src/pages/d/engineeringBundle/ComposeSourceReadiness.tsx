// @ts-nocheck — 视觉稿移植
import CohortAdoptionPanel from './CohortAdoptionPanel';
import ProductSpecMasterPanel from './ProductSpecMasterPanel';
import React,{useEffect,useRef,useState} from 'react';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import {observeComposeReadiness} from './composeReadinessModel';
import './composeSourceReadiness.css';
const names={spec:'技术规格',route:'工艺路线',bom:'用料清单',quality:'检验标准'};
const relationName={spec_route_id:'工艺路线对应本技术规格',spec_route_version:'路线引用的规格版本一致',route_bom_id:'用料清单对应本工艺路线',route_bom_version:'用料清单引用的路线版本一致',quality_spec_id:'检验标准对应本技术规格',quality_spec_version:'检验标准引用的规格版本一致',quality_route_id:'检验标准对应本工艺路线',quality_route_version:'检验标准引用的路线版本一致',quality_tenant:'检验标准与技术规格属于同一企业',quality_route_coverage:'检验标准完整覆盖路线各工序',spec_route_tenant:'技术规格与路线属于同一企业',route_bom_tenant:'路线与用料清单属于同一企业',all_route_step_keys:'全部用料均对应路线中的工序'};
const sourceNames={native_unit_observation:'计量单位依据',native_parameter_definition:'技术参数定义',native_operation_observation:'工序类型依据',native_parameter_profile:'工序参数适用清单',native_drawing_observation:'图纸说明依据',native_draft_policy:'草稿编制规则',native_spec_policy:'产品规格编制要求',native_material_observation:'用料物料依据',native_bom_quantity_policy:'用量计算规则',native_terminal_input_policy:'末级投料规则',coverage_policy:'工序检验覆盖规则',draft_policy:'检验标准编制规则',exemption_policy:'免检依据',sampling_policy:'抽样规则',criterion_resolver_policy:'判定规则',characteristic:'检验特性',unit:'检验计量单位',standard_evidence:'检验判定依据',sampling_method:'固定检验方法',evidence_policy:'检验依据采用规则'};
function referenceIssueLabel(role,audit){
 if(role.state==='original_not_received')return '先取得当前原稿';
 if(!role.issues.length)return '引用已定位，完整来源资格仍待核';
 const groups=new Map();for(const issue of role.issues){
  const source=issue.kind?.startsWith('native_')?audit.nativeSource:audit.qualitySource;
  const label=issue.state==='ambiguous_source'?'存在多份，须确认':issue.state==='complete_formula_program_sources_required'?'补固定程序与适用依据':issue.state==='complete_nested_child_sources_required'?'补完整子清单来源':source==='current_received'?'未找到已签发依据':source==='different_parent_or_changed'?'依据来源已变化或不匹配':'尚未关联依据';
  if(!groups.has(label))groups.set(label,new Set());groups.get(label).add(sourceNames[issue.kind]||'用料展开依据');
 }return [...groups].map(([label,names])=>label+'：'+[...names].join('、')).join('；');
}
function issueLocation(role,path=''){
 const parts=path.split('/'),index=key=>{const n=parts.indexOf(key);return n>=0&&/^\d+$/.test(parts[n+1]||'')?Number(parts[n+1])+1:null;};
 const line=index('lines'),step=index('steps'),group=index('groups'),standard=index('standards'),parameter=index('parameters');
 if(role==='bom'&&line)return '第'+line+'项用料';
 if(role==='route'&&step)return '第'+step+'道工序'+(parameter?' · 第'+parameter+'项参数':'');
 if(role==='quality'&&group)return '第'+group+'组检验要求'+(standard?' · 第'+standard+'项标准':'');
 if(role==='spec'&&parameter)return '第'+parameter+'项技术参数';
 return '整份'+(names[role]||'原稿');
}
function issueDetails(role,audit){
 const entries=new Map();for(const issue of role.issues){const location=issueLocation(role.role,issue.path),label=referenceIssueLabel({state:role.state,issues:[issue]},audit),key=location+' · '+label;entries.set(key,{location,label});}return [...entries.values()];
}
const statuses={missing:'尚未关联原稿',current_received:'当前原稿已保存',pending_original:'保存结果待查询',pending:'保存结果待查询',denied:'无原稿读取权限',owner_ended:'原稿会话已结束',missing_owner_or_reader:'原稿未接入',unsaved:'尚未保存',source_changed:'上游原稿已变化',not_received:'保存结果尚未收到',readable:'当前可读'};
const gapName=g=>g.slot==='specOriginal + specObservation'&&g.state==='local_master_received_adoption_required'?'确认登记主资料与原技术规格的采用关系':({'trustedContext.currentAuthorizationRows':'核对整包编制岗位和企业范围的当前授权','specOriginal + specObservation':'补齐产品规格主资料与当前版本原件','primaryDependencyOriginal':'固定本次规格对应的完整工程依赖','engineeringPolicyOriginal':'核对本工程适用的工程治理规则','members/*/physical source':'补齐技术规格、路线、用料清单的原始编制记录与引用','members/quality':'关联本工程的检验标准原稿','codecConformance':'核对各份原始编制记录是否完整、可被整包接收','qualityApplicability':'完成当前检验标准的适用要求审签','programPremises':'补齐全部公式用料的固定程序及适用依据','members/quality/sourceQualification/0':'补齐路线工序、参数配置与定义的完整受控来源','members/quality/sourceQualification/1':'核对各工序检验标准原记录的完整性'})[g.slot]||'核对本项来源及责任';
export default function ComposeSourceReadiness({sessions,initialOpen=false,onReturn,onManageSources}){
 const [open,setOpen]=useState(initialOpen),[referenceOpen,setReferenceOpen]=useState(false),[view,setView]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[master,setMaster]=useState(null),[adoption,setAdoption]=useState(null),reading=useRef(false),queued=useRef(false),latest=useRef(null);
 latest.current={sessions,master};
 const readOriginal=()=>{setView(null);if(reading.current){queued.current=true;return;}reading.current=true;setBusy(true);setError('');requestAnimationFrame(()=>requestAnimationFrame(()=>{try{const current=latest.current;setView(observeComposeReadiness({...current.sessions,productSpecSource:current.master?.source||null}));}catch{setError('当前原稿暂时不能读取，请保留本次原稿后重新核对。');}finally{reading.current=false;setBusy(false);if(queued.current){queued.current=false;queueMicrotask(readOriginal);}}}));};
 useEffect(()=>{if(open)readOriginal();},[open,sessions?.specSession,sessions?.routeSession,sessions?.bomSession,sessions?.rootSession,sessions?.qualityOwner,sessions?.qualityObservationKey,sessions?.qualityParticipationOwner,sessions?.methodTask,sessions?.qualityMaterialReader,sessions?.rootSourceObservationKey,sessions?.rootSourceDiagnosticRevision,sessions?.rootSourceDiagnosticPhase,sessions?.rootMaterialRevision,master]);
 return <section className="emt-card csr" aria-label="工程整包四稿核对"><h3>工程整包四稿核对</h3>{sessions?.specSession&&<ProductSpecMasterPanel specSession={sessions.specSession} onSourceChange={setMaster}/>}<p>核对同一产品的技术规格、工艺路线、用料清单和检验标准，再办理整包校验与独立审查。</p><div className="emt-actions"><button aria-expanded={open} onClick={()=>setOpen(x=>!x)}>{open?'收起四稿核对':'核对本次四份原稿'}</button>{open&&<button disabled={busy} onClick={readOriginal}>重新读取当前原稿</button>}{onReturn&&<button onClick={onReturn}>返回检验标准与适用要求</button>}</div>{busy&&<p role="status">正在读取四份原稿及当前来源，请稍候。</p>}{error&&<p role="alert">{error}</p>}{open&&view&&<>
 <details className="csr-before-adoption" key={adoption?.adopted?'adopted':'before'} open={!adoption?.adopted}><summary>{adoption?.adopted?'采用前原稿核对记录（可展开追溯）':'采用前原稿与来源核对'}</summary>{adoption?.adopted&&<p>以下保留采用前原稿核对时的版本与待接收事项。当前采用结果及整包办理进度见下方；后续来源或权限变化仍须按原办理结果核对。</p>}
 <div className="emt-table-scroll"><table className="csr-member-table"><thead><tr><th>工程原稿</th><th>当前版本</th><th>原稿状态</th><th>采用前来源核对</th></tr></thead><tbody>{view.roles.map(r=><tr key={r.role}><td data-label="工程原稿">{names[r.role]}</td><td data-label="当前版本">{r.currentHead?'第'+r.currentHead.version+'版':'待核对'}</td><td data-label="原稿状态">{statuses[r.state]||'当前状态待核'}</td><td data-label="采用前来源核对">{r.physicalSourceState==='typed_LOCAL_rows_received'?'标准原记录已核，工序等来源待核':r.physicalSourceState==='typed_LOCAL_rows_references_unresolved'?'编制记录已核，关联依据待补齐':r.currentHead?'原始编制记录与引用待接着办':'请先取得当前原稿'}</td></tr>)}</tbody></table></div>
 <details open={referenceOpen} onToggle={e=>setReferenceOpen(e.currentTarget.open)}><summary>逐稿核对关联依据</summary><p>按当前原稿逐条找已签发依据；找到引用仍须核完整原记录和采用资格。</p><div className="emt-table-scroll"><table className="csr-reference-table"><thead><tr><th>工程原稿</th><th>已定位依据引用</th><th>新父稿采用</th><th>待处理依据</th></tr></thead><tbody>{view.referenceAudit.roles.map(r=><tr key={r.role}><td data-label="工程原稿">{names[r.role]}</td><td data-label="已定位依据引用">{r.state==='original_not_received'?'待核对':r.references.filter(x=>x.source==='actual_issued_document_identified').length}</td><td data-label="新父稿采用">{r.state==='original_not_received'?'待核对':r.references.filter(x=>x.source==='new_parent_adoption_required').length+'项待核准'}</td><td data-label="待处理依据">{referenceIssueLabel(r,view.referenceAudit)}{r.issues.length>0&&<details className="csr-issue-detail"><summary>查看逐项待处理位置</summary><ul>{issueDetails(r,view.referenceAudit).map(x=><li key={x.location+x.label}>{x.location}：{x.label}</li>)}</ul></details>}</td></tr>)}</tbody></table></div></details>
 <details><summary>四稿关联：{view.relations.filter(r=>r.state==='matched').length}项一致，{view.relations.filter(r=>r.state!=='matched').length}项待处理</summary><ul>{view.relations.map(r=><li key={r.code}>{r.state==='matched'?'已核一致':r.state==='mismatch'?'关联不一致':'尚不能核对'} · {relationName[r.code]||'原稿关联待核'}</li>)}</ul></details>
 {sessions?.qualityOwner&&<p>检验要求适用规则：{view.qualityParticipation.state==='current_received'?'已签发，覆盖本版'+view.qualityParticipation.sourceCount+'条要求':'待核对本版已签发规则'}</p>}
 {view.productSpecSource?.state==='current_received'&&<p>产品规格主资料：{view.productSpecSource.code} · 第{view.productSpecSource.version}版已核对。</p>}<h4>采用前来源接收事项</h4>{onManageSources&&<button disabled={busy} onClick={onManageSources}>补齐本工程引用依据</button>}<ol>{view.gaps.map(g=><li key={g.slot}>{gapName(g)}</li>)}</ol>
 {view.programRequirement==='required_for_every_formula_line'&&<p role="status">本用料清单包含公式用量，须逐项核对其程序与适用依据。</p>}
 </details>
 {sessions?.bomSession&&!sessions.rootSession&&<CohortAdoptionPanel sessions={sessions} productSpecSource={master?.source||null} onAdoptionChange={setAdoption}/>}
 <p>来源核对不代替整包办理。四稿采用、整包校验、独立审查和发布结果，分别以对应办理记录为准。</p>
 <DesignTool title="工程整包四稿完整来源与缺项"><p>本次按实际原拥有者读取，不将旧JSON、四个摘要、typed行解码或其它事项的批准当作完整来源资格；本动作不生成控制单、校验报告或发布结果。</p><pre>{JSON.stringify(view,null,2)}</pre></DesignTool>
 </>}</section>;
}
