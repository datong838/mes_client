// @ts-nocheck — 视觉稿移植（九十四节）
import React,{useEffect,useState} from 'react';
import {useTaskJourney} from '../../../components/visualShared/TaskJourney';
import {initialRecoveryExecution,recoveryExecutionCommand} from './recoveryExecutionModel';
import {taskHref} from '../../../components/visualShared/taskRoute';
import Hint from '../../../components/visualShared/ContextHint';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';
const localTime=iso=>Number.isFinite(Date.parse(iso))?new Date(Date.parse(iso)+8*3600000).toISOString().slice(0,16):'';
export default function RecoveryExecutionWorkspace(){
  const {planning:p,setPlanning}=useTaskJourney(),[read,setRead]=useState(false),[ack,setAck]=useState(false),[busy,setBusy]=useState(false),[initialError,setInitialError]=useState('');
  const [exampleTask,setExampleTask]=useState(0);
  useEffect(()=>{let alive=true;const captured=p;if(p?.assignmentsRead&&!p.onsite&&p.current.access)initialRecoveryExecution(p).then(value=>{if(alive)setPlanning(old=>old===captured?{...old,onsite:value}:old);}).catch(e=>{if(alive)setInitialError(e.message);});return()=>{alive=false;};},[p,setPlanning]);
  const back=<a className="button secondary" href={taskHref()}>返回本任务全程</a>;
  if(!p)return <section className="task-journey"><header><small>生产现场 / 恢复任务</small><h1>恢复生产任务</h1><p>查看重新安排的工序和现场准备情况。</p></header><section className="surface task-source"><h2>现场任务对照</h2><p>当前可查资料，与当前任务独立；任务尚未开始。</p><div className="planning-table"><table><thead><tr><th>生产任务</th><th>计划数量</th><th>计划时间</th><th>状态</th><th>查看</th></tr></thead><tbody>{[['第一批','3 支','08:00—08:30'],['第二批','2 支','08:30—09:00']].map(([name,quantity,time],i)=><tr key={name}><td>{name}</td><td>{quantity}</td><td>{time}</td><td>待核现场</td><td><button type="button" aria-pressed={exampleTask===i} onClick={()=>setExampleTask(i)}>查看</button></td></tr>)}</tbody></table></div><p role="status">当前查看：{exampleTask===0?'第一批 · 3 支 · 08:00—08:30':'第二批 · 2 支 · 08:30—09:00'}。设备、模具与人员准备情况待核对。</p><p>尚未取得当前恢复任务，请先返回排程查看。</p><a className="button" href="#recovery-scheduling">查看恢复排程</a></section></section>;
  if(!p.current.access||p.onsite?.access===false)return <section className="surface task-journey"><h1>当前任务范围不可读取</h1><p>原事实仍保留，当前不显示员工、资源原件或结果细节。</p>{back}</section>;
  if(!p.assignmentsRead||p.unknown)return <section className="surface task-journey"><h1>先核本次两项实际新安排</h1><p className="ui-hint">前岗未完成当前有权读取，或原采纳仍未知，不能按计数猜新派工。</p>{back}</section>;
  const s=p.onsite;if(!s)return <section className="surface task-journey"><h1>读取本案现场原件</h1><p role="status">{initialError||'正在按实际新安排读取独立当前来源…'}</p>{back}</section>;
  const a=p.release.assignments.find(x=>x.id===s.selected),index=p.release.assignments.findIndex(x=>x.id===s.selected),execution=s.executions[s.selected];
  const update=patch=>{setRead(false);setAck(false);setPlanning(old=>({...old,onsite:{...old.onsite,...patch,error:''}}));};
  const edit=(key,value)=>update({form:{...s.form,[key]:value}});
  async function run(command){if(busy)return;setBusy(true);const captured=p;try{const next=await recoveryExecutionCommand(captured,command);setPlanning(old=>old===captured?next:{...old,onsite:{...old.onsite,error:'办理期间当前来源变化，保留原事实，请重新核对。'}});setRead(false);setAck(false);}finally{setBusy(false);}}
  if(s.unknown)return <section className="surface task-journey"><h1>原实际开始结果待核</h1><p>只核本次原开始提交，不换键再开始；原发生时刻和资源范围保留。</p><details><summary>核对原开始身份与输入摘要</summary><OriginalFacts value={s.unknown}/><pre>{JSON.stringify(s.unknown,null,2)}</pre></details><button className="button" disabled={busy} onClick={()=>run('query')}>查询本次原开始回执</button>{s.error&&<p role="alert">{s.error}</p>}{back}</section>;
  const firstAssignment=p.release.assignments[0];
  const firstExecution=s.executions[firstAssignment.id];
  const sharedResourceHasLiveHold=a.resources.some(r=>s.states.some(x=>x.resourceId===r.resource_id&&x.complete&&x.holds.length>0));
  const startFields=<div className="planning-fields"><label>业务日期<input type="date" disabled={busy||!!execution||index!==0} value={s.form.businessDate} onChange={e=>edit('businessDate',e.target.value)}/></label><label>实际开始时刻 · 北京时间<input type="datetime-local" disabled={busy||!!execution||index!==0} value={localTime(s.form.startedAt)} onChange={e=>edit('startedAt',e.target.value?e.target.value+':00+08:00':'')}/></label><label>实际作业人<input readOnly value="林舟 · 本案实际员工"/></label><label>首次实际阶段<input readOnly value="准备／换模"/></label><label>本次事实原因<input value={s.form.reason} disabled={busy||!!execution||index!==0} onChange={e=>edit('reason',e.target.value)}/></label></div>;
  return <section className="task-journey"><header><small>现场执行 / 本次真实新安排接收 · 业务资料</small><h1>核清本案现场，再登记实际开始</h1></header><div className="task-boundary"><strong>页面范围</strong><p>本次从同一恢复意图实际生成的两项新安排接力。计划预约、现场占用、报工与耗料分别记录。</p></div>
    <div className="task-boundary"><strong>本例现场时钟：2026年10月27日08:05（北京时间）</strong><p>独立现场观察07:59，首项实际准备开始证据08:00、见证记录08:02。新的现场原件有自己的人员、资格、客户用途和准备阶段材料政策，未使用昨日冻结idle或旧工作区证据。</p></div>
    <section className="surface task-source"><div className="planning-toolbar"><label>本次实际新安排<select aria-label="本案现场安排" disabled={busy} value={s.selected} onChange={e=>update({selected:e.target.value})}>{p.release.assignments.map((x,i)=><option value={x.id} key={x.id}>安排{i+1} · {x.quantity}支 · {s.executions[x.id]?'已登记准备开始':'尚未开始'}</option>)}</select></label><label>核对办理职责<select aria-label="本案现场职责" disabled={busy} value={s.role} onChange={e=>update({role:e.target.value})}><option value="recorder">现场记录岗</option><option value="reader">只读查看</option></select></label>{back}</div>
      <div className="planning-facts"><div><small>当前本项主量</small><strong>{a.quantity}支</strong></div><div><small>本项实际执行</small><strong>{execution?'准备阶段已开始':'尚未开始'}</strong></div><div><small>本案两项已开始</small><strong>{Object.keys(s.executions).length}／2</strong></div><div><small>恢复额度仍已采纳</small><strong>{p.current.capacity.used}支</strong></div></div>
      <p>记录账号：现场记录员（账号未绑定员工）；本案首项实际作业人：林舟。人员资源与员工身份通过指定映射读取，不以记录账号、资源号或计划第一人代替。</p>
      {index===1&&<p className="task-boundary">另2支保持独立未开始。当前指定实际开始证据只对应首3支，且两项共用机台／模具／人员。{sharedResourceHasLiveHold?'当前共享资源已有实际占用，须先核可用状态。 ':'开始前仍须核当前共享资源状态。 '}第二项须另有自身开始证据。</p>}
    </section>
    <section className="surface task-source"><h2>开始前，先核完整现场范围</h2><p>本项需要机台B、CG-60模具与林舟人员资源全部在场。原三条正式资源桥及其预约分别保留；一项不能漏模具或员工。</p><div className="planning-table"><table><thead><tr><th>本项应占用资源</th><th>计划片</th><th>当前认知</th><th>实际占用</th></tr></thead><tbody>{a.resources.map((r,i)=>{const x=s.states.find(x=>x.resourceId===r.resource_id);return <tr key={r.assignmentResourceId}><td>{r.name}</td><td>本安排第{i+1}片</td><td>{!x?.complete?'来源未齐':x.state==='idle'?'独立观察空闲':x.state==='occupied'?'已有实际占用':'当前未知'}</td><td>{!x?.complete?'实际占用待核':x.holds.length?`${x.holds.length}项仍有效`:'指定完整占用集合无活跃项'}</td></tr>;})}</tbody></table></div>
      <details><summary>核对本案独立当前原件</summary><p>实际员工林舟的法人／场地／工序任职和资格覆盖首次有限资源窗口。法人沿订单与工序范围原件解析，不能只从场地推法人。当前记录权限与实际人员资格分开。</p><p>本案准备阶段政策允许既定6公斤材料预留作为准备前提，预留仍未履行；此步不领料、不耗料。后续进入生产须另核适用条件。本案观察新鲜度规则为10分钟，只限此指定政策。</p><pre>{JSON.stringify(s.sourceArchive,null,2)}</pre><label><input type="checkbox" checked={read} disabled={busy||!!execution||index!==0} onChange={e=>{setRead(e.target.checked);setAck(false);}}/>已核本项完整当前范围及原开始事实证据，不生成批准或测量</label></details>
    </section>
    <section className="surface task-source"><h2>{index===0?(execution?'首项准备开始已登记':'登记本项已实际发生的准备开始'):'第二项准备开始前提'}</h2>
      {index!==0?<><p>请取得第二项自己的实际开始证据，并核当时的机台、模具和人员状态。</p><details><summary>{firstExecution?'查看首项已登记输入':'查看首项拟登记输入'}</summary>{startFields}</details></>:<>
      {startFields}
      <label><input type="checkbox" checked={ack} disabled={!read||busy||!!execution} onChange={e=>setAck(e.target.checked)}/>已核同一实际安排、时刻、员工及全部首次应占用片；只登记实际开始</label>
      <div className="planning-toolbar"><Hint text="仅本地登记实际准备开始与三资源占用；不远程开机、不报产量或材料耗用。"><button className="button" disabled={busy||!read||!ack||!!execution||s.role!=='recorder'||index!==0} onClick={()=>run('start')}>登记首3支实际准备开始</button></Hint><button className="button secondary" disabled={busy||!read||!ack||!!execution||s.role!=='recorder'||index!==0} onClick={()=>run('startUnknown')}>核对开始后回执中断</button></div>
      </>}
      {s.error&&<p role="alert" className="task-boundary">{s.error}</p>}
      {execution&&<><p className="task-step-state">首3支已登记准备开始，建立三项实际占用、三个occupied观察，当前状态各从第9版到第10版。另2支仍未开始。</p><p>原预约仍保，恢复额度仍已用5、旧关闭20／旧余量30不动；本步未新增报工、库存移动或工资。</p><details><summary>核对原开始六字段结果及实际占用桥</summary><p>原R仅六字段，hold／观察／桥是同一writer的独立读展示。</p><pre>{JSON.stringify(s.events,null,2)}</pre></details></>}
    </section>
    <details className="task-source"><summary>审阅当前变化与异常分支</summary><p>以下仅本地审阅注入；原资料不被勾选修复，不自动造新证据或清除占用。</p><div className="planning-toolbar"><button className="button secondary" disabled={busy||!!execution||index!==0} onClick={()=>update({states:s.states.map((x,i)=>i===0?{...x,state:'unknown',complete:false,observationId:null,version:(BigInt(x.version)+1n).toString()}:x)})}>核对机台当前未知</button><button className="button secondary" disabled={busy||!!execution||index!==0} onClick={()=>update({sources:{...s.sources,employment:{...s.sources.employment,qualified:false}}})}>核对实际员工资格失效</button><button className="button secondary" disabled={busy} onClick={()=>update({access:false})}>核对当前现场用途撤权</button></div></details>
    <section className="surface task-source"><h2>下一责任仍要接好</h2><p>本次终点仅是首项准备开始。持续阶段、结束、占用清除、报工、实物受领与耗用均另办；共享资源有占用就继续保持，不能按计划钟自动结束。另一2支需自己的实际新来源与开始证据。</p>{back}</section>
  </section>;
}
