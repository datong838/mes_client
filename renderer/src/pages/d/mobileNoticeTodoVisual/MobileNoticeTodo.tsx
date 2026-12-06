// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './mobileNoticeTodo.css';
import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function MobileNoticeTodo({onBack}){return <TodoTable title="通知与待办 · 待办" kicker="移动作业 / 通知待办" rows={[
 {no:'TZ-2026-028',item:'通知待办 · 会话过期提醒',state:'待查看',tone:'warning',owner:'质检员 李岚',stage:'通知',detail:'通知只提示，办理仍在对应工作区。'},
 {no:'TZ-2026-029',item:'通知待办 · 差异核对提醒',state:'待办理',tone:'danger',owner:'仓管 周敏',stage:'待办',detail:'按单号进入工作区办理，不在通知页改状态。'},
]} doc={[['终端','移动作业 · 窄屏变体'],['通知数','2 条'],['关联单号','TZ-2026-028'],['待办','2 条']]} hint="通知只提示，不改单据状态；按单号进入对应工作区办理。"/>;}
