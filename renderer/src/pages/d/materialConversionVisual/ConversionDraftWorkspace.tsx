// @ts-nocheck — 视觉稿移植（八十六节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {conversionDraftCases} from './conversionDraftFixtures';
import {createConversionAuthor,conversionAuthorSource,conversionAuthorBusiness,conversionAuthorView,conversionBodyErrors,saveConversionAuthor,readConversionAuthorOriginal,setConversionAuthorCondition,conversionAuthorConditions,conversionAuthorRoles,conversionAuthorReleaseGaps} from './conversionDraftModel';
import './conversionDraft.css';

const initialize=()=>({active:'kg',cases:{kg:createConversionAuthor('kg')},selectedKey:null});
export default function ConversionDraftWorkspace({headingRef}){
  const [session,setSession]=useWorkspaceState('material-conversion.complete-author.v1',initialize);
  const s=session.cases[session.active],view=conversionAuthorView(s,session.selectedKey),source=conversionAuthorSource(s);
  const body=view.editable?s.body:view.record?.material.business.body;
  const errors=view.editable?conversionBodyErrors(s.body,source):[];
  const pending=Boolean(view.matches&&s.pending),unit=source?.balanceUnit.label||'原单位';
  const replace=next=>setSession(old=>({...old,cases:{...old.cases,[old.active]:next}}));
  const edit=(key,value)=>{if(!view.editable)return;setSession(old=>{const current=old.cases[old.active];return {...old,cases:{...old.cases,[old.active]:{...current,body:{...current.body,[key]:value}}}};});};
  const chooseCase=caseKey=>{const next=session.cases[caseKey]||createConversionAuthor(caseKey);setSession(old=>({...old,active:caseKey,cases:{...old.cases,[caseKey]:next},selectedKey:null}));};
  const save=()=>{if(!view.editable)return;const next=saveConversionAuthor(s);setSession(old=>({...old,cases:{...old.cases,[old.active]:next},selectedKey:null}));};
  const query=()=>{if(!view.canQuery)return;const next=readConversionAuthorOriginal(s);setSession(old=>({...old,cases:{...old.cases,[old.active]:next},selectedKey:null}));};
  const original=view.record;
  const technical=view.canReadBody?{
    displayedBusinessPreview:view.historical||pending?original?.material.business:conversionAuthorBusiness(s),
    selectedLocalOriginalRecord:original,currentPendingDescriptor:s.pending,sourceObservation:source,
    meaning:'页面预览/原包分开；无正式T、完整477 R、报告或真实签发。'
  }:null;
  return <section className="conversion-author surface" aria-label="独立转换完整编制">
    <header><div><small>独立转换承诺 · BUY04准确身份</small><h2 ref={headingRef} tabIndex={-1}>先准备完整转换草稿</h2><p>固定法人、场地、供方与平衡单位，选择结构化条款，再保存完整正文。计划不等实物已发、已加工或已回收。</p></div><span className="conversion-author-tag">编制中 · 不正式发布</span></header>
    <details className="conversion-author-route"><summary>查看本段办理路线与后继责任</summary><ol><li>协调岗核指定原对象、质量量纲和结构化条款。普通PDF只是原件，不能代已登记的条款解释。</li><li>填写完整九字段，保存或完整修订；未变不另存新版本。条款换版后保留旧原文。</li><li>回显未知时冻结当前原请求号与正文，只读回原尝试；读取撤回/缺源时保输入并交有权人员核查。</li><li>正式发布另核真实草稿T、校验报告、独立批准与冻结正文；仓储、质量和费用分别接后继任务。</li></ol></details>
    <div className="conversion-author-controls"><label>独立指定材料<select value={session.active} onChange={e=>chooseCase(e.target.value)}>{Object.entries(conversionDraftCases).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><label>编制中岗位<select value={s.role} onChange={e=>replace({...s,role:e.target.value})}>{Object.entries(conversionAuthorRoles).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><label>读取条件<select value={view.condition} onChange={e=>{const next=setConversionAuthorCondition(s,e.target.value);replace(next);}}>{Object.entries(conversionAuthorConditions).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label></div>
    <div className="conversion-author-progress"><strong>{!view.matches?'旧观察定位待核，不能推定当前状态':pending?'当前保存回显未知':s.history.length?`已有修订稿 v${s.history.at(-1).version}`:'尚无修订稿'}</strong><span>{view.historical?`正在查看历史v${original.version}，当前原尝试保持不变。`:view.canReadBody?s.notice:'当前岗位/读取条件不展示正文。保原输入、历史定位与未知键，不凭旧记录重建。'}</span>{s.pending&&<><small>{view.matches?'当前原请求号':'旧观察保留键（未核为当前）'}</small><code>{s.pending.key}</code></>}</div>
    {(s.history.length>0||s.pending)&&<div className="conversion-author-history"><label>查看本地历史原包<select value={session.selectedKey||''} onChange={e=>setSession(old=>({...old,selectedKey:e.target.value||null}))}><option value="">{view.matches?'返回当前编制 / 当前未决':'旧观察，只保定位'}</option>{s.history.map(r=><option key={r.key} value={r.key}>{view.matches?'原已读回':'旧观察已读回'} v{r.version}</option>)}{s.pending&&<option value={s.pending.key}>{view.matches?'当前未知':'旧观察未知'} v{s.pending.version}</option>}</select></label>{session.selectedKey&&<button className="button" onClick={()=>setSession(old=>({...old,selectedKey:null}))}>返回当前编制</button>}</div>}
    {body&&view.canReadBody?<div className="conversion-author-body">
      <div className="conversion-author-association"><strong>本例法人A · 一厂 · 加工商B</strong><span>独立转换不绑定生产工序。原平衡单位 {unit}，不按显示名称换算计划量。</span><small>尚无实物时不填零；计划与实际发出分开核。完整字段和原定位可在原包中核对。</small></div>
      <div className="conversion-author-fields"><label>转换单号<input disabled={!view.editable} value={body.orderNo} onChange={e=>edit('orderNo',e.target.value)}/></label><label>转换计划投入（{unit}）<input disabled={!view.editable} inputMode="decimal" value={body.plannedInputQuantity} onChange={e=>edit('plannedInputQuantity',e.target.value)}/></label><label>转换交期<input disabled={!view.editable} type="date" value={body.dueOn} onChange={e=>edit('dueOn',e.target.value)}/></label><label>原平衡单位<select disabled value={body.balanceUomId}><option value={body.balanceUomId}>{unit} · 本例固定质量单位</option></select></label></div>
      <label>结构化转换条款版本<select disabled={!view.editable} value={body.terms?.documentRevisionId||''} onChange={e=>{const terms=source?.terms.find(t=>t.reference.documentRevisionId===e.target.value);if(terms)edit('terms',structuredClone(terms.reference));}}>{!body.terms&&<option value="">必要条款尚未取得</option>}{source?.terms.map(t=><option key={t.reference.documentRevisionId} value={t.reference.documentRevisionId}>{t.label} · {t.role==='ordinary_pdf'?'普通文件角色，不能代条款':'固定解释'}</option>)}</select></label>
      {body.terms&&<details className="conversion-author-terms"><summary>核对固定条款原引用（待发行）</summary><code>{body.terms.documentRevisionId}</code><code>{body.terms.sha256}</code><p>Schema版、文档版、原字节摘要三者共同定位。尚须真实角色解码、内容用途及关联核验；不因引用形状正确就授信任。</p></details>}
      {view.dirty&&!pending&&!view.historical&&<div className="conversion-author-warning" role="status">正文或条款有未保存变化；旧校验/批准不覆盖当前内容。</div>}
      {errors.length>0&&<div className="conversion-author-errors" role="status">{errors.map(error=><p key={error}>{error}</p>)}</div>}
      <div className="conversion-author-actions"><span>{view.historical?'历史原包只读，不改当前编制。':pending?'冻结当前原包，只核同键。':'保存完整材料，不创建正式转换单。'}</span><button className="button" disabled={!view.canQuery} onClick={query}>只读回当前原请求号</button><button className="button primary" disabled={!view.editable||errors.length>0} onClick={save}>{s.history.length?'保存完整修订':'保存完整新稿'}</button></div>
    </div>:<div className="conversion-author-withheld"><strong>正文当前不可展示</strong><p>协调岗处理草稿与条款；仓储接力沿实际发出/回收任务核物料。当前无权、缺源或原会话丢失时，保原请求号，不从历史归档重新签发。</p><button className="button" disabled={!view.canQuery} onClick={query}>只读回当前原请求号</button></div>}
    {view.canReadBody&&<><details className="conversion-author-gaps"><summary>正式发布前还缺什么</summary><ul>{conversionAuthorReleaseGaps(s).map(gap=><li key={gap}>{gap}</li>)}</ul><p>这里不生成报告、批准或未来转换单。发布与后继实物、质量、费用分别核真实效力。</p></details><details className="conversion-author-technical"><summary>准确九字段及原包</summary><p>displayedBusinessPreview是当前候选；selectedLocalOriginalRecord保原保存输入。当前修订预览的CAS包装不代表它已另存一版。</p><pre>{JSON.stringify(technical,null,2)}</pre></details></>}
  </section>;
}
