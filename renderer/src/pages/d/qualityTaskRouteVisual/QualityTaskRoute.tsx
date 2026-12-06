// @ts-nocheck — 视觉稿移植（九十六节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './qualityTaskRoute.css';

const steps = [
  {id:'inspection-standards', number:'01', label:'检验标准', title:'核对检验标准', description:'查看检验标准、采样方法和适用范围。', action:'进入检验标准工作区'},
  {id:'inspection', number:'02', label:'采样与测量', title:'记录采样与测量', description:'选择待检批次，查看采样安排并记录测量结果。', action:'进入采样测量工作区'},
  {id:'quality', number:'03', label:'质量处置', title:'核对处置与放行', description:'查看不合格批次、处置依据和用途放行情况。', action:'进入质量处置工作区'},
  {id:'quality-scope', number:'04', label:'免检与件质量', title:'查看免检范围与件质量', description:'查看客户、产品、生产单及相关质量资料。', action:'进入免检与件质量'},
];
const checks = [['batch','待检批次或单据编号'],['standard','检验标准与适用版本'],['sample','采样与测量所需资料']];
export default function QualityTaskRoute({onOpen,onBack}) {
  const [ready,setReady] = useWorkspaceState('quality-route-preparation',{});
  const count = checks.filter(([id])=>ready[id]).length;
  return <main className="quality-route" aria-labelledby="quality-route-title">
    <header className="quality-route-header"><div><p className="quality-route-eyebrow">质量工作台 / 检验与处置</p><h1 id="quality-route-title">检验与质量处置</h1><p>选择当前要办理的事项，进入工作区核对资料。</p></div>{onBack&&<button type="button" className="quality-route-back" onClick={onBack}>返回我的工作</button>}</header>
    <details className="quality-route-prepare"><summary><span><strong>办理前准备</strong><small>批次、标准与采样资料</small></span><b>{count} / {checks.length} 项已勾选</b></summary><div><p>根据手头资料勾选，方便进入工作区前检查。</p><ul>{checks.map(([id,label])=><li key={id}><label><input type="checkbox" checked={!!ready[id]} onChange={event=>setReady(previous=>({...previous,[id]:event.target.checked}))}/><span>{label}</span></label></li>)}</ul><small>勾选仅用于整理准备情况，进入工作区后仍需选择并核对具体单据。</small></div></details>
    <div className="quality-route-note"><strong>进入后选择单据</strong><span>检验标准、采样和处置分别核对；此处不显示具体批次状态。</span></div>
    <section className="quality-route-flow" aria-label="检验与处置工作入口">{steps.map(step=><article className="quality-route-card" key={step.id}><span className="quality-route-number">{step.number}</span><p className="quality-route-eyebrow">{step.label}</p><h2>{step.title}</h2><span className="quality-route-status">进入后核对</span><p>{step.description}</p><div className="quality-route-check">进入工作区后重新选择对应单据</div><a href={`#${step.id}`} onClick={()=>onOpen?.(step.id)}>{step.action}<span aria-hidden="true">→</span></a></article>)}</section>
    <aside className="quality-route-next"><strong>待检批次与质量跟进</strong><p>查看来料批次、安排采样，或跟进异常处置。进入后请重新选择批次。</p><a href="#incoming-inspection-queue-demo">查看来料检验任务 →</a>　<a href="#inspection-sampling-arrangement-demo">安排来料采样 →</a>　<a href="#quality-exception-journey">查看质量异常处理 →</a></aside>
  </main>;
}
