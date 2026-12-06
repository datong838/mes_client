// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState,useEffect} from 'react';
import './orderBatchReviewDemo.css';
import {readChoice, saveChoice} from '../../../components/visualShared/reviewDecisions';
import {readLogin} from '../../../lib/loginSession';

const branchCases=[{id:'short',label:'① 首批少交',no:'XS-2026-018-B1',qty:'计划 12 吨 / 实交 9 吨',date:'2026-11-18',status:'少交 3 吨 · 待补交',actions:'确认实交 9 吨；尾批排 11 吨；按实交结算',owner:'销售跟单 → 仓储发货'},{id:'delay',label:'② 尾批延期',no:'XS-2026-018-B2',qty:'计划 8 吨 / 实交 0 吨',date:'2026-12-05（原 11-28）',status:'客户改期 · 待确认',actions:'登记改期；重排 12-05；保留原价',owner:'销售跟单 → 生产计划'},{id:'diff',label:'③ 分批差异待核',no:'XS-2026-018-B2',qty:'计划 8 吨 / 实收 7.6 吨',date:'2026-11-28',status:'短少 0.4 吨 · 待核',actions:'暂缓结算；封存磅单；发起差异核对',owner:'仓储收货 → 质量/财务'},{id:'cancel',label:'④ 客户取消剩余批',no:'XS-2026-018-B3',qty:'计划 8 吨 / 实交 0 吨',date:'—',status:'余量待关闭 · 待回执',actions:'关闭余量；转库存或转他单；出具回执',owner:'销售跟单 → 计划/仓储'}];
function ObrTable(){
  const [sel,setSel]=React.useState('short');
  const [q,setQ]=React.useState('');
  const [st,setSt]=React.useState('全部状态');
  const [receipt,setReceipt]=React.useState(false);
  const tone={short:'warning',delay:'warning',diff:'danger',cancel:'info'};
  const rows=branchCases.filter(r=>(st==='全部状态'||r.status.includes(st))&&(!q.trim()||`${r.no}${r.label}${r.owner}${r.actions}`.includes(q.trim())));
  const cur=branchCases.find(r=>r.id===sel)||branchCases[0];
  // 交接留档：按批次建键；只记「这一批交给了谁」，不替对方受理。
  const handoffKey='orderbatch:handoff:'+cur.no;
  const [handed,setHanded]=React.useState(()=>readChoice(handoffKey));
  useEffect(()=>{setHanded(readChoice(handoffKey));},[handoffKey]);
  const nextOwner=(cur.owner.split('→').pop()||cur.owner).trim();
  const stamp=()=>new Date().toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  const me=readLogin()?.person||'当前经办';
  return <main className="qj-page">
    <header className="qj-page-head">
      <div><p>销售订单 / 分批交付</p><h1>订单分批交付 · 批次明细</h1><span className="qj-badge" data-tone="warning">订单 XS-2026-018 · 4 条异常分支 · 共 20 吨</span></div>
      <a className="qj-btn" href="#order-journey">返回订单跟进</a>
    </header>
    <dl className="qj-fieldgrid qj-docmeta">
      <div><dt>订单号</dt><dd>XS-2026-018</dd></div>
      <div><dt>客户</dt><dd>华辰制造</dd></div>
      <div><dt>产品 / 总量</dt><dd>铝型材 A-01 · 20 吨</dd></div>
      <div><dt>交付进度</dt><dd>12 吨已发 / 8 吨待安排</dd></div>
    </dl>
    <div className="qj-filter">
      <label>批次号／责任岗<input value={q} onChange={e=>setQ(e.target.value)} placeholder="输入单号或岗位"/></label>
      <label>状态<select value={st} onChange={e=>setSt(e.target.value)}>{['全部状态','少交','改期','待核','待关闭'].map(s=><option key={s}>{s}</option>)}</select></label>
      <button type="button" onClick={()=>{setQ('');setSt('全部状态');}}>重置</button>
    </div>
    <div className="qj-titlebar"><h2>批次明细表</h2><span>共 {rows.length} 条 · 点选行查看办理详情</span></div>
    <div className="qj-table-wrap"><table className="qj-table">
      <thead><tr><th>批次号</th><th>计划 / 实交数量</th><th>交期</th><th>状态</th><th>允许动作</th><th>下一步责任岗</th><th>操作</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.id} data-selected={cur.id===r.id}>
        <td data-label="批次号"><strong>{r.no}</strong><small>{r.label}</small></td>
        <td data-label="计划 / 实交数量">{r.qty}</td>
        <td data-label="交期">{r.date}</td>
        <td data-label="状态"><span className="qj-badge" data-tone={tone[r.id]}>{r.status}</span></td>
        <td data-label="允许动作">{r.actions}</td>
        <td data-label="下一步责任岗">{r.owner}</td>
        <td data-label="操作"><button type="button" className="qj-link" onClick={()=>setSel(r.id)}>查看 →</button></td>
      </tr>)}</tbody>
      <tfoot><tr><td colSpan="4">合计</td><td colSpan="3">计划 20 吨（首批 12 + 尾批 8）· 首批实交 9 吨</td></tr></tfoot>
    </table></div>
    {rows.length===0&&<p className="qj-empty">当前条件下没有批次。<button type="button" onClick={()=>{setQ('');setSt('全部状态');}}>清除条件</button>后查看全部 {branchCases.length} 条。</p>}
    <p className="qj-hint">分批 ≠ 拆单（批次不改原订单数量与条款） · 已交付 ≠ 已收款（发出只确认履约，到账另核） · 改期 ≠ 改价（交期变更不动单价） · 暂收 ≠ 已入库（差异待核前不更新库存用途）</p>
    <section className="qj-panel" aria-live="polite">
      <div className="qj-detail-head"><div><span className="qj-docno">{cur.no}</span><h2>{cur.label}</h2></div><span className="qj-badge" data-tone={tone[cur.id]}>{cur.status}</span></div>
      <dl className="qj-fieldgrid">
        <div><dt>计划 / 实交数量</dt><dd>{cur.qty}</dd></div>
        <div><dt>交期</dt><dd>{cur.date}</dd></div>
        <div><dt>允许动作</dt><dd>{cur.actions}</dd></div>
        <div><dt>下一步责任岗</dt><dd>{cur.owner}</dd></div>
        <div><dt>关联订单</dt><dd>XS-2026-018</dd></div>
        <div><dt>单据状态</dt><dd>待责任岗办理</dd></div>
      </dl>
      {receipt&&<div className="qj-receipt"><strong>回执预览 · {cur.no}</strong><dl className="qj-fieldgrid"><div><dt>计划 / 实交</dt><dd>{cur.qty}</dd></div><div><dt>交期</dt><dd>{cur.date}</dd></div><div><dt>状态</dt><dd>{cur.status}</dd></div><div><dt>接手</dt><dd>{cur.owner}</dd></div></dl><small>这是页面预览，不等于客户或仓储已经签收；实际回执以对方确认为准。</small></div>}
      <footer className="qj-actions">
        <button type="button" onClick={()=>setReceipt(v=>!v)}>{receipt?'收起回执预览':'预览回执'}</button>
        {handed?<span className="qj-handed" role="status">已交接 · {handed.by} · {handed.at} → {handed.to}</span>:<button type="button" onClick={()=>{const record={by:me,at:stamp(),to:nextOwner,batch:cur.no};saveChoice(handoffKey,record);setHanded(record);}}>记下已交接给{nextOwner}</button>}
        <a className="qj-primary" href="#shipping">进入发货工作区 →</a>
      </footer>
    </section>
  </main>;
}
export default function OrderBatchReviewDemo(){return <ObrTable/>;}
