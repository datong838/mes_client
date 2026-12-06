// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import '../collaborationVisual/collaboration.css';
import './deviceSync.css';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';

const receipts = [
  ['BG-2026-041','甲班工序报工','已收到回执'],
  ['JY-2026-036','来料测量记录','已收到回执'],
  ['SH-2026-026','到货数量核对','数量有差异，待仓管核对'],
];

export default function DeviceSyncWorkspace(){
  const [phase,setPhase]=useWorkspaceState('device-sync-review-phase','offline');
  const offline=phase==='offline';
  const checked=phase==='checked';
  const summary=checked?'2 条有回执 · 1 条待核对':'3 条待上传';
  return <TodoTable title="设备同步 · 离线队列待办" kicker="终端协同 / 设备同步" rows={[
    {no:'TB-2026-019',item:'离线队列 · '+summary,state:checked?'有差异':'待上传',tone:'warning',owner:'设备管理员 何工',stage:offline?'等待网络恢复':'回执核对',detail:checked?'由仓管核对到货数量差异，保留原记录。':'待取得回执后再确认各条记录的状态。'},
    {no:'TB-2026-020',item:'终端在线状态复核',state:'待复核',tone:'info',owner:'IT 运维 郑工',stage:'在线状态',detail:'核对工位终端连接和同步队列。'},
  ]} doc={ [['终端','WK-07'],['队列',summary]] }>
    <section className="surface ds-review-queue" aria-label="终端同步回执">
      <h2>同步队列与回执</h2>
      <p role="status">{offline?'网络离线 · 3 条记录暂存本机':checked?'网络在线 · 已核对 3 条回执': '网络已恢复 · 等待核对回执'}</p>
      <ul>{receipts.map(([id,label,status])=><li key={id}><div><strong>{label}</strong><small>{id}</small></div><span>{checked?status:'本机暂存 · 待回执'}</span></li>)}</ul>
      <div className="qj-actions">
        {offline&&<button type="button" onClick={()=>setPhase('online')}>网络恢复情形</button>}
        {!offline&&!checked&&<button type="button" onClick={()=>setPhase('checked')}>核对案例回执</button>}
        {!offline&&<button type="button" onClick={()=>setPhase('offline')}>重新查看</button>}
      </div>
    </section>
  </TodoTable>;
}
