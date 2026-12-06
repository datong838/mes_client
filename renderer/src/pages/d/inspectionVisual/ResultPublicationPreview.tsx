// @ts-nocheck — 视觉稿移植（八十九节）
import React,{useEffect,useState} from 'react';
import './original-value-receive.css';

const phases={ready:'待确认',unknown:'结果待核',completed:'结果已登记',not_dispatched:'尚未发送'};
function Original({value}){
  const [page,setPage]=useState(0),text=JSON.stringify(value,null,2),spans=[];
  for(let start=0;start<text.length;){let end=Math.min(start+40000,text.length);
    if(end<text.length&&/[\uD800-\uDBFF]/.test(text[end-1])&&/[\uDC00-\uDFFF]/.test(text[end]))end++;
    spans.push({start,end});start=end;
  }
  const current=Math.min(page,Math.max(0,spans.length-1)),span=spans[current]??{start:0,end:0};
  return <details className="qvalue-original"><summary>查看本次已登记原件与回执</summary>
    <p>完整原件分 {spans.length} 页呈现，当前第 {current+1} 页；保留原字符，不截断为摘要。</p>
    <button disabled={current===0} onClick={()=>setPage(current-1)}>上一页原文</button>{' '}
    <button disabled={current>=spans.length-1} onClick={()=>setPage(current+1)}>下一页原文</button>
    <pre>{text.slice(span.start,span.end)}</pre></details>;
}
export default function ResultPublicationPreview(){
  const [view,setView]=useState(null),[busy,setBusy]=useState(false),[ack,setAck]=useState(false),[error,setError]=useState('');
  async function request(type='view'){
    if(busy)return;
    setBusy(true);setAck(false);setError('');
    try{
      const cap=document.querySelector('meta[name="local-prototype-key"]')?.content;
      const response=await fetch('/api/publication/'+(type==='view'?'view':'command'),{
        method:type==='view'?'GET':'POST',headers:{'x-local-prototype-key':cap??'',...(type==='view'?{}:{'Content-Type':'application/json'})},
        ...(type==='view'?{}:{body:JSON.stringify({type,key:view.key,expectedWorldRevision:view.expectedWorldRevision??'0',acknowledged:type==='submit'&&ack})})
      });
      const data=await response.json();
      if(!data.view)throw Error('view unavailable');
      setView(data.view);
      if(!response.ok||data.ok===false)setError(type==='submit'?'本次结果尚未核实，请保留原任务键并查询。':'本次读取未完成，请恢复来源读取条件后重查。');
    }catch{
      // A failed transport must also hide previously readable source data.
      setView(current=>current?{key:current.key,phase:'unknown',readable:false,canSubmit:false,canQuery:true}:null);
      setError('连接未完成，请重新连接当前任务。不要重复发送或另换任务键。');
    }finally{setBusy(false);}
  }
  useEffect(()=>{request();},[]);
  const readable=view?.readable===true,installed=readable?view.result?.installed:null;
  return <main className="qvalue-preview">
    <header><div><a href="/result-draft">← 返回结果集准备</a><p>质量与处置 / 采样与测量 / 结果登记</p><h1>核对准备稿，登记本次检验结果</h1></div><span className="qvalue-local">本地交互演练 · 业务资料</span></header>
    <p className="qvalue-intro">把已核对的原值、明确缺测和用途选择一起登记。检验结论与后续处置仍由对应职责继续办理。</p>
    <ol className="qvalue-route"><li>核原值与缺测来源</li><li>确认本次准备稿</li><li>登记并核回执</li><li>交判定与处置职责</li></ol>
    <p><a href="/original-values">回看本次原值原件与接收回执</a> · <a href="/result-draft">回看本次结果准备稿</a></p>
    <div role="status" className="qvalue-status">{busy?'正在办理，请保留本任务。':!view?'正在连接当前任务。':!readable?'当前资料不可读，原任务保留。':phases[view.phase]??'当前状态待核'}</div>
    {error&&<p className="qvalue-error" role="alert">{error}</p>}
    <section className="qvalue-card"><h2>本次任务</h2><p>任务键：<code>{view?.key??'连接后读取'}</code></p>
      <p>刷新页面后先读取当前任务；结果待核时，只查询这个任务键。</p>
      <button disabled={busy} onClick={()=>request('view')}>重新连接并读取当前状态</button>
    </section>
    {!readable?<section className="qvalue-card"><h2>恢复读取后继续</h2><p>当前不展示原值、人员、结果正文或历史原件。恢复来源读取资格后，重新连接此任务。</p></section>:<>
      <section className="qvalue-card"><small>01 · 确认登记</small><h2>{installed?'本次结果已登记':'保留已核对的原事实'}</h2>
        <p>已准备的测值保持原精度；明确缺测保留原原因与责任。登记结果不把缺测补成零，不自动判合格或放行。</p>
        {view.canSubmit&&<><label><input type="checkbox" checked={ack} disabled={busy} onChange={e=>setAck(e.target.checked)}/>我已在准备页核对完整原值、缺测、用途选择和来源，确认登记本次结果。</label><p><button disabled={busy||!ack} onClick={()=>request('submit')}>确认登记本次结果</button></p></>}
        {!view.canSubmit&&!installed&&<p>当前保留原任务，不再发送。取得原回执后再继续下一步。</p>}
        {view.canQuery&&<button disabled={busy} onClick={()=>request('query')}>只查原任务结果</button>}
      </section>
      {installed&&<section className="qvalue-card"><small>02 · 回执核对</small><h2>结果原件与后续办理</h2>
        <p>登记状态：已安装到本次本地质量工作区。物理观察同步：{view.result.physicalObservationSync==='complete'?'已完成':'待核；结果保留，不重复登记'}。</p>
        <p>检验判定：{installed.inspection?.decision??'待对应职责确认'}。下一责任：质量负责人继续核结果选择与判定，适用时交处置职责。</p>
        {view.result.physicalObservationSync!=='complete'&&<button disabled={busy} onClick={()=>request('sync')}>重试观察同步</button>}
        <Original value={{installed,receipt:view.result.record?.receiptId}}/>
        <p className="qvalue-boundary">这里展示本次已登记对象；登记前的候选稿仍作为历史准备依据。后续更正应保留原结果历史。</p>
      </section>}
    </>}
  </main>;
}
