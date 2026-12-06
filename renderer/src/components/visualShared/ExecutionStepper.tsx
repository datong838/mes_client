// @ts-nocheck — 视觉稿通用件移植（八十五节）
import React from 'react';
import './executionStepper.css';

// 本单现场执行的步骤骨架：让人一眼看到总目标、当前第几步、下一步是什么。
// 只做导航与状态呈现，不触发任何业务登记。
const STATE_TEXT = {done: '已完成', current: '当前步骤', todo: '未开始'};

export default function ExecutionStepper({steps, note, title = '本单现场执行', goal = '把这个班次的真实现场登记完整，再交给报工', onStepClick}) {
  if (!steps?.length) return null;
  const current = steps.find(s => s.state === 'current');
  const doneCount = steps.filter(s => s.state === 'done').length;
  return <nav className="exec-stepper" aria-label="本单现场执行步骤">
    <div className="exec-stepper-head">
      <div><strong>{title} · {steps.length} 步</strong><small>{goal}</small></div>
      <span className="exec-stepper-count">{current ? `当前第 ${current.no} 步` : doneCount === steps.length ? '本页步骤已办完' : `已完成 ${doneCount}/${steps.length}`}</span>
    </div>
    <ol style={{'--step-count': steps.length}}>
      {steps.map(step => <li key={step.no} className={`is-${step.state}`}>
        <button type="button" title={`跳到第 ${step.no} 步`} onClick={() => {
          // 步骤要落在哪一块由调用方决定：跨页签的步骤必须先切页签，再滚到锚点。
          if (onStepClick) { onStepClick(step); return; }
          if (step.anchor) document.getElementById(step.anchor)?.scrollIntoView({behavior: 'smooth', block: 'start'});
        }} aria-current={step.state === 'current' ? 'step' : undefined}>
          <span className="exec-step-no" aria-hidden="true">{step.state === 'done' ? '✓' : step.no}</span>
          <span className="exec-step-body"><strong>{step.label}</strong><small>{step.hint || STATE_TEXT[step.state]}</small></span>
          {step.state!=='done'&&<span className="exec-step-state">{STATE_TEXT[step.state]}</span>}
        </button>
      </li>)}
    </ol>
    {note && <p className="exec-stepper-note">{note}</p>}
  </nav>;
}
