// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {ENTERPRISE, staff, staffLabel, readLogin, writeLogin, loadRoster, subscribeRoster, rosterStatus} from '../../../lib/loginSession';
import {useEffect as useEffectRoster, useState as useStateRoster} from 'react';
import {liveClient} from '../../../lib/liveClient';
import './sessionPreview.css';

/**
 * 2026-12-12 F11：岗位下拉原来吃设计稿 roleViews.json 的 25 个**设计角色**。
 * 但该厂 position 表 80 个真实岗位里没有「计划员 / 发货员 / 文控员」等岗位
 * （SQL 实测：无计划/调度/发货/物流/维修/设备/能源/文控），用户选了一个不存在的岗位。
 * 现在改成：按部门分组列 80 个真实岗位（page/org-catalog），选中后
 *   · role   = 该岗映射到的 ROLE-xx（工作台仍按 25 角色族出视图）
 *   · roleName = 真实岗位名（顶栏显示真岗位）
 * 该厂没有对应角色的岗位（统计科 4 岗 / 保洁 / 门卫 / 迁移锚点）如实标注，不兜底编角色。
 */
const UNMAPPED_TAG = '（无对应角色视图）';

// 进入工作台：首次打开先登录，已登录再进来直接确认范围；登录只记人员/工厂/岗位，不做鉴权。
export default function SessionPreview(){
 const [,setHome]=useWorkspaceState('role-task-home-presentation-v1',()=>({role:'ROLE-06',mode:'tasks',query:''}));
 // 本侧 readLogin 未登录默认返回张工（顶栏人员卡需要），但登录演示页应判「是否真的选过」——
 // 与视觉稿一致：localStorage 无记录 = 未登录，先走选人步骤。
 const saved=(()=>{try{const raw=window.localStorage.getItem('mes-login-v1');return raw?readLogin():null;}catch{return null;}})();
 const [step,setStep]=useState(saved?'context':'account');
 const [person,setPerson]=useState(saved?.person||'');
 // 名册只来自真库 employee（4,030）；岗位映射未建立，所以按部门分组选人，不按岗位编人名。
 const [,forceRoster]=useStateRoster(0);
 const [pickedDept,setPickedDept]=useStateRoster('全部部门');
 useEffectRoster(()=>{
   loadRoster().then(()=>{
     // 名册到位后丢掉不在名册里的旧选择（例如已删除的示例姓名）
     setPerson(current=>current&&staff.some(item=>item.name===current)?current:'');
   }).catch(()=>{});
   return subscribeRoster(()=>forceRoster(v=>v+1));
 },[]);
 const [factory,setFactory]=useState(saved?.factory||'旭德铝制品');
 const [role,setRole]=useState(saved?.role||'');
 // 组织目录（部门 46 / 岗位 80 / 岗位→角色族），现场取，失败则岗位下拉给「读取失败」。
 const [org,setOrg]=useStateRoster(null);
 useEffectRoster(()=>{
   let alive=true;
   liveClient.get('page/org-catalog').then(d=>{if(alive)setOrg(d);}).catch(()=>{if(alive)setOrg(null);});
   return ()=>{alive=false;};
 },[]);
 const [positionCode,setPositionCode]=useState('');
 const orgPositions=(org?.positions)||[];
 const pickedPosition=orgPositions.find(item=>item.code===positionCode)||null;
 const roleName=pickedPosition?.name||'';
 // 人岗分开：人选人（默认落到其主岗），岗位是纯岗位清单（一岗可多人），可代岗，互不强制覆盖。
 const pickPerson=name=>{setPerson(name);};
 const pickPosition=code=>{
   setPositionCode(code);
   const hit=orgPositions.find(item=>item.code===code);
   // 该岗在 25 角色视图里没有对得上的（统计科/保洁/门卫/迁移锚点）→ 不编一个角色，置空走默认视图。
   setRole(hit&&hit.roleMapped?hit.roleId:'');
 };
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
      <label>当前人员<select aria-label="当前人员" value={person} onChange={e=>pickPerson(e.target.value)}>
        <option value="">{rosterStatus()==='ready'?(staff.length?'请选择真实在册人员':'名册为空'):'正在读取人员名册…'}</option>
        {[...new Set(staff.map(item=>item.dept||'未分部门'))].map(dept=>(
          <optgroup key={dept} label={dept}>
            {staff.filter(item=>(item.dept||'未分部门')===dept).map(item=>(
              <option key={item.code||item.name} value={item.name}>{item.name}{item.code?` · ${item.code}`:''}</option>
            ))}
          </optgroup>
        ))}
      </select></label>
      <p className="session-note" role="status">人员来自真库员工主档（在岗 3,460 / 离职 570，全量可选）。其中 3,011 人落在迁移兜底部门、部分姓名是数字或把备注写进了姓名——这是老系统原样数据，选人时请先按部门筛选。岗位按部门列真实岗位（80 个，其中 7 个在该厂没有对应角色视图）。</p>
      <button type="button" className="session-primary" onClick={()=>setStep('context')}>下一步</button>
      <p className="session-note">登录后按所选岗位进入工作台，可在右上角随时切换人员与范围。</p>
    </>:<>
      <p className="session-kicker">你好，{person}</p>
      <h2>选择工作范围</h2>
      <p>确认企业与岗位后，进入工作台。</p>
      <label>企业<input value={ENTERPRISE} readOnly/></label>
      <label>工厂<select aria-label="工厂" value={factory} onChange={e=>setFactory(e.target.value)}>{(org?.sites||[]).map(s=><option key={s.code} value={s.name}>{s.name}</option>)}{!(org?.sites||[]).length&&<option value={factory}>{factory}</option>}</select></label>
      <label>岗位<select aria-label="岗位" value={positionCode} onChange={e=>pickPosition(e.target.value)}>
        {org===null?<option value="">{rosterStatus()==='ready'?'正在读取岗位目录…':'正在读取…'}</option>:null}
        {org&&!positionCode?<option value="">请选择岗位（{orgPositions.length} 个真实岗位 / {(org.departments||[]).length} 个部门）</option>:null}
        {org?(org.departments||[]).filter(dept=>!dept.isLegacy).map(dept=>{
          // F27/P1：LEGACY_DEFAULT_department 是迁移兜底（挂的多为拼接串/无工号「人」），
          // 用户定版「不删行、不展示」——下拉不再出现该组，其岗位一并不列。
          const items=orgPositions.filter(item=>item.department===dept.name);
          if(!items.length) return null;
          return <optgroup key={dept.name} label={`${dept.name} · ${items.length} 个岗位`}>
            {items.map(item=><option key={item.code||item.name} value={item.code||item.name}>{item.name}{item.roleMapped?'':UNMAPPED_TAG}{item.headcount>0?` · 在岗 ${item.headcount} 人`:''}</option>)}
          </optgroup>;
        }):null}
      </select></label>
      <div className="session-context"><span>本次选择</span><strong>{staffLabel(person)} · {factory} · {roleName?(pickedPosition&&!pickedPosition.roleMapped?roleName+UNMAPPED_TAG:roleName):'未选岗位'}</strong></div>
      <button type="button" className="session-primary" onClick={enter}>进入工作台</button>
      <button className="session-back" type="button" onClick={()=>setStep('account')}>重新选择人员</button>
    </>}
  </section>
 </main>;
}
