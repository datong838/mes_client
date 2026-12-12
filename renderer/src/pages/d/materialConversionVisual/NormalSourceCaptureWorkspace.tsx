// @ts-nocheck — 视觉稿移植（八十六节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {normalCurrentSetCodecDescriptor} from './normalCurrentSetCodec';
import {recordBatchQualityReaderView} from './recordBatchQualityReader';
import {openNormalSourceQueryBook,normalSourceQueryBookView,captureNormalSourceBook,readNormalSourceDocument,validateNormalSourceCapture,setNormalSourceBookCondition,observeNormalDirectoryRevision,observeNormalCaptureDriftOnce} from './normalSourceQueryBook';
const groups=normalCurrentSetCodecDescriptor().groups,labels={release_basis:'检验与放行依据',restriction_history:'限制与撤回历史',physical_lineage:'实物来源与原回执',stock_current:'当前库存',custody_current:'当前保管',supplier_current:'当前供应商在外',domain_impacts:'业务影响',authority_period:'授权与期间'};
export default function NormalSourceCaptureWorkspace({qualityOwner,business}){
  const [s,setState]=useWorkspaceState('material-conversion.normal-source-capture.local.1',()=>({book:openNormalSourceQueryBook(qualityOwner),capture:null,notice:'先准备当前用途候选，再捕获同一输入的来源。',group:'release_basis',selected:null,revision:0}));
  const view=normalSourceQueryBookView(s.book),operator=recordBatchQualityReaderView(qualityOwner).role==='operator',readable=view.state==='readable';
  const original=s.capture?readNormalSourceDocument(s.book,s.capture.capture,'source_capture'):null,validation=s.capture?validateNormalSourceCapture(s.book,s.capture.token,business):null;
  const history=s.history?.length?s.history:s.capture?[s.capture]:[],viewingHistory=history.length>0&&s.capture?.capture.id!==history[history.length-1].capture.id;
  const current=!viewingHistory&&(validation?.status==='current_reference_source'||validation?.status==='current_incomplete_diagnostic'),selected=s.selected?readNormalSourceDocument(s.book,s.selected.ref,s.selected.role):null;
  const update=patch=>setState(old=>({...old,...patch,revision:old.revision+1}));
  const capture=()=>{const r=captureNormalSourceBook(s.book,business);update({capture:r.capture?r:s.capture,history:r.capture?[...history,r]:history,selected:null,notice:r.status==='captured_reference_source'?'72项参考来源查询已封存，尚未取得普通质量资格。':r.status==='captured_diagnostic'?'实际普通根索引存在，完整检验/放行原始记录尚未交付；已保存欠证诊断。':`本次未封存：${r.reason||r.status}。原引用保留。`});};
  return <section className="conversion-batch-quality" aria-label="普通来源查询与欠证">
    <h4>普通来源：查完整原链，不把空页当无根</h4>
    <p>没有普通根且普通份额为0时，只封存参考分支。有根时还需质量方的检验、放行、限制及原回执完整链；未交付的量和集合保留待核。</p>
    <div className="conversion-batch-controls"><label>普通来源记录读取<select disabled={!view.ownerId||!operator} value={view.condition} onChange={e=>{setNormalSourceBookCondition(s.book,e.target.value);update({});}}><option value="ready">当前来源记录可读</option><option value="partial">必要来源缺页</option><option value="offline">离线保留原输入</option><option value="denied">当前撤读</option>{view.condition==='missing'&&<option value="missing">原来源记录不可核</option>}</select></label><button className="button" disabled={!operator||!readable||!business} onClick={capture}>捕获同一候选的参考来源或欠证诊断</button></div>
    <div className="conversion-batch-check" role="status"><strong>{!readable?'普通来源正文当前不可读':original?current?(original.body.sourceComplete?'参考分支查询已封存 · 普通资格仍待核':'普通根详情未交付 · 保留NULL'):'原来源档用于历史观察':'尚无当前来源档'}</strong><p>{readable?s.notice:'原引用保留；不展示缓存正文，也不从归档重建来源书。'}</p><p>查询完成不等批准、普通资格或炉次已登记。后继仍由质量来源责任岗补真实原链，委外协调岗再核当前候选。</p></div>
    {original&&<>
      <label>来源观察档<select value={s.capture.capture.id} onChange={e=>update({capture:history.find(r=>r.capture.id===e.target.value),selected:null})}>{history.map((r,index)=><option key={r.capture.id} value={r.capture.id}>观察{index+1} · {r.sourceComplete?'零普通根参考分支':'普通根欠证诊断'}{index===history.length-1?' · 最近一次':''}</option>)}</select></label>
      <p>{current?'本次来源观察':'历史来源观察'}：本次处理72项来源查询请求，普通根索引{original.body.rootObservation.rootIds.length}个；{original.body.sourceComplete?'仅覆盖零普通根的参考分支。':'普通根的原始资料未交付，继续保留待核。'}</p>
      <details><summary>查看八组来源查询明细</summary><label>来源责任组<select value={s.group} onChange={e=>update({group:e.target.value})}>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><div className="conversion-batch-scroll" tabIndex={0} aria-label="普通来源逐集合查询，可横向滚动"><table><thead><tr><th>固定来源集合</th><th>本次实际行数</th><th>查询证据</th></tr></thead><tbody>{groups[s.group].map(table=>{const set=original.body.sourceSets[table];return<tr key={table}><th scope="row">{table}</th><td>{set.totalCount===null?'未交付 / NULL':set.totalCount}</td><td><button className="button" onClick={()=>update({selected:{ref:set.queryEvidence,role:'query_predicate'}})}>核 {table} 查询</button></td></tr>;})}</tbody></table></div><button className="button" onClick={()=>update({selected:{ref:original.body.groupManifests[s.group].completePredicateEvidence,role:'group_predicate'}})}>核本责任组查询依据</button></details>
      <button className="button" onClick={()=>update({selected:{ref:s.capture.capture,role:'source_capture'}})}>阅读已保存来源档</button>
    </>}
    {s.selected&&<details open className="conversion-batch-document"><summary>来源原件阅读</summary>{selected?<><p>{current?'当前来源观察':'历史来源观察'} · 本地固定角色原件</p><pre>{selected.bytes}</pre></>:<p>当前无权或原签发方不可核，保留原引用。</p>}<button className="button" onClick={()=>update({selected:null})}>关闭来源原件</button></details>}
    <details><summary>来源变化对照</summary><p>只改变本地观察。旧原件保原，旧帧失效；不创建业务事实。</p><div className="conversion-batch-source-actions"><button className="button" disabled={!operator||!readable||!s.capture} onClick={()=>{observeNormalDirectoryRevision(s.book);update({});}}>观察原目录行版本变化</button><button className="button" disabled={!operator||!readable||!business} onClick={()=>{observeNormalCaptureDriftOnce(s.book);capture();}}>采集途中真实来源变化</button></div></details>
    <details><summary>核当前来源登记与原帧</summary>{readable?<pre>{JSON.stringify({view,validation,reference:original?s.capture.capture:null,original:original?.body||null,writeAdmission:false},null,2)}</pre>:<p>当前不展示来源正文。</p>}</details>
  </section>;
}
