// @ts-nocheck — 视觉稿移植（八十六节）
import {sha256} from '../../../components/visualShared/localDigest';
export const conversionLocalId = n => `a4130400-0000-4000-8000-${String(n).padStart(12,'0')}`;
export const conversionDraftCases = {kg:'公斤平衡计划 · 尚无实物',tonne:'吨平衡计划 · 不把100kg写成100t',missingTerms:'条款原件欠缺',wrongTermsRole:'普通PDF不能替结构化条款',wrongParent:'条款关联另一供方',inactiveSupplier:'供方当前用途待核'};
export const conversionUnits = {kg:{id:conversionLocalId(5),label:'kg',dimension:'mass'},tonne:{id:conversionLocalId(6),label:'t',dimension:'mass'}};
export function conversionDraftSource(caseKey) {
  if(!Object.hasOwn(conversionDraftCases,caseKey)) throw Error('未登记的独立转换案例');
  const tonne=caseKey==='tonne',balanceUomId=tonne?conversionUnits.tonne.id:conversionUnits.kg.id;
  const scope={legalEntityId:conversionLocalId(1),siteId:conversionLocalId(2),supplierId:conversionLocalId(3),balanceUomId};
  const terms=[1,2].map(n=>{
    const content={localDocumentKind:'synthetic-conversion-terms-reading-material',label:`转换条款${n===1?'原版':'修订版'}`,scope,
      statements:[n===1?'按指定实测投入/产出分别对账':'增加逐炉损耗责任证据说明','外方自加料保原物权与独立来源','材料关闭不代表质量/费用/付款完成'],commercialDetails:'本地阅读材料，不代表真实合同、价格或批准'};
    const bytes=JSON.stringify(content);
    return {label:content.label,role:caseKey==='wrongTermsRole'?'ordinary_pdf':'local_structured_conversion_terms',scope:{...scope,supplierId:caseKey==='wrongParent'?conversionLocalId(9):scope.supplierId},
      reference:{schemaRevisionId:conversionLocalId(20),documentRevisionId:conversionLocalId((tonne?40:30)+n),sha256:sha256(bytes)},bytes,
      issuerStatus:'not_issued',contentSchemaStatus:'not_registered',currentRead:'observed_in_named_local_fixture'};
  });
  return {kind:'local-conversion-author-observations-not-161-raw',caseKey,readView:`Q4-SYN-CONVERSION-DRAFT-${caseKey}`,
    scope,balanceUnit:tonne?conversionUnits.tonne:conversionUnits.kg,
    supplierStatus:caseKey==='inactiveSupplier'?'current_use_unresolved':'named_local_active_observation',
    terms:caseKey==='missingTerms'?[]:terms,
    initialBody:{schemaVersion:'u22-operations437-native.design.1',...scope,orderNo:tonne?'DRILL-CONVERSION-TONNE':'DRILL-CONVERSION-KG',plannedInputQuantity:tonne?'0.100000':'100.000000',dueOn:'2026-11-05',terms:caseKey==='missingTerms'?null:structuredClone(terms[0].reference)},
    note:'条款字节/摘要与关联仅在本指定材料内可复核；无真实Schema发行、授权/批准或转换T。计划不要求先虚造收货、工序或库存。'};
}
