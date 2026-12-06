// @ts-nocheck — 视觉稿移植（九十六节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './adminTaskRoute.css';

const steps = [
 {id:'access', label:'账号与角色', tag:'账号', title:'核对账号与角色范围', detail:'进入账号工作区，选择需要查看或办理的账号，核对角色和适用范围。', checks:['员工与账号','角色及适用范围','当前办理条件'], action:'进入账号工作区', href:'#account-access'},
 {id:'imports', label:'主资料与导入', tag:'资料', title:'核对主资料与导入批次', detail:'进入主资料工作区，选择相应资料或导入批次，核对当前内容和办理进度。', checks:['主资料与导入批次','来源资料和当前状态','待核项与下一责任'], action:'进入主资料工作区', href:'#master-imports'},
 {id:'rules', label:'规则草稿', tag:'规则', title:'编制或核对规则草稿', detail:'进入规则工作区，选择需要处理的规则，核对草稿内容和适用范围。', checks:['规则名称与用途','草稿内容及版本','适用范围和办理状态'], action:'进入规则工作区', href:'#rule-drafts'},
 {id:'terminal', label:'终端与通知', tag:'终端', title:'查看终端、设备来源与通知', detail:'进入终端工作区，选择相应终端或通知，核对来源和当前情况。', checks:['终端或设备来源','适用范围与状态','通知内容和接收范围'], action:'进入终端工作区', href:'#terminal-governance'},
];
const guidance={
 access:{document:'账号资料与角色范围',items:['确认人员、所属工厂及账号状态','查看角色范围和限时委托'],next:'核对账号及角色范围后，在账号工作区继续办理。',extra:'#delegation-review-demo',extraLabel:'查看委托资料'},
 imports:{document:'主资料及导入批次',items:['核对导入文件、列对应和待修正行','查看资料类别与批次状态'],next:'确认待修正资料后，在主资料工作区继续核对。',extra:'#import-preview-demo',extraLabel:'查看导入预览'},
 rules:{document:'规则草稿与使用版本',items:['查看规则参数、草稿版本和适用范围','区分待审阅草稿与当前使用版本'],next:'整理规则待核内容后，在规则工作区继续查看。',extra:'#rule-usage-demo',extraLabel:'查看规则使用情况'},
 terminal:{document:'终端和设备来源',items:['核对终端名称、设备来源和适用范围','查看同步待核记录与通知范围'],next:'确认终端资料后，在终端工作区继续核对状态。',extra:'#device-sync',extraLabel:'查看终端同步'},
};
export default function AdminTaskRoute({onOpen,onBack}) {
 const [selected,setSelected]=useWorkspaceState('admin-task-route.selection.v1','access');
 const current=steps.find(s=>s.id===selected)||steps[0];
 const info=guidance[current.id];
 const index=steps.findIndex(s=>s.id===current.id);
 return <section className="atr" aria-labelledby="atr-title">
  <header className="atr-header"><div><p className="atr-kicker">系统管理 / 日常管理</p><h1 id="atr-title">账号、资料与终端管理</h1><p>选择要办理的事项，进入对应工作区核对。</p></div><button type="button" className="atr-back" onClick={()=>onBack ? onBack() : (window.location.hash='#workbench')}>返回我的工作</button></header>
  <div className="atr-note"><strong>分别选择办理资料</strong><span>进入各工作区后分别选择账号、资料、规则或终端；页面切换不会自动带入资料。</span></div>
  <div className="atr-layout"><nav className="atr-steps" aria-label="系统管理办理事项"><h2>办理事项</h2>{steps.map((step,i)=><button key={step.id} type="button" className="atr-step" aria-pressed={selected===step.id} onClick={()=>setSelected(step.id)}><span className="atr-num">0{i+1}</span><span><small>{step.tag}</small><strong>{step.label}</strong></span><span aria-hidden="true">›</span></button>)}</nav>
   <section className="atr-detail" aria-live="polite"><p className="atr-kicker">{current.tag} / {current.label}</p><h2>{current.title}</h2><p>{current.detail}</p><h3>进入后重点核对</h3><ul>{current.checks.map(check=><li key={check}>{check}</li>)}</ul><details className="atr-specific"><summary>查看{info.document}核对内容</summary><ul>{info.items.map(item=><li key={item}>{item}</li>)}</ul><p><strong>下一步：</strong>{info.next}</p><a href={info.extra}>{info.extraLabel} →</a></details><a className="atr-primary" href={current.href} onClick={()=>onOpen?.(current.href.slice(1))}>{current.action}<span aria-hidden="true"> →</span></a><nav className="atr-adjacent" aria-label="切换管理事项">{index>0 && <button type="button" onClick={()=>setSelected(steps[index-1].id)}>← {steps[index-1].label}</button>}{index<steps.length-1 && <button type="button" onClick={()=>setSelected(steps[index+1].id)}>{steps[index+1].label} →</button>}</nav><p className="atr-caption">进入后以工作区显示的资料和当前条件为准。</p></section>
  </div><section className="atr-detail" style={{marginTop:18}}><h2>委托与资料导入对照</h2><p>查看独立的限时委托与物料导入预览。</p><div style={{display:"flex",gap:12,flexWrap:"wrap"}}><a className="atr-back" href="#delegation-review-demo">查看限时委托 →</a><a className="atr-back" href="#import-preview-demo">查看导入预览 →</a></div></section>
 </section>;
}
