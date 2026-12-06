// @ts-nocheck — 视觉稿移植（八十八节）
import ReworkPreparation from './ReworkPreparation';
import React,{useEffect,useState} from 'react';
import {useWorkspaceSnapshot,useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {readSameResultDispositionSource} from '../qualityVisual/sameResultDispositionSource';
import {readReworkHandoff,receiveReworkHandoff} from './reworkDispositionHandoff';
import '../inspectionStandards/methodStandardVisual.css';
import '../qualityVisual/sameResultDisposition.css';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';

export default function ReworkDispositionIntake({offer}){
  const qualityOffer=offer?.qualityOffer;
  const quality=useWorkspaceSnapshot(offer?.qualityCaseKey||'quality.missing-disposition');
  const producer=useWorkspaceSnapshot(qualityOffer?.producerKey||'quality.missing-result');
  const sampling=useWorkspaceSnapshot(qualityOffer?.samplingKey||'quality.missing-sampling');
  const preparation=useWorkspaceSnapshot(qualityOffer?.preparationKey||'quality.missing-preparation');
  const standard=useWorkspaceSnapshot(qualityOffer?.upstream?.producerKey||'quality.missing-standard');
  const [saved,setSaved]=useWorkspaceState('production.rework.receive:'+ (offer?.decisionId||'missing'),()=>({receipt:null,pending:false,person:'',role:'engineer',endpoint:'desktop',confirmed:false,scene:'ready',delivery:'known'}));
  const [current,setCurrent]=useState(null),[error,setError]=useState(''),[checking,setChecking]=useState(true),[tick,setTick]=useState(0);
  const edit=patch=>{setSaved({...saved,...patch,...('person'in patch||'role'in patch||'endpoint'in patch||'scene'in patch?{confirmed:false}:{})});setError('');};
  const read=()=>{
    if(saved.scene==='read_denied')throw Error('本次返工交接读取已撤回，明细与原记录已遮蔽');
    if(saved.scene==='changed')throw Error('本轮返工来源未核齐，请回质量原决定补齐当前材料后重新交接');
    return readReworkHandoff(offer,quality?.case,readSameResultDispositionSource(qualityOffer,{producer,sampling,preparation,standard}));
  };
  useEffect(()=>{let live=true;setChecking(true);const id=requestAnimationFrame(()=>{try{const c=read();if(live){setCurrent(c);setError('');}}catch(e){if(live){setCurrent(null);setError(e.message);}}finally{if(live)setChecking(false);}});return()=>{live=false;cancelAnimationFrame(id);};},[offer,quality,producer,sampling,preparation,standard,saved.scene,tick]);
  const receive=()=>{try{
    if(saved.pending)throw Error('原接收结果待核，请只查询原记录');
    if(saved.scene==='denied')throw Error('本次接收权限不足，原交接仍可读取');
    const c=read(),receipt=receiveReworkHandoff(c,{person:saved.person,role:saved.role,endpoint:saved.endpoint,confirmed:saved.confirmed,existing:saved.receipt});
    setSaved({...saved,receipt,pending:saved.delivery==='unknown',confirmed:false});setError('');
  }catch(e){setError(e.message);}};
  const recover=()=>{try{read();if(!saved.receipt||!saved.pending)throw Error('没有本次待核的接收原记录');setSaved({...saved,pending:false});setError('');}catch(e){setError(e.message);}};
  return <main className="method-standard-workspace same-result-disposition" aria-label="本批返工生产工程交接">
    <header><div><small>生产与工程 · 本批合成返工接续</small><h1>接收本批返工处置</h1><p>沿质量原决定接手指定工序和未完责任，接收不等已准备、开工或完成返工。</p></div><a href="#quality">返回本批质量决定</a></header>
    <div className="msv-toolbar"><label>接手职责<select aria-label="返工接手职责" disabled={saved.pending} value={saved.role} onChange={e=>edit({role:e.target.value})}><option value="engineer">工程接手岗</option><option value="production">生产接手岗</option><option value="observer">质量观察岗</option></select></label><label>任务端<select aria-label="返工接手任务端" disabled={saved.pending} value={saved.endpoint} onChange={e=>edit({endpoint:e.target.value})}><option value="desktop">专业桌面</option><option value="web">Web协同</option><option value="mobile">移动观察</option><option value="touch">车间触摸观察</option><option value="management">经营管理观察</option><option value="device">设备同步观察</option></select></label><strong role="status">{saved.pending?'本次接收结果待核':!current?'当前来源待核':saved.receipt?'返工已接收；准备进度见下方':'待生产工程接收'}</strong></div>
    <details><summary>返工交接合成设置</summary><label>返工交接当前条件<select aria-label="返工交接当前条件" value={saved.scene} onChange={e=>edit({scene:e.target.value})}><option value="ready">本次业务来源齐备</option><option value="changed">本轮来源未核齐</option><option value="denied">本次接收权限不足</option><option value="read_denied">本次返工交接读取撤回</option></select></label><label>本次接收结果<select aria-label="返工接收结果情境" disabled={saved.pending} value={saved.delivery} onChange={e=>edit({delivery:e.target.value})}><option value="known">正常收到结果</option><option value="unknown">接收一次，结果中断</option></select></label><p>全部为本会话合成条件；不授真实权限，不登记企业工单、实际执行或库存流水。</p></details>
    {checking?<p role="status">正在核原标准、样件、检验结果与返工决定…</p>:!current?<section className="msv-card"><p role="status">本次原来源不可读取，返工明细与接收记录不展示。</p><button onClick={()=>setTick(n=>n+1)}>重新核本批返工来源</button></section>:saved.pending?<section className="msv-card"><p role="status">本次接收结果未知，保留同次原记录；不换人、换端或再建一次接收。</p><button onClick={recover}>核对本次返工接收原结果</button></section>:<>
      <section className="msv-card"><h2>{current.task.batch.batch} · 返工{current.decision.quantity}{current.decision.unit}</h2><dl className="same-disposition-facts"><dt>指定返工工序任务</dt><dd>{current.decision.operation}</dd><dt>原不符合</dt><dd>{current.nonconformance.code} · 原确认{current.nonconformance.quantity}支缺陷</dd><dt>本次受控条件</dt><dd>{current.decision.conditions}</dd><dt>原质量决定来源</dt><dd>原决定核对时隔离{current.currentIsolated}支；本次返工仅覆盖批准的{current.decision.quantity}支。原检验仍不通过，不把整批或其余隔离量并入返工。</dd><dt>原决定证据</dt><dd>{current.decision.evidence}</dd></dl><p>以上余额、工序任务与完整后继是质量页明确保存的合成声明，尚无真实企业来源验证。</p></section>
      {saved.receipt?<section className="msv-card"><h2>生产工程接收原记录</h2><p>{saved.receipt.person} · {saved.receipt.operation} · {saved.receipt.quantity}支</p><p>接收时刻：{new Date(saved.receipt.receivedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})}（北京时间）。原批准和检验结果保留；本接收动作本身不登记开工、耗料、返工产出或复检。</p><p><strong>当前准备进度及下一责任见下方“本批返工准备”；本卡片只保接收原记录。</strong></p><details><summary>本次接收原记录</summary><OriginalFacts value={saved.receipt}/><pre>{JSON.stringify(saved.receipt,null,2)}</pre></details></section>:<section className="msv-card"><h2>明确本次生产工程接手人</h2><label>本次返工接手人<input aria-label="本次返工接手人" maxLength={100} value={saved.person} onChange={e=>edit({person:e.target.value})}/></label><label className="msv-checkbox"><input type="checkbox" aria-label="已核本批原决定与返工接手责任" checked={saved.confirmed} onChange={e=>edit({confirmed:e.target.checked})}/>已核本批原决定、指定工序、原数量及待办责任</label>{saved.scene==='denied'&&<p className="msv-alert" role="status">本次接收权限不足，仍可查看原决定；交有权生产工程岗接手。</p>}{(saved.role==='observer'||!['desktop','web'].includes(saved.endpoint))&&<p role="status">当前职责或任务端用于观察，请交生产工程岗在桌面或Web接收。</p>}<div className="msv-actions"><button disabled={saved.scene!=='ready'||saved.role==='observer'||!['desktop','web'].includes(saved.endpoint)} onClick={receive}>接收本批返工处置（演练）</button></div></section>}
      {saved.receipt&&<ReworkPreparation current={current} receipt={saved.receipt} readCurrent={read} canWrite={saved.scene==='ready'&&!saved.pending}/>}
      <section className="msv-card"><details><summary>返工准备、派工与复检的完整办理步骤</summary><ol><li>工程岗核本次返工工艺、指定工序和完整执行依据；原有首轮工艺和报告不覆盖。</li><li>生产计划核实际人员、设备、模具、材料和当前质量范围，再按准确方案安排与派工；接收不生成计划预约。</li><li>现场按原派工登记实际开始、阶段与结束；开工、资源占用、领料与耗用分别核。</li><li>返工报工须追原来源批，不重复首次产出或订单分配；返工后另办检验及后续质量许可。</li></ol><p>本入口当前完成质量到生产工程的指定交接；本次准备稿在本页另行编制复核；正式派工、实际执行、报工和复检仍待接通，不能借独立现场案例冒已完成。</p></details></section>
    </>}{error&&<p role="alert" className="msv-alert">{error}</p>}
  </main>;
}
