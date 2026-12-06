// @ts-nocheck — 视觉稿移植（八十四节）
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import {decodeSamplingMethodSourceSet161,samplingMethodJsonValue161} from './samplingMethodSourceCodec161';
import {engineeringCanonical as canonical,engineeringDigest as digest} from '../engineeringBundle/localEngineeringCodec.js';
// Only explicit original schema foreign keys are interpreted here. Other JSONB
// columns have different contracts and must not be guessed from their names.
const roles=Object.freeze({
 domain_draft_revision:[['payload','schema_revision_id','content_digest']],
 domain_draft_line:[['line_payload','schema_revision_id','line_digest']],
 draft_validation_dependency_set:[['parameters','parameter_schema_id','parameter_digest']],
 validation_checker_capture:[['capture_body','capture_schema_id','capture_digest']],
 validation_checker_outcome:[['comparison_body','comparison_schema_id','comparison_digest'],['result_body','result_schema_id','result_digest']],
 rule_resolution_binding_transition:[['scope_source_body','scope_source_schema_id',null]],
});
const need=(value,message)=>{if(!value)throw Error(message);};
/** Pure content check of wire rows against their original schema IDs. Neither
 * caller supplied rows nor a validated registry row establish provenance. */
export function validateSamplingMethodJsonRoles161({table,wireRows,schemaWireRows,limits={}}){
 need(Object.hasOwn(roles,table),'该来源没有明确的原Schema角色映射');
 const source=decodeSamplingMethodSourceSet161(table,wireRows,limits),registry=decodeSamplingMethodSourceSet161('contract_schema_revision',schemaWireRows,limits);
 const byId=new Map(registry.rows.map(row=>[row.id,row])),checks=[],compiled=new Map();
 function validator(schemaId,tenantId){
  const key=tenantId+':'+schemaId;if(compiled.has(key))return compiled.get(key);
  const root=byId.get(schemaId);need(root&&root.tenant_id===tenantId,'原Schema身份缺失或跨租户');
  const ajv=new Ajv({strict:false,allErrors:true,coerceTypes:false,useDefaults:false,removeAdditional:false});addFormats(ajv);
  const uris=new Map(),rootDocument=samplingMethodJsonValue161(root.schema_document);
  for(const row of registry.rows.filter(row=>row.tenant_id===tenantId)){
   need(row.validation_status==='validated'&&row.published_at!==null,'原Schema尚未验证或发布');
   need(row.dialect==='json-schema-2020-12','原Schema方言不支持');
   const doc=samplingMethodJsonValue161(row.schema_document);
   need(doc!==null&&(typeof doc==='object'||typeof doc==='boolean'),'原Schema文档无效');
   need(digest(doc)===row.schema_digest,'原Schema原文摘要不符');
   need(ajv.validateSchema(doc),'原Schema不符合2020-12元Schema');
   if(doc?.$id){if(doc.$id===rootDocument?.$id&&row.id!==root.id)continue;const previous=uris.get(doc.$id);need(!previous||canonical(previous)===canonical(doc),'同URI存在冲突原Schema');if(!previous)uris.set(doc.$id,doc);}
  }
  for(const [uri,doc]of uris)ajv.addSchema(doc,uri);
  const document=samplingMethodJsonValue161(root.schema_document),check=document?.$id?ajv.getSchema(document.$id):ajv.compile(document);
  need(check,'原Schema闭包未能编译');compiled.set(key,check);return check;
 }
 for(const row of source.rows)for(const [field,schemaField,digestField]of roles[table]){
  const value=samplingMethodJsonValue161(row[field]);
  // SQL NULL means absent, unlike the explicit JSON literal null carrier.
  if(row[field]===null){need(row[schemaField]===null,'存在原Schema但缺JSON正文');continue;}
  need(row[schemaField]!==null,'JSON正文缺原Schema身份');
  const check=validator(row[schemaField],row.tenant_id);need(check(value),field+'不符合原Schema：'+JSON.stringify(check.errors));
  if(digestField)need(digest(value)===row[digestField],field+'原文摘要不符');
  checks.push({rowId:row.id,field,schemaRevisionId:row[schemaField],contentDigest:digest(value)});
 }
 return {profile:'quality.method-json-original-roles.current161.local.1',table,observedRowCount:source.observedRowCount,checks,wireDigest:source.wireDigest,registryWireDigest:registry.wireDigest,contentValidated:true,sourceCompletenessAsserted:false,authorizationEstablished:false,checkerPassed:false,publicationCreated:false};
}
