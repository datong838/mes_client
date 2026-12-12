// @ts-nocheck — 视觉稿移植（八十六节）
import {COHORTS} from './conversionLedgerModel';
// Deliberately synthetic identifiers/digests: no registered Schema, proof issuer or real MES data.
export const measurement = () => ({schemaRevisionId:'00000000-0000-4000-8000-000000000001', documentRevisionId:'00000000-0000-4000-8000-000000000002',sha256:'1'.repeat(64)});
export const processingProof = () => ({id:'00000000-0000-4000-8000-000000000003',contentSchemaRevisionId:'00000000-0000-4000-8000-000000000004',contentDigest:'2'.repeat(64)});
const common = {orderId:'DRILL-CONV-MATRIX',subcontractId:'DRILL-SUB-MATRIX',batchId:'DRILL-FURNACE-MATRIX',balanceUomId:'kg',measurement:measurement()};
export function matrixObservation() {
  return {localOnly:true,orderId:common.orderId,subcontractId:common.subcontractId,batchId:common.batchId,balanceUomId:'kg',
    coverage:Object.fromEntries(COHORTS.map(k=>[k,'complete'])),
    inputs:[
      {...common,id:'DRILL-INPUT-PIECES',label:'本方废料 A · 件/实测kg',sourceKind:'dispatch',dispatchId:'DRILL-DISPATCH-A',dispatchLineId:'DRILL-LINE-A',ownerPartnerId:null,sourceNamespace:null,sourceEventKey:null,nativeUomId:'piece',
        native:{allocated:'80',released:'0',physical:'60',attributed:'40',loss:'5'},balance:{allocated:'200',released:'0',physical:'150',attributed:'100',loss:'12'}},
      {...common,id:'DRILL-INPUT-KG',label:'本方废料 B · kg',sourceKind:'dispatch',dispatchId:'DRILL-DISPATCH-B',dispatchLineId:'DRILL-LINE-B',ownerPartnerId:null,sourceNamespace:null,sourceEventKey:null,nativeUomId:'kg',
        native:{allocated:'50',released:'0',physical:'30',attributed:'20',loss:'0'},balance:{allocated:'50',released:'0',physical:'30',attributed:'20',loss:'0'}},
      {...common,id:'DRILL-INPUT-EXTERNAL',label:'外方自加料 · kg',sourceKind:'supplier_added',dispatchId:null,dispatchLineId:null,ownerPartnerId:'DRILL-EXTERNAL-OWNER',sourceNamespace:'DRILL-SUPPLIER-WEIGH',sourceEventKey:'DRILL-WEIGH-20261028',nativeUomId:'kg',
        native:{allocated:'20',released:'0',physical:'10',attributed:'5',loss:'0'},balance:{allocated:'20',released:'0',physical:'10',attributed:'5',loss:'0'}}
    ],
    historicalOutputs:[{id:'DRILL-OUTPUT-ROD-A',nativeQuantity:'9',nativeUomId:'piece',balanceQuantity:'90',balanceUomId:'kg',attributedOutputBalance:'90',quality:'hold'},
      {id:'DRILL-OUTPUT-ROD-B',nativeQuantity:'0.03',nativeUomId:'t',balanceQuantity:'30',balanceUomId:'kg',attributedOutputBalance:'30',quality:'observed_existing'}],
    sourceDescription:'固定合成观察：逐原投入独立量测，原生件数不与kg相加；平衡投入/产出非1:1。外方原事件竞争集合在本指定案例中已观察，不声明真实查询。'};
}
export function matrixIntent() {
  const allocation = (key,input,native,uom,balanceIn,balanceOut) => ({clientAllocationKey:key,inputId:input,nativeInputQuantity:native,nativeInputUomId:uom,balanceInputQuantity:balanceIn,balanceOutputQuantity:balanceOut,balanceUomId:'kg',evidence:measurement()});
  const pick = (key,input,newly,already) => ({sourceClientKey:key,inputId:input,newlyRecordedPhysicalProcessingNative:newly,alreadyProcessedBindingNative:already,newProcessingEvidence:newly==='0'?null:processingProof(),existingProcessingEvidence:already==='0'?null:processingProof()});
  return {allocations:[allocation('A-NEW','DRILL-INPUT-PIECES','10','piece','25','24'),allocation('A-OLD','DRILL-INPUT-PIECES','5','piece','12.5','12'),allocation('B-MIX','DRILL-INPUT-KG','10','kg','10','9'),allocation('EXTERNAL','DRILL-INPUT-EXTERNAL','5','kg','5','5')],
    processingSelections:[pick('A-NEW','DRILL-INPUT-PIECES','10','0'),pick('A-OLD','DRILL-INPUT-PIECES','0','5'),pick('B-MIX','DRILL-INPUT-KG','5','5'),pick('EXTERNAL','DRILL-INPUT-EXTERNAL','0','5')],outputBalance:'50'};
}
