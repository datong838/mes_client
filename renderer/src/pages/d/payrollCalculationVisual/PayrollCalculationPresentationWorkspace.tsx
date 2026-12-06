// @ts-nocheck — 视觉稿移植（九十节）
import React,{useState} from 'react';
import PayrollCasePanel from './PayrollPresentationPanel';
import CommissionCasePanel from './CommissionPresentationPanel';
import LegacyPayrollCalculationWorkspace from './LegacyPayrollCalculationWorkspace';
export default function PayrollCalculationPresentationWorkspace({getWage,getCommission}){const [legacyAllowed,setLegacyAllowed]=useState(true),[task,setTask]=useState('payroll');return <><nav className="payroll-task-switch" aria-label="工资与提成任务"><button className="button" aria-pressed={task==='payroll'} onClick={()=>setTask('payroll')}>工资来源与草算</button><button className="button" aria-pressed={task==='commission'} onClick={()=>setTask('commission')}>提成来源与草算</button></nav>{task==='payroll'?<PayrollCasePanel getCurrent={getWage} onScopeChange={setLegacyAllowed}/>:<CommissionCasePanel getCurrent={getCommission}/>}{task==='payroll'&&legacyAllowed&&<details className="payroll-native-legacy"><summary>早期工资与提成代表稿及未完范围</summary><p>旧别名与净口径仅保留历史设计追溯，完整原包以当前任务原B/R及来源为准。</p><LegacyPayrollCalculationWorkspace/></details>}</>;}
