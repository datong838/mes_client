// @ts-nocheck — 视觉稿移植（九十一节）
import envelope from './sourcePackage.json' with {type:'json'};
import authority from './trustAnchors.json' with {type:'json'};
import {canonical,clone,digest,shaBytes,utf8,assertSchema,parseStrictJson,isCalendarDate,timestampMicros,calendarDateDays} from './sourceCodec';
import {validateParameterCase} from './parameterShapeAlgorithm';
// 包外教学根固定于独立代码；传入自签根/可改hash不授信。非企业根。
const MODEL_PIN={path:'docs/dbmodule/新MES数据库模型方案/模型整合工作稿/对象目录商品161联合精简候选516/model-proposal.json',sha256:'46f27b78129a99f35cf7b4ee1eadb09676d2f748ea7a001dbc0916ce5930ad63'};
// 固定本批本地登记的准确源/目标command及request/response/event Schema角色；非新增公共注册。
const PREREQUISITE_COMMANDS_DIGEST='a3eada7a4b0a3f02e65634cd12b3a3043abeb3b703a56699b6c227969f8994b4';
const MODEL_CONTRACTS_DIGEST='64ca8b3156f29fe062ab296f115822329b5e56864a767f939f5c6642eed670ff';
const AUTHORITY_DIGEST='dc58f51d15ec026a6740fb22215fcf6c68bb864ff31f50f493bbe4a4e82d3164';
const defaultEnvelope=clone(envelope), trustedAuthority=clone(authority);
const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const same=(a,b)=>canonical(a)===canonical(b);
function must(ok,message){if(!ok)throw Error(message);}
async function verifySignature(body,signature,spki){const key=await crypto.subtle.importKey('spki',from64(spki),{name:'Ed25519'},false,['verify']);return crypto.subtle.verify('Ed25519',key,from64(signature),utf8(canonical(body)));}
const time=s=>timestampMicros(s);
function find(p,table,id){const row=p.rows[table]?.find(r=>r.id===id);must(row,'缺真实源行 '+table+':'+id);return row;}
function assertScopeAuthorization(scope,authorization){
 must(authorization&&scope,'缺真实Scope授权原件');
 must(authorization.legalEntityIds.includes(scope.legalEntityId),'Scope主体未授权');
 must(scope.siteId===null?authorization.allowUnconstrainedSite===true:authorization.siteIds.includes(scope.siteId),'Scope厂区未授权');
 for(const dim of authorization.nullOnlyDimensions)must(scope[dim]===null,'Scope维度未授权 '+dim);
 must(scope.operationTypeId===null?authorization.allowUnconstrainedOperation===true:authorization.operationTypeIds.includes(scope.operationTypeId),'Scope工序未授权');
 const window=authorization.materialWindow;must(time(scope.startsAt)>=time(window.startsAt),'Scope材料起点超授权');
 if(scope.endsAt===null)must(window.allowOpenEnded===true,'Scope无截止未授权');else must(time(scope.endsAt)>time(scope.startsAt)&&time(scope.endsAt)<=time(window.endsAt),'Scope材料终点超授权');
}
// 从真实原行重建整件原B/R和办理frame；绝不从待核R抄目标或摘要来证明自身。
async function exactExecution(p,flow,{draft,rev,inst,binding,report,dep,conv,claim,receipt,targetCommand}){
 const previous=v=>{must(BigInt(v)>1n,'实际推进版须有正前版');return String(BigInt(v)-1n);};
 const before={draftVersion:previous(draft.version),bindingVersion:previous(binding.lifecycle_version)};
 const payload={draft:{id:draft.id,expectedVersion:before.draftVersion},draftRevisionId:rev.id,contentDigest:rev.content_digest,approvalBinding:{id:binding.id,expectedVersion:before.bindingVersion},dependencySnapshot:{id:dep.id,expectedVersion:dep.lifecycle_version},validationReportId:report.id};
 const expectedB={schemaVersion:flow.role==='profile_adoption'?'u21-rule-profile-adoption.1.source139.487':'u21-trust-governance.1.source139.487',idempotencyKey:receipt.idempotency_key,businessDate:rev.business_date,reason:'独立合成前置来源执行，不冒公共服务',approvalRef:inst.id,payload};
 must(same(flow.executionRequest,expectedB),'完整原执行B必须逐字段同真实实例/原稿/报告/依赖及原CAS');
 must(flow.lineMappings?.length===0&&Array.isArray(flow.lineMappings),'本批header材料不造行映射');
 const common={sourceDraftId:draft.id,sourceDraftRevisionId:rev.id,sourceDraftVersion:draft.version,approvalBindingId:binding.id,approvalBindingVersion:binding.lifecycle_version,conversionId:conv.id,contentDigest:rev.content_digest,lineMappingDigest:await digest(flow.lineMappings)};
 const affected=[{objectType:'domain_draft',objectId:draft.id,revisionRef:{kind:'cas',committedVersion:draft.version}},{objectType:'approval_command_binding',objectId:binding.id,revisionRef:{kind:'cas',committedVersion:binding.lifecycle_version}}];
 let result,after={draftVersion:draft.version,bindingVersion:binding.lifecycle_version,resultId:null,receiptId:receipt.id};
 if(flow.role==='profile_adoption'){
  const adoption=find(p,'rule_definition_profile_adoption',flow.resultId),definition=find(p,'business_rule_definition',adoption.definition_id),profile=find(p,'rule_capability_profile_revision',adoption.profile_revision_id);
  must(adoption.conversion_id===conv.id&&adoption.receipt_id===receipt.id&&adoption.approval_binding_id===binding.id&&adoption.approval_id===inst.id&&claim.formal_subject_id===adoption.formal_subject_id,'采纳完整R真实生产父链');
  before.definitionVersion=previous(definition.row_version);
  affected.push({objectType:'business_rule_definition',objectId:definition.id,revisionRef:{kind:'cas',committedVersion:definition.row_version}});
  result={...common,adoptionId:adoption.id,adoptionNo:adoption.adoption_no,definitionId:definition.id,definitionVersion:definition.row_version,profileRevisionId:profile.id,state:'published'};
  after={...after,resultId:adoption.id,definitionVersion:definition.row_version,currentProfileAdoptionId:definition.current_profile_adoption_id};
 }else{
  const subject=find(p,'business_subject',conv.formal_subject_id),execution=find(p,'rule_trust_governance_execution',subject.object_id),resultSubject=find(p,'business_subject',execution.result_subject_id);
  must(execution.id===subject.object_id&&execution.approval_id===inst.id&&execution.approval_binding_id===binding.id&&execution.receipt_id===receipt.id&&execution.conversion_id===conv.id,'信任完整R真实执行父链');
  const key=flow.role==='register_key',table=key?'rule_publisher_key_revision':'rule_capability_profile_revision',target=find(p,table,key?execution.target_key_revision_id:execution.target_profile_revision_id),controls=p.rows[key?'rule_publisher_key_control':'rule_capability_profile_control'].filter(r=>r[key?'key_revision_id':'profile_revision_id']===target.id);
  must(controls.length===1,'真实新control恰一');const control=controls[0];must(control.lifecycle_version==='1'&&control.current_resolution_id===null,'本批新control真实出生1、无未归档后续控制');
  result={...common,executionId:execution.id,operation:execution.operation,resultSubjectId:resultSubject.id,state:'completed',revisionNo:target.revision_no,createdControlVersion:control.lifecycle_version,...(key?{keyRevisionId:target.id,keyControlId:control.id}:{profileRevisionId:target.id,profileControlId:control.id,requiredCaseCount:target.required_case_count,requiredTemplateSetDigest:target.required_template_set_digest})};
  after={...after,resultId:target.id,newControlId:control.id,newControlBirthVersion:control.lifecycle_version};
 }
 const expectedR={status:'completed',receipt:{receiptId:receipt.id,commandCode:targetCommand.command_code,idempotencyKey:receipt.idempotency_key,resultKind:flow.role==='profile_adoption'?'profile_adoption_published':'trust_governance_executed',completedAt:receipt.completed_at,replayed:false,affectedObjects:affected},result};
 const actual=clone(flow.originalResponse),expected=clone(expectedR);must(time(actual.receipt.completedAt)===time(expected.receipt.completedAt),'完整R完成时点同原receipt');
 // timestamptz同瞬间可不同offset；affectedObjects是恰一集合，比较不改变原R顺序/字节。
 actual.receipt.completedAt=expected.receipt.completedAt;
 const order=xs=>xs.sort((a,b)=>a.objectType<b.objectType?-1:a.objectType>b.objectType?1:0);order(actual.receipt.affectedObjects);order(expected.receipt.affectedObjects);
 must(same(actual,expected),'完整原R全部身份/摘要/数量/版本/回执对象CAS必须逐字段同实际原行');
 return {
  save:{before:{draftVersion:null},after:{draftVersion:'1'}},
  validate:{before:{draftVersion:'1'},after:{draftVersion:'1',reportId:report.id}},
  submit:{before:{draftVersion:'1'},after:{draftVersion:'2',instanceVersion:'1'}},
  review1:{before:{instanceVersion:'1'},after:{instanceVersion:'2',bindingId:null}},
  review2:{before:{instanceVersion:'2'},after:{instanceVersion:inst.row_version,draftVersion:before.draftVersion,bindingVersion:before.bindingVersion}},
  publish:{before,after}
 };
}
export const SOURCE_CASES=Object.fromEntries(Object.entries(defaultEnvelope.payload.families).map(([k,v])=>[k,clone(v.createRequest)]));
export const SOURCE_PACKAGE_LOCATOR={packageId:defaultEnvelope.payload.packageId,payloadDigest:defaultEnvelope.payloadDigest,authorityDigest:AUTHORITY_DIGEST,sourceKind:'offline_recorded_simulated_prerequisites'};
export async function verifySourcePackage(candidate=defaultEnvelope,{now,expectedAuthority=trustedAuthority}={}){
 const issues=[];let checks=0;
 try{
  const n=time(now);must(await digest(expectedAuthority)===AUTHORITY_DIGEST,'包外根不符/不可用来源自签根替代');checks++;
  must(candidate.rootAuthorityCode===expectedAuthority.authorityCode&&candidate.signatureAlgorithm==='Ed25519','准确根/签名算法');
  const p=candidate.payload;must(await digest(p)===candidate.payloadDigest,'原包内容摘要不符');must(await verifySignature(p,candidate.signatureBase64,expectedAuthority.publicKeySpkiBase64),'原包签名不符');checks++;
  must(time(expectedAuthority.validFrom)<=n&&n<time(expectedAuthority.validUntil),'包外根当前许可窗不符');
  must(same(p.model,MODEL_PIN)&&await digest(p.modelContracts)===MODEL_CONTRACTS_DIGEST,'当前161外部模型/全列类型FK与CHECK合同锚不符');checks++;
  must(same(Object.keys(p.families).sort(),['qualityExemptionScope','qualityObligation']),'两族准确必要集合缺失/多项');
  must(same(Object.keys(p.rows).sort(),Object.keys(p.modelContracts).sort())&&same([...p.sourceManifest.completeTables].sort(),Object.keys(p.modelContracts).sort())&&same(Object.keys(p.sourceManifest.rowCounts).sort(),Object.keys(p.modelContracts).sort()),'全部原表/来源manifest必要集合');
  must(Array.isArray(p.flows)&&p.flows.length===6&&new Set(p.flows.map(f=>f.label)).size===6,'六个必要前置生产flow集合');
  const requiredFlowLabels=[];
  for(const [name,raw]of [['qualityObligation','quality_obligation'],['qualityExemptionScope','quality_exemption_scope']]){const f=p.families[name];must(f.raw===raw,'两族准确family映射');const labels=[];
   for(const [role,table,targetId]of [['register_key','rule_publisher_key_revision',f.keyRevisionId],['register_profile','rule_capability_profile_revision',f.profileId],['profile_adoption','rule_definition_profile_adoption',f.adoptionId]]){const target=find(p,table,targetId),matches=p.flows.filter(flow=>flow.role===role&&flow.resultId===target.id);must(matches.length===1,'每个实际'+role+'原行恰一完整生产flow');const flow=matches[0];labels.push(flow.label);requiredFlowLabels.push(flow.label);
    if(role==='profile_adoption')must(target.source_draft_id===flow.draftId&&target.source_draft_revision_id===flow.revisionId&&target.approval_binding_id===flow.bindingId&&target.conversion_id===flow.conversionId,'实际adoption反向必要生产根');
    else{const execution=find(p,'rule_trust_governance_execution',target.governance_execution_id);must(execution.operation===role&&execution.source_draft_id===flow.draftId&&execution.source_draft_revision_id===flow.revisionId&&execution.approval_binding_id===flow.bindingId&&execution.conversion_id===flow.conversionId&&(role==='register_key'?execution.target_key_revision_id:execution.target_profile_revision_id)===target.id,'实际信任原行反向必要生产根');}
   }
   must(Array.isArray(f.flows)&&f.flows.length===3&&same([...f.flows].sort(),labels.sort()),'本族key/profile/adoption完整三flow manifest');
  }
  must(new Set(requiredFlowLabels).size===6&&same(requiredFlowLabels.sort(),p.flows.map(f=>f.label).sort()),'必要生产flow不得重复/额外/借根');
  for(const [table,field]of [['rule_publisher_key_revision','keyRevisionId'],['rule_capability_profile_revision','profileId'],['rule_definition_profile_adoption','adoptionId'],['rule_publisher_key_control','keyControlId'],['rule_capability_profile_control','profileControlId']])must(same(p.rows[table].map(r=>r.id).sort(),Object.values(p.families).map(f=>f[field]).sort()),'实际'+table+'必要根全集');
  for(const [table,field]of [['domain_draft','draftId'],['domain_draft_revision','revisionId'],['draft_validation_report','reportId'],['draft_dependency_snapshot','dependencyId'],['approval_instance','approvalId'],['approval_command_binding','bindingId'],['draft_conversion','conversionId'],['draft_materialization_claim','claimId']])must(p.rows[table].length===6&&same(p.rows[table].map(r=>r.id).sort(),p.flows.map(f=>f[field]).sort()),'实际'+table+'必要生产链全集');
  must(p.rows.rule_trust_governance_execution.length===4&&p.rows.approval_step.length===12,'实际信任执行与必需步骤完整集合');
  must(p.tenantId===expectedAuthority.tenantId&&p.synthetic===true&&p.notRuntimeRegistered===true,'来源租户/合成边界不符');
  must(await digest(p.rootPolicyAttestation)===expectedAuthority.rootPolicyAttestationDigest&&await verifySignature(p.rootPolicyAttestation,expectedAuthority.rootPolicySignature,expectedAuthority.publicKeySpkiBase64),'独立历史前置根政策原件不符');checks++;
  const attestedPolicy=find(p,'business_rule_revision',p.rootPolicyAttestation.policyId),attestedPolicyReceipt=find(p,'command_receipt',p.rootPolicyAttestation.receiptId);must(attestedPolicy.content_digest===p.rootPolicyAttestation.policyDigest&&await digest(attestedPolicy.parameter_payload)===p.rootPolicyAttestation.policyDigest&&attestedPolicyReceipt.payload_digest===p.rootPolicyAttestation.policyDigest&&attestedPolicyReceipt.id===attestedPolicy.contract_snapshot.originalReceiptId&&attestedPolicyReceipt.outcome==='posted','包外原policyDigest/原根政策receipt不符');
  const actors=p.rows.user_account;must(p.rootPolicyAttestation.decisions.length===2,'根政策缺独立决策');
  const personOf=account=>{must(account,'缺真实账号');if(account.employee_id){const employee=find(p,'employee',account.employee_id);must(employee.tenant_id===p.tenantId,'人员父身份');return 'employee:'+employee.id;}const explicit=expectedAuthority.independentPeople.find(x=>x.actorId===account.id);must(explicit?.personId,'无人员FK或包外指定自然人映射');return explicit.personId;};
  const applicantPerson=personOf(actors.find(a=>a.id===p.actors.applicant));must(applicantPerson,'缺申请人稳定自然人来源');const people=new Set();for(const d of p.rootPolicyAttestation.decisions){const a=actors.find(a=>a.id===d.actorId);must(a&&personOf(a)===d.naturalPerson&&d.decision==='approve'&&d.actorId!==p.actors.applicant&&personOf(a)!==applicantPerson,'根政策自然人独立性');people.add(personOf(a));}must(people.size===2,'同自然人换账号不能补步骤');
  for(const [table,rs]of Object.entries(p.rows)){
   const c=p.modelContracts[table];must(c&&Array.isArray(rs),'缺模型全列合同 '+table);
   for(const r of rs){must(same(Object.keys(r).sort(),c.columns.map(x=>x.name).sort()),'原行漏列/多列 '+table);
    for(const col of c.columns){const v=r[col.name];if(v===null){must(col.nullable,'原行非空 '+table+'.'+col.name);continue;}
     if(col.type==='uuid')must(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v),'原UUID '+table+'.'+col.name);
     else if(col.type==='bigint')must(typeof v==='string'&&/^[1-9][0-9]*$/.test(v)&&BigInt(v)<=9223372036854775807n,'原BIGINT '+table+'.'+col.name);
     else if(col.type==='integer')must(Number.isSafeInteger(v)&&v>=-2147483648&&v<=2147483647,'原integer '+table+'.'+col.name);
     else if(/^varchar\(|^char\(|^text$/.test(col.type)){must(typeof v==='string','原string '+table+'.'+col.name);const max=/\((\d+)\)/.exec(col.type);if(max)must([...v].length<=Number(max[1]),'原字符上界');}
     else if(col.type==='date')must(isCalendarDate(v),'原Gregorian date '+table+'.'+col.name);
     else if(col.type.startsWith('timestamp'))time(v);
    }
    for(const f of c.foreignKeys){const tuple=f.columns.map(k=>r[k]);if(tuple.some(v=>v===null))continue;must(p.rows[f.target]?.some(target=>same(f.target_columns.map(k=>target[k]),tuple)),'原FK同父不符 '+table+'→'+f.target+':'+f.columns.join(','));checks++;}
    for(const constraint of c.checks){const e=constraint.expression;const en=/^([a-z_]+) IN \(([^)]+)\)$/.exec(e);if(en){const values=[...en[2].matchAll(/'([^']*)'/g)].map(x=>x[1]);must(values.includes(r[en[1]]),'原枚举 '+table+'.'+en[1]);}
     const positive=/^([a-z_]+)\s*(>=|>)\s*(-?[0-9]+)$/.exec(e);if(positive){const value=r[positive[1]];must(value!==null&&(typeof value==='string'||Number.isSafeInteger(value)), '原数值CHECK类型');must(positive[2]==='>'?BigInt(value)>BigInt(positive[3]):BigInt(value)>=BigInt(positive[3]),'原正数/下界CHECK '+table+'.'+positive[1]);}
     const fixed=/^([a-z_]+)='([^']*)'$/.exec(e);if(fixed)must(r[fixed[1]]===fixed[2],'原常量CHECK '+table+'.'+fixed[1]);
     const bytes=/^octet_length\(([a-z_]+)\)>0$/.exec(e);if(bytes)must(typeof r[bytes[1]]==='string'&&from64(r[bytes[1]]).byteLength>0,'原bytes非空CHECK');
     const h=/^([a-z_]+) ~ '\^\[0-9a-f\]\{64\}\$'$/.exec(e);if(h)must(/^[0-9a-f]{64}$/.test(r[h[1]]),'原摘要形状');
    }
   }
   for(const keys of [c.primaryKey,...(c.unique??[])]){const seen=new Set();for(const r of rs){const tuple=keys.map(k=>r[k]);if(tuple.some(v=>v===null))continue;const s=canonical(tuple);must(!seen.has(s),'原唯一性 '+table+':'+keys.join(','));seen.add(s);}}
   must(p.sourceManifest.rowCounts[table]===rs.length,'来源成员计数不符 '+table);
  }
  must(await digest(p.rows.contract_command_revision)===PREREQUISITE_COMMANDS_DIGEST,'本批准确源/目标command修订与Schema角色登记不符');
  must(await digest(p.rows)===p.sourceManifest.memberSetDigest,'完整成员集合摘要不符');checks++;
  for(const a of Object.values(p.assets)){must(a.encoding==='utf8'&&await shaBytes(a.content)===a.sha256&&utf8(a.content).byteLength===a.byteSize,'原内容字节/SHA/长度 '+a.path);checks++;}
  for(const r of p.rows.document_revision){const doc=find(p,'document',r.document_id),a=p.assets[r.object_key.replace('prototype-local/','')];must(doc.status==='published'&&r.status==='published'&&a&&r.sha256===a.sha256&&r.byte_size===String(a.byteSize),'文档固定内容原件');}
  const scopeAuthority=find(p,'document_revision',p.scopeAuthorityDocumentRevisionId);const scopeBody=JSON.parse(p.assets[scopeAuthority.object_key.replace('prototype-local/','')].content);must(scopeBody.tenantId===p.tenantId&&scopeBody.legalEntityId===p.entityId&&scopeBody.siteId===p.siteId,'Scope原关系');must(time(scopeBody.validFrom)<=n&&n<time(scopeBody.validUntil),'Scope来源许可窗');
  // 授权上限来自实际签Scope原件，不由模板或同tenant存在推授权。
  assertScopeAuthorization(p.scope,scopeBody.scopeAuthorization);
  // 不要求材料拟生效startsAt<=now。只核Scope本身顺序。
  must(time(p.scope.startsAt)<time(p.scope.endsAt),'材料Scope窗口顺序');
  for(const [field,table]of [['legalEntityId','legal_entity'],['siteId','site'],['itemId','item'],['specRevisionId','product_spec_revision'],['partnerId','business_partner'],['operationTypeId','operation_type']])if(p.scope[field]!==null){const row=find(p,table,p.scope[field]);must(row.tenant_id===p.tenantId,'Scope非空引用同tenant');}
  for(const f of Object.values(p.families)){
   const d=find(p,'business_rule_definition',f.definitionId),ad=find(p,'rule_definition_profile_adoption',f.adoptionId),pr=find(p,'rule_capability_profile_revision',f.profileId),key=find(p,'rule_publisher_key_revision',f.keyRevisionId),kc=find(p,'rule_publisher_key_control',f.keyControlId),pc=find(p,'rule_capability_profile_control',f.profileControlId),algo=find(p,'product_algorithm_revision',f.algorithmId);
   must(d.status==='active'&&d.rule_kind===f.raw&&ad.definition_id===d.id&&ad.profile_revision_id===pr.id&&d.current_profile_adoption_id===ad.id,'固定采纳/定义同根');
   must(pr.parameter_family===f.raw&&same(pr.allowed_rule_kinds,[f.raw])&&pr.purpose==='validation','本族family/kind/purpose');
   must(key.signature_algorithm_code==='Ed25519'&&key.id===pr.publisher_key_revision_id&&kc.key_revision_id===key.id&&kc.status==='active'&&pc.profile_revision_id===pr.id&&pc.status==='active','当前key/profile/control许可');
   must(time(key.valid_from)<=n&&n<time(key.valid_until),'key当前许可窗');
   const permit=expectedAuthority.permittedIssuerKeys.find(x=>x.keyRevisionId===key.id);must(permit&&permit.parameterFamily===f.raw&&permit.allowedPurpose==='validation'&&permit.publicKeyDigest===key.public_key_digest,'包外发行根用途许可');must(await shaBytes(from64(key.public_key_bytes))===key.public_key_digest,'公钥原bytes摘要');
   const profileDoc=find(p,'document_revision',pr.source_document_revision_id),profileAsset=p.assets[profileDoc.object_key.replace('prototype-local/','')];must(pr.source_byte_digest===profileDoc.sha256&&same(JSON.parse(profileAsset.content),pr.profile_body),'签名profile文档原bytes/正文来源');
   const keyDoc=find(p,'document_revision',key.source_document_revision_id),keyBody=JSON.parse(p.assets[keyDoc.object_key.replace('prototype-local/','')].content);must(keyBody.publicKeySpkiBase64===key.public_key_bytes&&keyBody.publicKeyDigest===key.public_key_digest&&keyBody.permittedFamily===f.raw,'key来源文档实际原件');
   must(await verifySignature(pr.profile_body,pr.signature_bytes,key.public_key_bytes)&&await digest(pr.profile_body)===pr.signed_payload_digest&&pr.content_digest===pr.signed_payload_digest,'本族profile实际签名');
   const b=pr.profile_body;must(b.parameterFamily===f.raw&&same(b.allowedRuleKinds,[f.raw])&&b.purpose==='validation'&&b.definitionId===d.id,'真签名包用途不符');must(time(b.validFrom)<=n&&n<time(b.validUntil),'profile当前许可窗');
   const par=find(p,'contract_schema_revision',pr.parameter_schema_id),inp=find(p,'contract_schema_revision',pr.case_input_schema_id),res=find(p,'contract_schema_revision',pr.case_result_schema_id);
   must(b.parameterSchema.id===par.id&&b.parameterSchema.digest===par.schema_digest&&b.caseInputSchema.id===inp.id&&b.caseInputSchema.digest===inp.schema_digest&&b.caseResultSchema.id===res.id&&b.caseResultSchema.digest===res.schema_digest,'声明三Schema角色');
   must(algo.status==='validated'&&algo.input_schema_id===inp.id&&algo.output_schema_id===res.id&&b.validatorAlgorithmRevisionId===algo.id&&b.algorithmInputSchemaId===inp.id&&b.algorithmOutputSchemaId===res.id&&pr.validator_algorithm_revision_id===algo.id,'真实算法IO角色');
   must(algo.implementation_digest===p.assets['qpol.parameter-shape.local.1.implementation.js'].sha256,'算法实现固定bytes');
   for(const s of [par,inp,res])must(s.validation_status==='validated'&&await shaBytes(canonical(s.schema_document))===s.schema_digest,'三Schema原内容/当前许可');
   const cases=p.rows.rule_profile_required_case.filter(x=>x.profile_revision_id===pr.id);must(cases.length===pr.required_case_count&&b.requiredCaseCount===cases.length&&new Set(cases.map(c=>c.case_key)).size===cases.length,'必需案例全集计数/业务key');must(await digest(cases.map(c=>({caseKey:c.case_key,templateDigest:c.template_digest})))===pr.required_template_set_digest&&b.requiredTemplateSetDigest===pr.required_template_set_digest,'原模板全集摘要');must(same(b.requiredCases,cases.map(c=>({id:c.id,caseKey:c.case_key,templateDigest:c.template_digest}))),'签包必需模板完整映射');
   for(const c of cases){must(await digest({caseKey:c.case_key,parameters:parseStrictJson(c.candidate_parameters_json),expected:c.expected_body})===c.template_digest,'模板原前像摘要');must(c.parameter_family===f.raw&&c.parameter_schema_id===par.id&&c.parameter_schema_source_byte_digest===par.schema_digest,'模板原参数Schema');const actual=validateParameterCase({parameterFamily:f.raw,parameterSchemaRevisionId:par.id,parameterSchemaDigest:par.schema_digest,candidateParametersJson:c.candidate_parameters_json},{input:inp.schema_document,parameter:par.schema_document});assertSchema(actual,res.schema_document);must(same(actual,c.expected_body),'实际确定性模板执行');checks++;}
   const engRev=find(p,'document_revision',f.engineManifestRevisionId),eng=JSON.parse(p.assets[engRev.object_key.replace('prototype-local/','')].content);must(b.engineManifestRevisionId===engRev.id&&eng.definitionId===d.id&&eng.parameterFamily===f.raw&&eng.purpose==='validation'&&same(eng.allowedRuleKinds,[f.raw])&&eng.parameterSchemaRevisionId===par.id&&eng.caseInputSchemaRevisionId===inp.id&&eng.caseResultSchemaRevisionId===res.id&&eng.engineSymbolVersion===d.engine_version,'engine真实内容/符号版/IO');
   for(const phase of ['createDraft','reviseDraft']){
    const cmd=f.authorCommandRevisions[phase];must(cmd.command_code==='rule.'+(f.raw==='quality_obligation'?'qualityObligation':'qualityExemptionScope')+'.'+phase,'本地生产者语义command');
    for(const role of ['request','response','event']){const pin=f.schemaPins[phase+':'+role],sr=find(p,'contract_schema_revision',pin.schemaRevisionId),a=p.assets[pin.asset];must(a&&a.sha256===pin.sha256&&sr.schema_digest===a.sha256&&same(sr.schema_document,JSON.parse(a.content))&&cmd[role+'_schema_id']===sr.id,'原291 Schema pin/实际登记ID/bytes');}
   }
   const req=f.createRequest;assertScopeAuthorization(req.payload.scope,scopeBody.scopeAuthorization);assertSchema(req,find(p,'contract_schema_revision',f.schemaPins['createDraft:request'].schemaRevisionId).schema_document);must(req.payload.definition.id===d.id&&req.payload.definition.expectedVersion===d.row_version&&req.payload.profileAdoptionId===ad.id&&req.payload.profileRevisionId===pr.id&&req.payload.engineManifestRevisionId===engRev.id,'真实新作者模板同源');
   must(same(req.payload.scope,p.scope)&&req.payload.sourceEvidenceRevisionIds.every(id=>f.evidenceRevisionIds.includes(id)),'真实Scope/evidence来源');
   for(const id of f.evidenceRevisionIds)find(p,'document_revision',id);
   for(const id of scopeBody.operationTypeIds)must(find(p,'operation_type',id).status==='active','指定工序当前许可');for(const id of scopeBody.uomIds)find(p,'uom',id);
   checks++;
  }
  for(const flow of p.flows){
   const draft=find(p,'domain_draft',flow.draftId),rev=find(p,'domain_draft_revision',flow.revisionId),inst=find(p,'approval_instance',flow.approvalId),binding=find(p,'approval_command_binding',flow.bindingId),report=find(p,'draft_validation_report',flow.reportId),dep=find(p,'draft_dependency_snapshot',flow.dependencyId),conv=find(p,'draft_conversion',flow.conversionId),claim=find(p,'draft_materialization_claim',flow.claimId),receipt=find(p,'command_receipt',flow.receiptId);
   const sourceCommand=find(p,'contract_command_revision',flow.sourceCommandRevisionId),targetCommand=find(p,'contract_command_revision',flow.commandRevisionId);const expectedFrames=await exactExecution(p,flow,{draft,rev,inst,binding,report,dep,conv,claim,receipt,targetCommand});const sourceEvents=p.events.filter(e=>e.workflow===flow.label),submitEvent=sourceEvents.find(e=>e.stage==='submit'),saveEvent=sourceEvents.find(e=>e.stage==='save');
   const expectedTarget={register_key:'rule.publisherKey.registerTrusted',register_profile:'rule.capabilityProfile.registerSigned',profile_adoption:'rule.profileAdoption.publishDraft'}[flow.role];
   const approvalSubject=find(p,'business_subject',inst.subject_id);must(approvalSubject.subject_kind==='domain_draft'&&approvalSubject.object_id===draft.id&&approvalSubject.tenant_id===draft.tenant_id,'审批实例真实稿subject同根');
   must(targetCommand.command_code===expectedTarget&&targetCommand.status==='active'&&inst.command_code===targetCommand.command_code&&sourceCommand.id===rev.command_revision_id,'审批实例准确目标command/修订同根');
   must(inst.payload_digest===rev.content_digest&&inst.payload_digest===flow.contentDigest&&inst.dependency_digest===dep.input_watermark,'审批实例原payload/dependency摘要同根');
   must(inst.workflow_code==='QPOL-PRE-INDEPENDENT-2'&&inst.workflow_version===1&&inst.route_rule_revision_id===p.rootPolicyAttestation.policyId,'审批实例固定工作流/独立政策原件');
   must(saveEvent&&submitEvent&&inst.requester_id===draft.creator_id&&inst.requester_id===submitEvent.actor&&draft.created_by===saveEvent.actor&&same(saveEvent.originalRequest,rev.payload),'审批实例申请者/原保存事件同根');
   must(submitEvent.before.draftVersion==='1'&&submitEvent.after.draftVersion==='2'&&submitEvent.after.instanceVersion==='1','原送审观察/版本');
   must(binding.approval_id===inst.id&&binding.command_revision_id===targetCommand.id&&binding.draft_revision_id===rev.id&&binding.content_digest===rev.content_digest&&binding.scope_digest===report.scope_digest&&binding.scope_digest===dep.scope_digest&&binding.validation_outcome==='passed','限定binding经实例subject/目标/内容/Scope/原报告同根');
   must(report.draft_id===draft.id&&report.draft_revision_id===rev.id&&report.source_command_revision_id===sourceCommand.id&&report.schema_revision_id===rev.schema_revision_id&&report.command_revision_id===targetCommand.id&&report.target_schema_revision_id===targetCommand.request_schema_id&&report.policy_revision_id===inst.route_rule_revision_id&&report.dependency_snapshot_id===dep.id,'原报告draft/producer/targetSchema/policy/dependency同根');
   must(dep.draft_revision_id===rev.id&&dep.content_digest===rev.content_digest&&dep.scope_digest===report.scope_digest&&dep.scope_digest===await digest(p.scope)&&dep.schema_manifest_digest===report.schema_manifest_digest&&dep.schema_manifest_digest===await digest({sourceSchema:sourceCommand.request_schema_id,targetSchema:targetCommand.request_schema_id}),'原依赖修订/内容/Scope/Schema同根');
   assertSchema(rev.payload,find(p,'contract_schema_revision',sourceCommand.request_schema_id).schema_document);assertSchema(flow.executionRequest,find(p,'contract_schema_revision',targetCommand.request_schema_id).schema_document);assertSchema(flow.originalResponse,find(p,'contract_schema_revision',targetCommand.response_schema_id).schema_document);must(flow.originalResponse.receipt.receiptId===receipt.id&&flow.originalResponse.receipt.commandCode===receipt.command_code&&flow.originalResponse.result.sourceDraftVersion===draft.version&&flow.originalResponse.result.approvalBindingVersion===binding.lifecycle_version,'完整原R与实际行提交版');
   must(draft.state==='converted'&&draft.version==='4'&&draft.current_revision_id===rev.id&&rev.draft_id===draft.id&&rev.content_digest===await digest(rev.payload),'独立采纳/信任原稿正文');must(inst.status==='approved'&&inst.row_version==='3'&&inst.requester_id===p.actors.applicant,'实际前置实例结果');
   const steps=p.rows.approval_step.filter(s=>s.instance_id===inst.id).sort((a,b)=>a.step_no-b.step_no);must(steps.length===2&&steps.every(s=>s.decision==='approved'&&s.row_version==='2')&&steps[0].assignee_id!==steps[1].assignee_id,'真实必需步骤完整');const persons=steps.map(s=>personOf(find(p,'user_account',s.assignee_id)));must(new Set(persons).size===2&&!steps.some(s=>s.assignee_id===inst.requester_id)&&!persons.includes(personOf(find(p,'user_account',inst.requester_id))),'自然人独立');const requiredReviewers=attestedPolicy.parameter_payload.reviewers;must(same(steps.map(s=>s.assignee_id),requiredReviewers),'完整固定受派审核职责');
   for(const [i,step]of steps.entries()){const event=sourceEvents.find(e=>e.stage==='review'+(i+1));must(step.step_no===i+1&&step.subject_row_version===submitEvent.after.draftVersion,'步骤冻结原稿观察版本，非今天稿版');must(event&&event.actor===step.assignee_id&&event.originalRequest.actor===step.assignee_id&&event.originalRequest.workflow===flow.label&&event.originalRequest.role===flow.role&&event.originalRequest.contentDigest===rev.content_digest&&time(step.decided_at)===time(event.at)&&event.before.instanceVersion===String(i+1)&&event.after.instanceVersion===String(i+2),'原审核事件/实际步骤/原内容同根');must(event.after.bindingId===null||i===steps.length-1,'部分批准不得有binding');}

   must(binding.state==='consumed'&&binding.lifecycle_version==='2'&&binding.approval_id===inst.id&&binding.draft_revision_id===rev.id&&binding.content_digest===rev.content_digest&&binding.validation_report_id===report.id&&binding.dependency_snapshot_id===dep.id,'真实限定批准一次消费');
   must(report.outcome==='passed'&&report.content_digest===rev.content_digest&&report.input_digest===await digest({role:flow.role,body:rev.payload.payload})&&report.scope_digest===flow.scopeDigest,'前置原报告/原输入摘要');const executedAt=time(receipt.completed_at);must(time(binding.starts_at)<=executedAt&&executedAt<time(binding.expires_at)&&time(report.completed_at)<=executedAt&&executedAt<time(report.expires_at)&&time(dep.created_at)<=executedAt&&executedAt<time(dep.expires_at),'原执行当时binding/report/dependency有效窗；不按今天重审已办TTL');must(time(flow.originalResponse.receipt.completedAt)===executedAt,'完整原R与原receipt完成时点');
   must(time(report.started_at)<=time(report.completed_at)&&time(report.completed_at)<time(report.expires_at),'前置报告时间顺序');
   must(conv.formal_subject_id===flow.formalSubjectId&&conv.materialization_claim_id===claim.id&&claim.ordinary_conversion_id===conv.id&&claim.draft_id===draft.id&&receipt.outcome==='posted'&&draft.converted_receipt_id===receipt.id,'真实conversion/claim/receipt同稿');
   const policy=find(p,'business_rule_revision',report.policy_revision_id), executor=find(p,'user_account',receipt.actor_id);must(policy.id===p.rootPolicyAttestation.policyId&&await digest(policy.parameter_payload)===policy.content_digest&&policy.content_digest===p.rootPolicyAttestation.policyDigest,'当前实际独立前置政策');const executorEmployee=executor.employee_id?find(p,'employee',executor.employee_id):null,executionDay=calendarDateDays(rev.business_date);must(executor.status==='active'&&(!executorEmployee||(executorEmployee.status==='active'&&(!executorEmployee.hired_on||calendarDateDays(executorEmployee.hired_on)<=executionDay)&&(!executorEmployee.left_on||calendarDateDays(executorEmployee.left_on)>executionDay))),'原执行时账号/任职观察合法');if(policy.parameter_payload.independentExecutor){must(executor.id===policy.parameter_payload.executorUserId&&personOf(executor)!==personOf(find(p,'user_account',inst.requester_id))&&!persons.includes(personOf(executor)),'最终执行者自然人独立/受派职责');}must(receipt.payload_digest===await digest(flow.executionRequest),'原执行完整请求/receipt摘要');must(flow.executionRequest.payload.draft.id===draft.id&&flow.executionRequest.payload.draft.expectedVersion==='3'&&flow.executionRequest.payload.approvalBinding.id===binding.id&&flow.executionRequest.payload.approvalBinding.expectedVersion==='1','实际执行双CAS');
   const formal=find(p,'business_subject',flow.formalSubjectId),result=find(p,'business_subject',flow.resultSubjectId);must(result.object_id===flow.resultId,'实际结果subject父对象');
   if(flow.role==='profile_adoption'){const ad=find(p,'rule_definition_profile_adoption',flow.resultId);must(formal.id===result.id&&formal.subject_kind==='rule_definition_profile_adoption'&&ad.formal_subject_id===formal.id&&ad.formal_subject_kind===formal.subject_kind&&ad.conversion_id===conv.id&&ad.source_draft_id===draft.id&&ad.source_draft_revision_id===rev.id&&ad.approval_id===inst.id&&ad.receipt_id===receipt.id,'adoption真实限定链');must(rev.payload.payload.definition.id===ad.definition_id&&rev.payload.payload.profileRevisionId===ad.profile_revision_id&&rev.payload.payload.profileContentDigest===find(p,'rule_capability_profile_revision',ad.profile_revision_id).content_digest,'adoption原正文实际目标');const definition=find(p,'business_rule_definition',ad.definition_id);must(rev.payload.payload.definition.id===definition.id&&flow.definitionObservedVersion==='1'&&definition.row_version==='2'&&definition.current_profile_adoption_id===ad.id,'采纳原definition真实第三CAS与指针推进');}
   else{const ex=find(p,'rule_trust_governance_execution',formal.object_id);must(formal.subject_kind==='rule_trust_governance_execution'&&ex.formal_subject_id===formal.id&&ex.result_subject_id===result.id&&ex.id!==result.object_id&&ex.conversion_id===conv.id&&ex.approval_id===inst.id&&ex.receipt_id===receipt.id,'trust execution主体/结果主体分责');must(ex.operation===flow.role&&ex.result_subject_kind===result.subject_kind,'trust准确操作/输出kind');}
   let tail=null;const seq=p.events.filter(e=>e.workflow===flow.label);must(same(seq.map(e=>e.stage),['save','validate','submit','review1','review2','publish']),'原办理事件完整顺序');for(const e of seq){must(expectedFrames[e.stage]&&same(e.before,expectedFrames[e.stage].before)&&same(e.after,expectedFrames[e.stage].after),'原办理before/after必须整件同实际本次B/R与效力对象');const body=clone(e);delete body.eventDigest;must(e.previousDigest===tail&&await digest(body)===e.eventDigest,'事件原摘要/连续链');const eventReceipt=find(p,'command_receipt',e.originalReceiptId);must(e.actor===eventReceipt.actor_id,'事件actor与原receipt办理人');must(eventReceipt.payload_digest===await digest(e.originalRequest),'事件原request/bodyDigest与原receipt');must(time(e.at)===time(eventReceipt.completed_at),'事件原办理时点/原receipt');if(e.stage==='save')must(eventReceipt.command_code===sourceCommand.command_code&&same(e.originalRequest,rev.payload),'保存事件准确producer/原B');if(e.stage==='publish')must(e.actor===receipt.actor_id&&eventReceipt.id===receipt.id&&eventReceipt.command_code===targetCommand.command_code&&same(e.originalRequest,flow.executionRequest),'执行事件准确target/原B/原receipt');if(e.stage==='validate')must(eventReceipt.id===report.receipt_id&&eventReceipt.payload_digest===await digest({draftId:draft.id,revId:rev.id,cd:rev.content_digest,role:flow.role}),'校验事件实际报告receipt/原输入');tail=e.eventDigest;}must(tail===flow.eventTailDigest,'事件末摘要');checks++;
  }
  // 仅author前置可用；后续材料checker/collector尚未发行，保持独立incomplete。
  return {status:'ok',authorSourcesComplete:true,lifecycleSourcesComplete:false,checks,issues:[],packageId:p.packageId,payloadDigest:candidate.payloadDigest};
 }catch(e){issues.push(String(e.message));return {status:'incomplete',authorSourcesComplete:false,lifecycleSourcesComplete:false,checks,issues};}
}
export async function readQualityPolicySources({family,purpose='author_v3',now,canRead=false}={}){
 if(canRead!==true)return {status:'denied',authorSourcesComplete:false,lifecycleSourcesComplete:false,issues:['当前无来源读取权限']};
 if(!['qualityObligation','qualityExemptionScope'].includes(family)||!['author_v3','source_audit'].includes(purpose))return {status:'denied',authorSourcesComplete:false,lifecycleSourcesComplete:false,issues:['准确族或来源用途不许可']};
 const checked=await verifySourcePackage(defaultEnvelope,{now});if(checked.status!=='ok')return {...checked,family,readAt:now};
 const p=defaultEnvelope.payload,f=p.families[family],definition=clone(find(p,'business_rule_definition',f.definitionId)),adoption=clone(find(p,'rule_definition_profile_adoption',f.adoptionId)),profile=clone(find(p,'rule_capability_profile_revision',f.profileId)),revision=clone(find(p,'document_revision',f.engineManifestRevisionId));
 const evidenceDetails=f.evidenceRevisionIds.map(id=>{const rev=find(p,'document_revision',id),doc=find(p,'document',rev.document_id),asset=p.assets[rev.object_key.replace('prototype-local/','')],body=parseStrictJson(asset.content);const authorityKinds=body.kind==='company_inspection_duty'?['company']:[];return {id,document:clone(doc),revision:clone(rev),originalContent:{assetPath:asset.path,encoding:'utf8',bytesUtf8:asset.content,sha256:asset.sha256,byteSize:asset.byteSize},body:clone(body),authorityKind:authorityKinds[0]??null,authorityKinds,roleInterpretation:{codec:'qpol.evidence-role.local.1',sourcePointer:'/kind',sourceValue:body.kind,purpose,meaning:body.kind==='company_inspection_duty'?'仅公司义务证据；不得冒客户或法规来源':'免检政策编制证据；不授义务authority身份'},sourceBusinessPurposes:null};});
 const account=find(p,'user_account',p.actors.applicant),employee=account.employee_id?find(p,'employee',account.employee_id):null,department=employee?find(p,'department',employee.department_id):null,tenant=find(p,'tenant',p.tenantId);
 const authorActorObservation={accountId:account.id,employeeId:employee?.id??null,naturalPersonId:employee?'employee:'+employee.id:null,identitySubject:account.identity_subject,account:clone(account),employee:clone(employee),department:clone(department),tenant:clone(tenant),observedAt:now,sourcePurpose:purpose,sourcePackageId:p.packageId,sourcePackageDigest:checked.payloadDigest,meaning:'固定业务办理人来源元数据；不是写许可凭据，写权由源owner私有当前权限另核'};
 const pins={};for(const phase of ['createDraft','reviseDraft'])pins[phase]=Object.fromEntries(['request','response','event'].map(role=>[role,clone(f.schemaPins[phase+':'+role])]));
 return {status:'ok',sourceOwner:'qualityPolicyMaterials.sources',family,purpose,readAt:now,authorSourcesComplete:true,lifecycleSourcesComplete:false,lifecycleIssues:clone(f.lifecycleMissing),definition:{...definition,version:definition.row_version},adoption,profile,engine:{id:revision.id,revision,body:JSON.parse(p.assets[revision.object_key.replace('prototype-local/','')].content)},scope:clone(p.scope),scopeAuthorization:clone(JSON.parse(p.assets[find(p,'document_revision',p.scopeAuthorityDocumentRevisionId).object_key.replace('prototype-local/','')].content).scopeAuthorization),evidence:f.evidenceRevisionIds.map(id=>clone(find(p,'document_revision',id))),evidenceDetails,authorActorObservation,schemaPins:pins,commandRevisions:clone(f.authorCommandRevisions),createRequest:clone(f.createRequest),rows:clone(p.rows),sourceManifest:{...clone(p.sourceManifest),packageId:p.packageId,payloadDigest:checked.payloadDigest},options:{entities:clone(p.rows.legal_entity),sites:clone(p.rows.site),items:[],specs:[],partners:[],operations:clone(p.rows.operation_type),uoms:clone(p.rows.uom),evidence:f.evidenceRevisionIds.map(id=>clone(find(p,'document_revision',id)))},boundary:'独立合成前置原件，不是公共命令运行/企业许可；可编制不等材料passed或native出生'};
}
