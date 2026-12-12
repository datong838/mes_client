// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './terminalVersion.css';

import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';
export default function TerminalVersion(){return <TodoTable title="终端版本不一致 · 待办" kicker="终端协同 / 版本核对" rows={[]} doc={[['终端','WK-07'],['现行版本','V-2026-11'],['终端版本','V-2026-10'],['待办','2 条']]} hint="版本不一致只影响可用能力核对；不改单据状态，不下发升级。"/>;}
