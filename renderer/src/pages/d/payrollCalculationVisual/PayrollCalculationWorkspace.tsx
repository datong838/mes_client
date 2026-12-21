// @ts-nocheck — 视觉稿移植（九十节）
import React,{useState} from 'react';
import {AiPageBlock} from '../../../components/chainNav/AiPageBlock';
import PayrollCasePanel from './PayrollCasePanel';
import CommissionCasePanel from './CommissionCasePanel';
import LegacyPayrollCalculationWorkspace from './LegacyPayrollCalculationWorkspace';
import {PayrollRealityReviewView, payrollStatusText} from './PayrollRealityReview';
import {usePayrollReality} from './usePayrollReality';
// P03 · 工资与提成草算：4 段办理顺序页签（R35 甲档，方案《全站-办理顺序节点条可点化与呈现形态统一…》§3 第 40 行）。
// 形态复用全局 .compact-tabs；序号 + 名称 + 括注（括注由现有记录派生），任意点、不强制顺序；①②③ 切工资草算分段，④ 工资单为只读视图。
// 2026-12-21 第二十四轮：页签上方补页名与上下游入口；删除页内第二排分段导航（与顶部①②③重复）；
// 口径改为现有工资单 / 工资条 / 核对结果（与「工资发布、支付核实与申诉」同一笔数据）。
export const PAY_TABS = [
  { key: 'source', label: '① 工资来源', sectab: 'detail', readonly: false },
  { key: 'calc', label: '② 草算', sectab: 'compile', readonly: false },
  { key: 'diff', label: '③ 差异', sectab: 'rules', readonly: false },
  { key: 'statement', label: '④ 工资单', sectab: 'statement', readonly: true },
];
export function payTabNotes(reality){
  const n=v=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('en-US'):null;
  const s=reality?.summary;if(!s)return {};
  const st=reality.settlementTotal??0, latest=reality.settlementLatest;
  return {
    source:`在册员工 ${n(s.employees)}、日工时 ${n(s.laborDays)} 行；工资单 ${n(st)} 张`,
    calc:`工资单 ${n(st)} 张${latest?`（${payrollStatusText(latest.status)}）`:''}；提成 0（尚未核算）`,
    diff:`工资核对 ${n(reality.checksTotal??0)} 项、偏差 ${n(reality.varianceTotal??0)} 项`,
    statement:`工资单 ${n(st)} 张（只读）；本页不生成工资单`,
  };
}
/** ④ 工资单只读视图：按现有工资单与工资条如实展示，并带工资单号去「工资发布与清偿」办理。 */
export function PayrollStatementReadonly({reality}: {reality?: {settlementTotal?: number; payslipsTotal?: number; settlementLatest?: {runId?: string; period?: string | null; employeeCount?: number | null; status?: string | null}}} = {}){
  const total=reality?.settlementTotal??0, slips=reality?.payslipsTotal??0, latest=reality?.settlementLatest;
  const link=latest?.runId?`#/page/payroll-settlement?run=${encodeURIComponent(latest.runId)}`:'#/page/payroll-settlement';
  return <section className="surface pay-statement-readonly" data-testid="payroll-statement-readonly" aria-label="工资单（只读）">
    <h2>工资单（只读）</h2>
    <p>只读视图：现有工资单 {total} 张{latest?`（${latest.period||'—'} · ${latest.employeeCount??'—'} 人 · ${payrollStatusText(latest.status)}）`:''}、工资条 {slips} 行；本页不生成工资单，工资单的发布、清偿与申诉到「工资发布与清偿」办理。</p>
    <a className="button" href={link}>去工资发布与清偿办理 →</a>
  </section>;
}
const STEP_OF_SECTAB={detail:'source',compile:'calc',rules:'diff'};
export default function PayrollCalculationWorkspace(){
 const [legacyAllowed,setLegacyAllowed]=useState(true),[task,setTask]=useState('payroll'),[step,setStep]=useState('source');
 const reality=usePayrollReality();
 const selectStep=tab=>{setTask('payroll');setStep(tab.key);};
 const activeTab=task==='payroll'?step:'';
 const sectab=PAY_TABS.find(t=>t.key===step)?.sectab||'detail';
 const notes=payTabNotes(reality);
 return <>
  <header className="compact-head pay-head">
   <div><p className="pay-kicker">人事与资格</p><h1>工资与提成草算</h1></div>
   <div className="compact-row pay-head-actions">
    <a className="pay-link" href="#/page/people">← 上一环节：人员任职与资格</a>
    <a className="pay-link" href="#/page/payroll-settlement">下一环节：工资发布与清偿 →</a><a className="pay-link" href="#/page/costing">纠正来源：成本核算与用途链</a><a className="pay-link" href="#/page/period-close">纠正去向：期间结账与受控更正 →</a>
   </div>
  </header>
  <div className="compact-tabs pay-step-tabs" role="tablist" aria-label="本页办理步骤">{PAY_TABS.map(tab=><button key={tab.key} type="button" role="tab" aria-selected={activeTab===tab.key} onClick={()=>selectStep(tab)}><strong>{tab.label}</strong>{notes[tab.key]&&<small>{notes[tab.key]}</small>}</button>)}</div>
  <p className="ui-hint pay-step-note">本页办理工资来源、草算、差异与工资单只读；提成来源与草算在下方切换。</p>
  <PayrollRealityReviewView state={reality}/>
  <nav className="payroll-task-switch" aria-label="工资与提成任务"><button className="button" aria-pressed={task==='payroll'} onClick={()=>setTask('payroll')}>工资来源与草算</button><button className="button" aria-pressed={task==='commission'} onClick={()=>setTask('commission')}>提成来源与草算</button></nav>
  {task==='payroll'?<PayrollCasePanel sectab={sectab} onSectabChange={next=>setStep(STEP_OF_SECTAB[next]||'source')} onScopeChange={setLegacyAllowed}/>:<CommissionCasePanel/>}
  {task==='payroll'&&step==='statement'&&<PayrollStatementReadonly reality={reality}/>}
  {task==='payroll'&&legacyAllowed&&<details className="payroll-native-legacy"><summary>早期工资与提成代表稿及未完范围</summary><p>早期版本仅作历史追溯，以当前版本与来源为准。</p><LegacyPayrollCalculationWorkspace/></details>}
 <AiPageBlock ws="payrollCalcReview" group="people" role="工资核算岗" summary="先让 AI 核工资来源与草算"/>
 </>;
}
