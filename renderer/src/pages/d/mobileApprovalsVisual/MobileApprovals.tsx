// @ts-nocheck — 视觉稿移植（九十六节）
import React from 'react';
import '../mobileTasksVisual/mobileTasks.css';
import './mobileApprovals.css';
import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function MobileApprovals({onOpen}){return <TodoTable title="待我审阅 · 待办" kicker="移动作业 / 待我审阅" rows={[
 {no:'SP-2026-016',item:'待我审阅 · 报价单 Q-2026-018',state:'待审阅',tone:'warning',owner:'报价主管 朱琳',stage:'审阅',detail:'移动端查看，不代替审批岗位提交。'},
 {no:'SP-2026-017',item:'待我审阅 · 发货单 FH-2026-023',state:'待审阅',tone:'info',owner:'仓储主管 周敏',stage:'审阅',detail:'已读不等于办完，提交仍按岗位办理。'},
]} doc={[['终端','移动作业 · 窄屏变体'],['审阅岗位','报价主管 / 仓储主管'],['关联单号','Q-2026-018'],['待办','2 条']]} hint="已读 ≠ 办完；移动审阅不代替独立审批岗位提交。"/>;}
