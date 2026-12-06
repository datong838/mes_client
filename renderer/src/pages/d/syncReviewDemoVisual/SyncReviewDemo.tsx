// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './syncReviewDemo.css';

import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function SyncReviewDemo(){return <TodoTable title="同步记录查看 · 待办" kicker="终端协同 / 同步复核" rows={[
 {no:'TB-2026-021',item:'同步记录查看 · 4 条待复核',state:'待复核',tone:'warning',owner:'设备管理员 何工',stage:'记录复核',detail:'按单号分别打开同步记录，不清理队列。'},
 {no:'TB-2026-022',item:'同步差异待核',state:'待核',tone:'danger',owner:'IT 运维 郑工',stage:'差异核对',detail:'差异未核前不改写已上传状态。'},
]} doc={[['终端','WK-07'],['同步批次','TB-2026-021'],['记录数','4 条'],['待办','2 条']]} hint="同步记录按单号分别查看；差异未核前不改写已上传状态。"/>;}
