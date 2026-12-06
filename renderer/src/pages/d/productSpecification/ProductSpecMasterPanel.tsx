// @ts-nocheck — 视觉稿移植
import React,{useEffect,useMemo,useState,useRef} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import {createSpecEngineeringReader,readSpecEngineeringSource,captureSpecEngineeringAuthorSourceFence} from '../productSpecification/specDraftSessionModel';
import {createLocalEngineeringProductSpecSource,readLocalEngineeringProductSpecSource,changeLocalEngineeringProductSpecSourceStatus} from '../engineeringBundle/localEngineeringProductSpecSource';

export default function ProductSpecMasterPanel({specSession,onSourceChange}){
 const [saved,setSaved]=useWorkspaceState('engineering.product-master.'+specSession.owner,()=>({source:null,code:'',customerItemCode:'',reason:''}));
 const [tick,setTick]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[rawOpen,setRawOpen]=useState(false),running=useRef(false);
 const nativeReader=useMemo(()=>createSpecEngineeringReader(specSession),[specSession.owner,specSession.authorityRevision]);
 const observed=useMemo(()=>({native:readSpecEngineeringSource(nativeReader),master:saved.source?readLocalEngineeringProductSpecSource(saved.source):null}),[nativeReader,saved.source,tick,specSession]);
 const {native,master}=observed,canMaintain=!!captureSpecEngineeringAuthorSourceFence(nativeReader),locked=busy||!canMaintain;
 useEffect(()=>{onSourceChange?.({source:saved.source,observation:tick});},[saved.source,tick,onSourceChange]);
 const run=async fn=>{if(running.current)return;running.current=true;setBusy(true);setError('');setNotice('');try{await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));const result=fn();if(!result.ok){setError(({current_spec_author_required:'当前仅可查看规格，不能维护主资料。请由有规格编制权限的岗位办理。',native_source_unavailable:'请先保存当前规格并核对来源。',native_source_changed:'规格或权限在保存时发生变化，请重新核对。',source_changed:'规格或权限在办理时发生变化，请重新核对。',source_or_author_denied:'当前规格来源或主资料维护权限不足。',invalid_source_input:'规格编码须填写1至64字符，客户产品代码最多200字符。',local_product_spec_unique_conflict:'同一客户已有该规格编码，请核对已有资料，不重复登记。',invalid_cas_or_status:'资料版本、启用状态或办理原因不符，请重新核对。',owner_ended:'原主资料会话已结束，不能用旧页面记录恢复办理。'})[result.state]||'本次未完成，请重新核对规格资料和维护权限。');}else{setNotice(result.rowVersion?'产品规格主资料已保存，当前第'+result.rowVersion+'版。':'产品规格主资料已保存。');}setTick(x=>x+1);}finally{running.current=false;setBusy(false);}};
 const create=()=>run(()=>{const result=createLocalEngineeringProductSpecSource(nativeReader,saved.code,saved.customerItemCode===''?null:saved.customerItemCode);if(result.ok)setSaved(x=>({...x,source:result.source}));return result;});
 const change=status=>run(()=>changeLocalEngineeringProductSpecSourceStatus(saved.source,master.row.row_version,status,saved.reason));
 if(native.state==='denied'||native.state==='missing_owner_or_reader')return <section className="surface spec-full-card" aria-label="产品规格主资料"><h3>产品规格主资料</h3><p role="status">当前不能查看规格资料，请恢复原规格读取权限后再核对。</p></section>;
 if(saved.source&&!master)return <section className="surface spec-full-card" aria-label="产品规格主资料"><h3>产品规格主资料</h3><p role="status">当前主资料不可读取，原登记记录保留；请核对原规格与主资料读取权限。</p><button disabled={busy} onClick={()=>setTick(x=>x+1)}>重新核对产品规格主资料</button></section>;
 return <section className="surface spec-full-card" aria-label="产品规格主资料"><h3>产品规格主资料</h3>
 <details><summary>主资料与技术规格怎样接续</summary><p>规格编码与客户产品代码用于识别产品；已保存的技术规格另保参数与图纸。维护主资料后，工程整包仍须核对各份技术原稿和发布条件。</p></details>
 {native.state!=='current_received'&&<p role="status">当前技术规格尚未保存或来源待核，请先核对原规格。</p>}
 {!canMaintain&&<p role="status">当前只能查看，不能维护产品规格主资料。</p>}
 <div className="spec-full-grid"><label className="spec-full-field"><span>规格编码</span><input maxLength={64} required disabled={locked||!!saved.source} value={master?.row.code??saved.code} onChange={e=>setSaved(x=>({...x,code:e.target.value}))}/></label><label className="spec-full-field"><span>客户产品代码（未提供可留空）</span><input maxLength={200} disabled={locked||!!saved.source} value={master?.row.customer_item_code??saved.customerItemCode} onChange={e=>setSaved(x=>({...x,customerItemCode:e.target.value}))}/></label></div>
 {!saved.source?<button disabled={locked||!saved.code.trim()} onClick={create}>{busy?'保存中…':'登记产品规格主资料'}</button>:<>
 <p>资料第{master.row.row_version}版 · {master.row.status==='active'?'启用':'停用'}{!master.current&&master.row.status==='active'?' · 上游规格待核':''}</p>
 <label className="spec-full-field"><span>主资料状态变更原因</span><textarea rows={2} maxLength={2000} disabled={locked} value={saved.reason} onChange={e=>setSaved(x=>({...x,reason:e.target.value}))}/></label>
 <div className="spec-full-actions"><button disabled={locked||!saved.reason.trim()||master.row.status!=='active'} onClick={()=>change('inactive')}>停用本规格主资料</button><button disabled={locked||!saved.reason.trim()||master.row.status!=='inactive'} onClick={()=>change('active')}>启用本规格主资料</button><button disabled={busy} onClick={()=>setTick(x=>x+1)}>重新核对产品规格主资料</button></div>
 <DesignTool title="产品规格主资料原记录"><button aria-expanded={rawOpen} onClick={()=>setRawOpen(x=>!x)}>查看产品规格主资料完整原记录</button>{rawOpen&&<pre>{JSON.stringify(master,null,2)}</pre>}<p>实际本地新建product_spec，保原规格观察血缘；不冒企业原主档、正式部署或原历史版本，JSON不能恢复来源能力。停用与重新启用分别保CAS与原记录。</p></DesignTool>
 </>}{error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}</section>;
}
