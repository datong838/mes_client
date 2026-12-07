// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import roleViews from '../roleTaskHomeVisual/roleViews.json';
import {ENTERPRISE, staff, staffOf, staffLabel, readLogin, writeLogin} from '../../../lib/loginSession';
import {groupRoles, roleGroups} from '../../../components/visualShared/roleGroups';
import './sessionPreview.css';

// 进入工作台：首次打开先登录，已登录再进来直接确认范围；登录只记人员/工厂/岗位，不做鉴权。
export default function SessionPreview(){
 const [,setHome]=useWorkspaceState('role-task-home-presentation-v1',()=>({role:'ROLE-06',mode:'tasks',query:''}));
 // 本侧 readLogin 未登录默认返回张工（顶栏人员卡需要），但登录演示页应判「是否真的选过」——
 // 与视觉稿一致：localStorage 无记录 = 未登录，先走选人步骤。
 const saved=(()=>{try{const raw=window.localStorage.getItem('mes-login-v1');return raw?readLogin():null;}catch{return null;}})();
 const [step,setStep]=useState(saved?'context':'account');
 const [person,setPerson]=useState(saved?.person||staff[5].name);
 const [factory,setFactory]=useState(saved?.factory||'一号工厂');
 const [role,setRole]=useState(saved?.role||'ROLE-06');
 const roleName=roleViews.roles.find(item=>item.id===role)?.name||'计划员';
 // 人岗分开：人选人（默认落到其主岗），岗位是纯岗位清单（一岗可多人），可代岗，互不强制覆盖。
 const pickPerson=name=>{const holder=staffOf(name);setPerson(name);if(holder)setRole(holder.role);};
 const enter=()=>{
   writeLogin({person,factory,role,roleName});
   setHome(current=>({...current,role,mode:'tasks',query:'',previewPerson:person,previewFactory:factory}));
   window.location.hash='#workbench';
 };
 return <main className="session-preview">
  <div className="session-brand"><span>{ENTERPRISE} · 制造协同平台</span><h1>让每一项生产任务<br/>都有清晰的下一步</h1><p>从计划、现场到交付，在同一个工作台查看需要处理的事项。</p><div><b>生产计划</b><b>现场协同</b><b>质量交付</b></div><small>{ENTERPRISE}</small></div>
  <section className="session-card">
    {saved&&<a href="#workbench" className="session-close">返回工作台</a>}
    {step==='account'?<>
      <p className="session-kicker">欢迎使用{ENTERPRISE}制造协同平台</p>
      <h2>进入工作台</h2>
      <p>选择当前人员，继续确认企业与岗位。</p>
      <label>当前人员<select aria-label="当前人员" value={person} onChange={e=>pickPerson(e.target.value)}>{roleGroups.map(group=><optgroup key={group.id} label={group.label}>{staff.filter(item=>group.roles.includes(item.role)).map(item=><option key={item.name} value={item.name}>{staffLabel(item.name)}</option>)}</optgroup>)}</select></label>
      <button type="button" className="session-primary" onClick={()=>setStep('context')}>下一步</button>
      <p className="session-note">登录后按所选岗位进入工作台，可在右上角随时切换人员与范围。</p>
    </>:<>
      <p className="session-kicker">你好，{person}</p>
      <h2>选择工作范围</h2>
      <p>确认企业与岗位后，进入工作台。</p>
      <label>企业<input value={ENTERPRISE} readOnly/></label>
      <label>工厂<select aria-label="工厂" value={factory} onChange={e=>setFactory(e.target.value)}><option>一号工厂</option><option>二号工厂</option><option>三号工厂</option></select></label>
      <label>岗位<select aria-label="岗位" value={role} onChange={e=>setRole(e.target.value)}>{groupRoles(roleViews.roles).map(group=><optgroup key={group.id} label={group.label}>{group.items.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</optgroup>)}</select></label>
      <div className="session-context"><span>本次选择</span><strong>{staffLabel(person)} · {factory} · {roleName}</strong></div>
      <button type="button" className="session-primary" onClick={enter}>进入工作台</button>
      <button className="session-back" type="button" onClick={()=>setStep('account')}>重新选择人员</button>
    </>}
  </section>
 </main>;
}
