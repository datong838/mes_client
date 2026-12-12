// @ts-nocheck — 视觉稿移植（九十节）
import React,{useState} from 'react';
import PayrollCasePanel from './PayrollCasePanel';
import CommissionCasePanel from './CommissionCasePanel';
import LegacyPayrollCalculationWorkspace from './LegacyPayrollCalculationWorkspace';
import {usePayrollSummary,describePayroll} from '../shared/useTodaySummaries';
function PayRealSummary(){const real=usePayrollSummary();return <section className="ui-hint" role="status"><strong>{describePayroll(real)}</strong><br/><span>工资来源、草算与提成在真库为 0 条，本页不展示此类条目。</span></section>;}
export default function PayrollCalculationWorkspace(){const [legacyAllowed,setLegacyAllowed]=useState(true),[task,setTask]=useState('payroll');return <><PayRealSummary/><nav className="payroll-task-switch" aria-label="工资与提成任务"><button className="button" aria-pressed={task==='payroll'} onClick={()=>setTask('payroll')}>工资来源与草算</button><button className="button" aria-pressed={task==='commission'} onClick={()=>setTask('commission')}>提成来源与草算</button></nav>{task==='payroll'?<PayrollCasePanel onScopeChange={setLegacyAllowed}/>:<CommissionCasePanel/>}{task==='payroll'&&legacyAllowed&&<details className="payroll-native-legacy"><summary>早期工资与提成代表稿及未完范围</summary><p>旧别名与净口径仅保留历史设计追溯，完整原包以当前任务原B/R及来源为准。</p><LegacyPayrollCalculationWorkspace/></details>}</>;}
