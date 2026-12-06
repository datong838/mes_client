// @ts-nocheck — 视觉稿移植（八十六节）
import React,{useRef} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {subcontractDraftCases,subcontractDraftConditions,subcontractDraftUnits,subcontractDraftInitial,subcontractDraftAccess,subcontractDraftSource,subcontractDraftBudget,subcontractDecimal,subcontractDraftPayload,subcontractDraftBusiness,subcontractDraftErrors,subcontractDraftWarnings,subcontractReleaseGaps,setSubcontractDraftCondition,saveSubcontractDraft,readSubcontractDraftOriginal} from './subcontractDraftModel';
import './subcontractDraft.css';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';
const modes={desktop:'专业桌面',web:'Web',touch:'触摸',mobile:'移动',management:'管理',device:'设备观察'};
const roles={author:'委外编制岗',reviewer:'独立商业审阅岗',warehouse:'仓储交接岗',manager:'委外协调岗',device:'设备观察岗'};
const unitNames=Object.fromEntries(Object.entries(subcontractDraftUnits).map(([name,id])=>[id,{kg:'kg',t:'t',piece:'件',m:'m'}[name]]));
const friendlyGap=g=>g.includes('完整477 R')?'当前保存只是本地材料，尚未形成正式受控草稿及完整业务回执。':g.includes('writer/final')?'完整来源、当前校验、独立批准与最终办理前置尚未齐备。':g.includes('真实签发只核')?'签发基于已冻结的完整稿；签发后仓储与财务仍分别办理。':g;
const short=id=>id?'…'+id.slice(-4):'未取得';
export default function SubcontractDraftWorkspace({embedded=false}){
 const[expanded,setExpanded]=useWorkspaceState('Q4.P13.01.author.expanded',false);
 const[books,setBooks]=useWorkspaceState('Q4.P13.01.author.books.v1',()=>Object.fromEntries(Object.keys(subcontractDraftCases).map(k=>[k,subcontractDraftInitial(k)])));
 const[caseKey,setCaseKey]=useWorkspaceState('Q4.P13.01.author.case','planned');
 const[role,setRole]=useWorkspaceState('Q4.P13.01.author.role','author');
 const[mode,setMode]=useWorkspaceState('Q4.P13.01.author.mode','desktop');
 const[showGaps,setShowGaps]=useWorkspaceState('Q4.P13.01.author.gaps',false);
 const gapRef=useRef(null),s=books[caseKey],access=subcontractDraftAccess(s),source=subcontractDraftSource(s),budget=subcontractDraftBudget(s);
 const verified=access.hasOwner&&access.cursorMatches,canRead=verified&&['ready','lost'].includes(access.condition),canSeeCommercial=role!=='warehouse'&&role!=='device'&&mode!=='device';
 const head=s.history.at(-1),pending=verified?s.pending:null,selected=s.selectedVersion?s.history.find(r=>r.version===s.selectedVersion):null,historical=Boolean(selected&&(pending||selected.version!==head?.version)),record=historical?selected:head;
 const canWrite=canRead&&canSeeCommercial&&role==='author'&&!['management','device'].includes(mode)&&!pending&&!historical;
 const canQuery=canRead&&canSeeCommercial&&!historical&&access.condition==='ready'&&Boolean(pending);
 const store=result=>setBooks(previous=>({...previous,[caseKey]:result}));
 const edit=(key,value)=>setBooks(previous=>({...previous,[caseKey]:{...previous[caseKey],form:{...previous[caseKey].form,[key]:value},notice:''}}));
 const errors=canRead&&canSeeCommercial?subcontractDraftErrors(s):[],warnings=canRead?subcontractDraftWarnings(s):[],gaps=canRead?subcontractReleaseGaps(s):['原会话或当前读取范围不可验证，保留旧观察，不从归档重建。'];
 const dirty=canRead&&!pending&&Boolean(head)&&gaps.some(x=>x.includes('未保存变更')),oldObservationKey=s.pending?.key||s.history.at(-1)?.key;
 const save=()=>{if(!canWrite)return;const next=saveSubcontractDraft(s,{expectedLatest:head?.version??null});store({...next,selectedVersion:null});};
 const showReady=()=>{setShowGaps(true);requestAnimationFrame(()=>gapRef.current?.focus());};
 const readOriginal=()=>{if(!canQuery)return;const next=readSubcontractDraftOriginal(s);store(next);};
 return <section className={`subcontract-draft-author sub-draft-mode-${mode}`} aria-label="工序委外完整编制">
  <header className="sub-draft-heading"><div><small>BUY-03 · 工序委外编制与独立审阅</small><h2>工序委外单编制</h2><p className="ui-hint">编制 → 核完整来源与独立批准 → 签发委外承诺 → 仓储真实发出、直交与回收 → 质量及财务接手。</p></div>{!embedded&&<button className="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'收起完整编制':'展开工序完整编制'}</button>}</header>
  {(embedded||expanded)&&<div className="sub-draft-content">
   <p className="sub-draft-current-view">当前岗位：{roles[role]} · 当前端：{modes[mode]} · {subcontractDraftCases[caseKey]} · {subcontractDraftConditions[access.condition] || "来源待核"}</p><details className="sub-draft-display-settings" open={!embedded}><summary>切换案例、岗位或端视图</summary><div className="sub-draft-toolbar">
    <label>工序委外案例<select value={caseKey} onChange={e=>setCaseKey(e.target.value)}>{Object.entries(subcontractDraftCases).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    <label>合成责任视图<select value={role} onChange={e=>setRole(e.target.value)}>{Object.entries(roles).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    <label>端视图<select value={mode} onChange={e=>setMode(e.target.value)}>{Object.entries(modes).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    <label>案例场景条件<select value={access.hasOwner?access.condition:'missing'} onChange={e=>store(setSubcontractDraftCondition(s,e.target.value))}>{Object.entries(subcontractDraftConditions).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
   </div></details>
   <details className="sub-draft-boundary"><summary>查看资料说明</summary><p>独立指定材料，不借用独立代表流程的“已签发”。端、岗位与条件选择只演练阅读和办理边界，不授企业权限。此处保存不产生正式委外单、库存、质量放行或付款。</p></details>
   {!canRead?<div role="status" className="sub-draft-warning"><strong>原材料当前不可核读</strong><p>{!access.hasOwner?'原会话私有依据已不可验证，旧记录不能作为本次事实重建。':!access.cursorMatches?'原公开观察与当前私有头不符，保留当前尝试，不回退版本。':subcontractDraftConditions[access.condition]}</p>{oldObservationKey&&<p>旧观察中的原提交编号：<code>{oldObservationKey}</code>。仅作定位，不冒当前可查询或已恢复。</p>}<p>输入与历史保留在本会话观察中；不清键、不换键重存、不导入归档回执。恢复读取条件不等恢复企业资格。</p></div>:<>
    {canSeeCommercial&&<section className="sub-draft-business"><h3>委外单明细</h3><p>业务资料 · 工序委外 · 协议第{source.agreementRevision.expectedVersion}版</p><div className="sub-draft-business-scroll"><table><thead><tr><th>委托数量</th><th>约定交期</th><th>加工价格</th><th>计价依据</th></tr></thead><tbody><tr><td>{s.form.quantity||"待填写"} {unitNames[s.form.quantityUomId]||"单位待核"}</td><td>{s.form.dueOn||"待填写"}</td><td>{s.form.priceState==='pending'?'价格待定':`${s.form.unitPrice||'待填写'} ${s.form.currencyCode} / ${unitNames[s.form.priceUomId]||'单位待核'}`}</td><td>{({per_uom:"按所选单位",per_piece:"按件",per_weight:"按重量",per_length:"按长度"})[s.form.priceBasis]||"待核"}</td></tr></tbody></table></div><p>下方可填写委托数量、交期和价格；明细随填写更新。</p><p className="ui-hint">修订≠原单作废：修订保留原草稿版本与内容摘要并生成完整新版本，已签发的原委外单及其已发生的发出、回收、质量与付款事实不受影响。</p></section>}
    <div className="sub-draft-summary">
     <article><small>固定工序 · 第{source.attemptNo}轮</small><strong>{source.plannedQuantity} {unitNames[source.quantityUomId]}</strong><span>本例计划量；固定规格{short(source.fixedSpecRevisionId)}，路线{short(source.fixedRouteRevisionId)}</span></article>
     <article><small>当前本例共同委托 / 剩余</small><strong>{subcontractDecimal(budget.committed)} / {subcontractDecimal(budget.remaining)} {unitNames[source.quantityUomId]}</strong><span>仅此指定同工序观察；原轮次、能力和库存不混入</span></article>
     <article><small>实物与质量观察</small><strong>{source.physical?`${source.physical.quantity} ${unitNames[source.physical.uomId]}`:'未取得实物观察'}</strong><span>{source.physical?`可用观察${source.physical.qualityAvailable}，受限${source.physical.qualityRestricted}；不等本次可发量`:'未知保NULL；不填0，不为编制先虚造收货'}</span></article>
    </div>
    <details className="sub-draft-source"><summary>查看固定工程、协议与共同委托来源</summary>
     <dl><div><dt>固定工序 / 观察版本</dt><dd>{source.workOperation.id} / {source.workOperation.expectedVersion}</dd></div><div><dt>生产单 / 固定工步</dt><dd>{source.productionOrderId} / {source.fixedRouteStepId}</dd></div><div><dt>固定规格 / 最新发布观察</dt><dd>{source.fixedSpecRevisionId} / {source.latestPublishedSpecRevisionId}；不自动替换</dd></div><div><dt>工序准入 / 当前供方</dt><dd>{source.operationStatus}；允许委外={String(source.allowSubcontract)}；供方{source.supplierQualification.status}，委外资格={String(source.supplierQualification.subcontractorEnabled)}</dd></div><div><dt>协议 / 生命周期观察</dt><dd>{source.agreementRevision.id} / {source.agreementRevision.expectedVersion}；{source.agreement.state}</dd></div>
     {canSeeCommercial&&<div><dt>原协议价 / 币 / 计价单位</dt><dd>{source.agreement.sourcePrice} {source.agreement.sourceCurrency}/{unitNames[source.agreement.priceUomId]}；八位原值不被本次四位价覆盖</dd></div>}
     <div><dt>能力 / 周期 / 含辅料价</dt><dd>正常{source.agreement.normalCapacity}，最大{source.agreement.maximumCapacity} {unitNames[source.agreement.capacityUomId]} / {source.agreement.capacityPeriodDays}日；含辅料价={String(source.agreement.auxIncluded)}。能力不等预约，含价不等实供耗。</dd></div><div><dt>原有效窗</dt><dd>{source.agreement.validFrom} 至 {source.validityEndKind==='no_expiry'?'明示无期，仍须政策':source.validityEndKind==='unknown'?'止日未取得':source.agreement.validUntil+'（不含）'}</dd></div><div><dt>共同委托观察</dt><dd>{source.jointCommitments.map(x=>`${x.observationKey}：${x.quantity} ${unitNames[x.uomId]}`).join('；')}</dd></div>
     {source.priorAttemptObservations&&<div><dt>原轮次另列</dt><dd>{source.priorAttemptObservations.map(x=>`第${x.attemptNo}轮${x.quantity} ${unitNames[x.uomId]}，不计本轮`).join('；')}</dd></div>}
     {canSeeCommercial&&source.measurementEvidence&&<div><dt>固定计量观察</dt><dd>{source.measurementEvidence.quantity}件 / {source.measurementEvidence.weight}kg；{source.measurementEvidence.scope}。仅原指定分量，不外推。</dd></div>}
     {canSeeCommercial&&source.currencyEvidence&&<div><dt>固定换币观察</dt><dd>{source.currencyEvidence.from}→{source.currencyEvidence.to}，{source.currencyEvidence.rate}；{source.currencyEvidence.effectiveAt}；{source.currencyEvidence.scope}</dd></div>}
     </dl><p>{source.provenance} 截点：{source.businessCut}。真实内容版、主体、报告与批准仍待接合。</p>
    </details>
    <div className="sub-draft-status" role="status"><strong>{pending?`当前本地最新尝试v${pending.record.version}，回显未知`:head?`已保存草稿v${head.version}`:'尚未保存本地稿'}</strong><span>{pending?`原提交编号${pending.key}；已有回显${head?'v'+head.version:'无'}，不能把前版当最新`:head?'原提交编号'+head.key:'先核完整材料；不是已签发委外承诺'}</span></div>
    {dirty&&<p className="sub-draft-dirty" role="status">当前编辑有未保存变更；已回显v{head.version}不覆盖这份输入。先保存完整修订，再重新核对签发前置。</p>}
    {pending&&<div className="sub-draft-warning"><p>当前完整原包已冻结。只核本次原提交编号，不新增修订，不换nonce。恢复当前读取条件后才能查询原结果。</p>{canSeeCommercial?<><button className="button" disabled={!canQuery} onClick={readOriginal}>沿当前原提交编号核本地结果</button>{historical&&<p>当前为历史只读，先返回当前编制，再核本次未决。</p>}</>:<p>本责任视图不核读商业原包；保原提交编号交给获权原岗，不清当前未决。</p>}</div>}
    {s.history.length>0&&<div className="sub-draft-history" aria-label="本地版本历史"><button className="button" aria-pressed={!historical} onClick={()=>store({...s,selectedVersion:null})}>返回当前编制</button>{s.history.map(r=><button className="button" key={r.key} aria-pressed={selected?.version===r.version} onClick={()=>store({...s,selectedVersion:r.version})}>v{r.version} {r.version===head?.version?(pending?'已有回显':'当前已存草稿'):'历史只读'}</button>)}</div>}
    {historical?<section className="sub-draft-history-view"><h3>v{record.version}历史只读</h3><p>选择历史不覆盖当前输入、最新尝试或原未决。原业务日{record.material.business.businessDate}。</p>{canSeeCommercial?<p>原原因：{record.material.business.reason}</p>:<p>本视图裁去历史商业原因和完整原件，只读当前允许的范围信息。</p>}<p>委托{record.material.business.payload.quantity.value} {unitNames[record.material.business.payload.quantity.uomId]}；正式委外、实物、质量放行与付款效力均为否。</p>{canSeeCommercial&&<details><summary>查看此历史完整业务与来源</summary><OriginalFacts value={record}/><pre>{JSON.stringify(record,null,2)}</pre></details>}</section>:canSeeCommercial?<form className="sub-draft-form" onSubmit={e=>{e.preventDefault();save();}}>
     <fieldset disabled={!canWrite}><legend>工序委外数量与价格</legend><div className="sub-draft-fields">
      <label>业务日期<input type="date" value={s.form.businessDate} onChange={e=>edit('businessDate',e.target.value)}/></label><label>约定交期<input type="date" value={s.form.dueOn} onChange={e=>edit('dueOn',e.target.value)}/></label>
      <label>本次委托量<input inputMode="decimal" value={s.form.quantity} onChange={e=>edit('quantity',e.target.value)}/></label><label>委托数量单位<select value={s.form.quantityUomId} onChange={e=>edit('quantityUomId',e.target.value)}>{Object.entries(subcontractDraftUnits).map(([name,id])=><option key={id} value={id}>{unitNames[id]}</option>)}</select></label>
      <label>加工价格状态<select value={s.form.priceState} onChange={e=>edit('priceState',e.target.value)}><option value="confirmed">拟采用加工价 / 仍待独立批准</option><option value="pending">价格待定 / 单价和税率暂缺</option></select></label><label>加工计价币种<select value={s.form.currencyCode} onChange={e=>edit('currencyCode',e.target.value)}>{['CNY','USD','EUR'].map(x=><option key={x}>{x}</option>)}</select></label>
      {s.form.priceState==='confirmed'&&<><label>拟成交单价<input inputMode="decimal" value={s.form.unitPrice} onChange={e=>edit('unitPrice',e.target.value)}/></label><label>加工费税率<input inputMode="decimal" value={s.form.taxRate} onChange={e=>edit('taxRate',e.target.value)}/></label></>}
      <label>本次计价单位<select value={s.form.priceUomId} onChange={e=>edit('priceUomId',e.target.value)}>{Object.entries(subcontractDraftUnits).map(([name,id])=><option key={id} value={id}>{unitNames[id]}</option>)}</select></label><label>计价依据<select value={s.form.priceBasis} onChange={e=>edit('priceBasis',e.target.value)}><option value="per_uom">按所选单位</option><option value="per_piece">按件</option><option value="per_weight">按重量</option><option value="per_length">按长度</option></select></label><label>单价是否含税<select value={s.form.taxBasis} onChange={e=>edit('taxBasis',e.target.value)}><option value="exclusive">未税价</option><option value="inclusive">含税价</option></select></label>
     </div><label>委外单编制说明<textarea value={s.form.reason} onChange={e=>edit('reason',e.target.value)}/></label></fieldset>
     <details className="sub-draft-source"><summary>预览本次委外单</summary><div aria-live="polite"><dl><div><dt>工序计划量</dt><dd>{source.plannedQuantity} {unitNames[source.quantityUomId]} · 第{source.attemptNo}轮</dd></div><div><dt>委外协议</dt><dd>第{source.agreementRevision.expectedVersion}版</dd></div><div><dt>委托数量</dt><dd>{s.form.quantity||'待填写'} {unitNames[s.form.quantityUomId]||'单位待核'}</dd></div><div><dt>约定交期</dt><dd>{s.form.dueOn||'待填写'}</dd></div><div><dt>加工价格</dt><dd>{s.form.priceState==='pending'?'价格待定':`${s.form.unitPrice||'待填写'} ${s.form.currencyCode} / ${unitNames[s.form.priceUomId]||'单位待核'} · ${s.form.taxBasis==='inclusive'?'含税':'未税'} · 税率 ${s.form.taxRate||'待填写'}`}</dd></div><div><dt>计价依据</dt><dd>{({per_uom:"按所选单位",per_piece:"按件",per_weight:"按重量",per_length:"按长度"})[s.form.priceBasis]||"待核"}</dd></div><div><dt>编制说明</dt><dd>{s.form.reason||'待填写'}</dd></div></dl><p>当前为填写内容，尚未签发委外单。</p></div></details>
     {s.form.priceState==='pending'&&<p>待价业务原文中，单价与税率明确为NULL；旧输入留在本地，不以0补价或结清。</p>}
     {errors.length>0&&<ul className="sub-draft-errors" aria-label="完整输入格式与范围缺项">{errors.map(x=><li key={x}>{x}</li>)}</ul>}
     <div className="sub-draft-actions"><button className="button primary" type="submit" disabled={!canWrite}>保存委外单草稿（保存）</button><button className="button" type="button" onClick={showReady}>查看签发条件与后续责任</button></div>
     <p>只保存完整本地筹备材料。格式可保存不代表来源齐全、商业获准或正式校验通过；下列缺项不会因保存变成许可。</p>
    </form>:<div className="sub-draft-boundary"><strong>本视图只接手范围与实物责任</strong><p>商业价税及完整原件按当前用途裁剪；此处不展示价税输入、完整B或商业原包，也不提供编制签发。</p><button className="button" onClick={showReady}>查看交接前置与下一责任</button></div>}
    <div className="sub-draft-warnings"><h3>范围、来源与当前用途说明</h3><ul>{warnings.map(x=><li key={x}>{x}</li>)}</ul></div>
    {showGaps&&<section className="sub-draft-readiness" tabIndex={-1} ref={gapRef}><h3>签发前置与下一责任</h3><ul>{gaps.map((x,i)=><li key={i}>{friendlyGap(x)}</li>)}</ul><p>编制岗补齐固定材料；独立商业审阅岗核确切正文与当前依赖；签发只形成委外承诺。仓储另核真实发出、直交、在外保管与分次回收，质量和财务各办自己的事实。</p></section>}
    {canSeeCommercial&&<details className="sub-draft-technical"><summary>查看完整B字段、原包与效力边界</summary><pre>{JSON.stringify({displayedBusinessPreview:historical?record.material.business:subcontractDraftBusiness(s),previewPurpose:historical?'所选历史原B，只读':'下一次保存意图预览；已保存原B在latestAcknowledged.material.business，未决原B在currentPending.record.material.business',latestAcknowledged:head||null,currentPending:pending,sourceObservations:source,localOnly:true,formalEffects:false},null,2)}</pre></details>}
   </>}
   {canRead&&s.notice&&<p className="sub-draft-notice" role="status">{s.notice.replace("本地完整材料", "委外单草稿")}</p>}
   <footer>本页是本地工作区。六种端视图不等六端验收；设备观察与管理视图不因切换布局获得商业执行权。既有协议与实物流转仍按独立代表案例分别办理。</footer>
  </div>}
 </section>;
}
