// @ts-nocheck — 视觉稿移植（八十五节）
import {productionReleaseTotals} from './productionReleaseFacts';
import React from 'react';
import {canonicalInput} from './productionPlanningInputs';
import {releaseFrame} from './productionScheduleReleaseModel';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';
const businessTime=x=>new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(x));
export default function ProductionScheduleRelease({snapshot,result,request,reviewPending,current,productionSource,canRead,ledger,dispatch}){
 if(!ledger||!canRead)return null;
 const context={snapshot,result,request,reviewPending,current,productionSource,canRead},frame=releaseFrame(ledger,context),fresh=ledger.read?.frame===frame,body=ledger.read?.body,release=!ledger.pending?ledger.releases.find(x=>x.simulationId===result.id):null;
 const totals=release?productionReleaseTotals(release):null;
 const key=`${snapshot.sources.productionOrderId}-SCHEDULE-RELEASE-${ledger.releases.length+1}`;
 const scenarios=[['normal','本次执行来源完整'],['customer','订单客户排程用途受限'],['scope','执行受权集合未完整'],['policy','执行命令政策已换版'],['expired','执行读取已过期']];
 const action=unknown=>dispatch({type:'COMMIT',context,frame,key,intentCanonical:canonicalInput(body?.intent),unknown});
 return <section className="candidate-release"><div className="sources-section-heading"><h3>本单正式排程释放</h3><span className="sources-state">{ledger.pending?'原释放结果待核':release?'原释放已生成安排':'待执行岗核当前条件'}</span></div>
 <p>执行岗位：赵调度 · 排程执行岗；本次沿原批准范围整单采纳，不能在此编辑候选时间、资源或数量。</p>
 <div className="sources-design-block" role="group" aria-label="排程释放当前条件与权限"><div className="sources-form-grid"><label>执行条件案例<select value={ledger.scenario} disabled={!!ledger.pending} onChange={e=>dispatch({type:'CURRENT',value:{scenario:e.target.value}})}>{scenarios.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label className="sources-confirm"><input type="checkbox" checked={ledger.canRead} onChange={e=>dispatch({type:'CURRENT',value:{canRead:e.target.checked}})}/>执行岗读取原排程释放回执</label><label className="sources-confirm"><input type="checkbox" checked={ledger.canRelease} onChange={e=>dispatch({type:'CURRENT',value:{canRelease:e.target.checked}})}/>执行岗整单释放权限</label></div><p>独立的业务资料排程用途准入/权限读取，不复用生产来源发布时的客户准入；不是正式IAM或现代读取服务。缺项、变化、未知一律先核清。</p></div>
 {!ledger.canRead?<p role="status">当前执行岗无权读取原排程释放回执，原安排与回执仍保留。</p>:ledger.pending?<div className="sources-alert" role="status"><h4>原排程释放结果仍待核</h4><p>原执行编号 {ledger.pending.key}；不展示猜测数量、不重新安排或预留。</p><div className="sources-actions"><button className="button primary" onClick={()=>dispatch({type:'QUERY',canRead,completed:true})}>查询原释放结果</button><div className="sources-design-block" role="group" aria-label="原结果查询分支"><button className="button" onClick={()=>dispatch({type:'QUERY',canRead,completed:false})}>核对原释放：仍未确定</button><button className="button primary" onClick={()=>dispatch({type:'QUERY',canRead,completed:true})}>核对原释放：取得原确定回执</button></div></div></div>:release?<>
 <h4>正式排程已发布 · {release.result.assignmentCount}道工序</h4><dl className="facts sources-facts"><div><dt>正式安排</dt><dd>{release.result.assignmentCount}条</dd></div><div><dt>资源预约</dt><dd>{release.result.bookingCount}项</dd></div><div><dt>材料预留</dt><dd>{totals.reserved}千克 · {release.result.reservationCount}项</dd></div><div><dt>本单原料实物预约</dt><dd>{release.reservations.every(m=>m.dimensionReservation)?release.reservations.map(m=>m.initialPieceCount+'根').join('、'):'实物预约明细尚未取得'}</dd></div><div><dt>原实物库存</dt><dd>{release.currentRead.current.material.quantity}千克 · 未因预留扣减</dd></div></dl>
 <div className="sources-table-scroll"><table><thead><tr><th>已安排工序</th><th>计划主量</th><th>正式起止</th><th>预约资源</th></tr></thead><tbody>{release.assignments.map(x=><tr key={x.id}><td>{x.name}</td><td>{x.quantity.value}支</td><td><small>{businessTime(x.start)}</small><small>{businessTime(x.end)}</small></td><td>{release.bookings.filter(b=>b.assignmentId===x.id).map(b=>release.currentRead.current.resources.find(r=>r.id===b.resourceId)?.name??'原资源未齐').join('、')}</td></tr>)}</tbody></table></div>
 <p className="inline-note">原释放时预留{totals.reserved}千克，原其他有效预留{totals.otherReserved}千克，加总{totals.totalReserved}千克；原释放时实物{totals.stock}千克，当时剩余可分配{totals.available}。预留不是领料、实际耗用或开工。</p>
 <p>下一责任：仓储岗核本单预留及质量后另办领用；现场岗核正式安排、实际员工与当前占用，再登记接受和开工。本次释放本身不产生开工或实物出库；后续领料与受领请核本单派工接收页的当前原回执。</p>
 <a className="button primary" href="#dispatch-commitments">查看本单派工与领料</a>
 <details className="sources-original"><summary>核对本次原释放回执、安排与预约预留</summary><OriginalFacts value={release}/><pre>{JSON.stringify(release,null,2)}</pre></details>
 </>:<>
 <div className="sources-actions"><button className="button" onClick={()=>dispatch({type:'READ',context})}>重核本单当前释放条件</button></div>
 {!fresh&&<p className="sources-alert">尚未取得本次完整且未变化的执行读取。即使已经独立批准，也不能直接安排。</p>}
 {body&&<section aria-label={fresh?'本次执行读取结果':'上次执行读取结果'}><h4>{fresh?'本次执行读取结果':'上次执行读取结果（已非当前条件）'}</h4><p>读取业务时点 {body.clock.replace('T',' ')} · 有效至 {body.capture.expiresAt.replace('T',' ')}</p>{body.issues.length>0?<div className="sources-alert"><ul>{body.issues.map(x=><li key={x}>{x}</li>)}</ul></div>:<p className={fresh?'inline-note':'sources-alert'}>{fresh?'本次客户/备库用途、任务及受权范围、原候选批准、当前资源和材料完整集合已核齐；尚未提交正式安排。':'上次读取时曾核齐客户/备库用途、任务及受权范围、原候选批准、当时资源和材料完整集合；当前条件已变化，请重新读取后再判断本次是否可执行。'}</p>}
 <details className="sources-original"><summary>核对最近一次执行读取与原批准范围</summary><OriginalFacts value={body}/><pre>{JSON.stringify(body,null,2)}</pre></details></section>}
 <label className="sources-confirm"><input type="checkbox" checked={ledger.ack} disabled={!fresh||!body?.complete||!ledger.canRelease} onChange={e=>dispatch({type:'ACK',value:e.target.checked})}/>确认整单生成安排、资源预约和材料预留；不领料、不扣库存、不开工</label><div className="sources-actions"><button className="button primary" disabled={!fresh||!body?.complete||!ledger.ack||!ledger.canRelease} onClick={()=>action(false)}>确认发布正式排程</button><div className="sources-design-block" role="group" aria-label="原结果未知注入"><button className="button" disabled={!fresh||!body?.complete||!ledger.ack||!ledger.canRelease} onClick={()=>action(true)}>核对释放后结果未知</button></div></div>
 </>}
 {ledger.error&&<p className="sources-alert" role="alert">{ledger.error}</p>}
 </section>;
}
