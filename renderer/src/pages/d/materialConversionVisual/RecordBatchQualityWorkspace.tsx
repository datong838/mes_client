// @ts-nocheck — 视觉稿移植（八十六节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import NormalSourceCaptureWorkspace from './NormalSourceCaptureWorkspace';
import {openRecordBatchQualityReader,recordBatchQualityReaderView,makeRecordBatchQualityBusiness,compileRecordBatchQualityConsumer,validateRecordBatchQualityPreparation,readRecordBatchQualityPreparation,readRecordBatchQualityDocument,setRecordBatchQualityCondition,setRecordBatchQualityRole,advanceRecordBatchQualityPolicy,advanceRecordBatchScopeAccount,addRecordBatchOrdinaryRoot} from './recordBatchQualityReader';

// Qualification has its own simulated role. It never changes physical-source permissions.
export default function RecordBatchQualityWorkspace({sourceOwner,physicalBusiness}){
  const [s,setState]=useWorkspaceState('material-conversion.batch-quality-reader.local.1',()=>({owner:openRecordBatchQualityReader(sourceOwner),business:null,plan:null,message:'先明确准备当前炉次的用途候选。',selected:null,revision:0}));
  const view=recordBatchQualityReaderView(s.owner),readable=view.state==='readable',operator=readable&&view.role==='operator';
  const current=s.business?{...structuredClone(physicalBusiness),policyRevisionId:s.business.policyRevisionId,qualityIntent:structuredClone(s.business.qualityIntent)}:null;
  const validation=s.plan?validateRecordBatchQualityPreparation(s.owner,s.plan.token,current):null;
  const original=s.plan?readRecordBatchQualityPreparation(s.owner,s.plan.token):null;
  const currentPlan=validation?.status==='current_local_preparation';
  const doc=s.selected?readRecordBatchQualityDocument(s.owner,s.selected.ref,s.selected.role):null;
  const update=patch=>setState(old=>({...old,...patch,revision:old.revision+1}));
  const hostChange=fn=>{fn();update({});};
  const prepare=()=>{const next=makeRecordBatchQualityBusiness(s.owner,physicalBusiness);update({business:next.business||s.business,message:next.status==='prepared_business'?'已准备新用途候选；尚未编译。既有原包仍保留为历史观察。':`准备未通过：${next.reason}`,selected:null});};
  const compile=()=>{const next=compileRecordBatchQualityConsumer(s.owner,current);update({plan:next.status==='compiled_scope_only'?next:s.plan,message:next.status==='compiled_scope_only'?'本次同帧核对通过，已保存完整用途原包。尚不能登记炉次。':`本次未编译：${(next.errors||[next.status]).join('；')}`,selected:null});};
  const firstMeasurement=physicalBusiness.inputs[0]?.quantity.measurement.documentRevisionId;
  const unitLabel=row=>{const u=readRecordBatchQualityDocument(s.owner,row.sourceLocatorEvidence,'source_locator')?.body.unitDefinition;return u?.code==='piece'?'件':u?.code||'单位待核';};
  return <section className="conversion-batch-quality" aria-label="炉次用途同帧核对">
    <h3>逐份核用途，保留同一炉次原输入</h3>
    <p>当前支持本地整份公司份额与实际无普通根查询。公司投入逐份核资格，外方投入保留正物量、公司质量量为0。发现普通根时转完整捕获核对，不补空凭据。</p>
    <div className="conversion-batch-controls">
      <label>用途核对岗位<select value={view.role} disabled={!s.owner} onChange={e=>hostChange(()=>setRecordBatchQualityRole(s.owner,e.target.value))}><option value="operator">用途协调岗</option><option value="reviewer">用途复核岗（只读原包）</option><option value="warehouse">仓储岗（无用途正文）</option>{!s.owner&&<option value="missing">原读取方不可核</option>}</select></label>
      <label>用途来源读取<select value={view.condition} disabled={!s.owner} onChange={e=>hostChange(()=>setRecordBatchQualityCondition(s.owner,e.target.value))}><option value="ready">完整可读</option><option value="ordinary_partial">普通根集合缺页</option><option value="offline">离线</option><option value="denied">撤销读取</option>{!s.owner&&<option value="missing">原读取方不可核</option>}</select></label>
    </div>
    <div className="conversion-batch-source-actions"><button className="button" disabled={!operator} onClick={prepare}>准备当前炉次用途候选</button><button className="button" disabled={!operator||!s.business} onClick={compile}>核同帧来源并编译用途原包</button></div>
    <div role="status" className="conversion-batch-check"><strong>{!readable?'用途正文当前不可读':currentPlan?'当前本地准备仍有效 · 正式登记待核':s.plan?'原用途包已非当前准备 · 保留历史观察':'尚无当前用途原包'}</strong><p>{readable?s.message:'原输入和原引用保留；不展示旧用途正文。恢复读取后仍需明确准备，不自动重签。'}</p><p>不创建库存、质量耗用、正式炉次或付款。完整普通根捕获、治理与最终登记还没接着办。</p></div>
    {original&&<>
      <p>{currentPlan?'当前准备':'只读历史观察'} · 原包覆盖{original.consumerPlan.length}份投入；查询来自本地完整集合。</p>
      <div className="conversion-batch-scroll" tabIndex={0} aria-label="逐投入用途份额，可横向滚动"><table><thead><tr><th>原投入键</th><th>用途</th><th>原生单位</th><th>核验原生量</th><th>公司份额</th><th>普通份额</th><th>当前原件阅读</th></tr></thead><tbody>{original.consumerPlan.map(row=><tr key={row.sourceClientKey}><th scope="row">{row.sourceClientKey}</th><td>{row.purpose==='reference_only'?'外方参考':'公司本次资格'}</td><td>{unitLabel(row)}</td><td>{row.actualNative}</td><td>{row.scopeNative}</td><td>{row.ordinaryNative}</td><td><button className="button" onClick={()=>update({selected:{ref:row.sourceLocatorEvidence,role:'source_locator'}})}>核 {row.sourceClientKey} 来源定位</button><button className="button" onClick={()=>update({selected:{ref:row.noRootEvidence,role:'no_root'}})}>核 {row.sourceClientKey} 无普通根查询</button></td></tr>)}</tbody></table></div>
      <button className="button" onClick={()=>update({selected:{ref:original.reference,role:'consumer_plan'}})}>阅读已保存用途原包</button>
    </>}
    {s.selected&&<section className="conversion-batch-document" aria-label="用途原件阅读">{doc?<><h4>本地已登记用途原件 · {currentPlan?'当前准备':'历史观察'}</h4><pre>{doc.bytes}</pre></>:<p>原件当前不可读取，保留原引用；不以缓存正文替代当前权限。</p>}<button className="button" onClick={()=>update({selected:null})}>关闭用途原件</button></section>}
    <details><summary>用途来源变化演练</summary><p>仅改变本地指定观察。旧包保原，旧准备失效；恢复读取不会自动重签。</p><div className="conversion-batch-source-actions"><button className="button" disabled={!operator} onClick={()=>hostChange(()=>advanceRecordBatchQualityPolicy(s.owner))}>观察用途政策修订</button><button className="button" disabled={!operator} onClick={()=>hostChange(()=>advanceRecordBatchScopeAccount(s.owner,firstMeasurement))}>观察首份账户版本变化</button><button className="button" disabled={!operator} onClick={()=>hostChange(()=>addRecordBatchOrdinaryRoot(s.owner,firstMeasurement))}>观察首份实际普通根出现</button></div></details>
    <details><summary>核对用途完整原包与本地登记</summary>{readable?<pre>{JSON.stringify({reader:view,business:operator?current:null,preparation:original,validation,writeAdmission:false},null,2)}</pre>:<p>当前不展示用途正文。</p>}</details>
    <NormalSourceCaptureWorkspace qualityOwner={s.owner} business={current}/>
  </section>;
}
