// @ts-nocheck — 视觉稿移植（九十六节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './engineeringTaskRoute.css';

const steps = [
  {id:'customer-engineering', number:'01', label:'客户工程确认', title:'核对客户工程确认', description:'查看客户图纸、技术要求及确认范围。', action:'进入客户工程工作区'},
  {id:'product-specification', number:'02', label:'产品规格', title:'编制产品规格', description:'选择产品资料，核对规格、参数和适用范围。', action:'进入产品规格工作区'},
  {id:'engineering-bundle', number:'03', label:'工艺与用料', title:'编制工艺与用料', description:'选择工艺资料，核对工序、参数和用料清单。', action:'进入工艺与用料工作区'},
  {id:'engineering-change', number:'04', label:'工程变更', title:'核对工程变更', description:'查看变更前后资料、适用范围与待核事项。', action:'进入工程变更工作区'},
];
const stepDetails={
  'customer-engineering':{documents:['客户图纸及版本','技术要求与客户意见'],next:'核对意见对应的图纸和规格后，继续查看产品规格。'},
  'product-specification':{documents:['产品规格及参数','适用范围和资料版本'],next:'核对规格资料后，继续查看工序与用料。'},
  'engineering-bundle':{documents:['工序路线及工位','用料清单和工艺参数'],next:'核对工序及用料后，按需要查看工程变更。'},
  'engineering-change':{documents:['现行资料与拟变更内容','适用范围及需确认事项'],next:'整理差异和待核事项，交相关岗位继续核对。'},
};
const checks = [['batch','客户图纸与技术要求'],['standard','产品规格及版本'],['sample','工序和用料资料']];
export default function EngineeringTaskRoute({onOpen,onBack}) {
  const [ready,setReady] = useWorkspaceState('engineering-route-preparation',{});
  const count = checks.filter(([id])=>ready[id]).length;
  return <main className="engineering-route" aria-labelledby="engineering-route-title">
    <header className="engineering-route-header"><div><p className="engineering-route-eyebrow">工程工作台 / 客户、产品与工艺</p><h1 id="engineering-route-title">客户工程、产品规格与工艺用料</h1><p>本次案例 · 选择事项并进入工作区核对资料。</p></div>{onBack&&<button type="button" className="engineering-route-back" onClick={onBack}>返回我的工作</button>}</header>
    <details className="engineering-route-prepare"><summary><span><strong>办理前准备</strong><small>客户、产品与工艺资料</small></span><b>{count} / {checks.length} 项已勾选</b></summary><div><p>根据手头资料勾选，方便进入工作区前检查。</p><ul>{checks.map(([id,label])=><li key={id}><label><input type="checkbox" checked={!!ready[id]} onChange={event=>setReady(previous=>({...previous,[id]:event.target.checked}))}/><span>{label}</span></label></li>)}</ul><small>勾选仅用于整理准备情况，进入工作区后仍需选择并核对具体资料。</small></div></details>
    <div className="engineering-route-note"><strong>进入后选择资料</strong><span>各工作区分别选择并核对资料，此处不显示具体资料状态。</span></div>
    <section className="engineering-route-flow" aria-label="工程工作入口">{steps.map(step=><article className="engineering-route-card" key={step.id}><span className="engineering-route-number">{step.number}</span><p className="engineering-route-eyebrow">{step.label}</p><h2>{step.title}</h2><span className="engineering-route-status">进入后核对</span><p>{step.description}</p><p>需核对：{stepDetails[step.id].documents.join("、")}</p><details className="engineering-route-documents"><summary>查看需核对资料和下一步</summary><ul>{stepDetails[step.id].documents.map(item=><li key={item}>{item}</li>)}</ul><p><strong>下一步：</strong>{stepDetails[step.id].next}</p></details><div className="engineering-route-check">进入工作区后重新选择对应资料</div><a href={`#${step.id}`} onClick={()=>onOpen?.(step.id)}>{step.action}<span aria-hidden="true">→</span></a></article>)}</section>
    <aside className="engineering-route-next"><strong>继续办理</strong><p>客户工程、产品规格和工艺用料分别核对；本页不表示已沿用同一份资料。</p></aside>
  </main>;
}
