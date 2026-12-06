// @ts-nocheck — 视觉稿移植（九十节）
import React, {useState} from 'react';
import * as C from './payrollReportDefinitionCandidateCase.mjs';
import PayrollReportDefinitionMaterialEditor from './PayrollReportDefinitionMaterialEditor';
import PayrollReportDefinitionTaskGuide from './PayrollReportDefinitionTaskGuide';
import './payrollReportDefinitionCandidate.css';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';

// A separately mounted LOCAL design workspace. The caller supplies explicitly
// declared examples; this panel never treats them as a registered producer.
export default function PayrollReportDefinitionCandidatePanel({declaredInputs,registry=null}) {
 const [owner] = useState(() => {
  try {
   const source=registry?C.createPayrollReportDefinitionRegisteredCandidateSource(declaredInputs,registry):C.createPayrollReportDefinitionCandidateSource(declaredInputs);
   const current=()=>C.currentPayrollReportDefinitionCandidateSource(source.service);
   return {current,initial:C.createPayrollReportDefinitionCandidateCase(current)};
  } catch(error) { return {error:error.message}; }
 });
 const [frame,setFrame]=useState(owner.initial),[busy,setBusy]=useState(false);
 const [error,setError]=useState(''),[loseResponse,setLoseResponse]=useState(false);
 const [handoffOpen,setHandoffOpen]=useState(false);
 const [opened,setOpened]=useState(null),[page,setPage]=useState(0),[,refresh]=useState(0);
 if(owner.error) return <section className="report-definition-candidate" aria-label="报表定义候选材料不足"><h2>先准备报表定义材料</h2><p role="alert">{owner.error}</p><p>请报表定义维护岗提供指定的数据集与模板声明全文。当前没有可办理的本地候选会话。</p></section>;
 let view;
 try {view=C.payrollReportDefinitionCandidateView(frame);} catch(e) {view={kind:'restricted',notice:e.message};}
 const readable=view.kind==='readable',unknown=readable&&view.attempts.some(a=>a.status==='unknown');
 const permissions=owner.current().permissions;
 const canPrepare=readable&&permissions.sourceRead&&permissions.localSave&&view.registryReady!==false;
 const run=async action=>{if(busy)return;setBusy(true);setError('');try{setFrame(await action());}catch(e){setError(e.message);}finally{setBusy(false);refresh(n=>n+1);}};
 const transition=action=>{if(busy)return;setError('');setOpened(null);setHandoffOpen(false);setPage(0);try{C.transitionPayrollReportDefinitionCandidateSource(owner.current(),action);}catch(e){setError(e.message);}refresh(n=>n+1);};
 let original=null,originalError='';
 if(opened&&!busy){try{original=C.payrollReportDefinitionCandidateOriginal(frame,opened.key,opened.full);}catch(e){originalError=e.message;}}
 let handoff=null,handoffError='';if(handoffOpen&&!busy){try{handoff=C.payrollReportDefinitionCandidateHandoff(frame);}catch(e){handoffError=e.message;}}
 const text=original?JSON.stringify(original,null,2):'',pageCount=Math.max(1,Math.ceil(text.length/5000)),currentPage=Math.min(page,pageCount-1);
 const open=(key,full)=>{setOpened({key,full});setPage(0);};
 return <section className="report-definition-candidate" aria-label="报表定义本地候选办理">
  <header><p className="definition-context">工资核对 · 报表定义维护岗</p><h2>保存数据集，再接模板</h2><p>{registry?'本次已接通登记合同校验。工资声明仍是本地设计材料，保存仅写入当前会话的候选原件与记录。':'本地设计候选：声明材料尚未登记为正式来源。保存仅写入当前会话的候选原件与记录。'}</p></header>
  <PayrollReportDefinitionTaskGuide view={view}/>
  <ol className="definition-route" aria-label="办理路线"><li>核对数据集声明并准备</li><li>保存数据集候选</li><li>用本会话原件准备模板</li><li>保存模板候选并交接登记</li></ol>
  <p className="definition-boundary">正式命令、草稿类型登记、企业批准与发布均未就绪。登记材料由公共平台维护岗提供；当前候选不能用于正式封存、生成或打印。</p>
  <details><summary>业务演练条件</summary><p>以下只改变本会话演练条件。恢复来源读取不会同时恢复保存职责。</p><div className="definition-controls">{[['read','读取候选','revoke_read','restore_read'],['sourceRead','读取声明全文','revoke_source','restore_source'],['localSave','保存候选','revoke_local_save','restore_local_save']].map(([field,label,off,on])=><button key={field} disabled={busy} onClick={()=>transition(permissions[field]?off:on)}>{permissions[field]?'撤回':'恢复'}{label}</button>)}</div></details>
  <div aria-live="polite">{busy&&<p role="status">正在办理，请等待当前操作结束。</p>}{error&&<p role="alert">{error}</p>}{!readable&&<p role="status">{view.notice||'当前来源观察已变，请重读。'} 当前不展示候选历史及原件。</p>}</div>
  <PayrollReportDefinitionMaterialEditor sourceFrame={owner.current()} busy={busy} onReplace={(expected,value)=>{if(busy||owner.current()!==expected)throw Error('声明来源已变，请重新读取');if(!expected.permissions.localSave)throw Error('当前不能采用声明修改');C.transitionPayrollReportDefinitionCandidateSource(expected,'replace_declared_content',value);setOpened(null);setPage(0);refresh(n=>n+1);}}/>
  {readable&&<>
   <section aria-label="当前准备"><h3>当前步骤</h3>{unknown?<p role="status">保存结果尚未确认。请在下方按原请求号查询，核清前不能准备下一份候选。</p>:view.registryReady===false?<p role="status">{view.registryNotice}</p>:!canPrepare?<p role="status">当前仅可核对已有结果，不能准备或保存新候选。请报表定义维护岗分别核对声明全文读取与候选保存职责；业务演练可在上方逐项恢复。</p>:<p>{view.prepared?(view.prepared.ready?'准备已冻结，请核对类型和原请求号后保存。':'来源或职责已经变化。旧准备保留原请求号供核对，请明确重新准备。'):'可准备下一份候选。模板必须使用本会话已保存的数据集。'}</p>}
    {view.prepared&&<dl><dt>准备类型</dt><dd>{view.prepared.kind==='dataset'?'数据集':'模板'}</dd><dt>原保存键</dt><dd className="definition-key">{view.prepared.key}</dd></dl>}
    <div className="definition-controls"><button disabled={busy||unknown||!canPrepare} onClick={()=>run(()=>C.preparePayrollReportDefinitionCandidate(frame,'dataset'))}>{view.prepared?'重新准备数据集':'准备数据集'}</button><button disabled={busy||unknown||!canPrepare||!view.candidates.some(c=>c.kind==='dataset')} onClick={()=>run(()=>C.preparePayrollReportDefinitionCandidate(frame,'template'))}>准备模板</button><button disabled={busy||unknown||!canPrepare||!view.prepared?.ready} onClick={()=>run(()=>C.savePayrollReportDefinitionCandidate(frame,{loseResponse}))}>保存当前候选</button></div>
    <label><input type="checkbox" checked={loseResponse} disabled={busy} onChange={e=>setLoseResponse(e.target.checked)}/>演练：保存后未收到响应，按原请求号恢复</label>
   </section>
   <section aria-label="本会话保存记录"><h3>保存记录与恢复</h3>{!view.attempts.length?<p>尚无保存记录。</p>:<ul>{view.attempts.map(a=><li key={a.key}><strong>{a.kind==='dataset'?'数据集':'模板'} · {a.status==='unknown'?'结果未知':a.status==='saved'?'候选已保存':'未保存'}</strong><p className="definition-key">{a.key}</p><div className="definition-controls">{a.status==='unknown'&&<button disabled={busy} onClick={()=>run(()=>C.lookupPayrollReportDefinitionCandidate(frame,a.key))}>查询原请求号结果</button>}<button disabled={busy} onClick={()=>open(a.key,false)}>查看原结果</button><button disabled={busy||!permissions.sourceRead} onClick={()=>open(a.key,true)}>读取完整候选原件</button></div></li>)}</ul>}</section>
  </>}
  <section aria-label="候选交接资料"><h3>交接下一岗位</h3><p>本会话两份候选保存后，可核对交接资料。交接资料不代表接收方已受理，也不产生正式草稿或批准。</p><button disabled={busy||!readable||!permissions.sourceRead||unknown} onClick={()=>setHandoffOpen(true)}>核对本次交接资料</button>{handoffError&&<p role="status">{handoffError}</p>}{handoff&&<><p>资料待补齐，由报表定义维护岗与公共平台维护岗继续核实际来源、登记和受理结果。</p><ul>{handoff.candidates.map(c=><li key={c.localKey}>{c.kind==='dataset'?'数据集':'模板'} · {c.localKey}<br/>候选原件摘要：{c.document.digest}</li>)}</ul><p>办理时须区分草稿编号与真正生成的定义版本编号，不能把候选编号填作正式结果。</p><details><summary>交接原件与未完责任</summary><OriginalFacts value={handoff}/><pre tabIndex={0}>{JSON.stringify(handoff,null,2)}</pre></details></>}</section>
  {opened&&!busy&&<section aria-label="候选原件阅读"><h3>{opened.full?'完整候选原件':'原结果'}</h3><p className="definition-key">{opened.key}</p>{originalError?<p role="status">{originalError}。请联系报表定义维护岗核对当前读取职责，恢复后再显式读取。</p>:<><p>第 {currentPage+1} / {pageCount} 段，共 {text.length} 字符。{opened.full?'全文分段展示，包含全部保存输入与原件摘要。':'仅展示原提议与结果，不含声明全文和候选文档。'}</p><div className="definition-controls"><button disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>上一段</button><button disabled={currentPage+1>=pageCount} onClick={()=>setPage(currentPage+1)}>下一段</button></div><pre tabIndex={0}>{text.slice(currentPage*5000,(currentPage+1)*5000)}</pre></>}<button onClick={()=>setOpened(null)}>关闭原件</button></section>}
 </section>;
}
