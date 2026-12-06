// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import './reviewEquipmentWalkthrough.css';

const steps = [
  { id:'plan', title:'设备计划', role:'设备计划员', status:'查看保养计划', description:'查看设备保养计划与预约时段；计划不代表现场空闲。', href:'#equipment-maintenance-plan-demo', action:'查看设备计划' },
  { id:'repair', title:'维修记录', role:'设备维修人员', status:'查看处理进度', description:'查看故障、维修记录及处理进度。', href:'#equipment-repair-demo', action:'查看维修记录' },
  { id:'mobile', title:'移动维修记录', role:'维修人员', status:'填写草稿', description:'在移动页面填写维修部位、措施和处理说明并预览。', href:'#mobile-repair-draft-demo', action:'查看移动维修' },
  { id:'verify', title:'独立复验', role:'设备复验人员', status:'查看复验待办', description:'进入维修与复验页面，选择独立复验查看待核事项。', href:'#equipment-repair-demo', action:'查看复验待办' },
  { id:'recovery', title:'现场恢复条件', role:'设备与生产岗位', status:'查看现场安排', description:'结合维修和复验情况另行核对设备现场状态及生产安排。', href:'#equipment-availability-demo', action:'查看现场安排' },
  { id:'energy', title:'能源查看', role:'能源管理员', status:'查看用量与分摊', description:'查看能源用量、计量和分摊的独立对照。', href:'#energy-journey', action:'查看能源跟进' },
];
export default function ReviewEquipmentWalkthrough({onBack}) {
  const [selected,setSelected]=useState(steps[0].id);
  const current=steps.find(item=>item.id===selected);
  return <main className="review-equipment-walkthrough"><header className="rew-head"><div><p>业务路线 / 设备维修</p><h1>设备维修跟进</h1><span>从保养计划到维修复验，逐步查看设备相关页面。</span></div><button type="button" onClick={()=>onBack?onBack():window.location.hash='#review-walkthrough'}>返回浏览路线</button></header>
    <p className="rew-notice">各页面使用参考的独立对照，不自动带入单据；进入工作区后请重新选择资料。</p>
    <div className="rew-layout"><section className="rew-list" aria-label="设备维修环节"><h2>跟进环节</h2>{steps.map((item,index)=><button className="rew-step" type="button" key={item.id} aria-pressed={item.id===selected} onClick={()=>setSelected(item.id)}><span className="rew-number">{index+1}</span><span><strong>{item.title}</strong><small>{item.role}</small></span><span className="rew-arrow" aria-hidden="true">›</span></button>)}</section>
    <section className="rew-detail"><div className="rew-detail-head"><span>当前查看</span><span className="rew-status">{current.status}</span></div><h2>{current.title}</h2><p>{current.description}</p><dl><div><dt>跟进岗位</dt><dd>{current.role}</dd></div><div><dt>进入后</dt><dd>在对应页面重新选择单据或对照资料</dd></div><div><dt>后续查看</dt><dd>{steps[steps.findIndex(item=>item.id===selected)+1]?.title || '路线末项'}</dd></div></dl><a className="rew-primary" href={current.href}>{current.action} <span aria-hidden="true">→</span></a><p className="rew-foot">页面资料相互独立；维修完成不代表复验通过或设备可以复机。</p></section></div>
  </main>;
}
