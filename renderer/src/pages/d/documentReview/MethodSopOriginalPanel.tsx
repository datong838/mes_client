// @ts-nocheck — 视觉稿移植（八十四节）
import SopPublicationScenario from './SopPublicationScenario';
import React,{useMemo,useRef,useState,useEffect} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {createMethodSopByteReader161,readMethodSopByteProgress161,checkMethodSopNextPart161,recoverMethodSopPartResult161,verifyMethodSopWholeBytes161,readVerifiedMethodSopOriginal161} from './methodSopByteReader161';
import OriginalFacts from '../../../components/visualShared/OriginalFacts.jsx';
const message={current_received_method_draft_required:'请先保存本稿，并核清上次保存结果。',current_read_required:'当前原件不可读，恢复读取后再核原稿。',source_or_read_changed:'核对期间来源或读取范围变化，请保留原稿后重新核对。',original_part_result_pending:'上一段核对结果尚未收到，请先核对本次原文段结果。',all_original_parts_required:'原文尚未全部分段核对，不能确认完整。',operation_inflight:'正在核对，请等本次结果。'};
export default function MethodSopOriginalPanel({instruments,task,methodId,readAllowed,parentTick,draftReady,delivery='known',role,endpoint}){
 const [owner,setOwner]=useWorkspaceState('quality.method-sop-byte-owner:'+methodId,null),[tick,setTick]=useState(0),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState(''),[original,setOriginal]=useState(null),running=useRef(false);
 const progress=useMemo(()=>readAllowed&&owner?readMethodSopByteProgress161(owner):null,[readAllowed,owner,tick,parentTick,role]);
 useEffect(()=>{setOriginal(null);setNotice('');setError('');},[readAllowed,role,parentTick]);
 const denied=progress?.state==='read_denied',ended=progress?.state==='owner_ended',pending=progress?.state==='pending',verified=progress?.state==='verified';
 const run=async action=>{if(running.current)return;running.current=true;setBusy(true);setNotice('');setError('');try{await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));let result;
  if(action==='prepare'){result=await createMethodSopByteReader161(task);if(result.ok)setOwner(result.owner);}
  if(action==='recover')result=recoverMethodSopPartResult161(owner);
  if(action==='next')result=await checkMethodSopNextPart161(owner,{key:crypto.randomUUID(),delivery});
  if(action==='whole'){let current=readMethodSopByteProgress161(owner);if(!['ready','verified'].includes(current.state))result={ok:false,state:pending?'original_part_result_pending':'current_read_required'};else{while(current.receivedParts<current.totalParts){result=await checkMethodSopNextPart161(owner,{key:crypto.randomUUID(),delivery});setTick(n=>n+1);if(!result.ok||result.state==='unknown')break;current=readMethodSopByteProgress161(owner);await new Promise(resolve=>requestAnimationFrame(resolve));}if(!result||result.ok&&result.state!=='unknown')result=await verifyMethodSopWholeBytes161(owner);}}
  if(!result?.ok)setError(message[result?.state]||'未能完成原文字节核对。请保留原资料，核对本稿来源和读取范围后继续。');else setNotice(result.state==='unknown'?'本段核对只办理一次，结果尚未收到；请先核对本次原文段结果。':result.state==='verified'?'完整原文字节及摘要一致。扫描、批准与发布状态请核下方发布申请。':action==='recover'?'已收到原段核对结果，未重新核对或重复计段。':action==='prepare'?'已按本稿原修订准备分段核对，尚未核完整。':'本段原文字节已核对，请继续核剩余原文。');setTick(n=>n+1);
 }catch{setError('当前无法完成原文字节核对；原稿保留，请重新核读取范围。');}finally{running.current=false;setBusy(false);}};
 const openOriginal=()=>{const value=readVerifiedMethodSopOriginal161(owner);if(!value){setOriginal(null);setError('完整原文当前不可读，请先核完整字节和读取范围。');return;}try{setOriginal({...value,body:JSON.parse(value.utf8Bytes)});setError('');}catch{setOriginal({...value,body:null});}};
 if(!readAllowed)return null;
 return <section className="emt-sop-original" aria-label="本稿操作规程原文"><h4>本稿操作规程原文</h4><p>读取本稿已采用的操作规程并核完整字节。字节一致不代扫描或独立批准，发布状态请核下方发布申请。</p>
 {denied?<p role="status">当前原文读取受限，分段记录与正文均已遮蔽；恢复后继续核原修订。</p>:<>
 {!owner||ended?<><p>{ended?'原文字节核对会话已结束，业务原稿仍保留。':'尚未核对本稿的完整原文。'}</p><button disabled={busy||!draftReady} onClick={()=>run('prepare')}>准备核对本稿操作规程</button></>:<>
 <p><strong>{progress?.title}</strong> · 已确认{progress?.acknowledgedParts}/{progress?.totalParts}段 · 共{progress?.totalBytes}字节</p>
 {pending&&<p role="status">第{progress.pending.partNo}段结果待核，暂不继续下一段。</p>}{verified&&<p role="status">完整字节与原摘要一致；扫描、批准与发布状态请核下方申请。</p>}
 <div className="emt-actions"><button disabled={busy||pending||verified||progress?.receivedParts>=progress?.totalParts} onClick={()=>run('next')}>核对下一段原文</button><button disabled={busy||!pending} onClick={()=>run('recover')}>核对本次原文段结果</button><button disabled={busy||pending||verified} onClick={()=>run('whole')}>核对完整原文</button><button disabled={busy||!verified} onClick={openOriginal}>查看已核操作规程原文</button>{original&&<button onClick={()=>setOriginal(null)}>收起操作规程原文</button>}</div>
 {original&&verified&&<article aria-label="已核操作规程原文"><h5>{original.title}</h5>{original.body?<><p>{original.body.sopBody}</p><h5>原稿检验窗口说明</h5><p>{original.body.windowProtocol}</p></>:<pre>{original.utf8Bytes}</pre>}<details><summary>核本次完整原文和字节摘要</summary><p>原修订和字节仅作本次原件核对，不等于已取得现行规范使用资格。</p><pre>{JSON.stringify({revisionId:original.revisionId,sha256:original.sha256,utf8Bytes:original.utf8Bytes},null,2)}</pre></details></article>}
 <details><summary>核原文段记录与未办理事项</summary><OriginalFacts value={progress}/><pre>{JSON.stringify(progress,null,2)}</pre></details></>}
 </>}{busy&&<p role="status">正在核对原文字节，请保留当前页面。</p>}{notice&&<p role="status">{notice}</p>}{error&&<p role="alert" className="emt-error">{error}</p>}
 <SopPublicationScenario instruments={instruments} task={task} byteOwner={owner} methodId={methodId} readAllowed={readAllowed&&!denied&&!ended} verified={verified} role={role} endpoint={endpoint} delivery={delivery}/>
 </section>;
}
