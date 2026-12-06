// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './sharedTerminalDemo.css';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';

const crews = ['甲班 张师傅', '乙班 李师傅'];

const tasks = [
  [{no:'HR-2026-014',item:'甲班交班草稿',state:'待交接',tone:'warning',owner:crews[0],stage:'交班准备',detail:'核对本班末件测量与工位清点记录。'}],
  [{no:'HR-2026-015',item:'乙班接班核对',state:'待核对',tone:'info',owner:crews[1],stage:'接班准备',detail:'接班后核对工位设备与本班排产。'}],
];

export default function SharedTerminalDemo() {
  const [crew,setCrew]=useWorkspaceState('shared-terminal-review-crew',0);
  const [drafts,setDrafts]=useWorkspaceState('shared-terminal-review-drafts',[
    '末件测量待复核，工位已清点。',
    '',
  ]);
  const [switching,setSwitching]=useState(false);
  const next=1-crew;

  return <TodoTable key={crew} title="共享终端换人 · 待办" kicker="终端协同 / 共享终端"
    rows={tasks[crew]} doc={ [['终端','WK-07 · 共享工位'],['当前班组',crews[crew]]] }>
    <section className="st-panel st-review-switch" aria-label="共享工位换人">
      <h2>当前操作人 · {crews[crew]}</h2>
      <p>交接情形。交班备注随原班组保留。</p>
      <label>本班交接备注<textarea rows="2" value={drafts[crew]} onChange={event=>{
        const value=event.target.value;
        setDrafts(previous=>previous.map((draft,index)=>index===crew?value:draft));
      }}/></label>
      {switching?<div className="st-actions">
        <p role="status">切换到 {crews[next]}？换人后显示接班人的待办。</p>
        <button type="button" onClick={()=>{setCrew(next);setSwitching(false);}}>确认换人</button>
        <button type="button" onClick={()=>setSwitching(false)}>取消</button>
      </div>:<div className="st-actions"><button type="button" onClick={()=>setSwitching(true)}>换到{crews[next]}</button></div>}
    </section>
  </TodoTable>;
}
