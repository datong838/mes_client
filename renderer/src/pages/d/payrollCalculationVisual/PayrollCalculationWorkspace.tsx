// @ts-nocheck — 视觉稿移植（九十节）
import React,{useState} from 'react';
import PayrollCasePanel from './PayrollCasePanel';
import CommissionCasePanel from './CommissionCasePanel';
import LegacyPayrollCalculationWorkspace from './LegacyPayrollCalculationWorkspace';
import {usePayrollSummary,describePayroll} from '../shared/useTodaySummaries';
import PayrollRealityReview from './PayrollRealityReview';
// P03 · 工资与提成草算：4 段办理顺序页签（R35 甲档，方案《全站-办理顺序节点条可点化与呈现形态统一…》§3 第 40 行）。
// 形态复用全局 .compact-tabs；序号 + 名称 + 括注，任意点、不强制顺序；①②③ 切工资草算分段，④ 工资单为只读视图（双写只读）。
export const PAY_TABS = [
  { key: 'source', label: '① 工资来源', note: '在册员工 4,030、日工时 95,486 行；工资批次 1 行（历史占位）', sectab: 'detail', readonly: false },
  { key: 'calc', label: '② 草算', note: '工资行 1、工资调整 0；提成 0（尚未核算）', sectab: 'compile', readonly: false },
  { key: 'diff', label: '③ 差异', note: '工资检查 0、工资偏差 0（缺项与例外）', sectab: 'rules', readonly: false },
  { key: 'statement', label: '④ 工资单', note: '工资单 0 份（只读）；本页不生成工资单', sectab: 'statement', readonly: true },
];
/** ④ 工资单只读视图：如实说明 0 份与不进本页办理的边界，不给假办理入口。 */
export function PayrollStatementReadonly(){
  return <section className="surface pay-statement-readonly" data-testid="payroll-statement-readonly" aria-label="工资单（只读）">
    <h2>工资单（只读）</h2>
    <p>只读视图：现有工资单 0 份；工资尚未核算，本页不生成工资单，也不显示任何金额。</p>
    <p>工资单发放、支付与申诉核实到「工资发布与清偿」页办理。</p>
    <a className="button" href="#/page/payroll-settlement">去工资发布与清偿（只读跳转）</a>
  </section>;
}
function PayRealSummary(){const real=usePayrollSummary();return <section className="ui-hint" role="status"><strong>{describePayroll(real)}</strong><br/><span>工资来源、草算与提成在现有数据为 0 条，本页不展示此类条目。</span></section>;}
const STEP_OF_SECTAB={detail:'source',compile:'calc',rules:'diff'};
export default function PayrollCalculationWorkspace(){
 const [legacyAllowed,setLegacyAllowed]=useState(true),[task,setTask]=useState('payroll'),[step,setStep]=useState('source');
 const selectStep=tab=>{setTask('payroll');setStep(tab.key);};
 const activeTab=task==='payroll'?step:'';
 const sectab=PAY_TABS.find(t=>t.key===step)?.sectab||'detail';
 return <>
  <div className="compact-tabs pay-step-tabs" role="tablist" aria-label="本页办理步骤">{PAY_TABS.map(tab=><button key={tab.key} type="button" role="tab" aria-selected={activeTab===tab.key} onClick={()=>selectStep(tab)}><strong>{tab.label}</strong><small>{tab.note}</small></button>)}</div>
  <p className="ui-hint pay-step-note">本页核对工资来源、草算与差异底数；提成另见任务切换。</p>
  <PayrollRealityReview />
  <PayRealSummary />
  <nav className="payroll-task-switch" aria-label="工资与提成任务"><button className="button" aria-pressed={task==='payroll'} onClick={()=>setTask('payroll')}>工资来源与草算</button><button className="button" aria-pressed={task==='commission'} onClick={()=>setTask('commission')}>提成来源与草算</button></nav>
  {task==='payroll'?<PayrollCasePanel sectab={sectab} onSectabChange={next=>setStep(STEP_OF_SECTAB[next]||'source')} onScopeChange={setLegacyAllowed}/>:<CommissionCasePanel/>}
  {task==='payroll'&&step==='statement'&&<PayrollStatementReadonly/>}
  {task==='payroll'&&legacyAllowed&&<details className="payroll-native-legacy"><summary>早期工资与提成代表稿及未完范围</summary><p>早期版本仅作历史追溯，以当前版本与来源为准。</p><LegacyPayrollCalculationWorkspace/></details>}
 </>;
}
