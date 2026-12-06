// @ts-nocheck — 视觉稿移植（八十四节）
import catalog from './samplingMethodSourceColumns161.json';
import {localEngineeringInstrumentSourceRowErrors} from '../engineeringBundle/localEngineeringInstrumentSourceRows.js';
import {encodeSamplingMethodSourceRow161,decodeSamplingMethodSourceSet161} from './samplingMethodSourceCodec161';
import {checkSavedSamplingMethodDraft161} from './samplingMethodDraftReadCheck161';
import {engineeringCanonical as canonical,engineeringDigest as digest} from '../engineeringBundle/localEngineeringCodec.js';
const need=(value,message)=>{if(!value)throw Error(message);};
/** Observations from explicitly selected current readers, never a complete
 * native capture. Historical LOCAL births are kept out of current source sets. */
export function observeSamplingMethodSources161({exact,view,baseProof},{maxRows=100000,maxBytes=33554432}={}){
 need(view?.readAllowed&&!view.pending,'实际任务原件不可读或尚有待核结果');
 need(Number.isInteger(maxRows)&&maxRows>0&&maxRows<=100000&&Number.isInteger(maxBytes)&&maxBytes>0&&maxBytes<=33554432,'全来源观察预算无效');
 const saved=checkSavedSamplingMethodDraft161(exact),body=exact.head.revision.payload,tenantId=exact.head.draft.tenant_id,sets=Object.fromEntries(Object.keys(catalog.tables).map(table=>[table,[]])),provenance=[],issues=[],relatedObservations=[];
 function add(table,row,path){if(!row)return;try{const wire=encodeSamplingMethodSourceRow161(table,row);need(wire.tenant_id===tenantId,'来源原行跨租户');const old=sets[table].find(x=>x.id===wire.id);need(!old||canonical(old)===canonical(wire),'同一来源身份出现不同当前行，不能混合历史快照');if(!old)sets[table].push(wire);provenance.push({table,rowId:wire.id,readerPath:path});}catch(error){issues.push({table,path,message:error.message});}}
 add('domain_draft',exact.head.draft,'exact.head.draft');add('domain_draft_revision',exact.head.revision,'exact.head.revision');
 exact.head.instrumentSources.forEach((row,i)=>add('domain_draft_line',row,'exact.head.instrumentSources/'+i));add('business_subject',exact.head.subject,'exact.head.subject');
 exact.registry.schemas.forEach((row,i)=>add('contract_schema_revision',row,'exact.registry.schemas/'+i));
 Object.entries(exact.registry.commands).forEach(([key,row])=>add('contract_command_revision',row,'exact.registry.commands/'+key));
 const unit=Object.values(view.units||{}).find(row=>row.id===body.samplePieceUomId);if(unit)add('uom',unit,'view.units/selectedCount');
 const sop=view.adoptions?.sop_document?.formal;
 if(sop?.revision?.id===body.sopDocumentRevisionId){add('document_revision',sop.revision,'view.adoptions.sop_document.formal.revision');add('document',sop.document,'view.adoptions.sop_document.formal.document');}
 const selectedIds=new Set(body.instruments.map(x=>x.instrumentId)),siteIds=new Set();
 (view.inventory?.instruments||[]).forEach((item,i)=>{if(selectedIds.has(item.row.id)){add('measurement_instrument',item.row,'view.inventory.instruments/'+i+'/row');siteIds.add(item.row.site_id);}});
 (view.inventory?.sites||[]).forEach((item,i)=>{if(siteIds.has(item.row.id)){const path='view.inventory.sites/'+i+'/row',errors=localEngineeringInstrumentSourceRowErrors('site',item.row);if(item.row.tenant_id!==tenantId||errors.length)issues.push({table:'site',path,message:'关联厂区原行不完整或跨租户'});else relatedObservations.push({table:'site',readerPath:path,row:structuredClone(item.row),scope:'related LOCAL inventory observation; outside native 49 source sets'});}});
 // A received LOCAL fixed method remains its original LOCAL fact. It is not
 // relabelled as a native method birth or today's full same-code series.
 if(body.baseMethodRevisionId&&baseProof?.methodId===body.baseMethodRevisionId){add('quality_sampling_method_revision',baseProof.row,'baseProof.row');(baseProof.instruments||[]).forEach((row,i)=>add('quality_sampling_method_instrument',row,'baseProof.instruments/'+i));add('quality_sampling_method_control',baseProof.control,'baseProof.control');add('business_subject',baseProof.subject,'baseProof.subject');}
 let rowCount=0;for(const rows of Object.values(sets)){rows.sort((a,b)=>a.id.localeCompare(b.id));rowCount+=rows.length;}need(rowCount+relatedObservations.length<=maxRows,'全来源观察超过行数预算，不得截断冒完整');
 const byteSize=new TextEncoder().encode(canonical({sets,relatedObservations})).length;need(byteSize<=maxBytes,'全来源观察超过字节预算，不得截断冒完整');
 const sourceStates=Object.entries(sets).map(([table,rows])=>{const decoded=decodeSamplingMethodSourceSet161(table,rows,{maxRows,maxBytes});return {table,completeness:'incomplete',observedRowCount:rows.length,completeMemberCount:null,setDigest:null,observationDigest:decoded.wireDigest,reason:rows.length?'实际选中原行已读；尚无完整选择谓词及原生来源准入证明':'该选择范围尚未通过原生完整来源读取，空数组不代表不存在'};});
 const preparation=[
 {code:'saved_draft',state:'observed',label:'已保存的方法正文与许可器具',message:'已按原登记格式核对本稿；业务来源校验仍须另行办理。'},
 {code:'sop_publication',state:'incomplete',label:'操作规程的正式发布依据',message:sop?.revision?.id===body.sopDocumentRevisionId?'已读本任务采用的操作规程；仍需同一修订的正式发布批准和原回执。':'尚未读到本稿所选操作规程，请先核原修订。'},
 {code:'window_binding',state:'incomplete',label:'检验窗口的固定规则版本',message:'须由专用校验规则绑定窗口算法、输入输出格式和原版本，不能只沿用同名窗口码。'},
 {code:'native_checker',state:'incomplete',label:'方法业务校验与发布条件',message:'须补齐准确发布命令、专用校验规则及完整来源；通过后再交独立审核，不预造本次批准。'},
 ];
 return {profile:'quality.method-selected-source-observation.current161.local.1',draftId:saved.draftId,draftVersion:saved.draftVersion,revisionId:saved.revisionId,savedContentFingerprint:saved.fingerprint,sets,sourceStates,provenance,relatedObservations,issues,rowCount,byteSize,observationDigest:digest({sets,relatedObservations,issues,preparation}),outcome:issues.length?'failed':'incomplete',preparation,sourceCompletenessAsserted:false,authorizationEstablished:false,checkerPassed:false,approvalCreated:false,publicationCreated:false,historicalBirthRewritten:false};
}
