// @ts-nocheck — 视觉稿移植（九十六节）
import React from 'react';
import '../mobileTasksVisual/mobileTasks.css';
import './mobileApprovals.css';
import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function MobileApprovals({onOpen}){return <TodoTable title="待我审阅 · 待办" kicker="移动作业 / 待我审阅" rows={[]} doc={[['终端','移动作业 · 窄屏变体'],['审阅岗位','报价主管 / 仓储主管'],['关联单号','—'],['待办','—']]} hint="已读 ≠ 办完；本页审阅意见与正式审批分别办理，正式审批在对应工作区完成。"/>;}
