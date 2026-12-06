// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './qualityExceptionJourney.css';

const steps = [
  {name:'现场发现', owner:'现场人员', status:'待质量核对', title:'记录现场发现的异常', detail:'挤压工序发现型材表面划伤，先查看涉及的生产任务和现场情况。', facts:[['生产单','SC-2026-026'],['异常现象','型材表面划伤'],['抽查情况','20 支中发现 3 支划伤'],['现场处理','待质量核对']], href:'#shop-floor', action:'查看现场任务'},
  {name:'质量核对', owner:'检验员', status:'待核对', title:'查看检验批次与测量记录', detail:'核对相关检验记录、样品和测量结果，缺少的信息继续标记待核。', facts:[['检验批次','JY-2026-026'],['核对内容','表面质量与测量记录'],['检验结果','待核对']], href:'#inspection', action:'查看检验工作区'},
  {name:'处理意见', owner:'质量负责人', status:'待处理', title:'查看处置范围和意见', detail:'查看涉及批次及处理建议，确认范围后再由相应岗位办理。', facts:[['涉及范围','待核对'],['处置意见','待确认'],['下一岗位','质量负责人']], href:'#quality', action:'查看质量处置'},
  {name:'复验跟进', owner:'检验员', status:'待复验', title:'查看初测与复测', detail:'处理后的复验结果需单独核对；处理完成不代表复验通过。', facts:[['初测记录','保留查看'],['复测结果','待测'],['后续事项','质量岗位核对']], href:'#inspection-retest-demo', action:'查看复测对照'},
];
export default function QualityExceptionJourney({onOpen,onBack}) {
  const [selected,setSelected] = useWorkspaceState('quality-exception-stage',1),[checks,setChecks]=useWorkspaceState('quality-exception-checks',{});
  const step=steps[selected]||steps[0];
  const checklist=[['核对现场异常位置','确认涉及生产任务'],['查看检验记录','核对缺失测量资料'],['核对涉及范围','查看拟处理意见'],['查看初测原记录','核对复测是否完成']][selected]||[];
  return <main className="qej">
    <header className="qej-header"><div><p>跨岗协同 / 质量异常</p><h1>质量异常处理跟进</h1><span>从现场发现到质量核对、处理和复验，查看各岗位需要关注的事项。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#workbench')}>返回我的工作</button></header>
    <section className="qej-overview"><div><span>生产单</span><strong>SC-2026-026</strong></div><div><span>异常现象</span><strong>型材表面划伤</strong></div><div><span>抽查情况</span><strong>20 支中 3 支划伤</strong></div><div><span>当前关注</span><strong>质量核对</strong></div><p>本次案例，非老系统线上数据；抽查情况不代表整批结论。各工作区单据需分别选择。</p></section>
    <section className="qej-steps"><h2>处理环节</h2><p>选择环节查看岗位与下一步。</p><nav aria-label="质量异常处理环节">{steps.map((item,index)=><button type="button" key={item.name} aria-pressed={selected===index} onClick={()=>setSelected(index)}><b>0{index+1}</b><span><strong>{item.name}</strong><small>{item.owner}</small></span><em>{item.status}</em></button>)}</nav></section>
    <section className="qej-detail" aria-live="polite"><div><p className="qej-kicker">{step.name} · {step.owner}</p><h2>{step.title}</h2><p>{step.detail}</p><dl>{step.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><section className="qej-checklist"><h3>{step.owner}待核事项</h3>{checklist.map((item,index)=><label key={item}><input type="checkbox" checked={!!checks[`${selected}-${index}`]} onChange={event=>{const checked=event.target.checked;setChecks(previous=>({...previous,[`${selected}-${index}`]:checked}));}} />{item}</label>)}<p role="status">已勾选 {checklist.filter((_,index)=>checks[`${selected}-${index}`]).length} / {checklist.length} 项，仅用于当前查看。</p><small>勾选不代表完成处理或质量判定。</small></section><div className="qej-switch">{selected>0&&<button type="button" onClick={()=>setSelected(selected-1)}>上一环节 · {steps[selected-1].name}</button>}{selected<steps.length-1&&<button type="button" onClick={()=>setSelected(selected+1)}>下一环节 · {steps[selected+1].name}</button>}</div><small>进入后请重新选择相应任务或记录。</small></div><a href={step.href} onClick={()=>onOpen?.(step.href.slice(1))}>{step.action} <span aria-hidden="true">→</span></a></section>
  </main>;
}
