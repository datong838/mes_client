// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import './sessionExpiryDemo.css';

import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function SessionExpiryDemo(){return <TodoTable title="会话过期 · 待办" kicker="终端协同 / 会话与草稿" rows={[
 {no:'HY-2026-031',item:'会话过期 · 草稿待重新登录核对',state:'已过期',tone:'danger',owner:'销售跟单 吴敏',stage:'重新登录',detail:'会话过期后草稿须重新登录核对，不自动归属下一位。'},
 {no:'HY-2026-032',item:'过期前草稿暂存回执',state:'待回执',tone:'warning',owner:'系统队列',stage:'暂存回执',detail:'暂存只保留本机，不代表已提交。'},
]} doc={[['终端','WK-07'],['会话','已过期'],['草稿','本机暂存'],['待办','2 条']]} hint="会话过期 ≠ 草稿作废；重新登录核对后按同一单号继续，不自动归属。"/>;}
