// @ts-nocheck — 视觉稿移植（八十九节）
import React,{useEffect,useState} from 'react';
import './original-value-receive.css';

const effects={none:'已发生，实样保留',consumed:'已消耗',damaged:'已损坏',unknown:'物理效果待核',not_started:'确证未开始'};
const issues={physical_effect_not_confirmed:'原物理效果待确认',actual_operator_not_confirmed:'实际检测身份待确认',physical_interval_not_confirmed:'原开始或结束时点待确认'};
const copy=value=>JSON.parse(JSON.stringify(value));

function Original({value}){
  const[page,setPage]=useState(0);const text=JSON.stringify(value,null,2),spans=[];
  for(let start=0;start<text.length;){let end=Math.min(start+40000,text.length);
    if(end<text.length&&/[\uD800-\uDBFF]/.test(text[end-1])&&/[\uDC00-\uDFFF]/.test(text[end]))end++;
    spans.push({start,end});start=end;}
  const {start,end}=spans[Math.min(page,spans.length-1)]??{start:0,end:0};
  return <details className="qvalue-original"><summary>查看完整原件与回执 · 开发依据</summary>
    <p>当前原件共{text.length.toLocaleString()}个UTF-16字符单位，第{page+1}/{spans.length}页。分页只供阅读，原字节和摘要保持不变。</p>
    <nav><button disabled={page===0} onClick={()=>setPage(page-1)}>上一页</button><button disabled={end>=text.length} onClick={()=>setPage(page+1)}>下一页</button></nav>
    <pre>{text.slice(start,end)}</pre></details>;
}

export default function OriginalValueReceivePreview(){
  const[view,setView]=useState(null),[draft,setDraft]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[original,setOriginal]=useState(null),[ack,setAck]=useState(false),[key,setKey]=useState(()=>`LOCAL-UI-RECEIVE-${crypto.randomUUID()}`);
  const transportKey=document.querySelector('meta[name="local-prototype-key"]')?.content;
  const readable=view?.readable===true;
  const accept=next=>{if(next)setView(next);};
  async function request(type,extra={}){
    if(busy)return;setBusy(true);setError('');setOriginal(null);
    try{
      const response=await fetch(type==='view'?'/api/view':'/api/command',{method:type==='view'?'GET':'POST',
        headers:{'Content-Type':'application/json','X-Local-Prototype-Key':transportKey},
        ...(type==='view'?{}:{body:JSON.stringify({type,expectedRevision:view?.revision,...extra})})});
      const result=await response.json();accept(result.view??(type==='view'?result:null));
      if(!response.ok||result.ok===false)throw Error(({revision_conflict:'当前观察已变化，请重新核来源后继续。',invalid_command:'请求未完整形成，请保留原任务并重读当前资料。',command_rejected:'本次未受理。请核当前用途、原值精度、原测量时段和完整来源；保留原请求号，不重测。'})[result.error]||result.error||'本次未完成，请保留原任务。');
      if(type==='readOriginal')setOriginal(result.result??result.original??result);
      return result;
    }catch(e){setError(e.message||'当前会话暂不可达。保留原请求号，恢复后只核原结果。');}
    finally{setBusy(false);}
  }
  useEffect(()=>{request('view');},[]);
  useEffect(()=>{
    const template=view?.inputTemplate??view?.draftTemplate;
    if(readable&&template&&!draft){const next=copy(template);if(!view.pendingKey){next.sourceSystem='LOCAL-UI-MANUAL-RECEPTION';next.sourceKey='';next.reason='本次原时段测量的人工原值记录。';}setDraft(next);}
    if(readable&&view.pendingKey)setKey(view.pendingKey);
    if(!readable){setOriginal(null);setAck(false);}
  },[view,readable]);
  function changeItem(index,field,value){setAck(false);setDraft(current=>{const next=copy(current);next.items[index].measurement[field]=value;return next;});}
  const pending=readable&&!!view.pendingKey;
  const pieces=readable?(view.pieces??[]):[];
  return <main className="qvalue-preview">
    <header><div><a href="http://127.0.0.1:8790/#inspection">← 返回采样与测量工作区</a><p>质量与处置 / 采样与测量 / 原值原件</p><h1>核原事实，接收原值</h1></div><span className="qvalue-local">本地交互演练 · 业务资料</span></header>
    <p className="qvalue-intro">记录已经发生的原观察，不重新测量。受理保留原值和来源；判定、结果集选择与放行由后续职责办理。</p>
    <ol className="qvalue-route"><li>核同一原尝试和来源</li><li>填写原时段的原值</li><li>受理并核原回执</li><li>交后续结果集职责</li></ol>
    <div className="qvalue-status" role="status">{busy?'正在核对原来源与当前资格，请保留本任务。':!view?'正在读取当前会话。':!readable?'当前读取资格不足，原值与逐件资料已遮蔽。':pending?'本次受理结果待核，只查原请求号。':'当前资料可读；先核来源，再记录原值。'}</div>
    {error&&<p role="alert" className="qvalue-error">{readable?error:'当前操作未完成，请恢复真实读取资格后继续。'}</p>}
    {readable&&view.notice&&<p role="status">{view.notice}</p>}
    {!view?<section className="qvalue-card"><h2>正在读取原任务</h2><p>保留原会话，取得当前来源后显示资料。</p>{error&&<button disabled={busy} onClick={()=>request('view')}>重新连接当前会话</button>}</section>:!readable?<section className="qvalue-card"><h2>原任务保留</h2><p>资料不可读时不展示原值、原件、成员或原操作定位。先恢复读取条件，再取得新的历史读凭据；恢复读取不自动取得新受理资格。</p><button disabled={busy} onClick={()=>request('renewRead')}>恢复条件后，重新取得历史读取资格</button></section>:<>
      <section className="qvalue-card"><div className="qvalue-section-heading"><div><small>01 · 来源核对</small><h2>这五件实样，实际发生了什么</h2></div><button disabled={busy} onClick={()=>request('view')}>重新核当前来源</button></div>
        <p>已确认的物理效果、实际检测身份和起止时段完整后，才可形成测值来源。未知成员保持阻断，不补零或复制邻件数值。</p>
        <div className="qvalue-table-wrap"><table><thead><tr><th>实样</th><th>原物理事实</th><th>检测身份</th><th>用途覆盖</th><th>原值来源</th></tr></thead><tbody>{pieces.map(p=>{
          const eligible=p.physicalSourceEligible??p.eligible;
          return <tr key={p.pieceId}><td>{p.label??p.sampleCode??p.clientPieceKey??p.pieceId}</td><td>{effects[p.physicalEffect]??'当前未提供'}</td><td>{p.operatorIdentityState==='confirmed'?'已确认':'待确认'}</td><td>{p.coverage?.length??p.coverageCount??'当前未提供'}</td><td>{eligible?'可继续核原值来源':(p.physicalSourceIssues??p.blockReasons??[]).map(v=>issues[v]??v).join('；')||'来源仍待核'}</td></tr>;
        })}</tbody></table></div>
        <p className="qvalue-boundary">固定方法与 SOP 保留原件身份、正文和摘要。受理原资料不替代独立结果判定。</p>
      </section>
      <section className="qvalue-card"><small>02 · 原值录入</small><h2>按每件原记录填写，不改写物理事实</h2>
        {view.receiveAvailable!==true&&!pending&&<p className="qvalue-boundary">当前只有历史读取资格。可以保留填写，取得真实受理资格后再提交。</p>}
        {pending&&<p>保留本次提交输入；原结果仍待核，不把草稿当作已确认回执。</p>}
        {draft?<><div className="qvalue-fields"><label>本份原资料的稳定来源键<input value={draft.sourceKey} disabled={busy||pending} onChange={e=>{setAck(false);setDraft({...draft,sourceKey:e.target.value});}} placeholder="例如：本次人工记录单的原编号"/></label><label>原资料说明<textarea value={draft.reason} disabled={busy||pending} onChange={e=>{setAck(false);setDraft({...draft,reason:e.target.value});}}/></label></div>
          <div className="qvalue-inputs">{draft.items.map((item,i)=>{
            const m=item.measurement,piece=pieces.find(p=>p.attemptPieceId===m.physicalOrigin.attemptPieceId);
            return <fieldset key={item.recordKey} disabled={busy||pending}><legend>{piece?.label??piece?.sampleCode??piece?.clientPieceKey??item.recordKey}</legend><label>原数值 · 保留原小数文本<input inputMode="decimal" value={m.numericValue??m.signedNumericValue??''} onChange={e=>changeItem(i,Object.hasOwn(m,'numericValue')?'numericValue':'signedNumericValue',e.target.value)}/></label><label>实际测量时点 · UTC 六位小数<input value={m.measuredAt} onChange={e=>changeItem(i,'measuredAt',e.target.value)}/></label><p>测量人、方法、器具、单位与该件全部用途按真实当前源核对，不由登录账号或同名资料代填。</p></fieldset>;
          })}</div>
          <label className="qvalue-ack"><input type="checkbox" checked={ack} disabled={busy||pending} onChange={e=>setAck(e.target.checked)}/>我已核对这些是原物理时段的原观察；本次只接收资料，不重新测量。</label>
          <button className="qvalue-primary" disabled={busy||pending||view.receiveAvailable!==true||!ack||!draft.sourceKey.trim()} onClick={()=>request('receive',{key,json:JSON.stringify(draft)})}>按当前来源受理这份原值资料</button>
          <p>数值超过判据也须保留原文。受理成功不表示质量合格。</p>
        </>:<p>当前尚未取得有权的原值输入模板。原任务与原件保持原状。</p>}
      </section>
      <section className="qvalue-card"><small>03 · 原结果与接力</small><h2>{pending?'保留原请求号，只核这一次':'回看原件，交接后续职责'}</h2>
        {pending&&<><p>未查到不表示失败，不另开一次受理。</p><button className="qvalue-primary" disabled={busy} onClick={()=>request('query')}>只查本次原受理结果</button></>}
        {pending&&<details><summary>本次原操作定位</summary><code>{view.pendingKey}</code></details>}
        <ul className="qvalue-history">{(view.history??[]).map((h,index)=><li key={h.key}><div><span>第 {index+1} 份已确认原资料 · {h.itemCount??'完整条目'} 条</span><details><summary>原受理定位</summary><code>{h.key}</code></details></div><button disabled={busy} onClick={()=>request('readOriginal',{key:h.key})}>查看第 {index+1} 份原件与回执</button></li>)}</ul>
        {original&&<Original value={original}/>}
        <p>下一责任：按各来源义务核原值、缺测、不适用与每个样件用途的本集选择；未知与缺测不成为通过，放行另办。</p>
        {!pending&&<p><a href="/result-draft">继续准备完整检验结果集 · 核对缺测与逐用途选择</a></p>}
        {!pending&&<button disabled={busy} onClick={()=>{setKey(`LOCAL-UI-RECEIVE-${crypto.randomUUID()}`);setAck(false);setDraft(d=>d?{...d,sourceKey:''}:d);}}>另立一份新来稿 · 不重测</button>}
      </section>
    </>}
    <details className="qvalue-controls" open={!!view&&!readable}><summary>业务演练控制 · 不代表业务授权</summary><p>撤权与恢复由本演练的指定 LOCAL 政策执行。历史读取和新受理资格分别核，原件不因切换而改变。</p><div>{[['sourceRead',{allowed:false},'撤回读取'],['sourceRead',{allowed:true},'恢复读取条件'],['renewRead',{},'重新取得历史读凭据'],['sourceIssue',{allowed:false},'仅保读取条件'],['sourceIssue',{allowed:true},'恢复受理条件'],['renewBoth',{},'重新取得两用途凭据'],['transport',{mode:'lost'},'演练响应丢失'],['transport',{mode:'notfound'},'演练暂未查到'],['transport',{mode:'normal'},'恢复正常查询']].map(([type,payload,label])=><button key={label} disabled={busy} onClick={()=>request(type,payload)}>{label}</button>)}</div></details>
  </main>;
}
