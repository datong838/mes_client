// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import '../collaborationVisual/collaboration.css';
import './deviceSync.css';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';

const receipts = [];

export default function DeviceSyncWorkspace(){
  const [phase,setPhase]=useWorkspaceState('device-sync-review-phase','offline');
  const offline=phase==='offline';
  const checked=phase==='checked';
  const summary=checked?'真库无回执记录':'真库无待上传记录';
  return <TodoTable title="设备同步 · 离线队列待办" kicker="终端协同 / 设备同步" rows={[
    {no:'（无同步单）',item:'离线队列 · '+summary,state:'待上传',tone:'warning',owner:'设备管理员',stage:offline?'等待网络恢复':'回执核对',detail:'真库 client_sync_receipt 0 行，无真实离线同步记录。'},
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
