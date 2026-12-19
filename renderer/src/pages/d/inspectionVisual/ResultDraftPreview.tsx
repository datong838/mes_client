// @ts-nocheck — 视觉稿移植（八十九节）
import React,{useEffect,useRef,useState} from 'react';
import './original-value-receive.css';

const roleNames={reader:'资料读取岗',responsible:'缺测责任声明岗',inspector:'检查准备岗'};
const numbers={S1:'1',S4:'2',S5:'3',S2:'4',S3:'5'};
const control={width:'100%',minHeight:42,padding:9,border:'1px solid #ccd6ea',borderRadius:6,font:'inherit',background:'white',color:'#2a3850'};
const candidateKey=c=>JSON.stringify([c.inputRevisionId,c.recordKey]);
const short=x=>typeof x==='string'?x.slice(0,12):'未提供';
const valueText=m=>m?.valueKind==='numeric'?(Object.hasOwn(m,'numericValue')?m.numericValue:m.signedNumericValue):m?.valueKind==='boolean'?String(m.booleanValue):m?.valueKind==='text'?m.textValue:m?.valueKind==='evidence'?`证据原件 ${m.evidenceRevisionIds?.length??'未核'} 项`:'未提供原值';
const proposed=p=>({kind:'',candidate:'',missingId:'',clientObservationKey:p.label?`draft-${p.label}`:'',sampleNo:numbers[p.label]??''});
function sampleNumber(text){
  if(!/^[1-9][0-9]*$/.test(text))throw Error('本集样本编号须为正整数原文，不接受小数、指数或前导零。');
  const n=JSON.parse(text);if(!Number.isSafeInteger(n))throw Error('本集样本编号超出安全整数范围。');return n;
}
const declarationContentFields=['reasonCode','reason','attemptedAt','clientObservationKey','sampleNo'];
function parseSubmittedDeclaration(record){
  if(record?.submittedDraftNotReceipt!==true||typeof record.key!=='string'||!record.key||typeof record.json!=='string')return null;
  try{const draft=JSON.parse(record.json),fields=['pieceId',...declarationContentFields];
    if(!draft||typeof draft!=='object'||Array.isArray(draft)||Object.keys(draft).length!==fields.length||!fields.every(k=>Object.hasOwn(draft,k)))return null;
    if(typeof draft.pieceId!=='string'||!draft.pieceId||!declarationContentFields.slice(0,4).every(k=>typeof draft[k]==='string')||!Number.isSafeInteger(draft.sampleNo)||draft.sampleNo<1)return null;
    return{key:record.key,json:record.json,draft};
  }catch{return null;}
}
function synchronizeMissingForms(forms,view){
  if(view?.readable!==true)return forms;
  let next=forms;
  const replace=(pieceId,value)=>{if(next===forms)next={...forms};next[pieceId]=value;};
  const sent=parseSubmittedDeclaration(view.submittedDeclarationDraft);
  if(sent&&(view.pieces??[]).some(p=>p.pieceId===sent.draft.pieceId)&&!Object.hasOwn(next,sent.draft.pieceId)){
    const d=sent.draft;replace(d.pieceId,{key:sent.key,reasonCode:d.reasonCode,reason:d.reason,attemptedAt:d.attemptedAt,clientObservationKey:d.clientObservationKey,sampleNo:String(d.sampleNo),status:'unknown',sentJson:sent.json,recoveredSubmittedDraft:true});
  }
  const proofs=[...(view.lastDeclaration?[view.lastDeclaration]:[]),...(view.declarationLookup?[view.declarationLookup]:[])];
  for(const [pieceId,form]of Object.entries(next)){
    if(!form.sentJson)continue;
    let draft;try{draft=JSON.parse(form.sentJson);}catch{continue;}
    const matching=proofs.filter(p=>p.key===form.key),completed=matching.filter(p=>p.state==='completed'||p===view.lastDeclaration);
    let accepted=null,conflict=matching.some(p=>p.state==='content_conflict');
    for(const proof of completed){
      const actual=(view.missingOriginals??[]).find(x=>x.id===proof.inputId&&x.pieceId===pieceId);
      const fieldsMatch=actual&&draft.pieceId===pieceId&&declarationContentFields.every(k=>Object.hasOwn(draft,k)&&Object.hasOwn(actual.item??{},k)&&draft[k]===actual.item[k]);
      if(proof.contentMatches===true&&fieldsMatch)accepted={actual,proof};
      else if(proof.contentMatches===true&&actual&&!fieldsMatch)conflict=true;
    }
    if(conflict){if(form.status!=='content_conflict')replace(pieceId,{...form,status:'content_conflict'});}
    else if(accepted){if(form.status!=='accepted'||form.inputId!==accepted.actual.id)replace(pieceId,{...form,status:'accepted',inputId:accepted.actual.id,receiptId:accepted.proof.receiptId});}
    // GET not_found/missing content proof never unlocks or clears a sent draft.
  }
  return next;
}
function draftIssueText(issue){
  const messages={PIECE_DECLARATION_MISSING:'该实样尚未明确选择真实原值或完整缺测声明。',USE_CHOICE_MISSING:'尚有原用途未明确选择动作与理由。',DUPLICATE_SAMPLE_NO:'本集观察编号重复，请按同一特性全局核对。',DUPLICATE_CLIENT_KEY:'本集观察关联键重复，已测与缺测条目须一并核对。',CHOICE_OBSERVATION_PARENT:'用途选中的观察不属于同一实样，请重核原件。',CHOICE_KIND:'用途动作与本集观察种类不一致。',UNKNOWN_CANNOT_MEASURE:'原物理来源仍待核，不能当作已测原值。',NUMERIC_DOMAIN:'原数字段与固定特性的数域不一致，请保原文核来源。',VALUE_PHYSICAL_PARENT:'原值与该件原效果或完整用途覆盖不一致。',CHARACTERISTIC_SOURCE_REQUIRED:'尚缺实际固定特性来源，不能从数值猜数域。'};
  return messages[issue.code]??(String(issue.code??'').startsWith('ORIGINAL_SCHEMA_')?'原合同字段尚未符合要求，请核本次原资料与完整编装输入。':'尚有字段、来源或关联关系未核齐，请按原资料补齐后重新编装。');
}
function JsonPages({value,title}){
  const[page,setPage]=useState(0);useEffect(()=>setPage(0),[value]);
  const text=JSON.stringify(value,null,2),spans=[];
  for(let start=0;start<text.length;){let end=Math.min(start+40000,text.length);if(end<text.length&&/[\uD800-\uDBFF]/.test(text[end-1])&&/[\uDC00-\uDFFF]/.test(text[end]))end++;spans.push({start,end});start=end;}
  const index=Math.min(page,spans.length-1),span=spans[index]??{start:0,end:0};
  return <details className="qvalue-original"><summary>{title}</summary><p>完整JSON共{text.length}个UTF-16字符单位 · 第{index+1}/{spans.length}页。分页不截掉字段、不改变原字节或摘要。</p><nav><button disabled={index<=0} onClick={()=>setPage(index-1)}>上一页</button><button disabled={span.end>=text.length} onClick={()=>setPage(index+1)}>下一页</button></nav><pre>{text.slice(span.start,span.end)}</pre></details>;
}

function normalizedPreparationCommand(view,key,attempt,acknowledged){
  const n=view?.normalizedPreparation,c=view?.compiled;
  if(view?.readable!==true||n?.readable!==true||view.role!=='inspector'||n.schemaState!=='active_LOCAL'||c?.draftComplete!==true||c.sourceCurrent!==true||c.stale===true)throw Error('须由检查准备岗核当前完整编装稿与规范准备来源。');
  if(typeof n.compiledBasisDigest!=='string'||!/^[0-9a-f]{64}$/.test(n.compiledBasisDigest)||typeof view.revision!=='string')throw Error('当前编装依据尚未完整取得。');
  if(typeof key!=='string'||!key.trim()||[...key].length>128||acknowledged!==true)throw Error('请明确原请求键，并确认针对上次实际编装稿准备。');
  if(attempt&&(attempt.key!==key||attempt.basis!==n.compiledBasisDigest))throw Error('原请求号已绑定原编装稿；保留原准备历史，另立未发送草稿后再办理。');
  return {type:'prepareNormalizedDraft',key,expectedRevision:view.revision,expectedCompiledBasisDigest:n.compiledBasisDigest,acknowledged:true};
}
function readablePrepared(view){
  const n=view?.normalizedPreparation,p=n?.prepared;
  return view?.readable===true&&n?.readable===true&&p?.preparedDataOnly===true&&p.frame?.preparedDataOnly===true&&typeof p.key==='string'&&p.frame.key===p.key&&p.frame.nativeRequest?.idempotencyKey===p.key?p:null;
}

export default function ResultDraftPreview(){
  const[view,setView]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[localIssues,setLocalIssues]=useState([]);
  const[diagnostic,setDiagnostic]=useState('');
  const[original,setOriginal]=useState(null),[byPiece,setByPiece]=useState({}),[byUse,setByUse]=useState({});
  const[missingPiece,setMissingPiece]=useState(''),[missingForms,setMissingForms]=useState({});
  const[submission,setSubmission]=useState({businessDate:'',inspectedAt:'',reason:''}),[ack,setAck]=useState(false),[compileInput,setCompileInput]=useState(null);
  const[normalizedKey,setNormalizedKey]=useState(''),[normalizedAck,setNormalizedAck]=useState(false),[normalizedAttempt,setNormalizedAttempt]=useState(null),[normalizedIssue,setNormalizedIssue]=useState('');
  const normalizedHydrated=useRef(false);
  const inflight=useRef(false),readable=view?.readable===true;
  const token=document.querySelector('meta[name="local-prototype-key"]')?.content;
  const pieces=readable?(view.pieces??[]):[],candidates=readable?(view.candidates??[]):[],missingOriginals=readable?(view.missingOriginals??[]):[];
  const canCommand=readable&&!busy&&typeof view?.revision==='string'&&view.sourceRevision!==undefined;
  const canDeclare=canCommand&&view.role==='responsible'&&!!view.responsibility;
  const canCompile=canCommand&&view.role==='inspector'&&!!view.inspector;

  const normalized=readable?view?.normalizedPreparation:null,normalizedReadable=normalized?.readable===true;
  const prepared=readablePrepared(view);
  let normalizedReady=false;
  try{normalizedPreparationCommand(view,normalizedKey,normalizedAttempt,normalizedAck);normalizedReady=true;}catch{}

  async function request(type,extra={}){
    if(inflight.current)return null;inflight.current=true;setBusy(true);setError('');setDiagnostic('');setOriginal(null);
    try{
      const response=await fetch(type==='view'?'/api/draft/view':'/api/draft/command',{method:type==='view'?'GET':'POST',headers:{'Content-Type':'application/json','X-Local-Prototype-Key':token},...(type==='view'?{}:{body:JSON.stringify(type==='prepareNormalizedDraft'?extra:{type,expectedRevision:view?.revision,expectedSourceRevision:view?.sourceRevision,...extra})})});
      const reply=await response.json(),next=reply.view??(type==='view'?reply:null);if(next)setView(next);
      if(!response.ok||reply.ok===false){const messages={revision_conflict:'页面观察已变化。字段已保留，请重读并核对本次来源后再办理。',source_revision_conflict:'实际来源已变化。原选择与填写仍保留，须重新核同一来源。',command_rejected:'当前来源或职责未允许本次操作。保留原资料与原声明键，按缺项核对。',invalid_command:'本次输入未完整形成；已保留字段，请核完整原合同。',source_unavailable:'当前来源不可核。已发送原稿与键保留，先重读来源，不另发新稿。'};setError(messages[reply.error]??'本次尚未确认；保留原请求号与原资料，重新核当前来源及责任后继续。');setDiagnostic(JSON.stringify({code:reply.error??null,message:reply.message??null,declarationLookup:reply.view?.readable===true?reply.view?.declarationLookup??null:null},null,2));return reply;}
      if(type==='readOriginal'&&next?.readable!==false)setOriginal(reply.result??reply.original??null);
      return reply;
    }catch(e){
      setError('连接或回执不确定。字段和已发送原稿已保留；重新读取后核同一声明原请求号，不另建一次。');
      setView(current=>current?{...current,readable:false}:current);return null;
    }finally{inflight.current=false;setBusy(false);}
  }
  useEffect(()=>{request('view');},[]);
  useEffect(()=>{setAck(false);if(!readable)setOriginal(null);},[view?.sourceRevision,readable]);
  useEffect(()=>{
    if(!readable)return;
    const sent=parseSubmittedDeclaration(view.submittedDeclarationDraft);
    const recoverable=sent&&(view.pieces??[]).some(p=>p.pieceId===sent.draft.pieceId)&&!Object.hasOwn(missingForms,sent.draft.pieceId);
    setMissingForms(current=>synchronizeMissingForms(current,view));
    if(recoverable)setMissingPiece(current=>current||sent.draft.pieceId);
  },[view,readable]);

  useEffect(()=>{
    setNormalizedAck(false);
  },[view?.sourceRevision,view?.role,readable,normalizedReadable,normalized?.compiledBasisDigest]);
  useEffect(()=>{
    if(!prepared)return;
    if(!normalizedHydrated.current){
      normalizedHydrated.current=true;
      if(!normalizedKey&&!normalizedAttempt){setNormalizedKey(prepared.key);setNormalizedAttempt({key:prepared.key,basis:prepared.compiledBasisMatches===true?normalized.compiledBasisDigest:null,observed:true});}
    }
    setNormalizedAttempt(old=>old?.key===prepared.key&&!old.observed?{...old,observed:true}:old);
  },[view]);
  async function prepareNormalized(){
    if(busy)return;setNormalizedIssue('');
    let command;try{command=normalizedPreparationCommand(view,normalizedKey,normalizedAttempt,normalizedAck);}catch(e){setNormalizedIssue(e.message);return;}
    normalizedHydrated.current=true;
    setNormalizedAttempt(old=>old??{key:command.key,basis:command.expectedCompiledBasisDigest,observed:false});
    await request('prepareNormalizedDraft',command);
  }
  function newNormalizedDraft(){
    if(!normalizedAttempt?.observed||busy)return;
    normalizedHydrated.current=true;setNormalizedAttempt(null);setNormalizedKey('');setNormalizedAck(false);setNormalizedIssue('');
  }

  function changePiece(p,field,value){setAck(false);setByPiece(current=>({...current,[p.pieceId]:{...proposed(p),...current[p.pieceId],[field]:value}}));}
  function changeUse(id,field,value){setAck(false);setByUse(current=>({...current,[id]:{...current[id],[field]:value}}));}
  function chooseMissingPiece(id){
    setMissingPiece(id);if(!id)return;const p=pieces.find(x=>x.pieceId===id);
    setMissingForms(current=>current[id]?current:{...current,[id]:{key:`LOCAL-MISSING-DRAFT-${crypto.randomUUID()}`,reasonCode:'',reason:'',attemptedAt:'',clientObservationKey:p?.label?`missing-origin-${p.label}`:'',sampleNo:numbers[p?.label]??'',status:'editing',sentJson:null}});
  }
  const missingForm=missingForms[missingPiece];
  function changeMissing(field,value){setMissingForms(current=>({...current,[missingPiece]:{...current[missingPiece],[field]:value}}));}
  async function declareMissing(){
    if(!canDeclare||!missingForm||missingForm.status==='content_conflict')return;setLocalIssues([]);
    let json=missingForm.sentJson;
    if(!json){try{if(!missingForm.reasonCode||!missingForm.reason.trim()||!missingForm.attemptedAt||!missingForm.clientObservationKey)throw Error('缺测原因、原时点与声明关联键须明确填写。');json=JSON.stringify({pieceId:missingPiece,reasonCode:missingForm.reasonCode,reason:missingForm.reason,attemptedAt:missingForm.attemptedAt,clientObservationKey:missingForm.clientObservationKey,sampleNo:sampleNumber(missingForm.sampleNo)});}catch(e){setLocalIssues([e.message]);return;}}
    const pieceId=missingPiece,key=missingForm.key;
    setMissingForms(current=>({...current,[pieceId]:{...current[pieceId],sentJson:json,status:'unknown'}}));
    const reply=await request('declareMissing',{key,json});
    if(reply?.ok===false){
      const lookup=reply.view?.declarationLookup;
      // This POST has ended with an explicit rejection AND the genuine readable
      // directory proves this exact key absent. A GET not_found alone, source
      // unavailability or a missing response never permits editing a sent draft.
      const confirmedAbsent=reply.error==='command_rejected'&&reply.view?.readable===true&&lookup?.key===key&&lookup.state==='not_found';
      setMissingForms(current=>({...current,[pieceId]:{...current[pieceId],status:confirmedAbsent?'editing':'unknown',...(confirmedAbsent?{sentJson:null}:{})}}));
    }
    // Success is observed from the actual returned directory + lastDeclaration
    // effect above. A missing response never creates a new key or clears JSON.
  }
  function compileIntent(){
    const problems=[],selectedValues=[],missingSelections=[],useSelections=[];
    for(const p of pieces){
      const d={...proposed(p),...byPiece[p.pieceId]};let n;
      try{n=sampleNumber(d.sampleNo);}catch(e){problems.push(`${p.label??'该实样'}：${e.message}`);}
      if(!d.clientObservationKey.trim())problems.push(`${p.label??'该实样'}：本集观察键未填。`);
      if(d.kind==='measurement'){
        const c=candidates.find(c=>c.pieceId===p.pieceId&&candidateKey(c)===d.candidate);
        if(p.eligible!==true||!c)problems.push(`${p.label??'该实样'}：须明确选择仍在当前目录的已收原值，原物理来源待核，不能作为已测原值。`);
        else selectedValues.push({pieceId:p.pieceId,inputRevisionId:c.inputRevisionId,recordKey:c.recordKey,clientObservationKey:d.clientObservationKey,sampleNo:n});
      }else if(d.kind==='missing'){
        const m=missingOriginals.find(m=>m.id===d.missingId&&m.pieceId===p.pieceId);
        if(!m)problems.push(`${p.label??'该实样'}：须明确选择该件真实缺测原件。`);
        else missingSelections.push({pieceId:p.pieceId,inputId:m.id,clientObservationKey:d.clientObservationKey,sampleNo:n});
      }else problems.push(`${p.label??'该实样'}：尚未选本集观察来源。`);
      for(const u of p.coverage??[]){const intent=byUse[u.sampleUseId]??{};
        if(!intent.action||!intent.reason?.trim())problems.push(`${p.label??'该实样'} / ${u.sourceLabel??'原来源'}：每个用途的动作与理由须显式填写。`);
        if((d.kind==='measurement'&&intent.action==='record_missing')||(d.kind==='missing'&&intent.action==='initial'))problems.push(`${p.label??'该实样'}：用途动作与本集观察种类不一致。`);
        useSelections.push({sampleUseId:u.sampleUseId,clientObservationKey:d.clientObservationKey,selectionAction:intent.action??'',selectionReason:intent.reason??'',previousChoice:null,selectionApprovalBinding:null});
      }
    }
    const keys=[...selectedValues,...missingSelections].map(x=>x.clientObservationKey),nums=[...selectedValues,...missingSelections].map(x=>x.sampleNo);
    if(new Set(keys).size!==keys.length)problems.push('本集观察关联键在已测与缺测条目之间必须唯一。');
    if(new Set(nums).size!==nums.length)problems.push('本集同一特性的观察编号必须全局唯一，不能按各来源重复编号。');
    if(!view?.inspector?.employeeId)problems.push('尚未取得真实LOCAL检查准备员工身份。');
    if(!submission.businessDate||!submission.inspectedAt||!submission.reason.trim())problems.push('业务日、检查时点与编装理由须填写；业务日历来源仍待核。');
    return {problems,intent:{selectedValues,missingSelections,useSelections,submission:{actualInspectorId:view?.inspector?.employeeId??'',businessDate:submission.businessDate,inspectedAt:submission.inspectedAt,reason:submission.reason,submissionMode:'initial'}}};
  }
  async function compile(){if(!canCompile)return;const {problems,intent}=compileIntent();setLocalIssues(problems);setCompileInput(intent);if(problems.length||!ack)return;await request('compile',{json:JSON.stringify(intent)});}

  const coverageCount=pieces.reduce((n,p)=>n+(p.coverage?.length??0),0),compiled=readable?view.compiled:null;
  return <main className="qvalue-preview">
    <header><div><a href="http://127.0.0.1:8790/#inspection">← 返回采样与测量工作区</a><p>质量与处置 / 已收原值 / 结果草稿准备</p><h1>逐件选原件，完整编装结果草稿</h1></div><span className="qvalue-local">LOCAL 独立页面 · 不提交结果</span></header>
    <p className="qvalue-intro">先核真实来源，再由责任岗明确缺测、检查准备岗逐项选择。原值受理、结果草稿、批准和质量放行分别办理；返回工作区不会转移当前职责。</p>
    <ol className="qvalue-route"><li>核实样与全部来源</li><li>明确缺测责任原件</li><li>逐用途选择本集观察</li><li>核草稿缺项并接力</li></ol>
    <div className="qvalue-status" role="status">{busy?'正在读取同一活源或核本次操作，请保留字段与原请求号。':!view?'正在读取本地结果草稿任务。':!readable?'当前来源不可读，成员、候选、责任与原件已遮蔽；页面填写仍保留。':`当前是${roleNames[view.role]??'未识别职责'}。本页只声明原件和编装草稿，没有提交、批准或放行。`}</div>
    {error&&<p className="qvalue-error" role="alert">{readable?error:'当前连接或读取未完成。保留原稿和原声明键，重新读取真实来源。'}</p>}
    {readable&&diagnostic&&<details className="qvalue-controls"><summary>本次拒绝的开发依据 · 原接口诊断</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{diagnostic}</pre></details>}
    <button disabled={busy} onClick={()=>request('view')}>{view?'重新读取当前来源 · 保留填写':'重新连接任务'}</button>
    {!readable?<section className="qvalue-card"><h2>原任务与填写保留</h2><p>未取得当次真实读取资格时，不展示旧成功观察、原值、数量、原件定位或角色身份。重新读取不会自动声明、选用或编装。</p></section>:<>
      {view.notice&&<p role="status">{view.notice}</p>}
      <section className="qvalue-card"><div className="qvalue-section-heading"><div><small>01 · 当前职责与来源</small><h2>同一根下的 {pieces.length} 件实样 · {coverageCount} 个用途</h2></div><label>切换指定LOCAL职责<select style={control} value={view.role??''} disabled={!canCommand} onChange={e=>{setAck(false);request('selectRole',{role:e.target.value});}}><option value="" disabled>取得真实职责</option>{Object.entries(roleNames).map(([role,name])=><option key={role} value={role}>{name}</option>)}</select></label></div>
        <p>这里只切换本地政策定义的任务职责，不代企业身份权限、正式检验提交权或独立批准。原数值文本保持原文；编号提议只属于本集，不是原来源内的样本号。</p>
        <div className="qvalue-table-wrap"><table><thead><tr><th>实样</th><th>测值来源</th><th>完整来源义务</th></tr></thead><tbody>{pieces.map(p=><tr key={p.pieceId}><td>{p.label??'未提供实样标签'}</td><td>{p.eligible===true?'有可选原值，仍须明确选原件':p.eligible===false?'原物理来源待核；确有缺测原事实时由责任岗声明':'当前未提供资格'}</td><td>{(p.coverage??[]).map(u=><div key={u.sampleUseId}>{u.sourceLabel??'未提供来源标签'} · 原来源样本#{u.requirementSampleNo} · {u.required===true?'必需':u.required===false?'非必需，仍须声明':'必需性待核'}<details><summary>该用途准确定位</summary><code>{u.sampleUseId}</code></details></div>)}</td></tr>)}</tbody></table></div>
      </section>

      <section className="qvalue-card"><small>02 · 缺测责任原件</small><h2>未知不补零，由责任岗明确原因</h2>
        <p>{view.responsibility?`${view.responsibility.name??'指定员工'} · ${view.responsibility.roleName??'指定责任岗'}`:'当前未提供责任员工或岗位来源。'}。责任员工与岗位由真实LOCAL来源提供，不从登录账号或物理操作者代填。</p>
        <label>选择要声明的实样<select style={control} value={missingPiece} disabled={!canDeclare} onChange={e=>chooseMissingPiece(e.target.value)}><option value="">不自动选择实样</option>{pieces.filter(p=>p.eligible===false).map(p=><option key={p.pieceId} value={p.pieceId}>{p.label??p.pieceId}</option>)}</select></label>
        {missingForm&&<fieldset disabled={!canDeclare||missingForm.status!=='editing'} style={{border:'1px solid #d8e1f0',borderRadius:7,padding:16,marginTop:16}}><legend>该件独立声明草稿</legend><div className="qvalue-fields"><label>原原因类别<select style={control} value={missingForm.reasonCode} onChange={e=>changeMissing('reasonCode',e.target.value)}><option value="">请明确选择，不从未知推断</option>{[['instrument_unavailable','器具不可用'],['sample_unavailable','实样不可用'],['measurement_failed','实际测量失败'],['evidence_unavailable','证据不可用'],['other_controlled','其它受控原因']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>真实缺测或尝试时点 · UTC六位小数<input value={missingForm.attemptedAt} onChange={e=>changeMissing('attemptedAt',e.target.value)} placeholder="按实际原记录填写，不自动取当前时间"/></label><label>原原因全文<textarea value={missingForm.reason} onChange={e=>changeMissing('reason',e.target.value)}/></label><div><label>声明原件内关联键<input value={missingForm.clientObservationKey} onChange={e=>changeMissing('clientObservationKey',e.target.value)}/></label><label>声明原件内样本号提议<input inputMode="numeric" value={missingForm.sampleNo} onChange={e=>changeMissing('sampleNo',e.target.value)}/></label></div></div></fieldset>}
        {missingForm&&<><details><summary>本次稳定声明键</summary><code>{missingForm.key}</code></details><p>{missingForm.status==='accepted'?'原请求号对应原件已由真实目录核回，请回看原件；本地发送稿不代原件。':missingForm.status==='content_conflict'?'原请求号已有不同内容，或同内容仍未核实。原稿与原请求号已锁定，请回看实际原件并交责任岗核对；不另建一次。':missingForm.status==='unknown'?'声明回执不确定：保同一原请求号和已发送JSON，先重读目录；无匹配才按同稿重查。':'没有声明事实产生；填写齐后由责任岗显式办理。'}</p>{missingForm.status!=='accepted'&&missingForm.status!=='content_conflict'&&<button disabled={!canDeclare} onClick={declareMissing}>{missingForm.sentJson?'按同原请求号、同已发送稿重查声明':'登记这份独立缺测声明'}</button>}{missingForm.status==='accepted'&&<><button disabled={!canCommand} onClick={()=>request('readOriginal',{kind:'missing',id:missingForm.inputId})}>回看已核声明原件</button><button disabled={!canDeclare} onClick={()=>setMissingForms(c=>({...c,[missingPiece]:{...c[missingPiece],key:`LOCAL-MISSING-DRAFT-${crypto.randomUUID()}`,status:'editing',sentJson:null,inputId:null}}))}>显式另立新声明草稿 · 保原件</button></>}{missingForm.recoveredSubmittedDraft&&<p>已恢复本次已发送草稿，尚不是确认回执；保留原请求号核同一次结果。</p>}{missingForm.sentJson&&<JsonPages value={JSON.parse(missingForm.sentJson)} title="回看这次已发送声明稿 · 不是确认回执"/>}</>}
        {view.role!=='responsible'&&<p className="qvalue-boundary">当前职责只读这一步；切换责任声明岗并取得真实来源后才能登记。</p>}
        <ul className="qvalue-history">{missingOriginals.map(m=><li key={m.id}><div>{pieces.find(p=>p.pieceId===m.pieceId)?.label??'原实样'} · {m.roleName??'真实责任岗位'}<p>{m.item?.reason??'原原因见完整原件'}</p></div><button disabled={!canCommand} onClick={()=>request('readOriginal',{kind:'missing',id:m.id})}>回看责任原件</button></li>)}</ul>
      </section>

      <section className="qvalue-card"><small>03 · 明确本集观察与逐用途意图</small><h2>不按最新或更合格的值自动选</h2><p>每件只立一条本集观察；S1共享两来源仍是一条测值。S2两条缺测来源、S3一条缺测来源均要完整保留。默认没有候选、缺测原件或用途动作被选中。</p>
        {pieces.map(p=>{const d={...proposed(p),...byPiece[p.pieceId]},values=candidates.filter(c=>c.pieceId===p.pieceId),origins=missingOriginals.filter(m=>m.pieceId===p.pieceId),selected=values.find(c=>candidateKey(c)===d.candidate);return <fieldset key={p.pieceId} style={{border:'1px solid #d8e1f0',borderRadius:7,padding:16,margin:'20px 0'}}><legend>{p.label??'原实样'} · 一条本集观察</legend><div className="qvalue-fields"><label>本集来源种类<select style={control} disabled={!canCompile} value={d.kind} onChange={e=>changePiece(p,'kind',e.target.value)}><option value="">请明确选择</option><option value="measurement" disabled={p.eligible!==true}>引用已收原值</option><option value="missing">引用真实缺测声明</option></select></label>{d.kind==='measurement'?<label>选确切原值输入与条目<select style={control} disabled={!canCompile} value={d.candidate} onChange={e=>changePiece(p,'candidate',e.target.value)}><option value="">不默认选最新候选</option>{values.map(c=><option key={candidateKey(c)} value={candidateKey(c)}>{c.sourceSystem} / {c.sourceKey} / {c.recordKey} · 原值 {valueText(c.measurement)}</option>)}</select></label>:d.kind==='missing'?<label>选确切缺测原件<select style={control} disabled={!canCompile} value={d.missingId} onChange={e=>changePiece(p,'missingId',e.target.value)}><option value="">不自动取刚登记原件</option>{origins.map(m=><option key={m.id} value={m.id}>{m.roleName??'责任声明'} / {short(m.id)} / {m.item?.reason??'查看原原因'}</option>)}</select></label>:<p>先明确来源种类，再选已有原件。</p>}<label>本集观察关联键提议<input disabled={!canCompile} value={d.clientObservationKey} onChange={e=>changePiece(p,'clientObservationKey',e.target.value)}/></label><label>本集观察编号提议 · 非来源样本号<input disabled={!canCompile} inputMode="numeric" value={d.sampleNo} onChange={e=>changePiece(p,'sampleNo',e.target.value)}/></label></div>
          {selected&&<div><p>确切原值：<strong style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{valueText(selected.measurement)}</strong> · 实际测量时点 {selected.measurement.measuredAt}。此处只读原文，不改数值/人员/单位。</p><button disabled={!canCommand} onClick={()=>request('readOriginal',{kind:'measurement',id:selected.inputRevisionId})}>回看这份原值输入完整原件</button></div>}
          <details><summary>该件全部当前已收候选 · 只读目录，不自动选用</summary><ul className="qvalue-history">{values.map(c=><li key={candidateKey(c)}><div>{c.sourceSystem} / {c.sourceKey}<p>{c.recordKey} · 原值 {valueText(c.measurement)} · 接收时点 {c.receivedAt}</p><details><summary>准确输入定位</summary><code>{c.inputRevisionId}</code></details></div><button disabled={!canCommand} onClick={()=>request('readOriginal',{kind:'measurement',id:c.inputRevisionId})}>回看该原件</button></li>)}</ul></details>
          <div className="qvalue-table-wrap"><table><thead><tr><th>本件原用途</th><th>本集选择动作</th><th>选择理由 · 必须明确</th></tr></thead><tbody>{(p.coverage??[]).map(u=>{const choice=byUse[u.sampleUseId]??{};return <tr key={u.sampleUseId}><td>{u.sourceLabel??'原来源'} · 原#{u.requirementSampleNo}<p>对应本集键：{d.clientObservationKey||'未填'}</p></td><td><select style={control} disabled={!canCompile} value={choice.action??''} onChange={e=>changeUse(u.sampleUseId,'action',e.target.value)}><option value="">不自动选择</option><option value="initial" disabled={d.kind!=='measurement'}>首次选原测值</option><option value="record_missing" disabled={d.kind!=='missing'}>明确缺测</option></select></td><td><textarea disabled={!canCompile} value={choice.reason??''} onChange={e=>changeUse(u.sampleUseId,'reason',e.target.value)} aria-label={`${p.label??'本件'} ${u.sourceLabel??'来源'}选择理由`}/></td></tr>;})}</tbody></table></div><p className="qvalue-boundary">初次选用意图不表示已免批。缺少真实前集和独立批准时，不办理留用或复测替换。</p><details className="qvalue-controls"><summary>选择字段的开发依据</summary><p>本页发送 initial / record_missing；previousChoice 和 selectionApprovalBinding 显式为 NULL，仅为意图。retain_original / replace_with_retest 需准确原件与独立批准，当前禁办。</p></details>
        </fieldset>;})}
      </section>

      <section className="qvalue-card"><small>04 · 完整编装与后继接力</small><h2>检查准备，只形成可审草稿</h2><p>实际LOCAL检查准备人：{view.inspector?.name??'当前未取得'}。身份来源与缺测责任独立；此角色不授规范结果提交或放行。</p><div className="qvalue-fields"><label>业务日 · 经营日历来源待核<input type="date" disabled={!canCompile} value={submission.businessDate} onChange={e=>{setAck(false);setSubmission({...submission,businessDate:e.target.value});}}/></label><label>检查时点 · UTC六位小数原文<input disabled={!canCompile} value={submission.inspectedAt} onChange={e=>{setAck(false);setSubmission({...submission,inspectedAt:e.target.value});}}/></label><label>本次完整编装理由<textarea disabled={!canCompile} value={submission.reason} onChange={e=>{setAck(false);setSubmission({...submission,reason:e.target.value});}}/></label><p>本页仅编装初次结果草稿。没有真实前集、影响分析和批准时，不办理结果更正；物理事务序号也不是结果集历史。</p></div>
        <label className="qvalue-ack"><input type="checkbox" checked={ack} disabled={!canCompile} onChange={e=>setAck(e.target.checked)}/>我已逐件选择真实原件，逐用途明确动作和理由；本集编号不代原来源样本号。</label>
        <button className="qvalue-primary" disabled={!canCompile||!ack} onClick={compile}>按当前源与职责编装完整草稿</button>
        <button disabled={!canCompile} onClick={()=>{const x=compileIntent();setLocalIssues(x.problems);setCompileInput(x.intent);}}>只看本次编装输入 · 不发送命令</button>
        {!!localIssues.length&&<div className="qvalue-error" role="alert"><strong>待补资料</strong><ul>{localIssues.map((e,i)=><li key={i}>{e}</li>)}</ul></div>}
        {compileInput&&<JsonPages value={compileInput} title="本地保留的完整编装输入 · 不是提交请求或批准"/>}
        {compiled&&<>{(compiled.stale===true||compiled.sourceCurrent===false)&&<p className="qvalue-error" role="status">来源已变化，该稿用于回看；请按当前来源重新编装。</p>}<h3>{compiled.draftComplete===true?'上次实际编装：草稿字段与有界关系已齐':'上次实际编装：草稿仍有缺项'}</h3><p>以下是上次实际发送输入的编装结果；编辑字段或重新读取不会自动重编装，也不代表可提交。规范输入版本映射、当前来源资格、完整候选和责任仍需后续核验，实际提交另办。</p>{Array.isArray(compiled.issues)&&compiled.issues.length>0&&<ul>{compiled.issues.map((x,i)=><li key={i}>{draftIssueText(x)}</li>)}</ul>}<JsonPages value={compiled} title="完整编装结果、全部条目与边界 · 分页不省字段"/></>}
        <p className="qvalue-boundary">本页没有提交、批准、不适用或放行按钮，不提前创建规范输入、结果集或观察等身份；未知或缺测不补零、不自动完成。</p>
      </section>
      <section className="qvalue-card"><small>05 · 后继准备</small><h2>准备规范输入 · 尚未提交</h2>
        <p>此步只形成不可变准备资料，不出生规范输入、提交回执或结果身份，也不授提交、批准或放行。编辑上方字段不会改变上次实际编装稿。</p>
        {!normalizedReadable?<p className="qvalue-error" role="status">当前规范准备来源不可读；全文与原请求号观察已遮蔽。保留已发送原稿，恢复来源后再重读，不另发新稿。</p>:<>
          <p>真实Schema状态：{normalized.schemaState??'未取得'}；版本：{normalized.schemaVersion??'未取得'}。</p>
          <p>本步使用独立新LOCAL政策，不沿用缺测声明来源的原职责：{normalized.policyStatement??'政策原文未取得，暂不办理。'}</p>
          {(!view.compiled?.draftComplete||view.compiled?.sourceCurrent!==true||view.compiled?.stale===true)&&<p className="qvalue-error">须先按当前来源完整编装；历史稿用于回看。</p>}
          {normalizedAttempt&&normalizedAttempt.basis!==normalized.compiledBasisDigest&&<p className="qvalue-error">来源或编装依据已变化，原请求号仍绑定原稿，用于历史核对；不得用原请求号换稿。</p>}
          <label>本次稳定原请求键<input style={control} value={normalizedKey} disabled={busy||!!normalizedAttempt} onChange={e=>{setNormalizedKey(e.target.value);setNormalizedAck(false);}}/></label>
          <button disabled={busy||!!normalizedAttempt} onClick={()=>{setNormalizedKey(`LOCAL-NORMALIZED-PREPARE-${crypto.randomUUID()}`);setNormalizedAck(false);}}>主动生成未发送原请求键</button>
          <label className="qvalue-ack"><input type="checkbox" checked={normalizedAck} disabled={busy||view.role!=='inspector'} onChange={e=>setNormalizedAck(e.target.checked)}/>我确认本次针对上次实际编装稿准备，尚未提交；原请求号绑定该完整稿。</label>
          <button className="qvalue-primary" disabled={busy||!normalizedReady} onClick={prepareNormalized}>{normalizedAttempt?'按同原请求号同稿重新核准备资料':'明确准备规范输入资料'}</button>
          {normalizedAttempt&&!normalizedAttempt.observed&&<p role="status">本次原请求号与稿已锁定，准备回执尚未核回；保留同原请求号同稿，不换键或修改后重发。</p>}
          <button disabled={busy||!normalizedAttempt?.observed} onClick={newNormalizedDraft}>另立未发送准备草稿 · 保留原准备历史</button>
          {normalizedIssue&&<p className="qvalue-error" role="alert">{normalizedIssue}</p>}
          {prepared&&<><h3>实际准备资料 · 不是提交成功</h3><p>原请求键：{prepared.key}。没有规范输入、提交回执或结果身份；下列政策与Schema支持原件的回执不属于结果提交回执。</p>{(prepared.sourceCurrent!==true||prepared.compiledBasisMatches!==true)&&<p className="qvalue-error">此准备稿用于历史回看；当前来源或编装依据不符，须重新核当前稿，不可据此提交。</p>}<JsonPages value={prepared.frame} title="完整准备原件：规范正文、原生请求、字节、Schema与政策 · 分页"/></>}
          <details><summary>开发依据与准确边界</summary><p>Schema URI：{normalized.schemaURI??'未取得'}；准备可读或当前有效均不等于可提交。</p><JsonPages value={{compiledBasisDigest:normalized.compiledBasisDigest??null,sourceCurrent:prepared?.sourceCurrent??null,compiledBasisMatches:prepared?.compiledBasisMatches??null,submitReady:false,boundary:normalized.boundary??null}} title="准备依据摘要与明确边界"/></details>
        </>}
      </section>
      {original&&<section className="qvalue-card"><h2>真实原件回看</h2><JsonPages value={original} title="展开完整原件与回执 · 全字段分页"/></section>}
      <details className="qvalue-controls"><summary>本次LOCAL范围与接口观察</summary><p>页面版本 {view.revision} / 来源观察 {String(view.sourceRevision)}。字段保留不缓存资格；原编装命令带两项观察，规范准备动作另带当前页面版本与完整编装依据摘要。</p><JsonPages value={view.boundary??{sourceGuardAndBodyAdoptionComplete:false}} title="查看本页可查看范围"/></details>
    </>}
  </main>;
}
