// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import './terminalCapabilityFallback.css';
import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function TerminalCapabilityFallback({onBack}){return <TodoTable title="终端能力替代 · 待办" kicker="终端协同 / 能力替代" rows={[
 {no:'NL-2026-023',item:'扫码不可用 · 改手工输入单号',state:'待办理',tone:'warning',owner:'质检员 李岚',stage:'能力替代',detail:'扫码失败可手工输入单号，不伪造已上传。'},
 {no:'NL-2026-024',item:'打印能力提示 · 转邻端输出',state:'待确认',tone:'info',owner:'仓管 周敏',stage:'替代路径',detail:'能力替代只换办理路径，不改单据状态。'},
]} doc={[['终端','WK-07 · 现场'],['替代能力','手工输入 / 邻端输出'],['关联单号','JY-2026-036'],['待办','2 条']]} hint="能力替代只换办理路径；不伪造已上传、不改单据状态。"/>;}
