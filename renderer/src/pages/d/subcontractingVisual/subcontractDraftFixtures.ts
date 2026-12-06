// @ts-nocheck — 视觉稿移植（八十六节）
// 指定离线材料，不是运行raw、已发行原件、规则通过报告或批准。
const id=n=>`a4130000-0000-4000-8000-${String(n).padStart(12,'0')}`;
export const localUnits={kg:{id:id(5),label:'kg',dimension:'mass',scaleDigits:6},t:{id:id(6),label:'t',dimension:'mass',scaleDigits:6},piece:{id:id(7),label:'件',dimension:'count',scaleDigits:0},m:{id:id(8),label:'m',dimension:'length',scaleDigits:3}};
export const additionalCases={piece:'计划按件加工',length:'计划按米加工',perUom:'非重量按所选单位',crossMissing:'件按kg计价，缺独立计量',crossMeasured:'件按kg计价，固定计量原观察',forexMissing:'USD协议转CNY，换币依据待补',forexFixed:'USD协议转CNY，固定原观察',precisionMissing:'八位协议与四位候选，解释待补',precisionFixed:'八位协议与四位候选，指定商务解释',explicitZero:'明确保修零价与零税',auxExcluded:'辅料不含价，能力周期独立',openEnded:'协议明示无期',unknownEnd:'协议止日未取得',operationForbidden:'固定工步不允许委外',operationCancelled:'工序当前已取消',operationCompleted:'工序当前已完成',supplierInactive:'已发布协议但供方停用',supplierDisabled:'普通供方可用但无委外资格',agreementMismatch:'协议工序与固定工序不匹配',wildcardUnknown:'协议空规格/工序解释待补',rework:'重工attempt2，原轮委托分列'};
export function enrichSource(base,name){
 const x=structuredClone(base),index=Object.keys(additionalCases).indexOf(name);
 x.uomObservations=structuredClone(Object.values(localUnits));
 x.operationStatus='ready';x.allowSubcontract=true;x.attemptNo='1';
 x.supplierQualification={status:'active',subcontractorEnabled:true,supplierEnabled:true,meaning:'指定本地观察，不授正式资格'};
 x.agreementMatches=true;x.agreementScopeInterpretation='explicit_exact';
 x.validityEndKind='date';x.openEndedPolicyObserved=false;x.allowedCurrencyCodes=['CNY'];
 x.measurementEvidence=null;x.currencyEvidence=null;x.roundingInterpretation='named_exact_12_5000';x.freePriceBasis=null;
 if(index<0)return x;
 const seed=1000+index*20;
 Object.assign(x,{caseName:name,readView:'Q4-SYN-SUB-DRAFT-'+name,workOperation:{id:id(seed),expectedVersion:'5'},productionOrderId:id(seed+1),fixedSpecRevisionId:id(seed+2),fixedRouteRevisionId:id(seed+3),fixedRouteStepId:id(seed+4),agreementRevision:{id:id(seed+5),expectedVersion:'2'},latestPublishedSpecRevisionId:id(seed+6),fixedEngineeringUse:'local_case_use_observed'});
 x.agreement.specRevisionId=x.fixedSpecRevisionId;
 x.jointCommitments=[{observationKey:'Q4-SYN-JOINT-'+name,workOperationId:x.workOperation.id,quantity:'20.000000',uomId:localUnits.kg.id,scope:'current_active_commitment_observation'}];
 x.scopePolicy.label='Q4-SYN-本例固定工序100单位总委托上限';
 x.formDefaults={};
 const useUnit=(unit,basis)=>{x.quantityUomId=unit.id;x.agreement.priceUomId=unit.id;x.jointCommitments[0].uomId=unit.id;x.formDefaults.quantityUomId=unit.id;x.formDefaults.priceUomId=unit.id;x.formDefaults.priceBasis=basis;};
 if(['piece','perUom','crossMissing','crossMeasured'].includes(name))useUnit(localUnits.piece,name==='perUom'?'per_uom':'per_piece');
 if(name==='length')useUnit(localUnits.m,'per_length');
 if(name.startsWith('cross')){
  x.agreement.priceUomId=localUnits.kg.id;x.formDefaults.priceUomId=localUnits.kg.id;x.formDefaults.priceBasis='per_weight';
  if(name==='crossMeasured')x.measurementEvidence={id:id(seed+7),kind:'named-fixed-measurement-observation-not-runtime-document',quantity:'80',quantityUomId:localUnits.piece.id,weight:'160.000000',weightUomId:localUnits.kg.id,workOperationId:x.workOperation.id,scope:'仅本例80件指定原观察，不是通用件重换算',occurredAt:'2026-10-26T15:00:00+08:00',source:'Q4-SYN-MEASURE-'+name};
 }
 if(name.startsWith('forex')){
  x.agreement.sourceCurrency='USD';x.allowedCurrencyCodes=['USD','CNY'];x.formDefaults.currencyCode='CNY';x.formDefaults.unitPrice='90.0000';
  if(name==='forexFixed')x.currencyEvidence={id:id(seed+7),kind:'named-fixed-currency-observation-not-runtime-document',from:'USD',to:'CNY',rate:'7.20000000',effectiveAt:'2026-10-27T09:00:00+08:00',scope:'仅本例协议原价与候选，非今天通用汇率',source:'Q4-SYN-FX-'+name};
 }
 if(name.startsWith('precision')){x.agreement.sourcePrice='12.50005678';x.formDefaults.unitPrice='12.5001';x.roundingInterpretation=name==='precisionFixed'?'named_business_confirmation_12_5001':'missing';}
 if(name==='explicitZero'){x.formDefaults.unitPrice='0';x.formDefaults.taxRate='0';x.formDefaults.taxBasis='inclusive';x.freePriceBasis={source:'Q4-SYN-WARRANTY-01',scope:'本例指定保修解释，尚无真实独立批准'};}
 if(name==='auxExcluded')Object.assign(x.agreement,{auxIncluded:false,normalCapacity:'200.000000',maximumCapacity:'250.000000',capacityPeriodDays:'30',capacityUomId:localUnits.piece.id,leadDays:'0'});
 if(name==='openEnded'){x.agreement.validUntil=null;x.validityEndKind='no_expiry';x.openEndedPolicyObserved=true;}
 if(name==='unknownEnd'){x.agreement.validUntil=null;x.validityEndKind='unknown';}
 if(name==='operationForbidden')x.allowSubcontract=false;
 if(name==='operationCancelled')x.operationStatus='cancelled';
 if(name==='operationCompleted')x.operationStatus='completed';
 if(name==='supplierInactive')x.supplierQualification.status='inactive';
 if(name==='supplierDisabled')x.supplierQualification.subcontractorEnabled=false;
 if(name==='agreementMismatch'){x.agreement.operationTypeId=id(seed+9);x.agreementMatches=false;}
 if(name==='wildcardUnknown'){x.agreement.specRevisionId=null;x.agreement.operationTypeId=null;x.agreementScopeInterpretation='missing';}
 if(name==='rework'){x.attemptNo='2';x.priorAttemptObservations=[{workOperationId:id(seed+10),attemptNo:'1',quantity:'90.000000',uomId:localUnits.kg.id,meaning:'原轮观察不计入本轮完整共同委托'}];}
 return x;
}
