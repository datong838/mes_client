// @ts-nocheck — 视觉稿移植（八十六节）
import React,{useRef,useEffect} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {openConversionBatchSource,conversionBatchSourceView,batchInputsForFurnace,inspectBatchInputs,readBatchSourceDocument,setBatchSourceCondition,observeAdditionalExternalCompetition,revokeBatchSourceIssuer,batchSourceConditions} from './conversionBatchSource';
import RecordBatchQualityWorkspace from './RecordBatchQualityWorkspace';
import {inspectRecordBatchQualityDraft} from './recordBatchQualityAdapter';
import './conversionBatchSource.css';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';
function candidate(owner,furnaceKey){const v=conversionBatchSourceView(owner),f=v.furnaces.find(f=>f.key===furnaceKey);return{policyRevisionId:null,reason:'按真实炉次原事件及逐份双量纲实测准备投入；保留不等实际耗用。',conversionOrder:v.conversionOrder,subcontractOrder:v.subcontractOrder,...Object.fromEntries(['sourceNamespace','sourceEventKey','supplierBatchReference','occurredAt','physicalEvidence'].map(k=>[k,f[k]])),inputs:batchInputsForFurnace(owner,furnaceKey),qualityIntent:{purpose:'prospective',policyRevisionId:null,scopeSelections:[],normalSelections:[],historicalFactEvidence:null}};}
const initialize=()=>{const owner=openConversionBatchSource();return{owner,furnace:'F1',body:candidate(owner,'F1'),bodies:{},selectedDocument:null,uiRevision:0};};
export default function ConversionBatchSourceWorkspace({headingRef}){
  const [s,setState]=useWorkspaceState('material-conversion.batch-source.local.1',initialize),docHeading=useRef(null);
  const view=conversionBatchSourceView(s.owner),checked=inspectBatchInputs(s.owner,s.body),canRead=view.state==='observed',hidden=view.condition==='denied'||view.state==='unavailable';
  const qualityDraft=inspectRecordBatchQualityDraft(s.body);
  const selected=s.selectedDocument,document=selected?readBatchSourceDocument(s.owner,selected.reference,selected.role):null;
  useEffect(()=>{if(selected)docHeading.current?.focus();},[selected]);
  const update=next=>setState(old=>({...old,...next,uiRevision:old.uiRevision+1}));
  const edit=(index,field,value)=>{if(!canRead)return;setState(old=>({...old,body:{...old.body,inputs:old.body.inputs.map((input,i)=>i===index?{...input,quantity:{...input.quantity,[field]:value}}:input)}}));};
  const show=(reference,role)=>update({selectedDocument:{reference,role}});
  const changeFurnace=key=>{if(!canRead||key===s.furnace)return;update({furnace:key,body:s.bodies?.[key]||candidate(s.owner,key),bodies:{...s.bodies,[s.furnace]:s.body},selectedDocument:null});};
  const sourceName=input=>input.source.kind==='supplier_added'?'外方自加料 / 不造公司库存':view.sources.find(src=>src.dispatchLineId===input.source.dispatchLineId)?.label||'原公司投入 / 来源待核';
  return <section className="conversion-batch-source surface" aria-label="炉次原来源与输入准备">
    <header><div><small>炉次登记 · 源原件版本2</small><h2 ref={headingRef} tabIndex={-1}>逐炉核原投入，不重复领料</h2><p>本方原派出与外方原事件分开核。实际加工已包含在原净保留中，不把责任余量当作可再投入物量。</p></div><span className="conversion-batch-tag">当前来源核对 · 不作执行准入</span></header>
    <details><summary>展开炉次来源与完整字段准备</summary>
      <div className="conversion-batch-route"><strong>核原炉次与实际时刻 → 核每份来源/量测 → 核跨炉竞争 → 核同帧用途来源</strong><p>本例源原件有实际保存字节、三类本地Schema登记及私有issuer读取。登记只保留输入，不创建库存、质量耗用、产出或付款；正式用途和批准另核。</p></div>
      <div className="conversion-batch-controls"><label>指定实际炉次<select value={s.furnace} disabled={!canRead} onChange={e=>changeFurnace(e.target.value)}><option value="F1">F1 · 本方20件/30kg与外方5kg</option><option value="F2">F2 · 本方10件与外方13kg竞争案例</option></select></label><label>当前来源读取<select value={view.condition} disabled={view.state==='unavailable'} onChange={e=>{setBatchSourceCondition(s.owner,e.target.value);update({});}}>{Object.entries(batchSourceConditions).map(([key,label])=><option key={key} value={key}>{label}</option>)}{view.state==='unavailable'&&<option value="missing">原owner不可核</option>}</select></label></div>
      <div className="conversion-batch-source-actions"><button className="button" disabled={!canRead} onClick={()=>{observeAdditionalExternalCompetition(s.owner);update({});}}>观察另一转换单新增2kg外方保留</button><button className="button" disabled={!canRead} onClick={()=>{revokeBatchSourceIssuer(s.owner);update({});}}>撤销源原件签发方</button></div>
      <div className="conversion-batch-scroll" tabIndex={0} aria-label="逐原来源可用保留预算，可横向滚动"><table><thead><tr><th>指定原来源</th><th>尚可投入原生量</th><th>尚可投入平衡量</th><th>核对依据</th></tr></thead><tbody>{view.sources.map(src=><tr key={src.key}><th scope="row">{src.label}</th><td>{src.budget.native===null?'待核 / NULL':`${src.budget.native} ${src.nativeUnit}`}</td><td>{src.budget.balance===null?'待核 / NULL':`${src.budget.balance} kg`}</td><td>{src.budget.state==='observed'?'净保留已包含实际加工；原归属和发出分配同份物料只计一次，责任余量不是可再投量。':src.budget.reason}</td></tr>)}</tbody></table></div>
      {!canRead&&<div className="conversion-batch-errors" role="status">当前来源、完整竞争或issuer不可核。预算保持NULL，原输入保留；不以空集合补0或从公开JSON重建owner。</div>}
      {!hidden?<>
        <div className="conversion-batch-identity"><strong>{s.body.supplierBatchReference}</strong><span>实际发生：{s.body.occurredAt}；微秒和时区保原，不用保存时间替代。</span><button className="button" disabled={!canRead} onClick={()=>show(s.body.physicalEvidence,'batch_evidence')}>核本炉原事件原件</button></div>
        <div className="conversion-batch-inputs">{s.body.inputs.map((input,index)=><fieldset key={input.clientInputKey}><legend>{input.clientInputKey}</legend><strong>{sourceName(input)}</strong><div className="conversion-batch-fields"><label>本炉原生实测量<input disabled={!canRead} inputMode="decimal" value={input.quantity.nativeQuantity} onChange={e=>edit(index,'nativeQuantity',e.target.value)}/></label><label>本炉平衡实测量（kg）<input disabled={!canRead} inputMode="decimal" value={input.quantity.balanceQuantity} onChange={e=>edit(index,'balanceQuantity',e.target.value)}/></label></div><small>数量须沿本炉逐份原量测，不按平均件重或未返差额推算。固定源引用不随输入数字重签。</small><div className="conversion-batch-source-actions"><button className="button" disabled={!canRead} onClick={()=>show(input.quantity.measurement,'measurement')}>核 {input.clientInputKey} 量测原件</button>{input.source.kind==='supplier_added'&&<button className="button" disabled={!canRead} onClick={()=>show(input.source.physicalEvidence,'supplier_material')}>核外方原事件/物权</button>}</div></fieldset>)}</div>
        <label>炉次投入准备原因<textarea rows={2} disabled={!canRead} value={s.body.reason} onChange={e=>update({body:{...s.body,reason:e.target.value}})}/></label>
      </>:<div className="conversion-batch-errors">原输入当前不展示；恢复获权来源后再核同一原份额。</div>}
      <div className={`conversion-batch-check ${checked.numericAndOriginChecked?'is-checked':''}`} role="status"><strong>{checked.numericAndOriginChecked?'当前来源与原量核对通过 · 用途和正式准入待核':'来源/原量仍待核 · 保留原输入'}</strong>{checked.errors.map((error,index)=><p key={index}>{error}</p>)}<p>本地新规则已明确：公司本次整份保留原生量作为资格核验范围，scope与ordinary恰覆盖；外方正物量保留、公司质量量为0。在下方明确准备新用途候选，核当前政策、账户与真实普通根查询；数量等式不替执行准入。</p></div>
      <RecordBatchQualityWorkspace sourceOwner={s.owner} physicalBusiness={s.body}/>
      {selected&&<section className="conversion-batch-document" aria-label="源原件阅读"><h3 ref={docHeading} tabIndex={-1}>{document?'本地已登记角色原件':'原件当前不可读取'}</h3>{document?<><p>按私有owner、原角色、Schema版、当前issuer及原字节摘要核对。它是本地产品源，不替企业原件或正式授权。</p><pre>{document.bytes}</pre><details><summary>核对本地原引用</summary><OriginalFacts value={document.ref}/><pre>{JSON.stringify(document.ref,null,2)}</pre></details></>:<p>保原引用定位，issuer撤销/当前撤读后不继续显示旧正文，不换UUID重签。</p>}<button className="button" onClick={()=>update({selectedDocument:null})}>关闭原件阅读，保留输入</button></section>}
      <details className="conversion-batch-technical"><summary>查看11字段候选与本地源登记</summary><p>完整字段位置保留；本地整份资格规则已定；本例policyRevisionId与同帧qualityIntent来源尚未接合，NULL是欠证诊断，当前不是可执行的原生B。输入源三字段/quantity五字段已核，未生成正式结果。</p>{!hidden?<pre>{JSON.stringify({edition:view.edition,bodyCandidate:s.body,sourceRegistry:canRead?view.registry:null,sourceReservations:canRead?view.reservations:null,checked,qualityDraft,writeAdmission:false},null,2)}</pre>:<p>当前读取条件不展示原包正文。</p>}</details>
    </details>
  </section>;
}
