// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './terminalVersionDemo.css';

import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function TerminalVersionDemo(){return <TodoTable title="终端版本不一致 · 待办" kicker="终端协同 / 版本核对" rows={[
 {no:'BB-2026-007',item:'终端版本不一致 · WK-07 与现行差 1 版',state:'待对齐',tone:'danger',owner:'IT 运维 郑工',stage:'版本核对',detail:'只读状态与队列；不下发升级、不清理队列，不替代现场排查。'},
 {no:'BB-2026-008',item:'能力清单版本复核',state:'待复核',tone:'warning',owner:'设备管理员 何工',stage:'能力清单',detail:'按现行版本核对可用能力，版本不一致不改写已上传记录。'},
]} doc={[['终端','WK-07'],['现行版本','V-2026-11'],['终端版本','V-2026-10'],['待办','2 条']]} hint="版本不一致只影响可用能力核对；不改单据状态，不下发升级。"/>;}
