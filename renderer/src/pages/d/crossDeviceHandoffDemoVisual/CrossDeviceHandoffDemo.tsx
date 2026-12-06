// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './crossDeviceHandoffDemo.css';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {terminalHandoffSample as sample} from '../../../components/visualShared/terminalHandoffSample';
import {TodoTable} from '../endpointOverviewVisual/EndpointOverview';

export default function CrossDeviceHandoffDemo(){
  const [handoff,setHandoff]=useWorkspaceState(sample.stateKey,null);
  const [note,setNote]=useState(handoff?.note??'请核对 YP-03 样品的缺测项。');
  const state=handoff?.reply?'已收到移动核对':handoff?'待移动端接着办':'待发起';
  return <TodoTable title="跨端接力 · 来料核对" kicker="终端协同 / 跨端接力"
    rows={[{no:sample.number,item:'来料检验后续',state,tone:'info',owner:sample.owner,stage:'桌面交给移动岗位',detail:handoff?.note||'填写本次交接内容。'}]}
    doc={ [['关联检验单',sample.inspection],['接手岗位',sample.owner]] }>
    <section className="surface handoff-review-card" aria-label="桌面发起交接">
      <h2>{sample.number} · {state}</h2>
      {!handoff&&<label>交接说明<textarea value={note} onChange={e=>setNote(e.target.value)} rows="2"/></label>}
      {handoff&&<p>发起说明：{handoff.note}</p>}
      {handoff?.reply&&<p role="status">移动核对：{handoff.reply}</p>}
      <div className="qj-actions">
        {!handoff&&<button type="button" disabled={!note.trim()} onClick={()=>setHandoff({note:note.trim()})}>发起交接</button>}
        {handoff&&!handoff.reply&&<a className="qj-btn" href="#mobile-tasks">到移动端待办里接着办</a>}
      </div>
    </section>
  </TodoTable>;
}
