// @ts-nocheck — 视觉稿移植（九十节）
import React,{useState} from 'react';
import PayrollCasePanel from './PayrollCasePanel';
import CommissionCasePanel from './CommissionCasePanel';
import LegacyPayrollCalculationWorkspace from './LegacyPayrollCalculationWorkspace';
import {usePayrollSummary,describePayroll} from '../shared/useTodaySummaries';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import PayrollRealityReview from './PayrollRealityReview';
// N50 · HR-02 工资与提成草算：四节点定位条（工资来源 → 草算 → 差异 → 工资单）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const PAY_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '工资来源', hint: '本页：在册员工 4,030、日工时 95,486 行；工资批次 1 行占位', state: 'current' },
  { no: 2, label: '草算', hint: '工资行 1、工资调整 0；提成 0（尚未真实核算）', state: 'todo' },
  { no: 3, label: '差异', hint: '工资检查 0、工资偏差 0（无在册时薪/考勤台账）', state: 'todo' },
  { no: 4, label: '工资单', hint: '工资单 0 份；本页不显示任何金额', state: 'todo' },
];
export const PAY_STEPPER_GOAL = '工资来源 → 草算 → 差异 → 工资单';
export const PAY_STEPPER_HINT = '本页真口径：在册员工 4,030、日工时 95,486 行是真的；工资批次/行各 1 行 LEGACY 占位、工资单 0、工资检查 0、偏差 0，本页只做只读核对。';
function PayRealSummary(){const real=usePayrollSummary();return <section className="ui-hint" role="status"><strong>{describePayroll(real)}</strong><br/><span>工资来源、草算与提成在现有数据为 0 条，本页不展示此类条目。</span></section>;}
export default function PayrollCalculationWorkspace(){const [legacyAllowed,setLegacyAllowed]=useState(true),[task,setTask]=useState('payroll');return <><NodeStepper steps={PAY_NODE_STEPS} goal={PAY_STEPPER_GOAL} currentHint={PAY_STEPPER_HINT} /><PayrollRealityReview /><PayRealSummary/><nav className="payroll-task-switch" aria-label="工资与提成任务"><button className="button" aria-pressed={task==='payroll'} onClick={()=>setTask('payroll')}>工资来源与草算</button><button className="button" aria-pressed={task==='commission'} onClick={()=>setTask('commission')}>提成来源与草算</button></nav>{task==='payroll'?<PayrollCasePanel onScopeChange={setLegacyAllowed}/>:<CommissionCasePanel/>}{task==='payroll'&&legacyAllowed&&<details className="payroll-native-legacy"><summary>早期工资与提成代表稿及未完范围</summary><p>旧别名与净口径仅保留历史设计追溯，完整原包以当前任务原B/R及来源为准。</p><LegacyPayrollCalculationWorkspace/></details>}</>;}
