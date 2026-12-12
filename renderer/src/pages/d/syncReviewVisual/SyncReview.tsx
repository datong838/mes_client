// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './syncReview.css';

import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function SyncReview(){return <TodoTable title="同步记录查看 · 待办" kicker="终端协同 / 同步复核" rows={[]} doc={[['终端','WK-07'],['同步批次','（未取得）'],['记录数','4 条'],['待办','2 条']]} hint="同步记录按单号分别查看；差异未核前不改写已上传状态。"/>;}
