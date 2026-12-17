// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState, useEffect } from 'react';
import './orderBatchBranch.css';
import {readChoice, saveChoice} from '../../../components/visualShared/reviewDecisions';
import {readLogin} from '../../../lib/loginSession';

// 静态示例批次（少交 / 延期 / 差异 / 取消四条 + 单价 29,500 CNY/吨）已按用户要求删除：
// 真库没有分批交付异常登记，老库发货侧也没有按批次记录异常，页面一律走空态。
export const batchBranches = [];

const boundaries = [
 {key:'分批 ≠ 拆单',text:'同一张销售订单只按交付批次拆分，不拆成两张订单、不重新计价。'},
 {key:'已交付 ≠ 已收款',text:'批次发出即进入交付跟踪，财务按实收吨数确认收入；未交付的批次不产生应收。'},
 {key:'改期 ≠ 改价',text:'延期只改交期与数量排产，单价与税率保持原订单不变。'},
];

export default function BatchBranchBlock({title='分批交付异常分支',focus}) {
  const [active,setActive]=useState(focus||'');
  const [q,setQ]=useState('');
  const [receipt,setReceipt]=useState(false);
  const tone={short:'warning',delay:'warning',diff:'danger',cancel:'info'};
  const rows=batchBranches.filter(r=>!q.trim()||`${r.batch}${r.label}${r.owner}${r.status}`.includes(q.trim()));
  const cur=batchBranches.find(item=>item.id===active)||null;
  // 交接留档：按批次建键，换批次各自独立、刷新后仍在；只记「这一批交给了谁」，不替对方受理。
  const handoffKey='orderbatch:handoff:'+(cur?cur.batch:'');
  const [handed,setHanded]=useState(()=>readChoice(handoffKey));
  useEffect(()=>{setHanded(readChoice(handoffKey));},[handoffKey]);
  const nextOwner=cur?(cur.owner.split('→').pop()||cur.owner).trim():'';
  const stamp=()=>new Date().toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  const me=readLogin()?.person||'当前经办';
  if(!batchBranches.length){
    return <section className="qj-page" aria-label="分批交付异常分支">
      <div className="qj-titlebar"><h2>{title}</h2><span>共 0 条</span></div>
      <p className="qj-empty" role="status">当前没有分批交付异常记录：新库没有分批交付与异常登记表，现有数据发货侧只登记了通知、实发与发货单，没有按批次记少交 / 延期 / 差异 / 取消。</p>
      <p className="qj-hint">{boundaries.map(b=>`${b.key}：${b.text}`).join(' · ')}</p>
    </section>;
  }
  return <section className="qj-page" aria-label="分批交付异常分支">
    <div className="qj-titlebar"><h2>{title}</h2><span>共 {rows.length} 条</span></div>
    <div className="qj-filter">
      <label>批次号／责任岗<input value={q} onChange={e=>setQ(e.target.value)} placeholder="输入批次号或岗位"/></label>
      <button type="button" onClick={()=>setQ('')}>重置</button>
    </div>
    <div className="qj-table-wrap"><table className="qj-table">
      <thead><tr><th>批次号</th><th>计划 / 实交数量</th><th>交期</th><th>状态</th><th>允许动作</th><th>下一步责任岗</th><th>操作</th></tr></thead>
      <tbody>{rows.length?rows.map(r=><tr key={r.id} data-selected={cur?.id===r.id}>
        <td data-label="批次号"><strong>{r.batch}</strong><small>{r.label}</small></td>
        <td data-label="计划 / 实交数量">计划 {r.plan} · 实交 {r.actual}</td>
        <td data-label="交期">{r.due}</td>
        <td data-label="状态"><span className="qj-badge" data-tone={tone[r.id]}>{r.status}</span></td>
        <td data-label="允许动作">{r.actions}</td>
        <td data-label="下一步责任岗">{r.owner}</td>
        <td data-label="操作"><button type="button" className="qj-link" onClick={()=>setActive(r.id)}>查看 →</button></td>
      </tr>):<tr><td colSpan={7}>当前没有分批交付异常记录</td></tr>}</tbody>
    </table></div>
    {rows.length===0&&<p className="qj-empty">当前条件下没有批次。<button type="button" onClick={()=>setQ('')}>清除条件</button>后重新查询。</p>}
    <p className="qj-hint">分批 ≠ 拆单 · 已交付 ≠ 已收款 · 改期 ≠ 改价 · 暂收 ≠ 已入库（差异待核前不更新库存用途）</p>
    <button className="ui-assist-hint" type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:{theme:'batch-not-split'}}));}}>？助手提示</button>
    <button className="ui-assist-hint" type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:{theme:'delivered-not-paid'}}));}}>？助手提示</button>
    {cur&&<div className="qj-panel" aria-live="polite">
      <div className="qj-detail-head"><div><span className="qj-docno">{cur.batch}</span><h2>{cur.label}</h2></div><span className="qj-badge" data-tone={tone[cur.id]}>{cur.status}</span></div>
      <dl className="qj-fieldgrid">
        <div><dt>计划数量</dt><dd>{cur.plan}</dd></div>
        <div><dt>实交数量</dt><dd>{cur.actual}</dd></div>
        <div><dt>交期</dt><dd>{cur.due}</dd></div>
        <div><dt>允许动作</dt><dd>{cur.actions}</dd></div>
        <div><dt>下一步责任岗</dt><dd>{cur.owner}</dd></div>
        <div><dt>下一步</dt><dd>{cur.next}</dd></div>
      </dl>
      {receipt&&<div className="qj-receipt"><strong>回执预览 · {cur.batch}</strong><dl className="qj-fieldgrid"><div><dt>计划 / 实交</dt><dd>{cur.plan} / {cur.actual}</dd></div><div><dt>交期</dt><dd>{cur.due}</dd></div><div><dt>状态</dt><dd>{cur.status}</dd></div><div><dt>接手</dt><dd>{cur.owner}</dd></div></dl><p>{cur.next}</p><small>这是页面预览，不等于客户或仓储已经签收；实际回执以对方确认为准。</small></div>}
      <footer className="qj-actions">
        <button type="button" onClick={()=>setReceipt(v=>!v)}>{receipt?'收起回执预览':'预览回执'}</button>
        {handed?<span className="qj-handed" role="status">已交接 · {handed.by} · {handed.at} → {handed.to}</span>:<button type="button" onClick={()=>{const record={by:me,at:stamp(),to:nextOwner,batch:cur.batch};saveChoice(handoffKey,record);setHanded(record);}}>记下已交接给{nextOwner}</button>}
        <a className="qj-primary" href="#shipping">进入发货工作区 →</a>
      </footer>
    </div>}
  </section>;
}
