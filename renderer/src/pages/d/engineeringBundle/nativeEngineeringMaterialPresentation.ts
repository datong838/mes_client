// @ts-nocheck — 视觉稿移植
// Read-only names matched to this source's exact identity and version.
// No identities, body fields, source admission or write permission are created.
const sameRef=(a,b)=>!!a&&!!b&&typeof a.id==='string'&&!!a.id&&typeof a.expectedVersion==='string'&&!!a.expectedVersion&&a.id===b.id&&a.expectedVersion===b.expectedVersion;
const domainNames={spec:'技术规格',route:'工艺路线',bom:'用料清单'};
export function nativeEngineeringPresentationNames(rows,operations=[],materials=[]){
 return rows.map(row=>{
  const body=row.original?.body||row.proposedBody;
  if(row.kind==='native_operation_observation'||row.kind==='native_parameter_profile'){
   const source=operations.find(x=>sameRef(x.template?.operationType,body.nativeOperationType));
   return source?.name&&!source.name.includes('待核')?source.name+(row.kind==='native_operation_observation'?'工序类型依据':'工序参数适用清单'):(row.kind==='native_operation_observation'?'工序类型名称待核':'工序参数清单所属工序待核');
  }
  if(row.kind==='native_material_observation'){
   const source=materials.find(x=>x.kind==='material'&&sameRef({id:x.id,expectedVersion:x.version},body.nativeItem));
   return source?.name?source.name+'用料依据':'用料物料名称待核';
  }
  if(row.kind==='native_draft_policy')return domainNames[body.domain]?domainNames[body.domain]+'编制规则':'草稿编制范围待核';
  if(row.kind==='native_parameter_definition'&&body.scopeKind==='route'){
   const source=operations.flatMap(x=>x.parameters||[]).find(x=>x.definitionId===body.nativeDefinitionId&&x.definitionRevisionId===body.nativeRevisionId);
   return source?.label&&!source.label.includes('待核')?source.label.replace(/定义$/,'')+'参数定义':null;
  }
  return null;
 });
}
export function nativeEngineeringMaterialTitle(row,fallback){
 const authored=row.original?.body.label||row.original?.body.title;
 const proposed=row.proposedBody.label||row.proposedBody.title;
 if(authored&&authored!==proposed)return authored;
 if(row.displayName)return row.displayName;
 return (authored||proposed||fallback).replace('本地路线参数定义 DEMO-PARAM-TEMPERATURE','工序温度参数').replace('本地路线参数定义 DEMO-PARAM-INSTRUCTION','作业说明参数').replace('本地路线参数定义 DEMO-PARAM-INSPECTION','检验要求参数').replace('本地路线摄氏度解释','工序温度计量单位').replace(/^本地路线参数定义 /,'工序参数：').replace('本案例图纸说明','产品图纸说明');
}
