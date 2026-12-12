// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './mobileNoticeTodo.css';
import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function MobileNoticeTodo({onBack}){return <TodoTable title="通知与待办 · 待办" kicker="移动作业 / 通知待办" rows={[]} doc={[['终端','移动作业 · 窄屏变体'],['通知数','2 条'],['关联单号','（未取得）'],['待办','2 条']]} hint="通知只提示，不改单据状态；按单号进入对应工作区办理。"/>;}
