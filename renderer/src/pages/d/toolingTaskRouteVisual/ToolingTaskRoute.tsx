// @ts-nocheck — 视觉稿移植（九十六节）
import React from 'react';
import {useToolingTaskReal} from './useToolingTaskReal';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './toolingTaskRoute.css';

const steps = [
  {id:'tooling', number:'01', label:'模具资料', title:'核对模具资料', description:'选择模具，查看技术资料、验收与适用规格。', action:'进入模具资料工作区'},
  {id:'tooling-custody', number:'02', label:'模具借还', title:'办理模具交接', description:'选择模具，核对保管位置并办理借还交接。', action:'进入借还交接工作区'},
  {id:'tooling-lifecycle', number:'03', label:'模具维护', title:'查看使用与维护', description:'选择模具，查看使用寿命、维修和后续复验。', action:'进入模具维护工作区'},
];
const checks = [['batch','模指定称或编号'],['standard','模具位置与保管信息'],['sample','使用记录与维修资料']];
export default function ToolingTaskRoute({onOpen,onBack}) {
  const real = useToolingTaskReal();
  const [ready,setReady] = useWorkspaceState('tooling-route-preparation',{});
  const count = checks.filter(([id])=>ready[id]).length;
  return <main className="tooling-route" aria-labelledby="tooling-route-title">
    <p className="tooling-route-note" role="note">{real.loading?'正在读取现有数据工装数据…':real.error?`现有数据工装读取失败：${real.error}`:`现有数据在用模具 ${real.moldCount.toLocaleString('zh-CN')} 副、工装任务 ${real.taskCount} 条`}{real.note?`（${real.note}）`:''}。</p>
    <header className="tooling-route-header"><div><p className="tooling-route-eyebrow">模具工作台 / 资料、借还与维护</p><h1 id="tooling-route-title">模具资料、借还与维护</h1><p>选择当前要办理的事项，进入工作区核对资料。</p></div>{onBack&&<button type="button" className="tooling-route-back" onClick={onBack}>返回我的工作</button>}</header>
    <details className="tooling-route-prepare"><summary><span><strong>办理前准备</strong><small>模具、保管与维修资料</small></span><b>{count} / {checks.length} 项已勾选</b></summary><div><p>根据手头资料勾选，方便进入工作区前检查。</p><ul>{checks.map(([id,label])=><li key={id}><label><input type="checkbox" checked={!!ready[id]} onChange={event=>setReady(previous=>({...previous,[id]:event.target.checked}))}/><span>{label}</span></label></li>)}</ul><small>勾选仅用于整理准备情况，进入工作区后仍需选择并核对具体模具。</small></div></details>
    <div className="tooling-route-note"><strong>进入后选择模具</strong><span>各工作区分别选择并核对模具，此处不显示具体模具状态。</span></div>
    <section className="tooling-route-flow" aria-label="模具工作入口">{steps.map(step=><article className="tooling-route-card" key={step.id}><span className="tooling-route-number">{step.number}</span><p className="tooling-route-eyebrow">{step.label}</p><h2>{step.title}</h2><span className="tooling-route-status">进入后核对</span><p>{step.description}</p><details className="tooling-route-task"><summary>查看本环节资料与下一步</summary><dl>{(step.id==='tooling'?[['所需资料','模具编号、图纸和规格资料'],['进入后核对','核对规格、验收及适用情况。'],['下一步','根据资料查看试模与资格。']]:step.id==='tooling-custody'?[['所需资料','模具编号、借还单与保管位置'],['进入后核对','核对发出方、接收方和模具外观。'],['下一步','分别查看发出与接收记录。']]:[['所需资料','使用记录、维修单及复验资料'],['进入后核对','核对使用情况、维修内容和复验状态。'],['下一步','复验结果与生产资格分别核对。']]).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></details><div className="tooling-route-check">进入工作区后重新选择对应模具</div><a href={`#${step.id}`} onClick={()=>onOpen?.(step.id)}>{step.action}<span aria-hidden="true">→</span></a></article>)}</section>
    <aside className="tooling-route-next"><strong>试模与维修跟进</strong><p>查看试模结果、维修情况及后续复验；进入后请重新选择模具。</p><a href="#mold-trial-demo">查看试模情况 →</a>　<a href="#mold-repair-demo">查看维修情况 →</a>　<a href="#tooling-journey">查看模具交接跟进 →</a></aside>
  </main>;
}
