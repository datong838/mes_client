// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import './sessionExpiry.css';

import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function SessionExpiry(){return <TodoTable title="会话过期 · 待办" kicker="终端协同 / 会话与草稿" rows={[]} doc={[['终端','WK-07'],['会话','已过期'],['草稿','本机暂存'],['待办','2 条']]} hint="会话过期 ≠ 草稿作废；重新登录核对后按同一单号继续，不自动归属。"/>;}
