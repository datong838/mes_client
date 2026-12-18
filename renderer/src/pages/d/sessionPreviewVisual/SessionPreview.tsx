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
// 2026-12-18 用户令：车间工种（0299）只是 40+ 一线岗位的挂靠部门，在岗员工都在制造一/二/三/四科；
// 员工目录里该部门下只有老 MES 留下的系统占位账号（工号 system，姓名「管理员」）→ 选人分组如实标成「系统占位账号」。
const PLACEHOLDER_GROUP = '系统占位账号';
const isSystemPlaceholder = (item: { code?: string; name: string }): boolean => item.code === 'system' || item.name === '管理员';
// 岗位名与角色视图名不同的，只在登录页岗位选项里补一个角色说明（如 MES系统支持 → 系统运维管理）。
const POSITION_ROLE_TAG: Record<string, string> = { 'ROLE-26': '系统运维管理' };

// 进入工作台：首次打开先登录，已登录再进来直接确认范围；登录只记人员/工厂/岗位，不做鉴权。
export default function SessionPreview(){
 const [,setHome]=useWorkspaceState('role-task-home-presentation-v1',()=>({role:'ROLE-06',mode:'tasks',query:''}));
 // 本侧 readLogin 未登录默认返回张工（顶栏人员卡需要），但登录演示页应判「是否真的选过」——
 // 与视觉稿一致：localStorage 无记录 = 未登录，先走选人步骤。
 const saved=(()=>{try{const raw=window.localStorage.getItem('mes-login-v1');return raw?readLogin():null;}catch{return null;}})();
 const [step,setStep]=useState(saved?'context':'account');
 const [person,setPerson]=useState(saved?.person||'');
 // 名册只来自真库 employee（status=active，现 456 人；全表 4,030 含离职）；岗位映射未建立，所以按部门分组选人，不按岗位编人名。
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
 // 旧版 localStorage 可能存着已不存在的工厂名（F26 前 DEFAULT_LOGIN 写死「一号工厂」，
 // 真库 site 只有一行 XIDE-01 旭德铝制品）。不在真库名单里的旧值一律归位到真站点，不再外显。
 useEffectRoster(()=>{
   const names=(org?.sites||[]).map(s=>String(s.name||'')).filter(Boolean);
   if(names.length&&!names.includes(factory)) setFactory(names[0]);
 },[org]);
 // 同上：旧记录里的人名若不在真库名册（如已离岗/历史残留），名册就绪后退回选人步骤，
 // 不允许「人员为空却停在确认范围页」再点进工作台。
 // 依赖里带 staff.length：rosterStatus 是模块级变量不响应式，名册就绪时靠订阅触发的重渲染驱动本判。
 useEffectRoster(()=>{
   if(step==='context'&&!person&&rosterStatus()==='ready') setStep('account');
 },[step,person,staff.length]);
 const [positionCode,setPositionCode]=useState('');
 const orgPositions=(org?.positions)||[];
 const isLegacyDept=(name)=> (org?.departments||[]).some(d=>d.name===name&&d.isLegacy);
 // P11（2026-12-13 用户令）：登录页岗位必须跟人走，不能自由选。
 // 可选岗位 = 本人有效任职（employment_assignment）∩ 组织目录里非 LEGACY 兜底部门的岗位。
 const personEntry=staff.find(item=>item.name===person)||null;
 // 选人下拉按部门分组；只有「系统占位账号」一组是按账号性质命名（车间工种部门下无真实在岗员工）。
 const personGroups=(()=>{
   const byDept=new Map<string,typeof staff>();
   for(const item of staff){
     const dept=item.dept||'未分部门';
     if(!byDept.has(dept)) byDept.set(dept,[]);
     byDept.get(dept)!.push(item);
   }
   return [...byDept.entries()].map(([dept,items])=>({
     dept,
     label:dept==='车间工种'&&items.every(isSystemPlaceholder)?PLACEHOLDER_GROUP:dept,
     items,
   }));
 })();
 // 系统占位账号本人的岗位挂靠部门也显示为「系统占位账号」，不与真实车间工种混用。
 const deptLabelFor=(name:string)=>personEntry&&isSystemPlaceholder(personEntry)&&name==='车间工种'?PLACEHOLDER_GROUP:name;
 const personPositions=personEntry?.positions||[];
 const personCodes=new Set(personPositions.map(item=>item.code));
 const listedPositions=orgPositions.filter(item=>personCodes.has(item.code)&&!isLegacyDept(item.department));
 const allListedPositions=orgPositions.filter(item=>!isLegacyDept(item.department));
 const pickedPosition=orgPositions.find(item=>item.code===positionCode)||null;
 const roleName=pickedPosition?.name||'';
 const pickPerson=name=>{setPerson(name);};
 const pickPosition=code=>{
   setPositionCode(code);
   const hit=orgPositions.find(item=>item.code===code);
   // 该岗在 25 角色视图里没有对得上的（统计科/保洁/门卫/迁移锚点）→ 不编一个角色，置空走「无角色视图」。
   setRole(hit&&hit.roleMapped?hit.roleId:'');
 };
 // 换人后：单人单岗直接锁定；多岗只在本人任职内保留；无任职清空并阻止进入。
 useEffectRoster(()=>{
   if(!person){setPositionCode('');setRole('');return;}
   const ps=(staff.find(item=>item.name===person)?.positions)||[];
   if(ps.length===1){pickPosition(ps[0].code);return;}
   if(ps.length>1&&ps.some(item=>item.code===positionCode)){
     const hit=orgPositions.find(item=>item.code===positionCode);
     setRole(hit&&hit.roleMapped?hit.roleId:'');
     return;
   }
   setPositionCode('');setRole('');
 },[person,staff.length,org]);
 const enter=()=>{
   // P11：无任职或未选岗不得进入——否则会以「无岗位」或「别人岗位」的身份进工作台。
   if(!personEntry||personPositions.length===0||!pickedPosition) return;
   writeLogin({person,factory,role,roleName,employeeCode:personEntry.code});
   setHome(current=>({...current,role,mode:'tasks',query:'',previewPerson:person,previewFactory:factory}));
   // 2026-12-17：全站总览（#/overview）作为经营/管理角色（ROLE-25，总经理/董事长）的默认首页；
   // 其他角色首次登录也先落一次总览当引导页（看过后再登录就直接回「我的工作」）。
   let firstLook=false;
   try{firstLook=!window.localStorage.getItem('mes-overview-visited-v1');}catch{/* 无存储时不引导 */}
   window.location.hash=(role==='ROLE-25'||role==='ROLE-26'||firstLook)?'#/overview':'#workbench';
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
        {personGroups.map(group=>(
          <optgroup key={group.dept} label={group.label}>
            {group.items.map(item=>(
              <option key={item.code||item.name} value={item.name}>{item.name}{isSystemPlaceholder(item)||!item.code?'':` · ${item.code}`}</option>
            ))}
          </optgroup>
        ))}
      </select></label>
      <p className="session-note" role="status">人员来自现有数据员工主档（在岗 {staff.length} 人，离职人员不在此列）；其中「{PLACEHOLDER_GROUP}」是老 MES 留下的系统账号，不对应真实员工。岗位不在这里选：选定人员后，下一步只列出本人人事档案里的在职岗位。</p>
      <button type="button" className="session-primary" onClick={()=>setStep('context')}>下一步</button>
      <p className="session-note">登录后进入工作台（经营/管理角色默认进入全站总览），可在右上角随时切换人员与范围。</p>
    </>:<>
      <p className="session-kicker">你好，{person}</p>
      <h2>选择工作范围</h2>
      <p>确认企业与岗位后，进入工作台。</p>
      <label>企业<input value={ENTERPRISE} readOnly/></label>
      <label>工厂<select aria-label="工厂" value={factory} onChange={e=>setFactory(e.target.value)}>{(org?.sites||[]).map(s=><option key={s.code} value={s.name}>{s.name}</option>)}{!(org?.sites||[]).length&&<option value={factory}>{factory}</option>}</select></label>
      <label>岗位<select aria-label="岗位" value={positionCode} onChange={e=>pickPosition(e.target.value)} disabled={personPositions.length===0}>
        {org===null?<option value="">{rosterStatus()==='ready'?'正在读取岗位目录…':'正在读取…'}</option>:null}
        {org&&personPositions.length===0?<option value="">该员工人事档案无在职岗位</option>:null}
        {org&&personPositions.length>1&&!positionCode?<option value="">该员工有 {personPositions.length} 条在职岗位，请选择本次办理岗位</option>:null}
        {org?(org.departments||[]).filter(dept=>!dept.isLegacy).map(dept=>{
          // F27/P1：LEGACY_DEFAULT_department 是迁移兜底（挂的多为拼接串/无工号「人」），
          // 用户定版「不删行、不展示」——下拉不再出现该组，其岗位一并不列。
          // P11：只列本人有效任职，其他岗位一律不出现（防止以别人岗位身份登录）。
          const items=listedPositions.filter(item=>item.department===dept.name);
          if(!items.length) return null;
          return <optgroup key={dept.name} label={`${deptLabelFor(dept.name)} · ${items.length} 个岗位`}>
            {items.map(item=><option key={item.code||item.name} value={item.code||item.name}>{item.name}{POSITION_ROLE_TAG[item.roleId||'']?`（${POSITION_ROLE_TAG[item.roleId||'']}）`:''}{item.roleMapped?'':UNMAPPED_TAG}{item.headcount>0?` · 在岗 ${item.headcount} 人`:''}</option>)}
          </optgroup>;
        }):null}
      </select></label>
      {org&&personPositions.length===0?<p className="session-note" role="alert">该员工在人事任职表（employment_assignment）里没有在职岗位记录，不能进入工作台。请先在人事侧补任职，再登录。</p>:null}
      {org&&personPositions.length===1?<p className="session-note">已按人事档案锁定本人在职岗位（1 条任职），不能改选其他岗位。</p>:null}
      <div className="session-context"><span>本次选择</span><strong>{personEntry&&isSystemPlaceholder(personEntry)?`${person}(${PLACEHOLDER_GROUP})`:staffLabel(person)} · {factory} · {roleName?(pickedPosition&&!pickedPosition.roleMapped?roleName+UNMAPPED_TAG:roleName)+(pickedPosition&&POSITION_ROLE_TAG[pickedPosition.roleId||'']?`（${POSITION_ROLE_TAG[pickedPosition.roleId||'']}）`:''):(personPositions.length===0?'无在职岗位':'未选岗位')}</strong></div>
      <button type="button" className="session-primary" onClick={enter} disabled={personPositions.length===0||!pickedPosition}>进入工作台</button>
      <button className="session-back" type="button" onClick={()=>setStep('account')}>重新选择人员</button>
    </>}
  </section>
 </main>;
}
