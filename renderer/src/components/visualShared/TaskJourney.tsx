// @ts-nocheck — 视觉稿通用件移植（八十五节）
import React, { createContext, useContext, useState } from 'react';
import { recoverySteps, taskHref, recoveryTaskKey } from './taskRoute';
import Hint from './ContextHint';
import './taskJourney.css';

const TaskJourney = createContext(null);
export function TaskJourneyProvider({ children }) {
  const [handoff, setHandoff] = useState(null);
  const [error, setError] = useState('');
  const [planning, setPlanning] = useState(null);
  async function receiveRecovery(c) {
    let read;
    try {
      const { readRecoveryHandoff } = await import('./recoveryTaskRead.js');
      read = readRecoveryHandoff(c);
    } catch {
      setError('本地读取尚未完成，请保留原提交并返回核对；没有生成后继事实。'); return false;
    }
    if (!read.ok) { setError(read.message); return false; }
    // A repeated handoff reads the same producer result; never resets downstream facts.
    if (handoff && (handoff.origin.idempotencyKey !== read.value.origin.idempotencyKey ||
      handoff.line.id !== read.value.line.id)) {
      setError('当前路线已绑定另一原提交，请保留原事实并返回原任务核查。'); return false;
    }
    setHandoff(old => old || read.value); setError(''); return true;
  }
  return <TaskJourney.Provider value={{ handoff, receiveRecovery, error, planning, setPlanning }}>{children}</TaskJourney.Provider>;
}
export const useTaskJourney = () => useContext(TaskJourney);
export function TaskContextBar({ location }) {
  if (!location.taskKey || location.taskUnavailable) return null;
  return <aside className="task-context" aria-label="当前整件事">
    <div><small>当前整件事 · 同对象本地连续案例</small><strong>恢复5支，形成新安排并交现场</strong>
      <span>原关闭与旧作业保真 · 本次终点为首项开始，另2支保持独立状态</span></div>
    <Hint text="返回同一任务路线，保留原提交、原结果及本页输入；返回不提交任何业务。"><a className="button secondary" href={taskHref()}>回到本任务全程</a></Hint>
  </aside>;
}
export function TaskUnavailable() {
  return <section className="surface task-journey"><h1>当前任务暂不可进入</h1><p>任务引用不存在、当前不可读取或此入口不适用于该任务。请返回任务列表重新选择。</p><a className="button" href="#workbench">返回我的工作</a></section>;
}
export function TaskEntryCard() {
  return <section className="surface task-entry"><div><small>继续一整件事</small><h2>从原关闭恢复5支，交给新排程与现场</h2><p>保留原对象、实际结果与后继责任，随时返回本任务路线。</p></div><Hint text="先看完整路线与职责，再回同一原关闭办理；导航不产生批准或完成事实。"><a className="button" href={taskHref()}>查看办理全程</a></Hint></section>;
}
export default function TaskJourneyWorkspace() {
  const { handoff, error, planning } = useTaskJourney();
  if(planning?.current.access===false)return <TaskUnavailable/>;
  return <section className="task-journey"><header><small>生产计划 / 整件事路线</small><h1>把恢复的5支交给新排程与现场</h1></header><p className="ui-hint">本次从原关闭形成新意图，经新冻结、仿真和独立审核，产生3支与2支两项新安排。现场逐项核当前条件后开始，保留其它未完责任。</p>
    <div className="task-boundary"><strong>开始前明确范围</strong><p>原作业计划100、完成40、关闭20、移出10，旧余量30；此前恢复意图5支已用3支另列。本次恢复5支不会加回旧余量，也不会复活旧预约。日常路线与界面岗位选择不产生业务许可。</p></div>
    <ol className="task-steps">{recoverySteps.map((step, i) => <li key={step.id}>
      <span className="task-step-number">{i + 1}</span><div><small>{step.owner}</small><h2>{step.title}</h2><p>{step.note}</p>
      <strong className="task-step-state">{i===0?(handoff?'已读取同一恢复结果':'待办理原恢复'):i===1?(planning?.simulation?'本次仿真已记录':planning?.freeze?'已冻结，待仿真':'尚未产生本步结果'):i===2?(planning?.unknown?'原采纳结果待核':planning?.release?'本次3＋2已正式采纳':'尚未产生本步结果'):i===3?(planning?.assignmentsRead?'已读取两项实际新安排':'尚未读取本次新安排'):planning?.onsite?.unknown?'原开始结果待核':Object.keys(planning?.onsite?.executions||{}).length?'首3支准备已开始，另2支未开始':'尚未实际开始'}</strong>
      {i === 0 ? <a className="button secondary" href={taskHref(step.route)}>{handoff ? '回原恢复任务及原结果' : '进入原关闭恢复任务'}</a> : i<4&&handoff?<a className="button secondary" href={taskHref('recovery-scheduling')}>进入本次排程与实际新安排</a>:i===4&&planning?.assignmentsRead?<a className="button secondary" href={taskHref('recovery-execution')}>进入本案现场接收与实际开始</a>:<p className="task-pending">先完成前岗实际新安排读取，再接现场。</p>}
      </div></li>)}</ol>
    {error && <p role="alert">{error}</p>}
    {handoff && <section className="surface task-source"><h2>上一岗交来的实际新意图</h2><dl><dt>本次新意图量</dt><dd>{handoff.line.quantity}支</dd><dt>本意图已采纳</dt><dd>{planning?.unknown?'原采纳结果待核':(planning?.current.capacity.used??handoff.capacity.used)+'支'} · 额度第{planning?.unknown?'待核':planning?.current.capacity.expectedVersion??handoff.capacity.expectedVersion}版</dd><dt>旧作业原余量</dt><dd>{handoff.oldBalance.remaining_qty}支 · 累计关闭{handoff.oldBalance.closed_qty}支</dd><dt>此前历史意图</dt><dd>{handoff.priorIntent.quantity}支／已用{handoff.priorIntent.used}支，单独保留</dd></dl><details><summary>核对实际原结果与内部读取来源</summary><p>当前511读取缺少line/额度版本、候选及新安排发现，差异待补；这里仅是本地writer事实的内部读取，不是新增正式MES API。</p><pre>{JSON.stringify(handoff, null, 2)}</pre></details></section>}
  </section>;
}
