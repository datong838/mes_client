// @ts-nocheck — 视觉稿移植
import {digest,canonical} from './profileHash';
import {isCalendarDate,isOffsetDateTime} from '../../../components/visualShared/calendarTime';
export {digest,canonical};
export const uuid=n=>`ee020000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const deepFreeze=o=>{if(!o||typeof o!=='object')return o;Object.values(o).forEach(v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v))deepFreeze(v)});return Object.freeze(o)};
export const TYPE='engineering.routeParameterProfile';
export const commands={create:TYPE+'.createDraft',revise:TYPE+'.reviseDraft',publish:TYPE+'.publishDraft'};
export const identities={create:{unit:'UNIT515-7b56c35e3b7585b41e2258ce',av:'AV458-cbf7726392fb5b326ea2'},revise:{unit:'UNIT515-806b6e1f6507aff4c58163f5',av:'AV458-76e7640a08dbb5d1036b'},publish:{unit:'UNIT515-23f2fd823dc0097f3cba9f3b',av:'AV458-1307b11d3ca108d34d35'}};
export const actors={author:{id:uuid(10),name:'工程编制 · 陈博'},publisher:{id:uuid(11),name:'工程发布 · 李欣'},reader:{id:uuid(12),name:'受权查询 · 王芸'},processReviewer:{id:uuid(40),name:'工艺审核 · 何斌'},engineeringReviewer:{id:uuid(41),name:'工程独立复核 · 方琳'}};
export const definitions=deepFreeze([
 {id:uuid(101),revision:uuid(201),name:'出口温度',type:'数值',unit:'摄氏度',scope:'route_step',defaultRequired:true,head:'6'},
 {id:uuid(102),revision:uuid(202),name:'挤压速度',type:'数值',unit:'毫米/秒',scope:'route_step',defaultRequired:true,head:'3'},
 {id:uuid(103),revision:uuid(203),name:'表面状态',type:'枚举',unit:'不适用',scope:'route_step',defaultRequired:false,head:'2',options:['正常','需复核']},
 {id:uuid(104),revision:uuid(204),name:'成品包装说明',type:'文字',unit:'不适用',scope:'product_spec',defaultRequired:false,head:'1'},
]);
export const policies={inherit:{id:uuid(301),name:'继承定义默认必填',mode:'inherit_definition',lowering:'forbid'},explicit:{id:uuid(302),name:'按清单逐项确定，禁止降低默认必填',mode:'explicit_member',lowering:'forbid'},limited:{id:uuid(303),name:'按清单逐项确定，降低须限定独立批准',mode:'explicit_member',lowering:'limited_approval'}};
export const tasks=[
 ['create','create','编制一份新清单','明确固定定义修订，保留可选成员false。','inherit'],
 ['revise','revise','修订现有可编辑草稿','保存新正文和全部新源行，原修订保留。','inherit'],
 ['publish','publish','发布已完整审查清单','独立已审稿；只消费准确绑定，不重新上传成员。','inherit'],
 ['first','publish','发布经审查的初版','同码完整正式集合为空，基版明确为空。','inherit'],
 ['limited','publish','发布已获限定降低批准的清单','默认必填降低项、范围与全部独立审核原件一致。','limited'],
 ['empty','create','保存结构空草稿','本案例受信检查器允许空；空清单不豁免实际订单约束。','explicit'],
 ['emptyDenied','publish','空清单受政策阻断','受信检查器不允许空；无有效通过报告或批准。','explicit'],
 ['inheritMismatch','create','继承政策下保留降低原值','默认必填传false时明确指出不相容，不偷偷改true。','inherit'],
 ['forbidden','create','禁止降低的显式清单','必填降低受禁止政策阻断。','explicit'],
 ['duplicate','create','同定义或显示顺序重复','重复定义、稳定行键或显示顺序不能合并带过。','inherit'],
 ['wrongScope','create','定义作用范围不相容','产品规格定义不能作为工序步骤成员。','inherit'],
 ['staleDraft','revise','草稿已被别人修订','保本次输入，原读取版本不能覆盖新稿。','inherit'],
 ['submitted','revise','送审稿不可继续编辑','送审与编制状态分别核，不改冻结正文。','inherit'],
 ['partial','publish','尚有独立审核未完成','部分通过仍是送审中，不能生成发布绑定。','limited'],
 ['baseChanged','publish','出现新的同码正式基版','不悄悄改成下一序号；重校验和独立审核。','inherit'],
 ['definitionChanged','publish','定义当前头已变化','固定定义修订不变，但原依赖已失效。','inherit'],
 ['missing','publish','原出生来源未齐','缺原基版出生来源，不假空全集或假批准。','inherit'],
 ['revoked','publish','当前发布权限已撤销','历史审核不代今天执行权限。','inherit'],
 ['expired','publish','本次发布批准窗口已过','保原审核事实，不能拿过去窗口做今天新发布。','inherit'],
 ['wrongBinding','publish','批准绑定另一份稿件','稿件、正文、依赖和目标任一不符都不能借用。','inherit'],
 ['unknown','publish','原发布尝试结果未知','保原请求号和意图核原回执，不生成新序号或正式对象。','inherit'],
].map(([id,action,title,note,policy],i)=>({id,action,title,note,policy,seed:1000+i*100}));
const clone=x=>JSON.parse(JSON.stringify(x));
const byteOrder=(a,b)=>{const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);for(let i=0;i<Math.min(x.length,y.length);i++)if(x[i]!==y[i])return x[i]-y[i];return x.length-y.length;};
const member=(d,sortNo,required=d.defaultRequired)=>({clientLineKey:`参数-${sortNo}`,definitionId:d.id,definitionRevisionId:d.revision,required,sortNo});
export function linePayload(m){return{definitionId:m.definitionId,definitionRevisionId:m.definitionRevisionId,required:m.required,sortNo:m.sortNo};}
const guardNames=['authorization','source_completeness','draft_identity','body_line_equivalence','definition_members','pinned_mirrors','required_policy','required_flags','base_sequence','base_birth','canonical_plan','budgets'];
function fixture(t){
 const b=t.seed,base=t.id==='first'||t.action==='create'?null:uuid(b+1),members=[member(definitions[0],1),member(definitions[2],2,false)];
 if(['limited','partial'].includes(t.id))members[0].required=false;
 if(['empty','emptyDenied'].includes(t.id))members.length=0;
 if(['inheritMismatch','forbidden'].includes(t.id))members[0].required=false;
 if(t.id==='duplicate')members.push({...members[0],clientLineKey:'重复定义',sortNo:3});
 if(t.id==='wrongScope')members.push(member(definitions[3],3));
 const body={schemaVersion:'route.parameter-profile.draft.1',operationTypeId:uuid(20),profileCode:t.action==='create'?'主体（未接入）挤压试用清单':'主体（未接入）挤压标准清单',baseProfileRevisionId:base,requiredPolicyRevisionId:policies[t.policy].id,members};
 const sources={complete:true,baseBirthComplete:true,operationType:{id:uuid(20),name:'挤压',version:'5'},definitionHeads:definitions.map(d=>({id:d.id,version:d.head})),policy:{id:policies[t.policy].id,controlVersion:'4',available:true},formalSeries:base?[{id:uuid(b+2),revisionNo:1},{id:base,revisionNo:2}]:[],allowEmpty:t.id==='empty',manifestRevision:'1.1',schemaRevision:uuid(30),algorithmRevision:uuid(31)};
 const sourceLines=members.map((m,i)=>({id:uuid(b+10+i),draftRevisionId:uuid(b+4),clientLineKey:m.clientLineKey,lineKind:'profile_member',parentLineId:null,payload:linePayload(m)}));
 const draft={id:uuid(b+3),version:t.action==='revise'?'3':'7',revisionId:uuid(b+4),contentDigest:digest(body),body:clone(body),state:t.action==='revise'?'draft':'approved',sourceLines};
 const lowering=members.filter(m=>definitions.find(d=>d.id===m.definitionId)?.defaultRequired&&!m.required).map(m=>m.definitionRevisionId).sort();
 const scope={tenantId:uuid(1),siteIds:[uuid(2)],operationTypeId:body.operationTypeId,profileCode:body.profileCode,baseProfileRevisionId:base,requiredPolicyRevisionId:body.requiredPolicyRevisionId,loweredDefinitionRevisionIds:lowering};
 const dependency={id:uuid(b+20),version:'3',expiresAt:'2026-10-26T18:00:00+08:00',comparison:clone(sources),comparisonDigest:digest(sources)};
 const plan={operationTypeId:body.operationTypeId,profileCode:body.profileCode,baseProfileRevisionId:base,nextRevisionNo:base?3:1,requiredPolicyRevisionId:body.requiredPolicyRevisionId,memberPlan:sourceLines.map(l=>({draftLineId:l.id,clientLineKey:l.clientLineKey,...l.payload})),approvalRequirement:{kind:lowering.length?'limited_default_lowering':'normal',loweredDefinitionRevisionIds:lowering,businessScopeDigest:digest(scope)}};
 const report={id:uuid(b+21),draftRevisionId:draft.revisionId,draftDigest:draft.contentDigest,expiresAt:'2026-10-26T18:00:00+08:00',outcome:'passed',dependencyId:dependency.id,plan,planDigest:digest(plan),guards:guardNames.map(name=>({name,outcome:'passed'})),issues:[]};
 const steps=[{id:uuid(b+22),reviewer:'工艺审核 · 何斌',actorId:uuid(40),decision:'approved',required:true,stepVersion:'2',reviewedAt:'2026-10-26T08:00:00+08:00',evidence:uuid(b+25)},{id:uuid(b+23),reviewer:lowering.length?'质量独立审核 · 周敏':'工程独立复核 · 方琳',actorId:uuid(41),decision:'approved',required:true,stepVersion:'2',reviewedAt:'2026-10-26T08:10:00+08:00',evidence:uuid(b+26)}];
 const approval=t.action==='publish'&&t.id!=='emptyDenied'?{id:uuid(b+24),version:'4',state:'active',approvalInstanceId:uuid(b+27),targetCommand:commands.publish,targetCommandRevisionId:uuid(50),draftId:draft.id,draftVersion:draft.version,draftRevisionId:draft.revisionId,draftDigest:draft.contentDigest,sourceLineDigest:digest(sourceLines),scope,dependencyId:dependency.id,dependencyVersion:dependency.version,dependencyDigest:dependency.comparisonDigest,validationReportId:report.id,planDigest:report.planDigest,executionIntent:{businessDate:'2026-10-26',reason:'按固定原件编制或发布本工序参数清单。'},workflowPolicyRevisionId:uuid(51),steps,startsAt:'2026-10-26T08:15:00+08:00',expiresAt:'2026-10-26T18:00:00+08:00'}:null;
 const c={task:t.id,phase:t.action,form:{body:clone(body),businessDate:'2026-10-26',reason:'按固定原件编制或发布本工序参数清单。',expectedVersion:draft.version},draft:t.action==='create'?null:draft,sources:clone(sources),originalSources:clone(sources),dependency:t.action==='create'?null:dependency,report:t.action==='create'?null:report,approval,sourceRead:false,ack:false,error:'',notice:'',history:[],draftHistory:[],formal:null,bindingVersion:approval?.version||null,bindingState:approval?.state||null,role:t.action==='publish'?'publisher':'author',currentAuthority:{author:true,publisher:t.id!=='revoked',reader:true,processReviewer:true,engineeringReviewer:true},now:'2026-10-26T09:30:00+08:00',unknown:null,selectedDefinition:definitions[1].id};
 if(t.id==='staleDraft'){c.draft.version='4';c.draft.revisionId=uuid(b+6);c.draft.body.members[1].required=true;c.draft.contentDigest=digest(c.draft.body);c.draft.sourceLines=c.draft.body.members.map((m,i)=>({id:uuid(b+30+i),draftRevisionId:c.draft.revisionId,clientLineKey:m.clientLineKey,lineKind:'profile_member',parentLineId:null,payload:linePayload(m)}));}
 if(t.id==='submitted')c.draft.state='submitted';
 if(t.id==='partial'){c.draft.state='submitted';c.approval=null;c.bindingState=null;c.bindingVersion=null;c.partialSteps=clone(steps);c.partialSteps[1].decision='pending';}
 if(t.id==='baseChanged')c.sources.formalSeries.push({id:uuid(b+5),revisionNo:3});
 if(t.id==='definitionChanged')c.sources.definitionHeads[0].version='7';
 if(t.id==='missing'){c.sources.complete=false;c.sources.baseBirthComplete=false;}
 if(t.id==='expired')c.now='2026-10-27T09:30:00+08:00';
 if(t.id==='wrongBinding')c.approval={...approval,draftRevisionId:uuid(999)};
 if(t.id==='emptyDenied'){c.draft.state='draft';c.report={...report,outcome:'failed',plan:null,planDigest:null,issues:[{code:'EMPTY_PROFILE_NOT_ALLOWED',message:'受信检查器不允许空清单。'}]};}
 if(t.id==='unknown')c.unknown={key:'主体（未接入）-参数清单-原发布尝试-1026',draftId:draft.id,draftRevisionId:draft.revisionId,draftDigest:draft.contentDigest,note:'尚未读到原完成回执；不判断成功或失败。'};
 return c;
}
const FIXTURES=deepFreeze(Object.fromEntries(tasks.map(t=>[t.id,fixture(t)])));
export const fixedApprovals=deepFreeze(Object.fromEntries(tasks.filter(t=>FIXTURES[t.id].approval).map(t=>[t.id,clone(FIXTURES[t.id].approval)])));
let scopeSequence=0,executionSequence=0;const currentDraftHeads=new Map(),unresolvedHeads=new Set();const caseScopes=new Map(),executionOriginals=new Map(),resolvedOriginals=new Set(),trustedDraftHeads=new Map(),pendingByCase=new Map(),createdCases=new Set(),publishedRoots=new Set();
const liveReviews=new Map();
const publicationReaders=new WeakMap(),receivedPublications=new Map(),publicationReadAuthority=new Map();
export function initialProfileState(){const scope='PPR-SESSION-'+(++scopeSequence);return{selected:'create',cases:Object.fromEntries(tasks.map(t=>{const c=clone(FIXTURES[t.id]);c.caseInstance=scope+':'+t.id;caseScopes.set(c.caseInstance,t.id);publicationReadAuthority.set(c.caseInstance,true);currentDraftHeads.set(c.caseInstance,deepFreeze(clone(c.draft)));return[t.id,c];})),routeOpen:true,panel:null};}
export const canRead=c=>!!actors[c.role]&&c.currentAuthority?.reader===true;
export const characterCount=text=>Array.from(text).length;
const scopeKey=c=>c.caseInstance+'|'+c.draft?.id;
const knownDraft=c=>!unresolvedHeads.has(c.caseInstance)&&canonical(c.draft)===canonical(currentDraftHeads.get(c.caseInstance));
function originIssues(c){const base=FIXTURES[c.task];if(!base||caseScopes.get(c.caseInstance)!==c.task)return'本会话缺本轮独立原来源锚；保历史待核，不从当前可变状态补造可信来源，请用新会话复核。';if(canonical(c.sources)!==canonical(base.sources))return'实际当前来源与指定独立原件不符；不能同改来源和表单自证另一工序或政策。';if(!knownDraft(c))return'实际原稿身份/同根/修订/正文/源行不等独立原件或已保存当前头。';if(c.draft&&digest(c.draft.body)!==c.draft.contentDigest)return'实际原稿正文摘要不符，不以表单旧摘要替代原正文。';return'';}
const headKeys=['phase','form','draft','sources','originalSources','dependency','report','approval','bindingVersion','bindingState','history','draftHistory','formal','reviewHistory'];
const businessHead=c=>Object.fromEntries(headKeys.map(k=>[k,c[k]===undefined?null:clone(c[k]) ]));
const applyHead=(c,h)=>{for(const k of headKeys)c[k]=clone(h[k]);};
function retainOriginal(packet,advanceCurrent=true){if(advanceCurrent)currentDraftHeads.set(packet.caseInstance,deepFreeze(clone(packet.after.draft)));else unresolvedHeads.add(packet.caseInstance);const d=packet.after.draft;if(d)trustedDraftHeads.set(packet.caseInstance+'|'+d.id+'|'+d.revisionId+'|'+d.version,deepFreeze(clone(d)));if(packet.phase==='create')createdCases.add(packet.caseInstance);if(packet.phase==='publish'){publishedRoots.add(packet.caseInstance+'|'+packet.entry.original.draft.id);receivedPublications.set(packet.caseInstance,packet);}}

export const current=s=>s.cases[s.selected];
export const taskOf=s=>tasks.find(t=>t.id===s.selected);
export const policyOf=c=>Object.values(policies).find(p=>p.id===c.form.body.requiredPolicyRevisionId);
export function bodyIssues(c){
 const b=c.form.body,problems=[];
 if(!b.profileCode.trim()||characterCount(b.profileCode)>64)problems.push('清单码必须为1至64个字符。');
 if(b.operationTypeId!==c.sources.operationType.id)problems.push('工序类型缺本次完整来源，不能借另一工序清单。');
 if(!policyOf(c)||!c.sources.policy.available||b.requiredPolicyRevisionId!==c.sources.policy.id)problems.push('必填政策修订未准用，请核政策原件。');
 if(b.members.length>1000)problems.push('单次成员超过1000项，不截断保存。');
 const keys=new Set(),defs=new Set(),sorts=new Set();
 for(const m of b.members){
  if(!m.clientLineKey.trim()||characterCount(m.clientLineKey)>128)problems.push('成员稳定行键必须为1至128个字符。');
  if(keys.has(m.clientLineKey)||defs.has(m.definitionId)||sorts.has(String(m.sortNo)))problems.push('成员定义、稳定行键及显示顺序必须各自唯一。');
  keys.add(m.clientLineKey);defs.add(m.definitionId);sorts.add(String(m.sortNo));
  if(!/^[1-9]\d{0,9}$/.test(String(m.sortNo))||BigInt(String(m.sortNo))>2147483647n)problems.push('显示顺序须为1至2147483647的整数，不能舍入。');
  const d=definitions.find(x=>x.id===m.definitionId);
  if(!d||d.revision!==m.definitionRevisionId)problems.push('参数定义与固定修订不匹配。');
  else if(d.scope!=='route_step')problems.push('该参数不是工序步骤作用范围，请选工序步骤定义。');
  if(typeof m.required!=='boolean')problems.push('必填必须明确为是或否，不能用空值代可选。');
 }
 return [...new Set(problems)];
}
export function policyIssues(c){
 const p=policyOf(c),b=c.form.body,issues=[];if(!p)return ['必填政策不可用。'];
 if(!b.members.length&&!c.sources.allowEmpty)issues.push('当前受信检查器不允许空清单；没有可发布通过报告。');
 const lowered=b.members.filter(m=>definitions.find(d=>d.id===m.definitionId)?.defaultRequired&&!m.required);
 if(lowered.length&&p.mode==='inherit_definition')issues.push('继承政策下默认必填不能传可选：请修改草稿原值，不在发布时暗改为必填。');
 if(lowered.length&&p.mode==='explicit_member'&&p.lowering==='forbid')issues.push('本显式政策禁止降低默认必填。');
 return issues;
}
export function preview(c){return{body:c.form.body,scope:{operationType:c.sources.operationType,policy:policyOf(c),base:c.form.body.baseProfileRevisionId},policyIssues:policyIssues(c),formalEffect:c.phase==='publish'?'产生固定清单及全部成员/来源映射；不升级既有路线':'仅追加草稿正文与源行；不产生正式清单或批准'};}
export function validate(c){
 if(!canRead(c))return '当前没有本任务原件/结果的读取许可；不以写职责代读取授权。';
 if(c.unknown||pendingByCase.has(c.caseInstance))return '原尝试结果未知，请保留原请求号查原回执；不能再提交新发布。';
 const originalProblem=originIssues(c);if(originalProblem)return originalProblem;
 if(c.phase==='create'&&createdCases.has(c.caseInstance))return'本独立创建已完成；保当前头并查看原办理记录，不再新建。';
 if(c.phase==='publish'&&publishedRoots.has(scopeKey(c)))return'原草稿已完成永久转换；查看原回执，不能清历史或换键重生。';
 if(c.phase==='publish'&&c.formal)return '这份草稿已转换为正式清单；请查看原结果，不再次发布。';
 if(!c.currentAuthority[c.role]||c.role!==(c.phase==='publish'?'publisher':'author'))return '当前身份没有本次编制或发布权限；历史审核不能替代当前授权。';
 if(!isOffsetDateTime(c.now))return '当前执行时点须有明确有效时区，不猜本地时间。';
 if(!isCalendarDate(c.form.businessDate))return '业务日期不是有效日历日期，请按真实业务日填写。';
 if(!c.form.reason.trim()||characterCount(c.form.reason)>2000)return '请填写1至2000字符的本次原因。';
 const errors=bodyIssues(c);if(errors.length)return errors.join(' ');
 if(!c.sources.complete)return '来源集合未齐，不能把缺失当空集或假定无新基版。';
 if(c.phase==='create'&&c.draft)return '本任务已保存草稿，请修订原稿，不重复新建。';
 if(c.phase==='revise'){
  if(!c.draft)return '缺原可编辑草稿，请先建立草稿。';
  if(c.draft.state!=='draft')return '当前草稿已冻结或已转换；本包不代办解冻，请由原流程处理。';
  if(c.form.expectedVersion!==c.draft.version)return '原草稿已被修改，请核新正文与版本，不覆盖本次输入。';
 }
 if(c.phase!=='publish')return '';
 if(c.draft?.state!=='approved')return '本稿尚未完成全部独立审核；新建、修订或部分审核都不能产生发布批准。';
 const p=policyIssues(c);if(p.length)return p.join(' ');
 if(!c.sources.baseBirthComplete)return '缺原基版完整出生链，请补原转换、批准与全部成员来源。';
 const live=liveReviews.get(c.caseInstance),archived=live?.approved||FIXTURES[c.task];if(!c.report||canonical(c.report)!==canonical(archived.report))return'实际原报告正文/草稿父链或摘要与独立归档不符，不仅核报告ID。';if(!c.dependency||canonical(c.dependency)!==canonical(archived.dependency)||digest(c.dependency.comparison)!==c.dependency.comparisonDigest)return'实际依赖comparison及摘要/父链与独立原件不符。';
 const a=c.approval;if(!a||c.bindingState!=='active')return '缺本稿有效的独立发布绑定；阅读确认或重新准备不能产生批准。';
 if(digest(a)!==digest(archived.approval||fixedApprovals[c.task]))return '独立批准原件与本任务已归档原件不一致，不能由输入修改审核步骤或范围。';
 if(c.dependency.version!==a.dependencyVersion||Date.parse(c.now)>=Date.parse(c.dependency.expiresAt)||Date.parse(c.now)>=Date.parse(c.report.expiresAt))return '原报告或依赖版本/有效窗口已变化，请重新校验和独立审核。';
 if(c.form.businessDate!==a.executionIntent.businessDate||c.form.reason!==a.executionIntent.reason)return '本次业务日或发布原因与原批准意图不同，请重新核对和送审；查阅不能扩展原批准。';
 if(a.steps.some(st=>st.required&&st.decision!=='approved')||a.steps.some(st=>st.actorId===actors.author.id))return '独立审核步骤尚未全部真实完成，编制人不能代独立审核。';
 if(a.targetCommand!==commands.publish||a.targetCommandRevisionId!==uuid(50)||a.draftId!==c.draft.id||a.draftVersion!==c.draft.version||a.draftRevisionId!==c.draft.revisionId||a.draftDigest!==c.draft.contentDigest||a.draftDigest!==digest(c.form.body)||a.sourceLineDigest!==digest(c.draft.sourceLines)||a.validationReportId!==c.report.id||a.dependencyId!==c.dependency.id||a.dependencyDigest!==c.dependency.comparisonDigest||a.planDigest!==c.report.planDigest)return '现稿、源行、报告、依赖或目标与原批准绑定不一致，不能借用另一份批准。';
 if(c.bindingVersion!==a.version)return '批准绑定版本已变化，请核原处置和当前可消费范围。';
 if(Date.parse(c.now)<Date.parse(a.startsAt)||Date.parse(c.now)>=Date.parse(a.expiresAt))return '本次执行已超原批准窗口；保历史审核事实，重新办理今天的发布依据。';
 if(c.report.outcome!=='passed'||c.report.guards.length!==12||new Set(c.report.guards.map(g=>g.name)).size!==12||c.report.guards.some(g=>g.outcome!=='passed'||!guardNames.includes(g.name))||c.report.issues.length||c.report.planDigest!==digest(c.report.plan))return '没有本稿有效的完整通过报告，不能以校验完成代校验通过。';
 if(digest(c.sources)!==c.dependency.comparisonDigest)return '当前外部来源或同码修订已变化；固定定义版不改，但需重新校验和独立审核。';
 const sorted=c.sources.formalSeries.slice().sort((x,y)=>x.revisionNo-y.revisionNo),base=sorted.at(-1);
 if((base?.id||null)!==c.form.body.baseProfileRevisionId||c.report.plan.nextRevisionNo!==(base?base.revisionNo+1:1))return '当前基版不是同工序同码最高正式版，请重新准备，不能自动改序号。';
 if(c.report.plan.nextRevisionNo>2147483647)return '正式修订序号已超整数范围，不能继续发布。';
 const lowered=c.form.body.members.filter(m=>definitions.find(d=>d.id===m.definitionId)?.defaultRequired&&!m.required).map(m=>m.definitionRevisionId).sort();
 if(c.report.plan.approvalRequirement.businessScopeDigest!==digest(a.scope)||canonical(a.scope.loweredDefinitionRevisionIds)!==canonical(lowered)||a.scope.operationTypeId!==c.form.body.operationTypeId||a.scope.profileCode!==c.form.body.profileCode||a.scope.baseProfileRevisionId!==c.form.body.baseProfileRevisionId||a.scope.requiredPolicyRevisionId!==c.form.body.requiredPolicyRevisionId)return '降低默认必填的原范围或本清单业务范围不一致，请独立重审。';
 const expected=c.draft.sourceLines.map(l=>({clientLineKey:l.clientLineKey,...l.payload})).sort((a,b)=>byteOrder(a.clientLineKey,b.clientLineKey));
 const actual=c.form.body.members.slice().sort((a,b)=>byteOrder(a.clientLineKey,b.clientLineKey));if(canonical(expected)!==canonical(actual))return '正文与全部原成员源行不一一对应。';
 return '';
}
export function request(c){
 const d=c.draft,a=c.approval;
 const payload=c.phase==='publish'?{draft:{id:d.id,expectedVersion:d.version},draftRevisionId:d.revisionId,contentDigest:d.contentDigest,approvalBinding:{id:a?.id||uuid(999),expectedVersion:c.bindingVersion||'1'},dependencySnapshot:{id:c.dependency.id,expectedVersion:c.dependency.version},validationReportId:c.report.id,draftType:TYPE}:{body:clone(c.form.body),...(c.phase==='revise'?{draft:{id:d.id,expectedVersion:c.form.expectedVersion}}:{})};
 const command=commands[c.phase],nativeRequest={schemaVersion:'u22-chain436-native.design.1.native464',idempotencyKey:`主体（未接入）-参数清单-${c.task}-${c.history.length+1}`,businessDate:c.form.businessDate,reason:c.form.reason,payload,...(c.phase==='publish'?{approvalRef:a.approvalInstanceId}:{})};
 const business={schemaVersion:'chain436-business.1',tenantId:uuid(1),actorId:actors[c.role].id,entryCode:command,wireVersion:'u22-sales-engineering-plan.design.1',business:{businessDate:c.form.businessDate,reason:c.form.reason,payload},captureDependentProofsAllowed:false};
 return {nativeRequest,logical:{schemaVersion:'mes.logical-business.design.509.1',actionVariantKey:identities[c.phase].av,commandCode:command,business}};
}
export function frame(c){return digest({task:c.task,caseInstance:c.caseInstance,actualSubmission:request(c),role:c.role,head:businessHead(c),authority:c.currentAuthority,nowInstant:Date.parse(c.now)});}
function save(c){const n=c.history.length+1,t=tasks.find(t=>t.id===c.task),b=t.seed*1000000+n*10000,body=clone(c.form.body),old=c.draft;const version=old?String(BigInt(old.version)+1n):'1',revisionId=uuid(b+1),id=old?.id||uuid(b);
 const sourceLines=body.members.map((m,i)=>({id:uuid(b+100+i),draftRevisionId:revisionId,clientLineKey:m.clientLineKey,lineKind:'profile_member',parentLineId:null,payload:linePayload(m)}));
 const result={draftId:id,draftVersion:version,draftRevisionId:revisionId,contentDigest:digest(body),draftType:TYPE,state:'draft',memberCount:body.members.length,memberSources:sourceLines.map(l=>({clientLineKey:l.clientLineKey,draftLineId:l.id}))};
 const draft={id,version,revisionId,contentDigest:result.contentDigest,body,state:'draft',sourceLines};return{draft,result,old:old?clone(old):null};}
function publish(c){const t=tasks.find(t=>t.id===c.task),base=t.seed*1000000+900000,id=uuid(base),body=c.form.body,memberMappings=c.draft.sourceLines.map((l,i)=>({clientLineKey:l.clientLineKey,draftLineId:l.id,memberId:uuid(base+1000+i),originId:uuid(base+3000+i)})).sort((a,b)=>byteOrder(a.clientLineKey,b.clientLineKey));
 const members=body.members.map(m=>{const map=memberMappings.find(x=>x.clientLineKey===m.clientLineKey);return{id:map.memberId,tenant_id:uuid(1),profile_revision_id:id,operation_type_id:body.operationTypeId,definition_id:m.definitionId,definition_revision_id:m.definitionRevisionId,scope_kind:'route_step',required:m.required,sort_no:Number(m.sortNo)}}).sort((a,b)=>a.sort_no-b.sort_no||a.definition_id.localeCompare(b.definition_id)||a.id.localeCompare(b.id));
 const content={schemaVersion:'route.parameter-profile.content.1',profile:{id,tenant_id:uuid(1),operation_type_id:body.operationTypeId,profile_code:body.profileCode,revision_no:c.report.plan.nextRevisionNo,source_schema_revision_id:uuid(32),required_policy_revision_id:body.requiredPolicyRevisionId},members};
 const result={profileRevisionId:id,formalSubjectId:uuid(base+1),conversionId:uuid(base+2),sourceDraftId:c.draft.id,sourceDraftRevisionId:c.draft.revisionId,sourceDraftVersion:String(BigInt(c.draft.version)+1n),approvalBindingId:c.approval.id,approvalBindingVersion:String(BigInt(c.bindingVersion)+1n),draftDigest:c.draft.contentDigest,profileContentDigest:digest(content),memberMappingDigest:digest(memberMappings),memberCount:members.length,memberMappings,revisionNo:c.report.plan.nextRevisionNo,lineageContractCode:'route.parameter-profile.lineage.1',state:'published'};
 const memberRows=members.map(m=>({...clone(m),created_at:c.now,created_by:actors[c.role].id}));
 return{result,content,memberRows,sourceDraft:clone(c.draft),approval:clone(c.approval),origins:memberMappings.map(m=>({id:m.originId,tenant_id:uuid(1),created_at:c.now,created_by:actors[c.role].id,profile_revision_id:id,member_id:m.memberId,conversion_id:result.conversionId,draft_revision_id:result.sourceDraftRevisionId,draft_line_id:m.draftLineId,formal_subject_id:result.formalSubjectId,receipt_id:uuid(base+3),source_line_kind:'profile_member'}))};
}
const exactSubmitEvaluations=new WeakMap();
export function profileReducer(s,a){
 if(!['submit','submitUnknown','submitReview','reviewStep'].includes(a.type))return reduceProfile(s,a);
 let byAction=exactSubmitEvaluations.get(s);if(!byAction){byAction=new WeakMap();exactSubmitEvaluations.set(s,byAction);}const beforeDigest=digest(s),actionDigest=digest(a),prior=byAction.get(a);if(prior&&prior.beforeDigest===beforeDigest&&prior.actionDigest===actionDigest)return clone(prior.result);
 const result=reduceProfile(s,a);byAction.set(a,{beforeDigest,actionDigest,result:deepFreeze(clone(result))});return result;
}
function reduceProfile(s,a){
 if(a.type==='mount')return{...s,panel:null,cases:Object.fromEntries(Object.entries(s.cases).map(([id,c])=>[id,{...c,sourceRead:false,ack:false,error:''}]))};
 if(a.type==='select'&&s.cases[a.id])return{...s,selected:a.id,panel:null,cases:{...s.cases,[a.id]:{...s.cases[a.id],sourceRead:false,ack:false,error:''}}};
 if(a.type==='route')return{...s,routeOpen:!s.routeOpen};
 const c=clone(current(s)),put=()=>({...s,cases:{...s.cases,[s.selected]:c}}),clear=()=>{c.sourceRead=false;c.ack=false;c.error='';};
 if(['submitReview','reviewStep'].includes(a.type))return transitionProfileReview(s,a);
 if(c.unknown&&!['role','observeRead','observeWrite','viewSource','history','read','queryOriginal','close'].includes(a.type)){c.error='原未知锁定原请求；先读同一次原包，不能改原因、正文、阶段或重发。';return put();}
 if(a.type==='observeRead'){if(a.value===false){c.currentAuthority.reader=false;publicationReadAuthority.set(c.caseInstance,false);}clear();return{...put(),panel:null};}
 if(a.type==='observeWrite'){if(a.value===false)c.currentAuthority[c.phase==='publish'?'publisher':'author']=false;clear();return{...put(),panel:null};}
 if(['viewSource','history','read'].includes(a.type)&&!canRead(c)){c.error='当前读取许可已撤回，原来源和历史均不可读。';return{...put(),panel:null};}
 if(a.type==='role'&&actors[a.role]){c.role=a.role;clear();return{...put(),panel:null};}
 if(a.type==='header'&&c.phase!=='publish'){if(['profileCode','operationTypeId','baseProfileRevisionId','requiredPolicyRevisionId'].includes(a.key))c.form.body[a.key]=a.value;clear();return{...put(),panel:null};}
 if(a.type==='form'){if(['businessDate','reason','expectedVersion'].includes(a.key))c.form[a.key]=String(a.value);clear();return{...put(),panel:null};}
 if(a.type==='member'&&c.phase!=='publish'){const m=c.form.body.members[a.index];if(m){if(a.key==='definitionId'){const d=definitions.find(x=>x.id===a.value);if(d){m.definitionId=d.id;m.definitionRevisionId=d.revision;}}else if(['clientLineKey','sortNo','required','definitionRevisionId'].includes(a.key))m[a.key]=a.key==='sortNo'&&/^[1-9]\d{0,9}$/.test(String(a.value))&&BigInt(String(a.value))<=2147483647n?Number(a.value):a.value;}clear();return{...put(),panel:null};}
 if(a.type==='add'&&c.phase!=='publish'){const d=definitions.find(x=>x.id===c.selectedDefinition),sort=Math.max(0,...c.form.body.members.map(m=>Number(m.sortNo)||0))+1;c.form.body.members.push(member(d,sort));clear();return{...put(),panel:null};}
 if(a.type==='chooseDefinition'){c.selectedDefinition=a.id;return put();}
 if(a.type==='remove'&&c.phase!=='publish'){c.form.body.members.splice(a.index,1);clear();return{...put(),panel:null};}
 if(a.type==='editSaved'&&c.draft?.state==='draft'){c.phase='revise';c.form.body=clone(c.draft.body);c.form.expectedVersion=c.draft.version;clear();return{...put(),panel:null};}
 if(a.type==='publishSaved'&&c.draft){c.phase='publish';c.form.body=clone(c.draft.body);clear();return{...put(),panel:null};}
 if(a.type==='viewSource')return{...s,panel:{kind:'source'}};
 if(a.type==='history')return{...s,panel:{kind:'history',index:a.index}};
 if(a.type==='read'){c.sourceRead=true;c.notice='已查阅本轮指定来源；查阅不产生批准或改变来源状态。';return{...put(),panel:null};}
 if(a.type==='open'){const error=validate(c);if(error){c.error=error;return put();}if(!c.sourceRead){c.error='请先查看当前源与原审核依据。';return put();}c.ack=false;return{...put(),panel:{kind:'confirm',frame:frame(c)}};}
 if(a.type==='ack'){c.ack=!!a.value;return put();}
 if(a.type==='close')return{...s,panel:null};
 if(a.type==='queryOriginal'){
  if(!canRead(c)){c.error='今天没有原结果读取许可，保原请求号待有权岗位核对。';return{...put(),panel:null};}
  if(!c.unknown){c.notice='只查本任务已保存原历史，不重新执行。';return put();}
  if(c.unknown.kind!=='sealed_local_attempt'){c.notice='旧原未知没有可信原结果包；保原定位待原服务，不假查到成功或重发。';return put();}
  const packet=executionOriginals.get(c.unknown.token);if(!packet||packet.caseInstance!==c.caseInstance||packet.task!==s.selected||c.task!==s.selected||canonical(c.unknown)!==canonical(packet.pending)||(pendingByCase.has(c.caseInstance)?pendingByCase.get(c.caseInstance)!==packet.token:!resolvedOriginals.has(packet.token))){c.error='原身份、键、actor、输入或独立结果封套不符；保未知，不能自签或重做。';return put();}
  const existing=c.history.find(h=>h.response?.receipt?.idempotencyKey===packet.pending.key);if(existing&&canonical(existing)!==canonical(packet.entry)){c.error='原请求号历史关联冲突，保未知待核。';return put();}
  const alreadyRead=resolvedOriginals.has(packet.token),unchanged=canonical(businessHead(c))===canonical(packet.before)&&!unresolvedHeads.has(c.caseInstance)&&canonical(currentDraftHeads.get(c.caseInstance))===canonical(alreadyRead?packet.after.draft:packet.before.draft);if(unchanged)applyHead(c,packet.after);else if(!existing)c.history.push(clone(packet.entry));if(!alreadyRead)retainOriginal(packet,unchanged);resolvedOriginals.add(packet.token);if(pendingByCase.get(c.caseInstance)===packet.token)pendingByCase.delete(c.caseInstance);c.unknown=null;c.sourceRead=false;c.ack=false;c.error='';c.notice=unchanged?'只读取冻结原结果一次；没有再执行或另生序号。':'今天头已变化，仅登记原办理历史，保今天版本/正文/状态与来源，不覆盖或重做。';return{...put(),panel:unchanged?{kind:'result'}:null};
 }

 if(a.type!=='submit'&&a.type!=='submitUnknown')return s;
 const error=validate(c);if(error){c.error=error;return{...put(),panel:null};}
 if(!c.sourceRead||!c.ack||s.panel?.kind!=='confirm'||s.panel.frame!==frame(c)){c.error='本轮查阅、确认或输入已变化，请重新核对本次内容。';return{...put(),panel:null};}
 const before=businessHead(c),done=executeOnce(clone(c)),entry=done.history.at(-1),token='PPR-EXEC-'+(++executionSequence)+'-'+digest({task:c.task,input:entry.input,response:entry.response});entry.executionToken=token;
 const pending={kind:'sealed_local_attempt',token,key:entry.response.receipt.idempotencyKey,task:c.task,phase:entry.phase,identity:clone(identities[entry.phase]),actorId:actors[c.role].id,draftId:c.draft?.id||null,draftRevisionId:c.draft?.revisionId||null,draftDigest:digest(c.form.body),originalRequest:clone(entry.input),packetDigest:digest({entry,before,after:businessHead(done)}),note:'原请求已由本模块有限处理器办理一次；投递结果暂未知，只能按独立封存包读取。'};
 const packet=deepFreeze({token,caseInstance:c.caseInstance,task:c.task,phase:entry.phase,entry:clone(entry),before,after:businessHead(done),pending:clone(pending)});executionOriginals.set(token,packet);
 if(a.type==='submitUnknown'||a.unknown===true){pendingByCase.set(c.caseInstance,token);c.unknown=clone(pending);c.sourceRead=false;c.ack=false;c.error='';c.notice='本次原结果投递未知；保原请求号原请求，不换键重做。';return{...put(),panel:null};}
 applyHead(c,packet.after);retainOriginal(packet);c.sourceRead=false;c.ack=false;c.error='';c.notice=done.notice;return{...put(),panel:{kind:'result'}};
}
function executeOnce(c){
 const input=request(c),phase=c.phase,t=tasks.find(t=>t.id===c.task),receiptId=uuid(phase==='publish'?t.seed*1000000+900003:t.seed*1000000+(c.history.length+1)*10000+2),original={draft:clone(c.draft),sources:clone(c.sources),approval:clone(c.approval)};let result,affected,extra;
 if(phase==='publish'){extra=publish(c);result=extra.result;c.formal=clone(extra);c.draft.version=result.sourceDraftVersion;c.draft.state='converted';c.bindingVersion=result.approvalBindingVersion;c.bindingState='consumed';affected=[{objectType:'domain_draft',objectId:c.draft.id,revisionRef:{kind:'cas',committedVersion:c.draft.version}},{objectType:'approval_command_binding',objectId:c.approval.id,revisionRef:{kind:'cas',committedVersion:c.bindingVersion}}];}
 else{extra=save(c);result=extra.result;if(extra.old)c.draftHistory.push(extra.old);c.draft=extra.draft;c.form.expectedVersion=c.draft.version;c.approval=null;c.bindingState=null;c.bindingVersion=null;c.report=null;c.dependency=null;affected=[{objectType:'domain_draft',objectId:c.draft.id,revisionRef:{kind:'cas',committedVersion:c.draft.version}}];}
 const response={status:'completed',receipt:{receiptId,commandCode:commands[phase],idempotencyKey:input.nativeRequest.idempotencyKey,resultKind:phase==='publish'?'suite_published':'draft',completedAt:c.now,replayed:false,affectedObjects:affected},result};
 c.history.push({phase,input,response,original,extra});c.sourceRead=false;c.ack=false;c.error='';c.notice=phase==='publish'?'本清单已正式出生；既有路线仍引用其原版，未自动升级。':'草稿已保存；新正文、原值与全部源行保留，尚无本稿发布批准。';return c;
}


// This capability reads only a publication actually executed and received by this
// local owner. Caller JSON, fixed approval examples and unresolved delivery are
// never publication material. It does not grant a production writer or ACL.
export function captureProfilePublicationReader(s){
 const c=s?.cases?.[s.selected];
 if(!c||caseScopes.get(c.caseInstance)!==c.task||!canRead(c)||publicationReadAuthority.get(c.caseInstance)!==true)return null;
 const reader=Object.freeze({});publicationReaders.set(reader,c.caseInstance);return reader;
}
export function readProfilePublication(reader){
 const scope=publicationReaders.get(reader);
 if(!scope||!caseScopes.has(scope))return {state:'source_unavailable'};
 if(publicationReadAuthority.get(scope)!==true)return {state:'read_revoked'};
 if(pendingByCase.has(scope)||unresolvedHeads.has(scope))return {state:'publication_unconfirmed'};
 const packet=receivedPublications.get(scope);
 if(!packet)return {state:'publication_not_received'};
 if(packet.phase!=='publish'||!publishedRoots.has(scope+'|'+packet.entry.original.draft.id))return {state:'source_unavailable'};
 const extra=packet.entry.extra;
 return {state:'fixed_received',scope,content:clone(extra.content),memberRows:clone(extra.memberRows),origins:clone(extra.origins),result:clone(extra.result),receipt:clone(packet.entry.response.receipt),sourceDraft:clone(extra.sourceDraft),approval:clone(extra.approval),contentDigest:extra.result.profileContentDigest,localOnly:true};
}

// Minted from this actual reader and received publication, never from an exported
// row or case JSON. Downstream source caches must retain this live read gate.
export function captureProfilePublicationFence(reader){
 const scope=publicationReaders.get(reader),packet=scope&&receivedPublications.get(scope);
 if(!scope||!packet||readProfilePublication(reader).state!=='fixed_received')return null;
 return ()=>publicationReaders.get(reader)===scope&&caseScopes.has(scope)&&publicationReadAuthority.get(scope)===true&&!pendingByCase.has(scope)&&!unresolvedHeads.has(scope)&&receivedPublications.get(scope)===packet&&publishedRoots.has(scope+'|'+packet.entry.original.draft.id);
}


// Local review of this actual saved draft under the fixed two-seat policy.
// These transitions do not claim a registered workflow command or server ACL.
function transitionProfileReview(s,a){
 const c=clone(current(s)),put=()=>({...s,panel:null,cases:{...s.cases,[s.selected]:c}}),fail=message=>{c.error=message;return put();};
 if(!canRead(c)||publicationReadAuthority.get(c.caseInstance)!==true)return fail('当前没有本稿审查读取权限。');
 if(c.unknown||pendingByCase.has(c.caseInstance))return fail('原办理结果未知，先查询本次结果再送审或决定。');
 const problem=originIssues(c);if(problem)return fail(problem);
 if(!isOffsetDateTime(c.now)||!isCalendarDate(c.form.businessDate))return fail('当前时点和业务日期必须有效。');
 if(a.type==='submitReview'){
  if(c.role!=='author'||!c.currentAuthority.author||!c.draft||c.draft.state!=='draft'||!createdCases.has(c.caseInstance)&&!trustedDraftHeads.has(c.caseInstance+'|'+c.draft.id+'|'+c.draft.revisionId+'|'+c.draft.version))return fail('请由编制人送审本会话实际保存的可编辑草稿。');
  if(!c.sourceRead||canonical(c.form.body)!==canonical(c.draft.body)||c.form.expectedVersion!==c.draft.version)return fail('请先保存当前修改并查阅来源，再送审该准确版本。');
  const issues=[...bodyIssues(c),...policyIssues(c)];if(issues.length)return fail(issues.join(' '));
  if(!c.sources.complete||!c.sources.baseBirthComplete||!c.form.reason.trim()||characterCount(c.form.reason)>2000)return fail('完整来源、基版出生证明和本次原因尚未齐。');
  const base=c.sources.formalSeries.slice().sort((x,y)=>x.revisionNo-y.revisionNo).at(-1);
  if((base?.id||null)!==c.form.body.baseProfileRevisionId)return fail('本稿不对应当前同码最高基版，不能送审。');
  const next=base?base.revisionNo+1:1;if(next>2147483647||BigInt(c.draft.version)>=9223372036854775805n)return fail('修订序号或草稿版本已达上限。');
  const expected=c.draft.sourceLines.map(l=>({clientLineKey:l.clientLineKey,...l.payload})).sort((x,y)=>byteOrder(x.clientLineKey,y.clientLineKey));
  if(canonical(expected)!==canonical([...c.form.body.members].sort((x,y)=>byteOrder(x.clientLineKey,y.clientLineKey))))return fail('本稿完整正文与全部成员源行不一致。');
  const lowered=c.form.body.members.filter(m=>definitions.find(d=>d.id===m.definitionId)?.defaultRequired&&!m.required).map(m=>m.definitionRevisionId).sort();
  // Limited lowering needs a separately issued route; this local two-seat route
  // cannot manufacture its scope approval from a boolean or copied example.
  if(lowered.length)return fail('本地本稿审查尚无限定降低批准路线，不能借已审案例或普通两岗审核代替。');
  const id=()=>crypto.randomUUID(),expiresAt=new Date(Date.parse(c.now)+900000).toISOString();
  const scope={tenantId:uuid(1),siteIds:[uuid(2)],operationTypeId:c.form.body.operationTypeId,profileCode:c.form.body.profileCode,baseProfileRevisionId:c.form.body.baseProfileRevisionId,requiredPolicyRevisionId:c.form.body.requiredPolicyRevisionId,loweredDefinitionRevisionIds:lowered};
  const dependency={id:id(),version:'1',expiresAt,comparison:clone(c.sources),comparisonDigest:digest(c.sources)};
  const plan={operationTypeId:c.form.body.operationTypeId,profileCode:c.form.body.profileCode,baseProfileRevisionId:c.form.body.baseProfileRevisionId,nextRevisionNo:next,requiredPolicyRevisionId:c.form.body.requiredPolicyRevisionId,memberPlan:c.draft.sourceLines.map(l=>({draftLineId:l.id,clientLineKey:l.clientLineKey,...l.payload})),approvalRequirement:{kind:'normal',loweredDefinitionRevisionIds:[],businessScopeDigest:digest(scope)}};
  const report={id:id(),draftRevisionId:c.draft.revisionId,draftDigest:c.draft.contentDigest,expiresAt,outcome:'passed',dependencyId:dependency.id,plan,planDigest:digest(plan),guards:guardNames.map(name=>({name,outcome:'passed'})),issues:[]};
  const steps=['processReviewer','engineeringReviewer'].map((role,i)=>({id:id(),reviewer:actors[role].name,actorId:actors[role].id,decision:'pending',required:true,stepVersion:'1',reviewedAt:null,evidence:null,role,comment:null}));
  c.draft.state='submitted';c.draft.version=String(BigInt(c.draft.version)+1n);c.form.expectedVersion=c.draft.version;c.phase='publish';c.dependency=dependency;c.report=report;c.partialSteps=clone(steps);c.approval=null;c.bindingState=null;c.bindingVersion=null;c.sourceRead=false;c.ack=false;c.error='';c.notice='本稿已送审并冻结，等待工艺审核与工程独立复核分别办理。';
  c.reviewHistory=[...(c.reviewHistory||[]),{action:'submit',draftId:c.draft.id,draftRevisionId:c.draft.revisionId,version:c.draft.version,at:c.now,actorId:actors.author.id}];
  currentDraftHeads.set(c.caseInstance,deepFreeze(clone(c.draft)));liveReviews.set(c.caseInstance,deepFreeze({draft:clone(c.draft),dependency:clone(dependency),report:clone(report),scope,steps,executionIntent:{businessDate:c.form.businessDate,reason:c.form.reason},approved:null}));return put();
 }
 const record=liveReviews.get(c.caseInstance);
 if(!record||record.approved||c.draft.state!=='submitted'||canonical(c.draft)!==canonical(record.draft)||canonical(c.report)!==canonical(record.report)||canonical(c.dependency)!==canonical(record.dependency))return fail('缺本稿当前独立审查原件，或稿件、报告、依赖已变化。');
 const index=record.steps.findIndex(step=>step.role===c.role&&step.actorId===actors[c.role]?.id);
 if(!c.currentAuthority[c.role]||index<0||record.steps[index].decision!=='pending'||actors[c.role].id===actors.author.id)return fail('只能由本步骤指定的独立审核人办理一次，编制或发布岗位不能代审。');
 if(!c.sourceRead||!['approve','return'].includes(a.decision)||typeof a.comment!=='string'||!a.comment.trim()||characterCount(a.comment)>2000)return fail('请先查阅本稿来源，填写明确审核意见，再作通过或退回决定。');
 if(Date.parse(c.now)>=Date.parse(record.report.expiresAt)||digest(c.sources)!==record.dependency.comparisonDigest||c.form.businessDate!==record.executionIntent.businessDate||c.form.reason!==record.executionIntent.reason)return fail('本稿审查依据或发布意图已变化、过期，请重新办理审查。');
 const next=clone(record),step=next.steps[index];step.decision=a.decision==='approve'?'approved':'returned';step.stepVersion='2';step.reviewedAt=c.now;step.evidence=crypto.randomUUID();step.comment=a.comment;c.partialSteps=clone(next.steps);
 c.reviewHistory=[...(c.reviewHistory||[]),{action:a.decision,stepId:step.id,actorId:actors[c.role].id,comment:a.comment,at:c.now}];
 if(a.decision==='return'){
  c.draft.state='draft';c.draft.version=String(BigInt(c.draft.version)+1n);c.form.expectedVersion=c.draft.version;c.phase='revise';c.report=null;c.dependency=null;c.approval=null;c.bindingState=null;c.bindingVersion=null;liveReviews.delete(c.caseInstance);c.notice='本稿已退回编制，原审核意见保留；修改保存后须重新送审。';
 }else if(next.steps.every(st=>st.decision==='approved')){
  c.draft.state='approved';c.draft.version=String(BigInt(c.draft.version)+1n);c.form.expectedVersion=c.draft.version;
  const approval={id:crypto.randomUUID(),version:'1',state:'active',approvalInstanceId:crypto.randomUUID(),targetCommand:commands.publish,targetCommandRevisionId:uuid(50),draftId:c.draft.id,draftVersion:c.draft.version,draftRevisionId:c.draft.revisionId,draftDigest:c.draft.contentDigest,sourceLineDigest:digest(c.draft.sourceLines),scope:clone(next.scope),dependencyId:next.dependency.id,dependencyVersion:next.dependency.version,dependencyDigest:next.dependency.comparisonDigest,validationReportId:next.report.id,planDigest:next.report.planDigest,executionIntent:clone(next.executionIntent),workflowPolicyRevisionId:uuid(51),steps:clone(next.steps),startsAt:c.now,expiresAt:next.report.expiresAt};
  c.approval=approval;c.bindingState='active';c.bindingVersion='1';next.draft=clone(c.draft);next.approved={report:clone(c.report),dependency:clone(c.dependency),approval:clone(approval)};liveReviews.set(c.caseInstance,deepFreeze(next));c.notice='本稿两项独立审核已通过，等待工程发布岗核对后发布。';
 }else{liveReviews.set(c.caseInstance,deepFreeze(next));c.notice='当前审核步骤已通过，仍等待另一独立步骤。';}
 currentDraftHeads.set(c.caseInstance,deepFreeze(clone(c.draft)));c.sourceRead=false;c.ack=false;c.error='';return put();
}


// Explicit local definition/unit observations for route design, not formal DB
// source rows or a substituted existing unit. Definitions are frozen at author
// startup; consumers cannot change the source by editing exported JSON.
const profileRouteUnitObservations=deepFreeze([
 {id:uuid(501),label:'摄氏度',code:'CELSIUS',dimension:'temperature',precision:6,forDefinitions:[uuid(101)]},
 {id:uuid(502),label:'毫米/秒',forDefinitions:[uuid(102)]},
]);
export function readProfileRouteDesignSources(reader){
 const publication=readProfilePublication(reader);
 if(publication.state!=='fixed_received')return {state:publication.state};
 const packet=receivedPublications.get(publication.scope),selected=[];
 for(const member of publication.memberRows){
  const definition=definitions.find(d=>d.id===member.definition_id&&d.revision===member.definition_revision_id&&d.scope==='route_step');
  if(!definition)return {state:'definition_source_missing'};
  const valueKind=definition.type==='数值'?'numeric':'text',unit=valueKind==='numeric'?profileRouteUnitObservations.find(u=>u.forDefinitions.includes(definition.id)):null;
  if(valueKind==='numeric'&&!unit)return {state:'unit_source_missing'};
  selected.push({definitionId:definition.id,definitionRevisionId:definition.revision,label:definition.name,valueKind,unit:unit?{id:unit.id,label:unit.label,...(unit.dimension?{code:unit.code,dimension:unit.dimension,precision:unit.precision}:{})}:null,allowedTextValues:clone(definition.options||[]),required:member.required});
 }
 return {state:'fixed_received',publication,operation:clone(packet.entry.original.sources.operationType),definitions:selected,scope:'explicit_local_definition_and_unit_observations_not_formal_service'};
}
