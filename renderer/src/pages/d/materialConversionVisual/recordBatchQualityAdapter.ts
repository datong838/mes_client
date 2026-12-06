// @ts-nocheck — 视觉稿移植（八十六节）
import {decimal,display} from './conversionLedgerModel';
import {sha256} from '../../../components/visualShared/localDigest';
export const RECORD_BATCH_QUALITY_ADAPTER='record-batch-quality-adapter.local.1';
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
export const recordBatchQualityDraftDigest=body=>sha256(canonical(body));
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...keys].sort().join(',');
const key=x=>typeof x==='string'&&x.length>0&&[...x].length<=128;
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const doc=x=>exact(x,['id','contentSchemaRevisionId','contentDigest'])&&uuid(x.id)&&uuid(x.contentSchemaRevisionId)&&typeof x.contentDigest==='string'&&/^[0-9a-f]{64}$/.test(x.contentDigest);
const positiveVersion=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
export const RECORD_BATCH_BUSINESS_FIELDS=['policyRevisionId','reason','conversionOrder','subcontractOrder','sourceNamespace','sourceEventKey','supplierBatchReference','occurredAt','physicalEvidence','inputs','qualityIntent'];
export const ORIGINAL_CONSUMER_FIELDS=['sourceClientKey','sourceKind','purpose','actualNative','scopeNative','ordinaryNative','sourceLocatorEvidence','scopeAccountKeys','ordinaryRootIds','ordinaryCaptures','ordinaryComparisons','noRootEvidence'];

// First stage of the approved adapter: a draft quantity/key check, never a trusted
// source compiler. Full consumer rows require the same-frame private source reader,
// source-locator evidence, accounts, ordinary captures/comparisons or no-root proof.
// We deliberately emit no forged consumer row or caller-supplied "passed" authority.
export function inspectRecordBatchQualityDraft(business){
  const errors=[],mapping=[];
  const base={adapterVersion:RECORD_BATCH_QUALITY_ADAPTER,businessDigest:recordBatchQualityDraftDigest(business),digestMeaning:'local sorted-key UTF8 JSON, not native L/T',localOnly:true,writeAdmission:false,consumerPlan:null,originalConsumerFields:[...ORIGINAL_CONSUMER_FIELDS],inventoryEffectsCreated:false,qualityUseCreated:false};
  if(!exact(business,RECORD_BATCH_BUSINESS_FIELDS))return{...base,state:'blocked',errors:['recordBatch业务须保准确11字段，不接caller自报actualNative或passed'],mapping};
  const intent=business.qualityIntent;
  if(!exact(intent,['purpose','policyRevisionId','scopeSelections','normalSelections','historicalFactEvidence']))return{...base,state:'blocked',errors:['qualityIntent须保准确原五字段'],mapping};
  if(intent.purpose==='record_actual_restricted')return{...base,state:'restricted_basis_pending',errors:['历史受限分支须另核真实实际份额/原事实/独立批准；不转prospective，不补0'],mapping};
  if(intent.purpose!=='prospective'||intent.historicalFactEvidence!==null)errors.push('本地首版本仅prospective，历史原证不混到本分支');
  if(!Array.isArray(business.inputs)||business.inputs.length<1||business.inputs.length>500||!Array.isArray(intent.scopeSelections)||intent.scopeSelections.length>10000||!Array.isArray(intent.normalSelections)||intent.normalSelections.length>10000)return{...base,state:'blocked',errors:[...errors,'投入及两组选择集合缺失/超过准确边界'],mapping};
  const inputs=new Map(),groups=new Map(),measurementIds=new Set(),physicalEvidenceIds=new Set();
  for(const input of business.inputs){
    if(!exact(input,['clientInputKey','source','quantity'])||!key(input.clientInputKey)||inputs.has(input.clientInputKey)){errors.push('每个clientInputKey须完整原文唯一；不trim、不拼序号或改UUID');continue;}
    const n=decimal(input.quantity?.nativeQuantity);
    if(n===null||n<=0n||!uuid(input.quantity?.nativeUomId)||!['dispatch','supplier_added'].includes(input.source?.kind)){errors.push(`${input.clientInputKey}：原生量/原单位/来源种类缺失`);continue;}
    const measurementId=input.quantity?.measurement?.documentRevisionId;
    if(measurementId&&measurementIds.has(measurementId))errors.push('同份原量测跨input key重复，不能换键重新保留');
    if(measurementId)measurementIds.add(measurementId);
    inputs.set(input.clientInputKey,input);groups.set(input.clientInputKey,{scope:0n,ordinary:0n});
  }
  const scopeKeys=['sourceClientKey','originId','releaseId','sourceAccountId','sourceAccountVersion','selectedNative','physicalSelectionEvidence'];
  const normalKeys=['sourceClientKey','releaseId','selectedNative','physicalSelectionEvidence'];
  for(const [kind,rows] of [['scope',intent.scopeSelections],['ordinary',intent.normalSelections]])for(const selection of rows){
    const expected=kind==='scope'?scopeKeys:normalKeys;
    if(!exact(selection,expected)||!key(selection.sourceClientKey)){errors.push(`${kind}选择字段或完整原key不符`);continue;}
    const input=inputs.get(selection.sourceClientKey),amount=decimal(selection.selectedNative),group=groups.get(selection.sourceClientKey);
    if(!input||!group){errors.push('选择有额外/错写/跨intent的sourceClientKey，不能只按lot配对');continue;}
    if(input.source.kind==='supplier_added'){errors.push(`${selection.sourceClientKey}：外方物量不伪公司scope或ordinary来源`);continue;}
    if(amount===null||amount<=0n){errors.push(`${selection.sourceClientKey}：选取份额须明确正量，不能拿0补覆盖`);continue;}
    if(!uuid(selection.releaseId)||!doc(selection.physicalSelectionEvidence)||(kind==='scope'&&(!uuid(selection.originId)||!uuid(selection.sourceAccountId)||!positiveVersion(selection.sourceAccountVersion))))errors.push(`${selection.sourceClientKey}：原账户/版本/资格原件形状不全，不借hash授信任`);
    const evidenceId=selection.physicalSelectionEvidence?.id;
    if(evidenceId&&physicalEvidenceIds.has(evidenceId))errors.push(`${selection.sourceClientKey}：跨输入/scope/ordinary复用同份实物证据，需原物量去重`);
    if(evidenceId)physicalEvidenceIds.add(evidenceId);group[kind]+=amount;
  }
  for(const [inputKey,input] of inputs){
    const g=groups.get(inputKey),reserved=decimal(input.quantity.nativeQuantity),external=input.source.kind==='supplier_added';
    if(!external&&g.scope+g.ordinary!==reserved)errors.push(`${inputKey}：本地新规则要求scope+ordinary恰覆盖本次整份保留原生量`);
    mapping.push({clientInputKey:inputKey,sourceClientKey:inputKey,sourceKind:external?'supplier_added':'dispatch_input',purpose:external?'reference_only':'prospective',nativeUomId:input.quantity.nativeUomId,
      reservedNative:input.quantity.nativeQuantity,qualificationBasis:external?'external_reference_only':'whole_current_reserved_native.local.1',actualNative:external?'0':input.quantity.nativeQuantity,scopeNative:display(g.scope),ordinaryNative:display(g.ordinary),
      source:structuredClone(input.source),measurement:structuredClone(input.quantity.measurement)});
  }
  return{...base,state:errors.length?'blocked':'quantity_draft_checked',errors,mapping,
    sourceGaps:['本阶段数量/key规则已由根新明订；仍须私有同帧source/政策/读取权与原实物份额解码。','正ordinary须当前真实根及完整capture/comparison；无根须完整查询noRoot原件，不靠空选择推定。','原quality.consumer.plan十二字段待这些准确来源接合，不用NULL/教学UUID假造通过行。']};
}
