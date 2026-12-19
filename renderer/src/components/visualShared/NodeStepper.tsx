import React from 'react';
import { useNodeStepperFrame } from './useNodeStepperFrame';
import './compact.css';
import './nodeStepper.css';

// B08 · 顶部节点条（全站共享件）
// 作用：常驻显示「当前在完整业务链路的哪个节点」——上一节点 → 本节点（高亮）→ 下一节点。
// 纪律：只做定位与只读跳转，不办理、不写任何业务状态；无域内步骤如实显示跨域入口空态。

export type NodeStepperState = 'done' | 'current' | 'todo';

export interface NodeStepperStep {
  no: number | string;
  label: string;
  hint?: string;
  state: NodeStepperState;
  route?: string;
}

export interface NodeStepperProps {
  steps?: NodeStepperStep[];
  goal?: string;
  currentHint?: string;
  title?: string;
  emptyText?: string;
  /**
   * S02 方案 §6.1-5：整条无 route 时不渲染节点条（丙档降级的替代——删 JSX 改传 prop，
   * 降级与恢复都是 prop 一改）。只对无 route 的页用；部分可点页不传，避免误隐藏。
   */
  hideWhenNoRoute?: boolean;
}

// S02 方案 §6.1-1：共享层回滚开关（60 文件共用一处，全站一键开关；关闭=回落现状渲染，
// 不需要 git revert）。默认开启（null=未设置，按现状渲染）。模块级常量实现，组件保持无状态。
let stepperEnabled: boolean | null = null;

/** 设置节点条共享层开关；返回上一状态便于恢复（测试/灰度批次用）。 */
export function setNodeStepperEnabled(next: boolean): boolean | null {
  const prev = stepperEnabled;
  stepperEnabled = next;
  return prev;
}

export function isNodeStepperEnabled(): boolean {
  return stepperEnabled !== false;
}

const STATE_TEXT: Record<NodeStepperState, string> = {
  done: '已完成',
  current: '当前节点',
  todo: '未开始',
};

const DEFAULT_EMPTY_TEXT = '本页无域内步骤（跨域入口页）';

function routeHref(route: string): string {
  const value = String(route).trim();
  return value.startsWith('#') ? value : `#${value}`;
}

function roleOf(index: number, currentIndex: number): 'prev' | 'current' | 'next' | 'other' {
  if (currentIndex < 0) return 'other';
  if (index === currentIndex) return 'current';
  if (index === currentIndex - 1) return 'prev';
  if (index === currentIndex + 1) return 'next';
  return 'other';
}

function StepInner({ step }: { step: NodeStepperStep }) {
  const stateText = STATE_TEXT[step.state] ?? STATE_TEXT.todo;
  return (
    <>
      <span className="node-step-no" aria-hidden="true">
        {step.state === 'done' ? '✓' : step.no}
      </span>
      <span className="node-step-body">
        <strong>{step.label}</strong>
        {step.hint ? <small>{step.hint}</small> : null}
      </span>
      <span className="node-step-state">{stateText}</span>
    </>
  );
}

// 子链路（本页办理动作）：与上方「主链路 · 业务链定位」区分开——
// 标题为「本页办理动作」，并标出隶属主干第几段；外框左右与主链路卡片对齐（见 useNodeStepperFrame）。
export default function NodeStepper({
  steps,
  goal,
  currentHint,
  title = '本页办理动作',
  emptyText = DEFAULT_EMPTY_TEXT,
  hideWhenNoRoute = false,
}: NodeStepperProps) {
  const list = Array.isArray(steps) ? steps : [];
  const { frameRef: navRef, segmentText } = useNodeStepperFrame(steps);

  // S02 §6.1-1：共享层开关关闭 → 整条不渲染（回滚路径：关开关即恢复现状前形态，零残留）
  if (!isNodeStepperEnabled()) return null;
  // S02 §6.1-5：丙档降级——整条无 route 且显式要求隐藏时不渲染（不删页面 JSX，prop 可逆）
  if (hideWhenNoRoute && list.length > 0 && list.every((step) => !step.route)) return null;

  if (list.length === 0) {
    return (
      <nav
        ref={navRef}
        className="node-stepper is-empty"
        data-node-stepper
        data-readonly="true"
        data-empty="true"
        aria-label="本页子链路 · 办理动作"
      >
        <div className="node-stepper-head">
          <div className="node-stepper-headtext">
            <strong className="node-stepper-title">{title}</strong>
            {segmentText ? <span className="node-stepper-parent">隶属主干 {segmentText}</span> : null}
            {goal ? <span className="node-stepper-goal">{goal}</span> : null}
          </div>
          <span className="node-stepper-count">无域内步骤</span>
        </div>
        <p className="node-stepper-empty">{emptyText}</p>
      </nav>
    );
  }

  const currentIndex = list.findIndex((step) => step.state === 'current');
  const current = currentIndex >= 0 ? list[currentIndex] : null;
  const hasLinked = list.some((step, index) => index !== currentIndex && Boolean(step.route));

  return (
    <nav
      ref={navRef}
      className="node-stepper"
      data-node-stepper
      data-readonly="true"
      aria-label="本页子链路 · 办理动作"
    >
      <div className="node-stepper-head">
        <div className="node-stepper-headtext">
          <span className="node-stepper-branch" aria-hidden="true">↳</span>
          <span className="node-stepper-kind">子链路</span>
          <strong className="node-stepper-title">{title}</strong>
          {segmentText ? <span className="node-stepper-parent">隶属主干 {segmentText}</span> : null}
          {goal ? <span className="node-stepper-goal">{goal}</span> : null}
        </div>
        <span className="node-stepper-count">
          {current ? `当前节点 ${current.no}/${list.length}` : `共 ${list.length} 个节点`}
        </span>
      </div>

      <ol>
        {list.map((step, index) => {
          const role = roleOf(index, currentIndex);
          // 规则（2026-12-18）：当前节点是静态高亮；其余节点只要有真实去向页面，
          // 都可只读跳转（不再只限相邻前后节点）；没有去向的保持静态文本，不造死链。
          const isLinked = role !== 'current' && Boolean(step.route);
          const label = step.state === 'done' ? `已完成：${step.label}` : step.label;
          const aria =
            role === 'current'
              ? `当前节点：${step.label}`
              : role === 'prev'
                ? `上一节点（只读跳转）：${step.label}`
                : role === 'next'
                  ? `下一节点（只读跳转）：${step.label}`
                  : isLinked
                    ? `节点（只读跳转）：${step.label}`
                    : label;

          return (
            <li key={`${step.no}-${index}`} className={`is-${step.state}`} data-node-step={String(step.no)}>
              {role === 'current' ? (
                <span
                  className="node-step is-current"
                  aria-current="step"
                  data-role="current"
                  data-readonly="true"
                >
                  <StepInner step={step} />
                </span>
              ) : isLinked ? (
                <a
                  className={`node-step is-${step.state}`}
                  href={routeHref(step.route as string)}
                  title="只读跳转，不可办理，不改本节点状态"
                  aria-label={aria}
                  data-role={role}
                  data-readonly="true"
                >
                  <StepInner step={step} />
                </a>
              ) : (
                <span
                  className={`node-step is-${step.state}`}
                  aria-label={aria}
                  data-role={role}
                  data-readonly="true"
                >
                  <StepInner step={step} />
                </span>
              )}
            </li>
          );
        })}
      </ol>

      {currentHint || hasLinked ? (
        <p className="node-stepper-note">
          {currentHint ? <span className="node-stepper-hint">{currentHint}</span> : null}
          {hasLinked ? (
            <span className="node-stepper-readonly-note">
              其余节点为只读跳转，不办理、不改变本节点状态
            </span>
          ) : null}
        </p>
      ) : null}
    </nav>
  );
}
