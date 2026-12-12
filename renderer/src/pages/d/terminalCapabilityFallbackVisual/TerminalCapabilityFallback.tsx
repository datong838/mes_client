// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import './terminalCapabilityFallback.css';
import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function TerminalCapabilityFallback({onBack}){return <TodoTable title="终端能力替代 · 待办" kicker="终端协同 / 能力替代" rows={[
 {no:'能力替代（未编号）',item:'扫码不可用 · 改手工输入单号',state:'待办理',tone:'warning',owner:'质检岗（未分配）',stage:'能力替代',detail:'扫码失败可手工输入单号，不伪造已上传。'},
 {no:'替代路径（未编号）',item:'打印能力提示 · 转邻端输出',state:'待确认',tone:'info',owner:'仓储岗（未分配）',stage:'替代路径',detail:'能力替代只换办理路径，不改单据状态。'},
]} doc={[['终端','当前登录终端'],['替代能力','手工输入 / 邻端输出'],['关联单号','按实际单据（本页无具体单号）'],['待办','2 条']]} hint="能力替代只换办理路径；不伪造已上传、不改单据状态。"/>;}
