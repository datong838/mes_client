// @ts-nocheck — 视觉稿移植（八十五节）
import React,{useEffect,useRef,useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {useDurableState} from '../../../components/visualShared/durableState';
import {readLogin, staffLabel} from '../../../lib/loginSession';
import {scheduleScenarios,crewLoad,crewState,SHIFT,stateLabel,blockGeometry} from './scheduleScenarios';
import {useScheduleBoardData,useSchedulePlan} from './useScheduleBoardData';
import MiniGantt from './MiniGantt';
import {loadScheduleDrafts,saveScheduleDrafts,makeDraftId,adoptScheduleDraft,deleteScheduleDraft,transitionScheduleDraft,publishScheduleDraft} from '../../../components/visualShared/scheduleStore.js';
import Pager from '../../../components/visualShared/Pager.jsx';
import SchedulePoolModal from './SchedulePoolModal';
import './scheduleBoard.css';

// 排程台：先看今天的实际安排（总览 / 按车间两种看法），
// 再选一张场景模板，AI 把提示词填好（方括号处自己补），执行后给方案，人点采纳才写草案。
// 边界：采纳只写「排程草案」，不下派工、不动正式工单——派工仍在 #dispatch-commitments 办理。

const historyViews=[['day','当日总览'],['line','按车间看'],['crew','按班组师傅'],['machine','设备报工'],['unreported','未报工人员']];
const futureViews=[['day','当日总览'],['line','按车间看'],['crew','按班组师傅']];
const pad2=n=>String(n).padStart(2,'0');
const isoOf=d=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
const addDays=(iso,n)=>{const dt=new Date(iso+'T00:00:00');dt.setDate(dt.getDate()+n);return isoOf(dt);};
const weekLabel=iso=>{const dt=new Date((iso||'')+'T00:00:00');return Number.isNaN(dt.getTime())?'':['周日','周一','周二','周三','周四','周五','周六'][dt.getDay()];};
// 草案时间按本机时区显示：ISO 字符串直接 slice 会得到 UTC（差 8 小时，显示成 00:00）。
const formatAt=iso=>{
  const date=new Date(iso||Date.now());
  if(Number.isNaN(date.getTime()))return '—';
  const pad=value=>String(value).padStart(2,'0');
  return `${pad(date.getMonth()+1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
// 需求单映射（待排期订单池 = 需求单）：wf#cx → 产品/客户；全页共享一次请求（避免 StrictMode 下重复 effect 丢失结果）
let demandCache=null;
let demandLoading=null;
function loadDemandMap(){
  if(demandCache)return Promise.resolve(demandCache);
  if(!demandLoading){
    demandLoading=fetch('/api/tnet/page/schedule-pool?page=1&pageSize=5000',{headers:{Accept:'application/json'}})
      .then(r=>r.ok?r.json():null)
      .then(j=>{
        const m={};
        for(const it of (j&&Array.isArray(j.items)?j.items:[]))m[`${it.orderNo}#${it.lineNo}`]={product:it.product||'',customerShort:it.customerShort||it.customerName||''};
        demandCache=m;
        return m;
      })
      .catch(()=>({}));
  }
  return demandLoading;
}

const groups=['正常','预先','实时','异常'];
const hours=Array.from({length:25},(_,i)=>i); // 2026-12-15：刻度改为每小时一格（原 4 小时间隔太粗）
// 同一班组同一时段常有多名师傅各自报工（工时有重叠），原来全部画在同一条轨道同一高度上互相遮盖。
// 改为按时间区间冲突分泳道：每个块占一行，横向仍是真实时刻，纵向上错开不重叠。
const DAY_LANE_H=16;
function assignDayLanes(blocks){
  const items=blocks.map((block,index)=>{
    const geo=blockGeometry(block);
    return {block,index,left:geo.left,width:geo.width,lane:0};
  }).sort((a,b)=>a.block.start-b.block.start||a.block.end-b.block.end||a.index-b.index);
  const laneEnds=[];
  for(const item of items){
    let lane=laneEnds.findIndex(end=>end<=item.block.start+0.0001);
    if(lane===-1){lane=laneEnds.length;laneEnds.push(item.block.end);}
    else laneEnds[lane]=item.block.end;
    item.lane=lane;
  }
  return {items,lanes:Math.max(1,laneEnds.length)};
}

// 结果里的对比甘特：一根 08:00–24:00 的轴，一资源一行。
// 只画块和订单短号，完整信息在 title 里——结果区是给人快速看「哪里动了」，不是替代总览。
export default function ScheduleBoard({ onOpenGuide }: { onOpenGuide?: () => void } = {}){
  // 采纳/退回的人取当前登录人：原来写死「张工(计划)」，换成李伟登录仍显示张工，属于信息不自洽。
  const login=readLogin();
  const operator=staffLabel(login?.person)||'计划员';
  const operatorCode=login?.employeeCode||'';
  // 顶层：未来排期（默认） vs 历史报工（参考，点击链接才展示）
  const [mode,setMode]=useWorkspaceState('sb-mode','future');
  const [historyDate,setHistoryDate]=useWorkspaceState('sb-history-date','');
  const [futureDate,setFutureDate]=useWorkspaceState('sb-future-date','');
  const [futureView,setFutureView]=useWorkspaceState('sb-future-view','day');
  // 产线/班组数据来自真端点（labor_entry 工时 + team 班组 + employee 人员），不再用静态数组。
  // 仅历史模式按所选日期取数；未来模式不请求历史日（fetch latest 只用于取基准日）。
  const {
    lines: scheduleLines, crews: scheduleCrews,
    loading: boardLoading, error: boardError, summary: boardSummary, date: boardDate,
    unreported, unreportedNote, dates: availableDates,
  } = useScheduleBoardData(mode==='history'&&historyDate?historyDate:undefined);
  const [view,setView]=useWorkspaceState('sb-view','day');
  const [lineId,setLine]=useWorkspaceState('sb-line','');
  const [crewId,setCrew]=useWorkspaceState('sb-crew','');
  const [crewScope,setCrewScope]=useWorkspaceState('sb-crew-scope','crew');
  const [flatScope,setFlatScope]=useWorkspaceState('sb-flat-scope','all');
  const [flatState,setFlatState]=useWorkspaceState('sb-flat-state','全部');
  const [flatPage,setFlatPage]=useState(1);
  const [linePage,setLinePage]=useState(1);
  const [crewMachine,setCrewMachine]=useWorkspaceState('sb-crew-machine','全部');
  const [crewAssist,setCrewAssist]=useWorkspaceState('sb-crew-assist',false);
  const [unrDept,setUnrDept]=useWorkspaceState('sb-unr-dept','全部');
  const [unrState,setUnrState]=useWorkspaceState('sb-unr-state','全部');
  const [unrPage,setUnrPage]=useState(1);
  const [templateId,setTemplateId]=useDurableState('sb-template','');
  // 场景分类只管「展开哪一组卡片」，是界面筛选态，跟着会话走，不进持久化账本。
  const [scenarioGroup,setScenarioGroup]=useWorkspaceState('sb-scenario-group','正常');
  const [prompt,setPrompt]=useDurableState('sb-prompt','');
  const [result,setResult]=useDurableState('sb-result',null);
  // 进度不单独落盘：「有没有结果」就是完成态，刷新后不会卡在「正在排…」也不会丢结果卡
  const [phase,setPhase]=useWorkspaceState('sb-phase','idle');
  const [adoption,setAdoption]=useDurableState('sb-adoption',null);
  const [draftId,setDraftId]=useDurableState('sb-draft-id','');
  const [notified,setNotified]=useDurableState('sb-notified',false);
  const [drafts,setDrafts]=useWorkspaceState('sb-drafts',[]);
  const [draftsSource,setDraftsSource]=useWorkspaceState('sb-drafts-source','');
  const [draftError,setDraftError]=useState('');
  const [draftMsg,setDraftMsg]=useState('');
  // 挂载时把上次的草案读回来：sqlite 有就用 sqlite，没有就用本地存的。
  useEffect(()=>{
    let alive=true;
    loadScheduleDrafts().then(data=>{
      if(!alive)return;
      setDrafts(data.list||[]);
      setDraftsSource(data.source||'');
    }).catch(()=>{});
    return ()=>{alive=false};
  },[]);
  const inputRef=useRef(null);

  const current=scheduleLines.find(item=>item.id===lineId)||scheduleLines[0];
  const template=scheduleScenarios.find(item=>item.id===templateId)||null;
  // 产线/班组是真业务数据：真库无人派工、无资源分配、无班次排班 → 这两块按空态处理，
  // 但「选场景 + 排程要求 + 执行」是 UI 能力，不依赖它们，必须常驻（2026-12-13 用户定性）。
  const hasBoardData = scheduleLines.length > 0 && scheduleCrews.length > 0;
  const totalLoad=scheduleLines.reduce((sum,item)=>sum+item.load,0);
  // 未来 7 天：以数据基准日（最近有报工日，当前 2026-11-26）的次日起 7 天；默认明天。
  const baseDate=availableDates[0]||boardDate||'';
  const futureDates=baseDate?Array.from({length:7},(_,i)=>addDays(baseDate,i+1)):[];
  const histDates=availableDates;
  const fd=(futureDate&&futureDates.includes(futureDate))?futureDate:futureDates[0];
  // 2026-12-15：草案查看——草案可覆盖连续多天（planDates），日期栏在草案覆盖的日期之间可自由切换查看各日整合排期
  const [viewDraft,setViewDraft]=useState(null);
  const [draftDate,setDraftDate]=useState('');
  const planDate=viewDraft?(draftDate||viewDraft.planDate):fd;
  const draftDates=viewDraft?(Array.isArray(viewDraft.planDates)&&viewDraft.planDates.length?viewDraft.planDates:(viewDraft.planDate?[viewDraft.planDate]:[])):[];
  const viewDraftDate=viewDraft?(draftDate||viewDraft.planDate):'';
  // 2026-12-16：草案是整体——未覆盖日期也可点，显示该日基线计划（本草案未调整此日），不再禁用
  const inDraftDay=!!viewDraft&&draftDates.includes(planDate);
  // 7 天窗口 + 草案覆盖的日期（窗口外也显示以便点击查看）；草案未覆盖的日期禁用，不静默退回基线
  const shownDates=viewDraft?[...new Set([...futureDates,...draftDates])].sort():futureDates;
  const [poolOpen,setPoolOpen]=useState(false);
  // 需求单映射（待排期订单池就是需求单，池行 orderId=wf#cx）：给排期表「需求单」列补行号/产品/客户
  const [demandByKey,setDemandByKey]=useState(null);
  useEffect(()=>{
    let alive=true;
    loadDemandMap().then(m=>{ if(alive&&m)setDemandByKey(m); });
    return ()=>{alive=false};
  },[]);
  // 排期任务 orderId 形如 khdd:2026090897#2 → 需求单号 2026090897 + 行号 2
  const demandOf=a=>{
    const m=/^khdd:(.+)#(\d+)$/.exec(String(a?.orderId||''));
    const wf=m?m[1]:(a?.orderNo||''), cx=m?m[2]:'';
    const info=(cx&&demandByKey)?demandByKey[`${wf}#${cx}`]:null;
    return {no:cx?`${wf} #${cx}`:wf, sub:info?[info.product,info.customerShort].filter(Boolean).join(' · '):''};
  };
  const demandCell=a=>{
    const d=demandOf(a);
    return <td title={`需求单（待排期订单池行）${d.no}${d.sub?` · ${d.sub}`:''}`}>
      <span>{d.no}</span>{d.sub?<small className="sb-demand-sub">{d.sub}</small>:null}
    </td>;
  };
  const [planReload,setPlanReload]=useState(0);
  const plan=useSchedulePlan(mode==='future'?planDate:undefined, mode==='future'&&viewDraft?viewDraft.id:undefined, planReload);
  const [planTeam,setPlanTeam]=useWorkspaceState('sb-plan-team','全部');
  const [planPage,setPlanPage]=useState(1);
  const [planWorkerPage,setPlanWorkerPage]=useState(1);
  // 全部产线任务：把 6 条线的块摊平成一张可筛可翻的清单，用于跨线看冲突与缺口。
  // 2026-12-15：两张表（全部产线任务 / 各产品任务明细）统一每页 20 条。
  const FLAT_PAGE=20;
  const LINE_PAGE=20;
  const flatAll=scheduleLines.flatMap(line=>line.blocks.map(block=>({...block,lineId:line.id,lineName:line.name,workshop:line.workshop,crew:line.crew})));
  const flatFiltered=flatAll.filter(block=>flatState==='全部'||block.state===flatState);
  const flatPages=Math.max(1,Math.ceil(flatFiltered.length/FLAT_PAGE));
  const flatPageNo=Math.min(flatPage,flatPages);
  const flatRows=flatFiltered.slice((flatPageNo-1)*FLAT_PAGE,flatPageNo*FLAT_PAGE);
  const lineBlocks=current?current.blocks:[];
  const linePages=Math.max(1,Math.ceil(lineBlocks.length/LINE_PAGE));
  const linePageNo=Math.min(linePage,linePages);
  const lineRows=lineBlocks.slice((linePageNo-1)*LINE_PAGE,linePageNo*LINE_PAGE);
 // 按车间小计：块数与块时长分开算，让"挤压满负荷、后工序有缺口"一眼看出来。
 const workshopSubtotals=Object.values(flatAll.reduce((acc,block)=>{
   const key=block.workshop||'未分车间';
   acc[key]=acc[key]||{workshop:key,count:0,hours:0,blocked:0};
   acc[key].count+=1;
   acc[key].hours+=Math.max(0,block.end-block.start);
   if(block.state==='blocked')acc[key].blocked+=1;
   return acc;
 },{}));
 // 按状态小计：与车间小计同口径（全量 24 块），点一格就把下面的清单筛到该状态。
 const stateSubtotals=Object.keys(stateLabel).map(key=>({key,label:stateLabel[key],count:0,hours:0})).reduce((acc,item)=>({...acc,[item.key]:item}),{});
 flatAll.forEach(block=>{
   const cell=stateSubtotals[block.state];
   if(!cell)return;
   cell.count+=1;
   cell.hours+=Math.max(0,block.end-block.start);
 });
 const stateCells=Object.values(stateSubtotals).filter(item=>item.count>0);
  const crew=scheduleCrews.find(item=>item.id===crewId)||scheduleCrews[0];
  // 当前时刻线按真实时分定位（原 CSS 写死 37.5%＝09:00，与页头「现在 10:44」不符）。
  const nowPct=((new Date().getHours()*60+new Date().getMinutes())/1440)*100;
  // 无班组排班时 crew 为 undefined：这里必须安全访问，否则整页崩（2026-12-13 实测）。
  // 工时是浮点累加，直接渲染会出现 348.83333333333333 这种尾巴；统一保留一位小数。
  const h1=(v)=>Math.round(Number(v||0)*10)/10;
  const nfmt=(v)=>v==null?'—':Number(v).toLocaleString('zh-CN');
  // 时间片是「小时 + 分钟/60」的小数（真实报工时刻），不能直接拼 ':00'
  const hhmm=(v)=>{const n=Number(v||0);const h=Math.floor(n);const m=Math.round((n-h)*60);return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;};
  const crewHours=h1((crew?.members||[]).reduce((sum,member)=>sum+crewLoad(member),0));
  const crewMachines=[...new Set((crew?.members||[]).flatMap(member=>Object.keys(member.skills||{})))];
  // 全部班组：按师傅（员工）去重合并——同一员工若被多个班组返回（挤压A-E/精切A 共用制造一科），
  // 合并成一个师傅，crews 记全部班组、任务按 时间|订单 去重；表里多一列「班组」。
  const allMembers=(()=>{
    const map=new Map();
    const taskKey=t=>`${t.s}|${t.e}|${t.o}`;
    const uniqTasks=arr=>{const seen=new Set();return (arr||[]).filter(t=>{const k=taskKey(t);if(seen.has(k))return false;seen.add(k);return true;});};
    for(const item of scheduleCrews){
      for(const member of item.members){
        const cur=map.get(member.id);
        if(!cur){
          map.set(member.id,{...member,crewId:item.id,crewName:item.name,crews:[item.name],capability:item.capability,shiftWindow:item.window,tasks:uniqTasks(member.tasks)});
        }else{
          if(!cur.crews.includes(item.name))cur.crews.push(item.name);
          const seen=new Set(cur.tasks.map(taskKey));
          for(const t of (member.tasks||[])){
            const k=taskKey(t);
            if(!seen.has(k)){seen.add(k);cur.tasks.push(t);}
          }
          cur.skills={...member.skills,...cur.skills};
        }
      }
    }
    return [...map.values()].map(m=>({...m,crewName:m.crews.length>1?`${m.crews[0].replace(/（.*$/,'')} 等${m.crews.length}班（共用）`:m.crewName})).sort((a,b)=>a.crewName.localeCompare(b.crewName)||a.name.localeCompare(b.name));
  })();
  const allCapacity=allMembers.reduce((sum,member)=>sum+member.capability,0);
  const allLoad=allMembers.reduce((sum,member)=>sum+crewLoad(member),0);
  const allStates=allMembers.map(member=>crewState(member,member.capability));
  const countTone=tone=>allStates.filter(state=>state.tone===tone).length;
  const toneNames=tone=>allMembers.filter((member,index)=>allStates[index].tone===tone).map(member=>member.name).join('、');
  // 按设备筛人：「会」才算能独立顶岗，「需带教」默认不算，可手动放开。
  const canOperate=member=>crewMachine==='全部'||member.skills[crewMachine]==='会'||(crewAssist&&member.skills[crewMachine]==='需带教');
  const qualifiedMembers=allMembers.filter(canOperate);
  const qualifiedLoad=qualifiedMembers.reduce((sum,member)=>sum+crewLoad(member),0);
  const qualifiedCapacity=qualifiedMembers.reduce((sum,member)=>sum+member.capability,0);
  // 小计跟着筛选走：筛完只剩 4 人就别再说 13 人的账，否则上下两处对不上。
  const qualifiedStates=qualifiedMembers.map(member=>crewState(member,member.capability));
  const qTone=tone=>qualifiedStates.filter(state=>state.tone===tone).length;
  const qualifiedDay=qualifiedMembers.filter(member=>member.shiftWindow.startsWith('08')).length;
  const qualifiedShifts=scheduleCrews.filter(item=>item.members.some(canOperate)).length;
  const qNames=tone=>qualifiedMembers.filter((member,index)=>qualifiedStates[index].tone===tone).map(member=>member.name).join('、');
  const machines=[...new Set(allMembers.flatMap(member=>Object.keys(member.skills)))];
  const dayHeads=scheduleCrews.filter(item=>item.window.startsWith('08')).reduce((sum,item)=>sum+item.members.length,0);
  // 2026-12-15：按班组师傅视图改为表格——甘特条块太窄看不出每个人的具体时间；表格直接列「人员/角色/时间/订单/工序/时长/负荷」。
  const crewLabel=member=>{
    const cs=member.crews||(member.crewName?[member.crewName]:[]);
    if(cs.length>1)return `${cs[0].replace(/（.*$/,'')} 等${cs.length}班（共用）`;
    return cs[0]||'—';
  };
  const crewTable=(members,capability,keyPrefix,showCrew=false)=>{
    // data-no-pager：关掉全局 TableAutoPager 的客户端分页（它会把第 20 行以后的行加 is-paged-out 隐藏，
    // 之前一屏只显示到第 10 人，让人误以为后面的人没了）。本表要一次列全班所有人（含当日无报工）。
    return <div className="sb-table-scroll" data-no-pager key={keyPrefix}>
      <table>
        <thead><tr><th>人员</th>{showCrew&&<th>班组</th>}<th>角色</th><th>作业统计（近90天）</th><th>时间</th><th>工序</th><th>订单</th><th>时长</th><th>负荷</th></tr></thead>
        <tbody>{members.flatMap(member=>{
          const cap=member.capability??capability;
          const state=crewState(member,cap);
          const tasks=member.tasks||[];
          // 2026-12-15：不再用「当日做过=会」的粗口径，改用 statWorkerDaily 近 90 天熟练度统计（与 F29/F32 同口径）。
          const prof=member.proficiency;
          const skillCell=<td rowSpan={Math.max(1,tasks.length)}>{prof
            ? <div className="sb-prof" title={`statWorkerDaily 近90天：出勤 ${prof.days} 天，累计 ${h1(prof.totalMinutes/60)} 小时，日均 ${prof.avgMinutesPerDay} 分钟。件数取 produceFinishDetails 近90天单人报工：合格（qaState=0）${nfmt(prof.qualifiedPcs)} 件，不合格（1/2）${nfmt(prof.badPcs)} 件 = 返工 ${nfmt(prof.reworkPcs)} + 报废 ${nfmt(prof.scrapPcs)}；多人合并报工未分摊不计。`}>
                <strong>{prof.days} 天 · {h1(prof.totalMinutes/60)} 小时</strong>
                <small>合格 {nfmt(prof.qualifiedPcs)} 件 · 不合格 {nfmt(prof.badPcs)} 件</small>
                <small>日均 {prof.avgMinutesPerDay} 分钟</small>
              </div>
            : <span className="sb-skill-tag is-no">无记录</span>}</td>;
          const loadCell=<td rowSpan={Math.max(1,tasks.length)}><span className={`sb-tag is-${state.tone==='over'?'late':state.tone==='full'?'waiting':state.tone==='ok'?'planned':'blocked'}`}>{h1(state.load)} / {h1(cap)} 小时 · {state.label}</span></td>;
          if(!tasks.length) return [<tr key={`${keyPrefix}-${member.id}`}>
            <td>{member.name}</td>{showCrew&&<td title={(member.crews||[]).join(' / ')}>{crewLabel(member)}</td>}<td>{member.role}</td>{skillCell}<td colSpan={4}>当日无报工（未排上）</td>{loadCell}
          </tr>];
          return tasks.map((task,index)=>{
            // task.o 形如「工序 · 订单号」或只有订单号；拆开放两列更好读（task.r 是班组代码，表内已有班组不再重复列）
            const parts=String(task.o||'').split(' · ');
            const opName=parts.length>1?parts[0]:'—';
            const orderNo=parts.length>1?parts.slice(1).join(' · '):(task.o||'—');
            return <tr key={`${keyPrefix}-${member.id}-${index}`}>
              {index===0&&<><td rowSpan={tasks.length}>{member.name}</td>{showCrew&&<td rowSpan={tasks.length} title={(member.crews||[]).join(' / ')}>{crewLabel(member)}</td>}<td rowSpan={tasks.length}>{member.role}</td></>}
              {index===0&&skillCell}
              <td>{hhmm(task.s)}–{hhmm(task.e)}</td>
              <td>{opName}</td>
              <td>{orderNo}</td>
              <td>{h1(task.e-task.s)} 小时</td>
              {index===0&&loadCell}
            </tr>;
          });
        })}</tbody>
      </table>
    </div>;
  };
  const pickTemplate=item=>{
    setTemplateId(item.id);
    setScenarioGroup(item.group);
    setPrompt(item.prompt);
    setPhase('idle');
    setResult(null);
    setAdoption(null);
    setNotified(false);
    requestAnimationFrame(()=>inputRef.current?.focus());
  };
  // 执行排程：真调 AI 端点（POST ai/review，roleId=ROLE-06 计划员）。
  // 原来这里是 setTimeout(2200) + 取模板预置 result 的假执行，2026-12-14 改为真调用。
  // 失败（如 AI_MODULE_DISABLED 503）如实显示错误，不伪造方案。
  // 2026-12-15：执行前校验方括号占位符必填。模板里 [日期] [填xx] 等是需要用户补的信息；
  // 留空直接执行会让 AI 拿着占位符瞎猜，先拦下来并标出缺哪几个。
  const missingSlots=(()=>{const ms=[...prompt.matchAll(/\[[^\]\n]{1,12}\]/g)].map(m=>m[0]);return ms;})();
  const missingPrompt=missingSlots.length>0;
  const [slotError,setSlotError]=useState('');
  const [lastEventId,setLastEventId]=useState('');
  const run=async()=>{
    if(!prompt.trim()||phase==='thinking')return;
    if(missingPrompt){
      setSlotError(`提示词里还有未填的方括号占位符：${missingSlots.join('、')}。请把它们换成具体信息再执行。`);
      inputRef.current?.focus();
      return;
    }
    setSlotError('');
    setPhase('thinking');
    setResult(null);
    setAdoption(null);
    try{
      // 2026-12-15：改调专用增量调整端点——带当日排班基线（汇总+班组压缩+任务样例），
      // ai/review 是岗位核对端点，没有排班上下文，此前只能泛泛建议。
      const eid=`sb-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
      setLastEventId(eid);
      const res=await fetch('/api/tnet/ai/schedule-adjust',{
        method:'POST',
        headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify({
          prompt,
          date:(mode==='future'&&fd)||boardDate||'',
          eventId:eid,
        }),
      });
      const json=await res.json().catch(()=>({}));
      if(!res.ok) throw new Error(json?.message||`HTTP ${res.status}`);
      const parsed=(json?.parsed&&typeof json.parsed==='object')?json.parsed:null;
      if(parsed){
        // 2026-12-15：结构化结果（意图三栏/指标/调整前后甘特/调整清单/影响面/A-B-C 备选）直接摊进 result；
        // 服务端已按真实套用结果算好 metrics/chart/detail/based，不再展示大段 markdown。
        setResult({
          ...parsed,
          fromAI:true,
          model:json?.model??'',
          eventId:json?.eventId??eid,
          runId:json?.runId??null,
          canAdopt:!!json?.runId,
          planDates:Array.isArray(json?.dates)?json.dates:undefined,
          warnings:Array.isArray(json?.warnings)?json.warnings:[],
          changes:Array.isArray(json?.changes)?json.changes:[],
          markdown:'',
        });
      }else{
        const answer=String(json?.answer??json?.text??'').trim();
        const lines=answer.split('\n').map(l=>l.trim()).filter(l=>l&&!/^#{1,6}\s/.test(l));
        setResult({
          headline:lines[0]?lines[0].replace(/^#+\s*/,'').slice(0,180):'AI 未返回可展示内容',
          markdown:answer,
          intent:undefined,
          fromAI:true,
          model:json?.model??'',
          eventId:json?.eventId??eid,
          runId:null,
          canAdopt:false,
          warnings:Array.isArray(json?.warnings)?json.warnings:[],
        });
      }
      setPhase('done');
    }catch(e){
      setResult({headline:`排程执行失败：${String((e as Error)?.message??e)}`, fromAI:false, failed:true});
      setPhase('idle');
    }
  };
  // 2026-12-15：采纳落盘走专用端点——服务端把本次 AI 运行里「基线 + 调整项」套好的完整排期
  // （与基线同结构）写进一条独立草案记录；每次采纳都是新草案号，不覆盖旧草案、不动基线。
  const adopt=async()=>{
    if(!result?.runId){setAdoption({state:'error',message:'本次 AI 结果没有可落地的调整项，无法生成整合排期；请改提示词重排。'});return;}
    const stamp=new Date();
    const id=makeDraftId(drafts);
    const title=template?template.title:'排程方案';
    try{
      const json=await adoptScheduleDraft({
        id,
        at:stamp.toISOString(),
        templateId:template?template.id:'',
        title,
        headline:result.headline||'',
        owner:result.owner||'',
        eventId:result.runId,
      });
      const planDates=Array.isArray(json?.planDates)?json.planDates:(Array.isArray(result.planDates)?result.planDates:[]);
      const planDate=json.planDate||planDates[0]||(mode==='future'&&fd)||boardDate||'';
      const meta={
        id, at:stamp.toISOString(), templateId:template?template.id:'', title,
        headline:result.headline||'', owner:result.owner||'', status:'draft',
        source:'ai-schedule-adjust', planDate, planDates,
        changeCount:json.changeCount??0, hasMergedPlan:true,
      };
      setDrafts(prev=>[...prev,meta]);
      setDraftId(id);
      setAdoption({state:'adopted',time:'刚刚',by:operator});
    }catch(e){
      setAdoption({state:'error',message:String((e as Error)?.message??e)});
    }
  };
  const returnIt=()=>setAdoption({state:'returned',time:'刚刚',by:operator});
  const undo=()=>{setAdoption(null);setDraftId('');setNotified(false);};
  // 2026-12-15：草案列表「查看」→ 切到未来排期的 3 视图（当日总览 / 按车间看 / 按班组师傅）显示该草案的整合排期
  const openDraft=(item)=>{
    if(!item?.hasMergedPlan)return;
    const pd=item.planDate||'';
    const pds=Array.isArray(item.planDates)&&item.planDates.length?item.planDates:(pd?[pd]:[]);
    setMode('future');
    if(pd&&futureDates.includes(pd))setFutureDate(pd);
    setViewDraft({id:item.id,title:item.title||'',headline:item.headline||'',planDate:pd,planDates:pds,changeCount:item.changeCount??0});
    setDraftDate(pd);
    setFutureView('day');
    setPlanPage(1);setPlanWorkerPage(1);
    requestAnimationFrame(()=>{try{document.querySelector('.sb')?.scrollIntoView({behavior:'smooth',block:'start'});}catch{/* ignore */}});
  };
  // 退出草案查看：回到基线排班（停留在当前正在看的草案日期上，之后可自由切换日期）
  const exitDraft=()=>{
    const keep=viewDraftDate;
    setViewDraft(null);setDraftDate('');
    if(keep&&futureDates.includes(keep))setFutureDate(keep);
    setPlanPage(1);setPlanWorkerPage(1);
  };
  // 删除草案：二次确认后删服务端记录 + 本地缓存；若正在查看这份草案，退回基线计划。
  const removeDraft=async(item)=>{
    if(!item?.id)return;
    if(!window.confirm(`确定删除草案 ${item.id}？\n删除后这份草案和它的整合排期都不再可查看，基线排班不受影响；操作不可恢复。`))return;
    setDraftError('');
    try{
      await deleteScheduleDraft(item.id);
      setDrafts(prev=>prev.filter(x=>x.id!==item.id));
      if(viewDraft&&viewDraft.id===item.id){setViewDraft(null);setDraftDate('');}
    }catch(e){
      setDraftError(`删除 ${item.id} 失败：${String((e as Error)?.message??e)}`);
    }
  };
  // 2026-12-16：草案 → 评审 → 发布为正式排期（每步记录操作人与时间，服务端 events 留痕）
  const refreshDrafts=async()=>{
    const data=await loadScheduleDrafts();
    setDrafts(data.list||[]);
    setDraftsSource(data.source||'');
  };
  const draftStatusLabel=s=>['draft','reviewing','approved','dispatched'].includes(String(s))?({draft:'草案',reviewing:'评审中',approved:'已通过',dispatched:'已派工'}[String(s)]):'草案';
  const moveDraft=async(item,status,note)=>{
    setDraftError('');setDraftMsg('');
    try{
      // B05：操作人由服务端会话解析（不传浏览器里的 by/byCode；服务端会忽略请求体这两个字段）
      const r=await transitionScheduleDraft(item.id,{status,note:note||''});
      await refreshDrafts();
      setDraftMsg(`草案 ${item.id} 已${status==='reviewing'?'提交评审':status==='approved'?'评审通过':'退回'}（服务端会话操作人 ${r?.by||'—'}${r?.byCode?` · ${r.byCode}`:''}）`);
    }catch(e){
      setDraftError(`草案 ${item.id} 操作失败：${String((e as Error)?.message??e)}`);
    }
  };
  const publishDraft=async(item)=>{
    const dates=Array.isArray(item.planDates)&&item.planDates.length?item.planDates.join('、'):'—';
    if(!window.confirm(`确认把草案 ${item.id} 发布为正式排期？\n发布后：状态 approved→dispatched；同事务生成派工单/派工明细/事件与资源预约（schedule_assignment），并写入正式排期快照（排程台读模型）；发布后禁止退回、删除或重复发布，修改走新修订版本。\n操作人取服务端登录会话（不采信浏览器填写的姓名）。`))return;
    setDraftError('');setDraftMsg('');
    try{
      const r=await publishScheduleDraft(item.id,{note:''});
      await refreshDrafts();
      setPlanReload(v=>v+1);
      const orders=Array.isArray(r?.dispatchOrders)?r.dispatchOrders.map(x=>`${x.dispatchNo}（${x.itemCount} 条）`).join('、'):'—';
      setDraftMsg(`草案 ${item.id} 已发布为正式排期并进入已派工（${(r?.publishedDates||[]).join('、')||dates}；派工单 ${orders}；任务 ${r?.dispatchItemCount??r?.taskCount??'—'} 条；资源预约 ${r?.assignmentCount??'—'} 条；操作人 ${r?.publishedBy||'—'}${r?.publishedByCode?` · ${r.publishedByCode}`:''}）`);
    }catch(e){
      setDraftError(`草案 ${item.id} 发布失败：${String((e as Error)?.message??e)}`);
    }
  };
  const draftDatesText=draftDates.length?draftDates.join('、'):'—';
  const draftBanner=viewDraft?<div className="sb-draft-banner" role="status">
    <div>
      <strong>正在查看草案 {viewDraft.id} · {viewDraftDate||'—'}{viewDraft&&!inDraftDay?'（该日未调整·基线）':''}</strong>
      <span>{viewDraft.title} · {viewDraft.headline}</span>
      <small>基于 {plan.draft?.baselineDate||'—'} 基线排班 + AI 调整 {viewDraft.changeCount} 条，整合成完整排期（结构与基线一致）；本草案覆盖 {draftDates.length} 天（{draftDatesText}），这些日期显示草案整合排期，其他日期未调整、显示该日基线排班计划；要看纯基线请点右侧「切回基线」。</small>
    </div>
    <div className="sb-draft-banner-actions">
      <button type="button" onClick={exitDraft} title="退出草案查看，回到基线排班（之后可自由切换任意日期）">切回基线</button>
    </div>
  </div>:null;
  // 采纳后才通报：执行过程的探索不发群，避免刷屏；通报同时定向交接给班组长（复用三向交接）。
  const notify=()=>{
    if(!result)return;
    window.dispatchEvent(new CustomEvent('mes-chat-schedule',{detail:{
      group:'production',
      title:template?template.title:'排程方案',
      summary:result.headline,
      draftId,
      toRole:'ROLE-08'
    }}));
    setNotified(true);
  };

  return <section className="sb" aria-label="排程台">
    <header className="sb-head">
      <div>
        <p className="sb-eyebrow">计划与排程 · 排程台</p>
        <div className="sb-title-line">
          <h2>{mode==='future'?'未来 7 天排班计划':'历史报工回放'}</h2>
          <nav className="sb-mode-tabs" role="tablist" aria-label="未来排期与历史报工">
            <a role="tab" href="#future" aria-selected={mode==='future'} onClick={e=>{e.preventDefault();setMode('future');}}>未来排期</a>
            <a role="tab" href="#history" aria-selected={mode==='history'} onClick={e=>{e.preventDefault();setMode('history');}}>历史报工（参考）</a>
          </nav>
        </div>
        {mode==='future'
          ? <p className="sb-sub">默认展示未来排期：基准日为数据快照日 {baseDate||'—'}，次日起 7 天（{futureDates[0]||'—'} 至 {futureDates[6]||'—'}）；默认选明天（{futureDates[0]||'—'}），按 当日总览 / 按车间看 / 按班组师傅 查看预排班。</p>
          : <p className="sb-sub">历史报工回放 · 仅参考，不是排期计划（回放日期可选最近有报工的 7 天：{histDates.length?`${histDates[histDates.length-1]} 至 ${histDates[0]}`:'—'}，数据快照截至 {baseDate||'—'}）。</p>}
      </div>
      {mode==='history'&&<div className="sb-summary">
        <div><span>{scheduleLines.length} 个班组当日负荷</span><strong>{Math.round(totalLoad * 10) / 10} 小时</strong></div>
        <div><span>逾期风险</span><strong className="is-warn" title="报工记录无逾期状态；订单交期口径待业务定义（31,728 单交期已过，但状态全为 draft）">待定义口径</strong></div>
        <div><span>等料</span><strong className="is-warn" title="报工记录无等料状态；欠料需按库存结存与需求对比另算">待定义口径</strong></div>
      </div>}
    </header>

    {mode==='future'&&(()=>{
      const vname=(futureViews.find(([id])=>id===futureView)||futureViews[0])[1];
      if(plan.loading) return <div className="sb-future">{draftBanner}<p className="sb-empty">正在读取 {viewDraft?`草案 ${viewDraft.id} 的整合排期`:`${fd||''} 的排班计划`}…</p></div>;
      if(!plan.available||!plan.assignments.length){
        return <div className="sb-future">
          {draftBanner}
          {shownDates.length?<div className="sb-future-dates" role="tablist" aria-label="未来 7 天日期">
            {shownDates.map((d,i)=>{
              const active=(viewDraft?viewDraftDate:fd)===d;
              const inDraft=!viewDraft||draftDates.includes(d);
              return <button type="button" key={d} role="tab" aria-selected={active}
                title={viewDraft?(inDraft?`${d} 在本草案覆盖日期内（${draftDatesText}），点击查看该日草案整合排期${active?`（当前正在看 ${d}）`:''}`:`${d} 未纳入本草案调整（草案只调整 ${draftDatesText}）；点击查看该日基线排班计划`):undefined}
                onClick={()=>{
                  if(viewDraft){setDraftDate(d);setPlanPage(1);setPlanWorkerPage(1);return;}
                  setFutureDate(d);setPlanPage(1);setPlanWorkerPage(1);
                }}>
                <strong>{d===futureDates[0]?'明天':weekLabel(d)}</strong><small>{d.slice(5)} · {weekLabel(d)}</small>
              </button>;
            })}
          </div>:null}
          {futureDates.length?<div className="sb-pool-entry-row">
            <button type="button" className="sb-pool-entry" onClick={()=>setPoolOpen(true)}>待排期订单（查看 / 勾选重排）</button>
            <span>这些就是要排期的客户订单：点开可按客户分组查看、勾选增减后重新排期。</span>
          </div>:null}
          <div className="sb-future-empty">
            <strong>{viewDraft?`草案 ${viewDraft.id} 暂无整合排期`:`${fd||'—'} 尚未生成排班计划`}</strong>
            <p>{viewDraft
              ? (plan.note||'该草案没有整合后的排期（旧版草案只保存了文字建议）。')
              : (plan.error?`读取失败：${plan.error}`:'该日没有排班计划记录（records_data kind=schedulePlanDay）。运行 scripts/run-daily-schedule.ts 可生成，每日定时任务会自动重算未来 7 天。')}</p>
          </div>
        </div>;
      }
      const rows=plan.assignments;
      const sum=plan.summary||{};
      const teams=[...new Set(rows.map(a=>a.team))];
      const teamRows=teams.map(t=>{
        const rs=rows.filter(a=>a.team===t);
        const day=rs.filter(a=>a.shift==='白班').length, night=rs.length-day;
        return {team:t, workers:new Set(rs.map(a=>a.employeeId)).size, day, night,
          hours:Math.round(rs.reduce((x,a)=>x+a.hours,0)*10)/10,
          orders:new Set(rs.map(a=>a.orderId)).size,
          qty:rs.reduce((x,a)=>x+a.qty,0)};
      }).sort((a,b)=>b.hours-a.hours);
      const teamFiltered=rows.filter(a=>planTeam==='全部'||a.team===planTeam);
      const PLAN_PAGE=20;
      const linePages=Math.max(1,Math.ceil(teamFiltered.length/PLAN_PAGE));
      const linePageNo=Math.min(planPage,linePages);
      const lineRows=teamFiltered.slice((linePageNo-1)*PLAN_PAGE,linePageNo*PLAN_PAGE);
      const byWorker=[...rows].sort((a,b)=>a.employeeCode.localeCompare(b.employeeCode)||(a.start||'').localeCompare(b.start||''));
      const workerPages=Math.max(1,Math.ceil(byWorker.length/PLAN_PAGE));
      const workerPageNo=Math.min(planWorkerPage,workerPages);
      const workerRows=byWorker.slice((workerPageNo-1)*PLAN_PAGE,workerPageNo*PLAN_PAGE);
      const rateSrc=src=>({personal_op:'个人·本工序',personal_all:'个人·综合',op_median:'工序中位',team_generic:'班组通排·工序中位',factory_median:'全厂中位'}[src]||src);
      return <div className="sb-future">
        {draftBanner}
        {!viewDraft&&plan.release&&<p className="sb-release-note" role="status">正式排期：由草案 {plan.release.draftId||'—'} 发布 · 发布人 {plan.release.publishedBy||'—'}{plan.release.publishedByCode?`（${plan.release.publishedByCode}）`:''} · {plan.release.publishedAt?formatAt(plan.release.publishedAt):'—'}（基线排班未被修改）</p>}
        <div className="sb-pool-entry-row">
          <button type="button" className="sb-pool-entry" onClick={()=>setPoolOpen(true)}>待排期订单（查看 / 勾选重排）</button>
          <span>这些就是要排期的客户订单：点开可按客户分组查看、勾选增减后重新排期。</span>
        </div>
        <div className="sb-future-dates" role="tablist" aria-label="未来 7 天日期">
          {shownDates.map((d,i)=>{
            const active=(viewDraft?viewDraftDate:fd)===d;
            const inDraft=!viewDraft||draftDates.includes(d);
            return <button type="button" key={d} role="tab" aria-selected={active}
              title={viewDraft?(inDraft?`${d} 在本草案覆盖日期内（${draftDatesText}），点击查看该日草案整合排期${active?`（当前正在看 ${d}）`:''}`:`${d} 未纳入本草案调整（草案只调整 ${draftDatesText}）；点击查看该日基线排班计划`):undefined}
              onClick={()=>{
                if(viewDraft){setDraftDate(d);setPlanPage(1);setPlanWorkerPage(1);return;}
                setFutureDate(d);setPlanPage(1);setPlanWorkerPage(1);
              }}>
              <strong>{d===futureDates[0]?'明天':weekLabel(d)}</strong><small>{d.slice(5)} · {weekLabel(d)}</small>
            </button>;
          })}
        </div>
        <div className="sb-scope" role="group" aria-label="未来排期视图">
          {futureViews.map(([id,name])=><button type="button" key={id} aria-pressed={futureView===id} onClick={()=>setFutureView(id)}>{name}</button>)}
        </div>
        {viewDraft&&<p className="sb-draft-hint">正在看草案 {viewDraft.id} 的整合排期（基线 + AI 调整 {viewDraft.changeCount} 条，覆盖 {draftDates.length} 天：{draftDatesText}，当前 {viewDraftDate}{viewDraft&&!inDraftDay?'·该日未调整，显示基线计划':''}）；草案覆盖的日期显示草案整合排期，未覆盖日期显示该日基线计划。</p>}
        <div className="sb-summary sb-plan-summary">
          <div><span>出勤 / 在册操作类</span><strong>{sum.workersWorked||0} / {sum.rosterWorkers||0} 人</strong></div>
          <div><span>排班工时 / 可用</span><strong>{Math.round((sum.loadHours||0)*10)/10} / {sum.capacityHours||0} 小时</strong></div>
          <div><span>涉及订单</span><strong>{sum.ordersTouched||0} 张</strong></div>
          <div><span>计划件数</span><strong>{Number(sum.qtyPlanned||0).toLocaleString('zh-CN')} 件</strong></div>
          <div><span>全勤必排（近7天7/7）</span><strong>{sum.mustScheduleWorked||0} / {sum.mustScheduleWorkers||0} 人</strong></div>
        </div>
        <p className="sb-hint">规则 {plan.ruleVersion||'—'} · 生成于 {plan.generatedAt?formatAt(plan.generatedAt):'—'} · 基准日 {baseDate}（数据快照日，次日起 7 天）· 固定规则确定性生成（草稿），每日自动重算；不是历史报工。<br/>优先级：交期升序（EDD，逾期最久先排）→ 订单号 → 工序序；全勤（近一周 7 天都报工）优先安排；无请假表，请假记录视为空。</p>

        <div className="sb-rules-link">
          <span>排期规则说明（固定规则自动生成 · 9 条）已并入页头「口径与来源」抽屉；本日规则版本 {plan.ruleVersion||'—'}，基准日 {baseDate||'—'}。</span>
          {onOpenGuide && <button type="button" className="sb-link-btn" onClick={onOpenGuide}>查看排期规则说明</button>}
        </div>

        {futureView==='day'&&<>
          <div className="sb-table-scroll" data-no-pager>
            <table>
              <thead><tr><th>班组</th><th>出勤人数</th><th>白班 / 中班</th><th>排班工时</th><th>涉及订单</th><th>计划件数</th></tr></thead>
              <tbody>{teamRows.map(t=><tr key={t.team}>
                <td>{t.team}</td><td>{t.workers} 人</td><td>{t.day} / {t.night}</td>
                <td>{t.hours} 小时</td><td>{t.orders} 张</td><td>{t.qty.toLocaleString('zh-CN')} 件</td>
              </tr>)}</tbody>
            </table>
          </div>
          <p className="sb-flat-count">共 {teamRows.length} 个班组 · {sum.assignments||rows.length} 条任务 · {sum.workersWorked||0} 人</p>
        </>}

        {futureView==='line'&&<>
          <div className="sb-line-pick" role="tablist" aria-label="选择班组">
            <button type="button" role="tab" aria-selected={planTeam==='全部'} onClick={()=>{setPlanTeam('全部');setPlanPage(1);}}>全部班组（{rows.length} 条）</button>
            {teams.map(t=><button type="button" key={t} role="tab" aria-selected={planTeam===t} onClick={()=>{setPlanTeam(t);setPlanPage(1);}}>{t}（{rows.filter(a=>a.team===t).length} 条）</button>)}
          </div>
          <p className="sb-flat-count">共 {teamFiltered.length} 条任务 · 本页 {lineRows.length} 条{planTeam!=='全部'?` · ${planTeam}`:''}</p>
          <div className="sb-table-scroll">
            <table>
              <thead><tr><th>班组</th><th>师傅</th><th>班次</th><th>时间</th><th>订单</th><th>需求单</th><th>工序</th><th>计划数量</th><th>时长</th></tr></thead>
              <tbody>{lineRows.map(a=><tr key={a.id}>
                <td>{a.team}</td><td>{a.employeeName}</td><td>{a.shift}</td>
                <td>{a.start}–{a.end}</td><td>{a.orderNo}<small className="sb-flat-sub">{a.dueAt||'—'} 交期</small></td>
                {demandCell(a)}
                <td>{a.opName}</td><td>{a.qty.toLocaleString('zh-CN')} 件</td><td>{a.hours} 小时</td>
              </tr>)}</tbody>
            </table>
          </div>
          <Pager page={linePageNo} pages={linePages} total={teamFiltered.length} unit="条" size={PLAN_PAGE} label="未来排期按车间分页" onChange={p=>setPlanPage(p)}/>
        </>}

        {futureView==='crew'&&<>
          <p className="sb-flat-count">共 {byWorker.length} 条任务 · 本页 {workerRows.length} 条（按师傅工号排序）</p>
          <div className="sb-table-scroll">
            <table>
              <thead><tr><th>师傅</th><th>班组</th><th>班次</th><th>时间</th><th>工序</th><th>订单</th><th>需求单</th><th>数量</th><th>时长</th><th>节拍依据</th></tr></thead>
              <tbody>{workerRows.map(a=><tr key={a.id}>
                <td>{a.employeeName}<small className="sb-flat-sub">{a.employeeCode}</small>{a.mustSchedule&&<span className="sb-skill-tag is-yes" title="近一周 7 天全勤，必须安排">必排</span>}</td>
                <td>{a.team}</td><td>{a.shift}</td><td>{a.start}–{a.end}</td>
                <td>{a.opName}</td><td>{a.orderNo}</td>{demandCell(a)}<td>{a.qty.toLocaleString('zh-CN')} 件</td><td>{a.hours} 小时</td>
                <td title={`${a.rate} 件/小时 · ${a.rateSource}${a.skillMinutes?` · 近90天该工序 ${a.skillMinutes} 分钟`:''}`}>{a.rate} 件/时</td>
              </tr>)}</tbody>
            </table>
          </div>
          <Pager page={workerPageNo} pages={workerPages} total={byWorker.length} unit="条" size={PLAN_PAGE} label="未来排期按师傅分页" onChange={p=>setPlanWorkerPage(p)}/>
        </>}
      </div>;
    })()}

    {mode==='history'&&(hasBoardData ? (<>
    <div className="sb-views" role="tablist" aria-label="历史报工回放看法">
      {historyViews.map(([id,name])=><button type="button" key={id} role="tab" aria-selected={view===id} onClick={()=>setView(id)}>{name}</button>)}
      <label className="sb-date-select">回放日期
        <select value={historyDate||histDates[0]||''} onChange={e=>{setHistoryDate(e.target.value);}}>
          {histDates.map(d=><option key={d} value={d}>{d}（{weekLabel(d)}）</option>)}
        </select>
      </label>
      <span className="sb-now-hint">历史参考 · 非排期 · 现在 {new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})}</span>
    </div>

    {view==='day'&&<div className="sb-scroll">
      <div className="sb-gantt">
        <div className="sb-hours" aria-hidden="true">{hours.map(hour=><span key={hour}>{hour}:00</span>)}</div>
        {scheduleLines.map(item=>{
          const laid=assignDayLanes(item.blocks);
          const laneStep=laid.lanes===1?36:DAY_LANE_H;
          const trackH=Math.max(44,laid.lanes*laneStep+8);
          return <div className="sb-grow" key={item.id}>
            <div className="sb-gname"><strong>{item.name}</strong><small>{item.workshop} · {item.crew} · {h1(item.load)} 小时</small></div>
            <div className="sb-gtrack" style={{minHeight:`${trackH}px`}}>
              {laid.items.map(({block,lane,left,width})=>{
                // 条上显示师傅姓名（原来显示订单号末4位，纯数字看不出是谁）。
                // 2026-12-15：时间轴改为固定宽度 + 横向滚动（160px/小时），最短 15 分钟的块也有 40px，可直接显示完整姓名，不再截成「钱...」。
                const who=block.employeeName||'未署名';
                const label=who;                return <div key={block.id} className={`sb-block is-${block.state}`} style={{left:`${left}%`,width:`${width}%`,top:`${4+lane*laneStep}px`,height:`${laneStep-2}px`,bottom:'auto'}} title={`${who} · ${block.order} · ${block.task} · ${hhmm(block.start)}–${hhmm(block.end)} · ${block.note}`}>
                  {label&&<b>{label}</b>}
                </div>;
              })}
              <span className="sb-nowline" aria-hidden="true" style={{left:`${nowPct}%`}}/>
            </div>
          </div>;
        })}
      </div>
      <p className="sb-legend">{Object.entries(stateLabel).map(([key,label])=><span key={key} className={`sb-dot is-${key}`}>{label}</span>)}</p>
    </div>}

    {view==='line'&&(()=>{const lineCrew=scheduleCrews.find(item=>item.name===current.crew);
      // 2026-12-14：原来容量写死「两班 16 小时」（按 1 人算），真实班组 38 人时会被误判成「余量 0」。
      // 改为「该班组人数 × 单人当班可用小时」，找不到班组就显示未取得，不拿 16 兜底。
      const lineCap=lineCrew?lineCrew.capability*lineCrew.members.length:null;
      // 2026-12-15：按用户要求调整「按车间看」布局——默认先看「全部产线任务」，分组/产线快照移到明细表下方，
      // 表格默认按第一个产线（班组）展示；切到「产线明细」时点表格下方的班组按钮切产线。
      return <div className="sb-line-view">
      <div className="sb-line-body">
        <div className="sb-scope" role="group" aria-label="查看范围">
          <button type="button" aria-pressed={flatScope==='all'} onClick={()=>setFlatScope('all')}>全部产线任务（{flatAll.length} 块）</button>
          <button type="button" aria-pressed={flatScope==='line'} onClick={()=>setFlatScope('line')}>各产品任务明细</button>
        </div>
        <div className="sb-line-pick" role="tablist" aria-label="选择产线">
          {scheduleLines.map(item=><button type="button" key={item.id} role="tab" aria-selected={(current?.id||scheduleLines[0]?.id)===item.id} onClick={()=>{setLine(item.id);setLinePage(1);}}>{item.name}</button>)}
        </div>
        <div className="sb-line-facts">
          <div><span>车间 / 班组</span><strong>{current.workshop} · {current.crew}</strong></div>
          <div><span>今日负荷</span><strong>{h1(current.load)} 小时 / {lineCap==null?'全组可用未取得':`全组可用 ${h1(lineCap)} 小时（${lineCrew.members.length} 人 × ${h1(lineCrew.capability)} 小时）`}</strong></div>
          <div><span>可用余量</span><strong>{lineCap==null?'未取得':`${h1(Math.max(0,lineCap-current.load))} 小时`}</strong></div>
        </div>
        {flatScope==='all'&&<div className="sb-workshop-total" role="group" aria-label="按车间小计">{workshopSubtotals.map(item=><div className="sb-workshop-cell" key={item.workshop}><span>{item.workshop}</span><strong>{item.count} 块 · {h1(item.hours)} 小时</strong>{item.blocked>0&&<small>{item.blocked} 块不可用</small>}</div>)}</div>}
        {flatScope==='all'&&<div className="sb-chip-row" role="group" aria-label="按状态小计与筛选">
          <span>按状态</span>
          <button type="button" className="sb-chip" aria-pressed={flatState==='全部'} onClick={()=>{setFlatState('全部');setFlatPage(1);}}>全部<strong>{flatAll.length} 块</strong></button>
          {stateCells.map(item=><button type="button" key={item.key} className="sb-chip" aria-pressed={flatState===item.key} onClick={()=>{setFlatState(flatState===item.key?'全部':item.key);setFlatPage(1);}} title={`只看「${item.label}」的块`}><i className={`sb-dot is-${item.key}`} aria-hidden="true"/>{item.label}<strong>{item.count} 块 · {h1(item.hours)} 小时</strong></button>)}
        </div>}
        {flatScope==='all'&&<p className="sb-flat-count">共 {flatFiltered.length} 块 · 本页 {flatRows.length} 块{flatState!=='全部'?` · 只看「${stateLabel[flatState]}」`:''}</p>}
        {flatScope==='line'&&<p className="sb-flat-count">共 {lineBlocks.length} 块 · 本页 {lineRows.length} 块</p>}
        <div className="sb-table-scroll">
          {flatScope==='line'?<table>
            <thead><tr><th>时间</th><th>订单</th><th>任务</th><th>状态</th><th>说明</th></tr></thead>
            <tbody>{lineRows.map(block=><tr key={block.id}>
              <td>{hhmm(block.start)}–{hhmm(block.end)}</td>
              <td>{block.order}</td>
              <td>{block.task}</td>
              <td><span className={`sb-tag is-${block.state}`}>{stateLabel[block.state]}</span></td>
              <td>{block.note}</td>
            </tr>)}</tbody>
          </table>:<table>
            <thead><tr><th>产线</th><th>时间</th><th>订单</th><th>任务</th><th>状态</th><th>说明</th></tr></thead>
            <tbody>{flatRows.map(block=><tr key={`${block.lineId}-${block.id}`}>
              <td>{block.lineName}<small className="sb-flat-sub">{block.crew}</small></td>
              <td>{hhmm(block.start)}–{hhmm(block.end)}</td>
              <td>{block.order}</td>
              <td>{block.task}</td>
              <td><span className={`sb-tag is-${block.state}`}>{stateLabel[block.state]}</span></td>
              <td>{block.note}</td>
            </tr>)}</tbody>
          </table>}
        </div>
        {flatScope==='all'?<Pager page={flatPageNo} pages={flatPages} total={flatFiltered.length} unit="块" size={FLAT_PAGE} label="全部产线任务分页" onChange={setFlatPage}/>:<Pager page={linePageNo} pages={linePages} total={lineBlocks.length} unit="块" size={LINE_PAGE} label="各产品任务明细分页" onChange={setLinePage}/>}
        <p className="sb-hint">这里只显示安排，改安排要点下面的场景让 AI 排；AI 排完由你采纳，采纳也只是写草案。</p>
      </div>
    </div>;})()}

    {view==='crew'&&<div className="sb-crew-view">
      <div className="sb-scope" role="group" aria-label="班组查看范围">
        <button type="button" aria-pressed={crewScope==='crew'} onClick={()=>setCrewScope('crew')}>本班明细</button>
        <button type="button" aria-pressed={crewScope==='all'} onClick={()=>setCrewScope('all')}>全部班组（{scheduleCrews.length} 班 · {allMembers.length} 人）</button>
      </div>
      {crewScope==='crew'?<>
        <div className="sb-line-pick" role="tablist" aria-label="选择班组">
          {scheduleCrews.map(item=><button type="button" key={item.id} role="tab" aria-selected={crewId===item.id} onClick={()=>setCrew(item.id)}>{item.name}</button>)}
        </div>
        <p className="sb-crew-window">当班窗口 {crew.window} · 每人可用 {crew.capability} 小时 · 当班合计 {crewHours} 小时</p>
        <div className="sb-crew-list">{crewTable(crew.members,crew.capability,'crew')}</div>
        <p className="sb-chart-title"><strong>口径说明</strong><span>「作业统计（近90天）」列：工时取 statWorkerDaily 近 90 天（出勤天数 · 累计工时 · 日均分钟，与排产候选页/派工页同口径）；件数取老库 produceFinishDetails 近 90 天（合格=qaState 0，不合格=qaState 1 返工 + 2 报废，悬停看拆分），仅 workers 写明单人的记录，多人合并报工未分摊不计（近90天全厂 6,406 行 / 约 510 万件）。无记录显示「—」/「无记录」，不编评级；设备级技能库内无来源，不编。名单取排程接口返回的本班成员，共 {crew.members.length} 人；在册但当日无报工的车间操作工见「未报工人员」页签（{unreported.length} 人）。</span></p>
        <p className="sb-crew-hint"><strong>顶岗提示：</strong>{crew.hint}</p>
      </>:<>
        <div className="sb-chip-row" role="group" aria-label="按班组筛人">
          <span>班组</span>
          <button type="button" className="sb-chip" aria-pressed={crewMachine==='全部'} onClick={()=>setCrewMachine('全部')}>全部班组<strong>{allMembers.length} 人</strong></button>
          {machines.map(id=>{
            const able=allMembers.filter(member=>member.skills[id]==='会'||(crewAssist&&member.skills[id]==='需带教')).length;
            return <button type="button" key={id} className="sb-chip" aria-pressed={crewMachine===id} onClick={()=>setCrewMachine(crewMachine===id?'全部':id)}>{id}<strong>{able} 人</strong></button>;
          })}
          <label className="sb-assist-toggle" title="库内没有「需带教」评级，这里的口径是「当日在本班组有报工」"><input type="checkbox" checked={crewAssist} onChange={event=>setCrewAssist(event.target.checked)}/>含当日有报工</label>
        </div>
        <div className="sb-workshop-total" role="group" aria-label={crewMachine==='全部'?'全部班组小计':`${crewMachine} 的人员小计`}>
          <div className="sb-workshop-cell"><span>班组 / 人数</span><strong>{qualifiedShifts} 班 · {qualifiedMembers.length} 人</strong><small>白班 {qualifiedDay} 人 · 中班 {qualifiedMembers.length-qualifiedDay} 人</small></div>
          <div className="sb-workshop-cell"><span>当班可用</span><strong>{h1(qualifiedCapacity)} 小时</strong><small>每人 8 小时，两班制</small></div>
          <div className="sb-workshop-cell"><span>已排负荷</span><strong>{h1(qualifiedLoad)} 小时</strong><small>余量 {h1(Math.max(0,qualifiedCapacity-qualifiedLoad))} 小时</small></div>
          <div className="sb-workshop-cell"><span>满负荷 / 有余量</span><strong>{qTone('full')} / {qTone('idle')} 人</strong><small>{qTone('over')>0?`${qTone('over')} 人超载`:'没有超载'}</small></div>
        </div>
        <div className="sb-crew-list">{qualifiedMembers.length
          ?crewTable(qualifiedMembers,8,'all',true)
          :<p className="sb-crew-empty">本班无人能顶 {crewMachine}，要排只能外借或改期。</p>}</div>
        <div className="sb-skill is-all">
          <p className="sb-chart-title"><strong>{crewMachine==='全部'?'全员技能矩阵':'技能矩阵'}</strong><span>{crewMachine==='全部'?'跨班借调先看这一列有没有「会」；「需带教」不能独立顶岗':`只列能开 ${crewMachine} 的 ${qualifiedMembers.length} 人${crewAssist?'（含需带教）':''}；「需带教」不能独立顶岗`}</span></p>
          <div className="sb-table-scroll">
            <table>
              <thead><tr><th>人员 · 班组</th>{machines.map(id=><th key={id}>{id}</th>)}</tr></thead>
              <tbody>{qualifiedMembers.map(member=><tr key={`${member.crewId}-${member.id}`}>
                <td>{member.name} · {crewLabel(member)}</td>
                {machines.map(id=><td key={id}><span className={`sb-skill-tag is-${member.skills[id]==='会'?'yes':member.skills[id]==='需带教'?'assist':'no'}`}>{member.skills[id]||'不涉及'}</span></td>)}
              </tr>)}</tbody>
            </table>
          </div>
        </div>
        <p className="sb-crew-hint"><strong>{crewMachine==='全部'?'跨班借调提示：':'借调提示：'}</strong>{crewMachine==='全部'?`${scheduleCrews.length} 个班摊开共 ${allMembers.length} 人，当班可用 ${h1(allCapacity)} 小时、已排 ${h1(allLoad)} 小时；满负荷 ${countTone('full')} 人（${toneNames('full')||'无'}），有余量 ${countTone('idle')} 人（${toneNames('idle')||'无'}）。要加急插单只能找有余量的人或从另一班借——借人前先看技能矩阵，别把「需带教」当「会」。`:`能开 ${crewMachine} 的 ${qualifiedMembers.length} 人分布在 ${qualifiedShifts} 个班，当班可用 ${h1(qualifiedCapacity)} 小时、已排 ${h1(qualifiedLoad)} 小时；满负荷 ${qTone('full')} 人（${qNames('full')||'无'}），有余量 ${qTone('idle')} 人（${qNames('idle')||'无'}）。${qualifiedMembers.length?'要加急插单就在这些人里挑，别把「需带教」当「会」。':`没有一个班能顶，只能外借、改期，或先补培训。`}`}</p>
      </>}
    </div>}

    {view==='unreported'&&(()=>{
      const all=unreported||[];
      const depts=[...new Set(all.map(x=>x.department))];
      const statusOf=x=>x.days90>0?'近90天有报工':(x.lastReportDate?'90天前有记录':'从未报工');
      const stList=['近90天有报工','90天前有记录','从未报工'];
      const filtered=all.filter(x=>(unrDept==='全部'||x.department===unrDept)&&(unrState==='全部'||statusOf(x)===unrState));
      const UNR_PAGE=20;
      const pages=Math.max(1,Math.ceil(filtered.length/UNR_PAGE));
      const pageNo=Math.min(unrPage,pages);
      const rows=filtered.slice((pageNo-1)*UNR_PAGE,pageNo*UNR_PAGE);
      const stCount=s=>all.filter(x=>statusOf(x)===s).length;
      return <div className="sb-unreported">
        <p className="sb-hint">车间在册操作工（最新岗位=操作工，制造二科·加工 / 制造三科·喷涂 / 制造四科·全检 / 制造一科·挤压）中，当日无 labor_entry 的人。只列事实、不推断请假：无考勤数据。挤压/精切 6 个班组共用制造一科，按部门列不按班拆。</p>
        <div className="sb-chip-row" role="group" aria-label="按部门筛选">
          <span>部门</span>
          <button type="button" className="sb-chip" aria-pressed={unrDept==='全部'} onClick={()=>{setUnrDept('全部');setUnrPage(1);}}>全部<strong>{all.length} 人</strong></button>
          {depts.map(d=><button type="button" key={d} className="sb-chip" aria-pressed={unrDept===d} onClick={()=>{setUnrDept(unrDept===d?'全部':d);setUnrPage(1);}}>{d}<strong>{all.filter(x=>x.department===d).length} 人</strong></button>)}
        </div>
        <div className="sb-chip-row" role="group" aria-label="按近90天报工状态筛选">
          <span>近90天</span>
          <button type="button" className="sb-chip" aria-pressed={unrState==='全部'} onClick={()=>{setUnrState('全部');setUnrPage(1);}}>全部<strong>{all.length} 人</strong></button>
          {stList.map(st=><button type="button" key={st} className="sb-chip" aria-pressed={unrState===st} onClick={()=>{setUnrState(unrState===st?'全部':st);setUnrPage(1);}}>{st}<strong>{stCount(st)} 人</strong></button>)}
        </div>
        <p className="sb-flat-count">共 {filtered.length} 人 · 本页 {rows.length} 人{unrDept!=='全部'?` · ${unrDept}`:''}{unrState!=='全部'?` · ${unrState}`:''}</p>
        <div className="sb-table-scroll">
          <table>
            <thead><tr><th>工号</th><th>姓名</th><th>部门</th><th>入职日期</th><th>作业统计（近90天）</th><th>近90天主要工种（前4）</th><th>最近一次报工</th><th>状态</th></tr></thead>
            <tbody>{rows.map(x=><tr key={x.employeeCode}>
              <td>{x.employeeCode}</td>
              <td>{x.employeeName}</td>
              <td>{x.department}</td>
              <td>{x.hiredOn||'—'}</td>
              <td>{x.days90>0||x.qualifiedPcs!=null
                ?<div className="sb-prof" title={`statWorkerDaily 近90天：出勤 ${x.days90} 天，累计 ${x.hours90} 小时，日均 ${x.avgMinutesPerDay} 分钟。件数取 produceFinishDetails 近90天单人报工：合格（qaState=0）${nfmt(x.qualifiedPcs)} 件，不合格（1/2）${nfmt(x.badPcs)} 件 = 返工 ${nfmt(x.reworkPcs)} + 报废 ${nfmt(x.scrapPcs)}；多人合并报工未分摊不计。`}><strong>{x.days90} 天 · {x.hours90} 小时</strong><small>合格 {nfmt(x.qualifiedPcs)} 件 · 不合格 {nfmt(x.badPcs)} 件</small><small>日均 {x.avgMinutesPerDay} 分钟</small></div>
                :<span className="sb-skill-tag is-no">近90天无记录</span>}</td>
              <td>{x.topProcesses||'—'}</td>
              <td>{x.lastReportDate||'从未报工'}</td>
              <td><span className={`sb-skill-tag is-${x.days90>0?'yes':x.lastReportDate?'assist':'no'}`}>{statusOf(x)}</span></td>
            </tr>)}</tbody>
          </table>
        </div>
        <Pager page={pageNo} pages={pages} total={filtered.length} unit="人" size={UNR_PAGE} label="未报工人员分页" onChange={p=>setUnrPage(p)}/>
        {unreportedNote&&<p className="sb-hint">{unreportedNote}</p>}
      </div>;
    })()}

    {view==='machine'&&(()=>{
      // 2026-12-15：按报工单分组（同一张报工单可挂多名工人 = 一台机多人联合报工，数量/时长只记一次，不能按人头重复算）
      const uniq=new Map();
      for(const line of scheduleLines){for(const b of line.blocks){if(!uniq.has(b.id))uniq.set(b.id,{...b,teamName:line.crew});}}
      const allBlocks=[...uniq.values()];
      const withEq=allBlocks.filter(b=>b.equipmentCode);
      const reportGroups=new Map();
      for(const b of withEq){
        const k=b.reportId||b.id;
        if(!reportGroups.has(k))reportGroups.set(k,[]);
        reportGroups.get(k).push(b);
      }
      const records=[...reportGroups.entries()].map(([rid,rs])=>{
        const first=rs[0];
        const workers=[...new Set(rs.map(b=>b.employeeName).filter(Boolean))];
        const minutes=Math.max(...rs.map(b=>b.minutes==null?60:Number(b.minutes)));
        const start=Math.min(...rs.map(b=>b.start));
        const end=Math.max(...rs.map(b=>b.end));
        return {rid, equipmentCode:first.equipmentCode, teamName:first.teamName,
          orderNo:first.orderNo, opName:first.opName, qty:first.qty, workers,
          minutes, start, end, hours:minutes/60};
      });
      const machines=[...new Set(records.map(r=>r.equipmentCode))].map(code=>{
        const rs=records.filter(r=>r.equipmentCode===code).sort((a,b)=>a.start-b.start);
        const workers=[...new Set(rs.flatMap(r=>r.workers))];
        const orders=[...new Set(rs.map(r=>r.orderNo).filter(Boolean))];
        const hours=rs.reduce((sum,r)=>sum+r.hours,0);
        const ops=[...new Set(rs.map(r=>r.opName).filter(Boolean))];
        const teams=[...new Set(rs.map(r=>r.teamName))];
        const minStart=Math.min(...rs.map(r=>r.start));
        const maxEnd=Math.max(...rs.map(r=>r.end));
        return {code, rs, workers, orders, hours:Math.round(hours*10)/10, ops, teams, minStart, maxEnd};
      }).sort((a,b)=>b.hours-a.hours);
      const combined=records.filter(r=>r.workers.length>1).length;
      return <div className="sb-machines">
        <p className="sb-hint">
          按设备台机看当日台班：只统计报工里带设备记录的条目（当日 {allBlocks.length} 条报工中 {withEq.length} 条带设备，归并为 {records.length} 张报工单/台班；其中 {combined} 张为多人联合报工）。<br/>
          同一张报工单挂多名工人 = 一台机多人联合作业（如挤压三人一组），产量与时长只记一次、不按人头重复计。<br/>
          <b>为什么只有 001/002 且只到 02:00–08:00</b>：当日报工覆盖 {hhmm(Math.min(...allBlocks.map(b=>b.start)))}–{hhmm(Math.max(...allBlocks.map(b=>b.end)))}，但<b>现有报工数据只有「铝挤」工序有设备信息</b>（001/002），其余工序（冲压、CNC、表面处理、精切、撕筋、包装检验等）报工单上设备字段为空；设备表显示的是「有记设备的铝挤台班」，不代表其他时段没人干活。<br/>
          若要让全厂都能按台机看，需要补「加工/喷涂/检验等工序的报工设备」基础数据。
        </p>
        <div className="sb-table-scroll" data-no-pager>
          <table>
            <thead><tr><th>工序</th><th>当日报工条数</th><th>其中带设备</th><th>涉及设备</th></tr></thead>
            <tbody>{(()=>{
              const byOp=new Map();
              for(const b of allBlocks){const k=b.opName||'（工序未命名/锚点）';const cur=byOp.get(k)||{total:0,eq:0,eqs:new Set()};cur.total+=1;if(b.equipmentCode){cur.eq+=1;cur.eqs.add(b.equipmentCode);}byOp.set(k,cur);}
              return [...byOp.entries()].sort((a,b)=>b[1].total-a[1].total).map(([op,v])=><tr key={op}>
                <td>{op}</td><td>{v.total} 条</td><td>{v.eq} 条</td><td>{v.eqs.size?[...v.eqs].join('、'):'—'}</td>
              </tr>);
            })()}</tbody>
          </table>
        </div>
        <div className="sb-workshop-total" role="group" aria-label="设备台班汇总">
          {machines.map(m=><div className="sb-workshop-cell" key={m.code}>
            <span>设备 {m.code}</span>
            <strong>{m.rs.length} 台班 · {m.workers.length} 人 · {h1(m.hours)} 小时 · {m.orders.length} 单</strong>
          </div>)}
        </div>
        {machines.length?machines.map(m=><div key={m.code} className="sb-machine-block">
          <p className="sb-chart-title"><strong>设备 {m.code}（{m.code}）</strong>
            <span>班组：{m.teams.join(' / ')} · 操作人 {m.workers.length} 人（{m.workers.slice(0,8).join('、')}{m.workers.length>8?' 等':''}） · 时段 {hhmm(m.minStart)}–{hhmm(m.maxEnd)} · 累计 {h1(m.hours)} 小时 · 订单 {m.orders.length} 张 · 台班 {m.rs.length} 个 · 工序：{m.ops.join('、')||'—'}</span>
          </p>
          <div className="sb-table-scroll" data-no-pager>
            <table>
              <thead><tr><th>设备</th><th>班组</th><th>时间</th><th>操作人</th><th>订单</th><th>工序</th><th>数量</th><th>时长</th></tr></thead>
              <tbody>{m.rs.map(r=><tr key={r.rid}>
                <td>{r.equipmentCode}</td><td>{r.teamName}</td>
                <td>{hhmm(r.start)}–{hhmm(r.end)}</td>
                <td>{r.workers.join('、')}{r.workers.length>1&&<small className="sb-flat-sub">联合作业 {r.workers.length} 人</small>}</td>
                <td>{r.orderNo||'—'}</td><td>{r.opName||'—'}</td>
                <td>{r.qty==null?'—':`${r.qty} 件`}</td>
                <td>{h1(r.hours)} 小时</td>
              </tr>)}</tbody>
            </table>
          </div>
        </div>):<p className="sb-empty">当日没有带设备记录的报工。</p>}
      </div>;
    })()}

    </>) : (
      <p className="sb-empty" role="status">
        该历史日期没有报工数据可回放。
      </p>
    ))}
    <section className="sb-scenarios" aria-label="排程场景模板">
      <div className="sb-section-head">
        <h3>选一个场景，AI 帮你排<span className="sb-note">在现有排班基础上做增量调整，不是全部重排</span></h3>
        <span>共 {scheduleScenarios.length} 张 · 方括号 [ ] 必填（不填不能执行）；花括号 { }{'{'}{'}'} 由系统自动带出</span>
      </div>
      <div className="sb-scenario-picker">
        <label className="sb-scenario-select">按分类 / 场景选
          <select aria-label="排程场景" value={templateId} onChange={event=>{const item=scheduleScenarios.find(x=>x.id===event.target.value);if(item)pickTemplate(item);}}>
            <option value="">展开一类，或选一张直接填入提示词</option>
            {groups.map(group=>{const list=scheduleScenarios.filter(item=>item.group===group);return <optgroup key={group} label={`${group} · ${list.length} 张`}>{list.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</optgroup>;})}
          </select>
        </label>
        <div className="sb-group-tabs" role="tablist" aria-label="场景分类">
          {groups.map(group=><button type="button" role="tab" aria-selected={scenarioGroup===group} key={group} className={'sb-group-tab is-'+group+(scenarioGroup===group?' is-on':'')} onClick={()=>setScenarioGroup(group)}>{group} · {scheduleScenarios.filter(item=>item.group===group).length} 张</button>)}
        </div>
      </div>
      {groups.map(group=>{
        const list=scheduleScenarios.filter(item=>item.group===group);
        if(!list.length)return null;
        return <div className={'sb-group'+(scenarioGroup===group?'':' is-collapsed')} key={group}>
          <div className="sb-cards">{list.map(item=><button type="button" key={item.id} className={`sb-card${templateId===item.id?' is-on':''}`} aria-pressed={templateId===item.id} onClick={()=>pickTemplate(item)}>
            <strong>{item.title}</strong>
            <small>{item.when}</small>
            <em>{item.id}</em>
          </button>)}</div>
        </div>;
      })}
      <p className="sb-hint">「预先」类只出草案、不动正式排程；「异常」类信息不全会先问你一句再排。</p>
    </section>

    <section className="sb-compose" aria-label="排程要求">
      <div className="sb-section-head">
        <h3>排程要求<span className="sb-note">增量调整：只改受影响的排班，其余保持原计划</span></h3>
        <span>{template?`当前模板 ${template.id} · ${template.title}`:'先在上面选一张，或自己写'}</span>
      </div>
      <label htmlFor="schedule-prompt">告诉 AI 这次要排什么（可改 · 方括号 [ ] 内容必填）</label>
      <textarea id="schedule-prompt" ref={inputRef} rows={2} value={prompt} onChange={event=>setPrompt(event.target.value)} className={missingPrompt?'is-missing':''} placeholder="例如：挤压A班 2026-11-27 上午有 2 人请假，帮我把受影响的任务调到同班组其他人或相邻班，优先保最急的那单。"/>
      {missingPrompt&&<p className="sb-slot-warn" role="alert">提示词里还有未填的方括号占位符：{missingSlots.join('、')}</p>}
      {slotError&&!missingPrompt&&<p className="sb-slot-warn is-error" role="alert">{slotError}</p>}
      <div className="sb-compose-foot">
        <small>方括号 [ ] 必填后才能执行；花括号 { }{'{'}{'}'} 由系统自动带出；本功能只做增量调整，不会全部重排。</small>
        <button type="button" className="sb-run" disabled={!prompt.trim()||missingPrompt||phase==='thinking'} onClick={run}>{phase==='thinking'?'正在排…':'执行排程'}</button>
      </div>

      {phase==='thinking'&&<div className="sb-thinking" role="status">
        <p><i/><span>正在核对三台线的任务池和剩余窗口…</span></p>
        <p><i/><span>正在按交期排顺序，检查换模次数…</span></p>
        <p><i/><span>正在算交期影响和缺口…</span></p>
      </div>}

      {result&&<div className="sb-result" aria-live="polite">
        <div className="sb-result-head">
          <h4>{template?template.title:'排程方案'} · 方案</h4>
          <span>草案排程 · 未下正式工单</span>
        </div>
        <p className="sb-headline">{result.headline}</p>

        {result.fromAI&&!result.failed&&!adoption&&<div className="sb-actions sb-actions-top">
          <p className="sb-adopt-hint">AI 的建议不会自动生效：点「采纳为排程草案」后，服务端把这次调整套到基线排班上，整合成一份完整排期存为新的独立草案（SC-DRAFT-…）；之后的提交评审→评审通过→派工仍由人工逐级确认。换个目标重排不会改动已有草案，会生成新的一份。</p>
          <button type="button" className="sb-adopt" disabled={!result.canAdopt} onClick={adopt} title={result.canAdopt?'':'本次没有可套用的调整项，无法生成整合排期；请改提示词重排'}>采纳为排程草案</button>
          <button type="button" onClick={()=>{setPhase('idle');setResult(null);setAdoption(null);setDraftId('');setNotified(false);inputRef.current?.focus();}}>换个目标重排</button>
          <button type="button" onClick={returnIt}>退回（说明原因）</button>
          {!result.canAdopt&&<span className="sb-adopt-block">本次没有可套用的调整项（或将全部被校验拦截），不能落草案；可修改提示词后重排。</span>}
        </div>}

        {result.markdown&&<div className="sb-markdown" aria-label="AI 增量调整建议">
          {(()=>{ 
            // 极简 markdown 渲染：标题/表格/列表/段落（不引依赖，够用即可）
            const md=String(result.markdown);
            const out=[];
            const rows=md.split('\n');
            let i=0;let key=0;
            const inline=(t)=>t.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
            while(i<rows.length){
              const line=rows[i];
              if(/^\|/.test(line)){
                const tbl=[];
                while(i<rows.length&&/^\|/.test(rows[i])){tbl.push(rows[i]);i++;}
                const cells=r=>r.replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
                const head=cells(tbl[0]);
                const body=tbl.slice(2).map(cells);
                out.push(<table key={key++}><thead><tr>{head.map((h,hi)=><th key={hi} dangerouslySetInnerHTML={{__html:inline(h)}}/>)}</tr></thead>
                  <tbody>{body.map((r,ri)=><tr key={ri}>{r.map((c,ci)=><td key={ci} dangerouslySetInnerHTML={{__html:inline(c)}}/>)}</tr>)}</tbody></table>);
                continue;
              }
              if(/^#{1,6}\s/.test(line)){
                const level=line.match(/^#+/)[0].length;
                out.push(<p key={key++} className={'sb-md-h sb-md-h'+level}><span dangerouslySetInnerHTML={{__html:inline(line.replace(/^#+\s*/,''))}}/></p>);
              } else if(/^[-*]\s/.test(line)){
                out.push(<ul key={key++}>{rows.slice(i).filter(l=>/^[-*]\s/.test(l)).slice(0,20).map((l,li)=><li key={li} dangerouslySetInnerHTML={{__html:inline(l.replace(/^[-*]\s*/,''))}}/>)}</ul>);
                while(i<rows.length&&/^[-*]\s/.test(rows[i]))i++;
                continue;
              } else if(line.trim()){
                out.push(<p key={key++} className="sb-md-p" dangerouslySetInnerHTML={{__html:inline(line)}}/>);
              }
              i++;
            }
            return out;
          })()}
        </div>}

        {result.intent&&<div className="sb-intent" aria-label="排程意图">
          <div className="sb-intent-head">
            <strong>这一版按什么排</strong>
            <span className="sb-intent-tag">{result.intent.label}</span>
          </div>
          <div className="sb-intent-cols">
            <div><h5>为什么这样排</h5><ul>{result.intent.why.map(line=><li key={line}>{line}</li>)}</ul></div>
            <div className="is-gain"><h5>好处</h5><ul>{result.intent.gain.map(line=><li key={line}>{line}</li>)}</ul></div>
            <div className="is-cost"><h5>让了什么</h5><ul>{result.intent.cost.map(line=><li key={line}>{line}</li>)}</ul></div>
          </div>
        </div>}

        {result.metrics&&<div className="sb-metrics" aria-label="关键指标">
          {result.metrics.map(item=><div key={item.label} className={item.tone==='warn'?'is-warn':''}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>)}
        </div>}

        {result.chart&&<div className="sb-chart" aria-label="调整前后对比">
          <div className="sb-chart-block">
            <p className="sb-chart-title"><strong>{result.chart.beforeLabel||'调整前'}</strong><span>{result.chart.beforeHint||'今天现有安排'}</span></p>
            <MiniGantt resources={result.chart.resources} data={result.chart.before}/>
          </div>
          <div className="sb-chart-block">
            <p className="sb-chart-title"><strong>{result.chart.afterLabel||'调整后'}</strong><span>{result.chart.afterHint||'AI 排的方案'}</span></p>
            <MiniGantt resources={result.chart.resources} data={result.chart.after}/>
          </div>
          {result.chart.caption&&<p className="sb-chart-caption">{result.chart.caption}</p>}
          <p className="sb-chart-legend"><span className="sb-dot is-changed">本次调整</span><span className="sb-dot is-blocked">停机 / 点检</span><span className="sb-dot is-late">逾期</span><span className="sb-dot is-waiting">等料</span></p>
        </div>}

        {result.detail&&<div className="sb-table-scroll">
          <table>
            <thead><tr>{result.detail.columns.map((name,index)=><th key={name+index}>{name}</th>)}</tr></thead>
            <tbody>{result.detail.rows.map((row,index)=><tr key={`${row[0]}-${index}`}>{result.detail.columns.map((_,cellIndex)=><td key={cellIndex}>{row[cellIndex]??'—'}</td>)}</tr>)}</tbody>
          </table>
        </div>}
        {result.impact&&<p className="sb-impact"><strong>影响面：</strong>{result.impact}</p>}
        {result.unchangedNote&&<p className="sb-based">{result.unchangedNote}</p>}
        {Array.isArray(result.warnings)&&result.warnings.length>0&&<div className="sb-warn-box" role="note">
          <strong>校验提示（{result.warnings.length} 条）</strong>
          <ul>{result.warnings.map((w,i)=><li key={i}>{w}</li>)}</ul>
        </div>}

        {result.alternatives&&<div className="sb-alts" aria-label="其他可选排法">
          <p className="sb-chart-title"><strong>还可以这样排</strong><span>同一批活的不同侧重，代价不一样；上面这套是当前推荐</span></p>
          <div className="sb-alt-grid">{result.alternatives.map(alt=><div key={alt.name} className={`sb-alt${alt.recommended?' is-on':''}`}>
            <div className="sb-alt-head">
              <strong>{alt.name}</strong>
              <em>{alt.tag}</em>
              {alt.recommended&&<span className="sb-alt-badge">上面这套</span>}
            </div>
            <ul>{alt.points.map(point=><li key={point}>{point}</li>)}</ul>
            <p className="sb-alt-cost">代价：{alt.cost}</p>
            <p className="sb-alt-best">{alt.best}</p>
          </div>)}</div>
        </div>}
        <p className="sb-based">{result.based}</p>
        {result.owner&&<p className="sb-owner"><strong>责任岗：</strong>{result.owner}</p>}
        {!result.fromAI&&!adoption&&<div className="sb-actions">
          <button type="button" className="sb-adopt" disabled={!result.canAdopt} onClick={adopt}>采纳为排程草案</button>
          <button type="button" onClick={()=>{setPhase('idle');setResult(null);setAdoption(null);setDraftId('');setNotified(false);inputRef.current?.focus();}}>换个目标重排</button>
          <button type="button" onClick={returnIt}>退回（说明原因）</button>
          {templateId==='P3'&&<a className="sb-compare-link" href="#planning-comparison">在方案比较页展开 →</a>}
        </div>}
        {adoption&&adoption.state==='adopted'&&<div className="sb-adoption is-adopted" role="status">
          <strong>已采纳 · {adoption.by} · {adoption.time}</strong>
          <p>已写入排程草案 {draftId}：基线排班（{result?.planDates&&result.planDates.length>1?`${result.planDates.length} 天 ${result.planDates.join('、')}`:((mode==='future'&&fd)||boardDate||'—')} · {result?.model?`模型 ${result.model} · `:''}{result?.changes?.length??result?.detail?.rows?.length??0} 条 AI 调整已逐条校验并套用）+ 未改动任务 → 整合成完整排期，独立存为这份草案（结构与基线一致，可用当日总览/按车间看/按班组师傅查看）。采纳只生成草案，不写派工、不改动基线排班。后续：提交评审 → 评审通过 → 发布为正式排期（服务端同事务生成派工单、派工任务与资源预约并锁定草案），均需人工逐级确认。</p>
          <div className="sb-adoption-actions">
            <button type="button" className="sb-view-draft" onClick={()=>openDraft({id:draftId,title:template?template.title:'排程方案',headline:result?.headline||'',planDate:(result?.planDates&&result.planDates[0])||(mode==='future'&&fd)||boardDate||'',planDates:Array.isArray(result?.planDates)?result.planDates:[],changeCount:result?.changes?.length??0,hasMergedPlan:true})}>查看整合排期（3 视图）</button>
            {!notified
              ? <button type="button" className="sb-notify" onClick={notify}>通报到生产协作群</button>
              : <span className="sb-notified">已通报 · 班组岗会收到「@ 你的交接」提醒</span>}
            <a className="sb-next-step" href="#dispatch-commitments">下一步：去派工承诺页推进评审/发布 →</a>
            <button type="button" onClick={undo}>收起</button>
          </div>
        </div>}
        {adoption&&adoption.state==='returned'&&<div className="sb-adoption is-returned" role="status">
          <strong>已退回 · {adoption.by} · {adoption.time}</strong>
          <p>方案没有写入任何记录。可以在上面改提示词，补上缺的条件再排一次。</p>
          <button type="button" onClick={undo}>重新考虑</button>
        </div>}
        {adoption&&adoption.state==='error'&&<div className="sb-adoption is-returned" role="alert">
          <strong>采纳失败</strong>
          <p>{adoption.message}</p>
          <button type="button" onClick={()=>setAdoption(null)}>知道了</button>
        </div>}
      </div>}

      {drafts.length>0&&<section className="sb-drafts" id="schedule-drafts" aria-label="排程草案">
        <div className="sb-section-head">
          <h3>排程草案</h3>
          <span>共 {drafts.length} 条 · {draftsSource==='server'?'已存服务端，其他人也能看到':draftsSource==='local'?'存于浏览器本地（服务端不可用）':'存于服务端'} · 每条草案独立保存「基线 + AI 调整」整合后的完整排期 · 草案→提交评审→评审通过→发布为正式排期，每步记录操作人与时间 · 发布即同事务生成派工单、派工任务与资源预约，草案随后锁定</span>
        </div>
        {draftError&&<p className="sb-warn-box" role="alert"><strong>操作失败</strong>{draftError}</p>}
        {draftMsg&&!draftError&&<p className="sb-release-note" role="status">{draftMsg}</p>}
        <div className="sb-table-scroll">
          <table>
            <thead><tr><th>草案号</th><th>场景</th><th>结论</th><th>调整</th><th>责任岗</th><th>采纳时间</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>{[...drafts].reverse().map(item=><tr key={item.id}>
              <td className="sb-draft-id">{item.id}</td>
              <td>{item.title}</td>
              <td className="sb-draft-headline">{item.headline||'—'}</td>
              <td>{item.changeCount!=null?`${item.changeCount} 条`:'—'}</td>
              <td>{item.owner||'—'}</td>
              <td className="sb-draft-at">{formatAt(item.at)}</td>
              <td className="sb-draft-status">
                <span>{draftStatusLabel(item.status)}</span>
                {item.published&&<small title={`发布人 ${item.published.by||'—'}${item.published.byCode?`（${item.published.byCode}）`:''} · ${formatAt(item.published.at)}`}>已发布正式排期<br/>{item.published.by||'—'}{item.published.byCode?`(${item.published.byCode})`:''} · {formatAt(item.published.at)}</small>}
              </td>
              <td>
                <div className="sb-draft-ops">
                  {item.hasMergedPlan
                    ? <button type="button" className="sb-view-draft" onClick={()=>openDraft(item)} title="用当日总览 / 按车间看 / 按班组师傅查看这份草案的整合排期">查看</button>
                    : <span className="sb-draft-none" title="改造前的旧版草案只保存了文字建议，没有整合排期（可删除）">无整合排期</span>}
                  {item.status==='draft'&&<button type="button" className="sb-draft-act" onClick={()=>moveDraft(item,'reviewing','提交生产主管评审')} title="提交生产主管评审（状态 draft → reviewing）">提交评审</button>}
                  {item.status==='reviewing'&&<>
                    <button type="button" className="sb-draft-act" onClick={()=>moveDraft(item,'approved','同意，按此发布正式排期')} title="评审通过（状态 reviewing → approved，通过后才可发布为正式排期）">评审通过</button>
                    <button type="button" className="sb-draft-act is-return" onClick={()=>moveDraft(item,'draft','评审退回')} title="退回修改（状态 reviewing → draft）">退回</button>
                  </>}
                  {item.status==='approved'&&<button type="button" className="sb-draft-act is-publish" onClick={()=>publishDraft(item)} title="发布为正式排期：approved→dispatched，同事务生成派工单/明细/事件与资源预约并写正式排期快照；操作人取服务端会话；发布后锁定禁止退回/删除/重复发布">{item.published?'补发正式派工（旧快照→dispatched）':'发布为正式排期'}</button>}
                  {item.status==='approved'&&<button type="button" className="sb-draft-act is-return" onClick={()=>moveDraft(item,'draft','退回修改')} title="退回修改（状态 approved → draft；发布前可退回）">退回</button>}
                  {item.status==='dispatched'&&<span className="sb-draft-none" title="已发布锁定：禁止退回、删除、重复发布；修改须走新修订版本">已锁定</span>}
                  {item.status==='draft'&&<button type="button" className="sb-del-draft" onClick={()=>removeDraft(item)} title="删除这条草案（基线排班不受影响；已提交/已发布不可删）">删除</button>}
                </div>
              </td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>}
    </section>
    <SchedulePoolModal
      open={poolOpen}
      onClose={()=>setPoolOpen(false)}
      onDone={()=>{setViewDraft(null);setPlanReload(v=>v+1);}}
    />
  </section>;
}
