// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import './orderJourney.css';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
function OjTable({onOpen}){
  const [sel,setSel]=useWorkspaceState('order-journey-batch','short');
  const [previews,setPreviews]=useWorkspaceState('order-journey-previews',{});
  const [q,setQ]=React.useState('');
  const [st,setSt]=React.useState('全部状态');
  const tone={short:'warning',delay:'warning',diff:'danger',cancel:'info'};
  const data=[
    {id:'short',no:'XS-2026-018-B1',label:'① 首批少交',plan:'计划 12 吨 / 实交 9 吨',due:'2026-11-18',status:'少交 3 吨 · 待补交',action:'确认实交 9 吨；尾批排 11 吨；按实交结算',owner:'销售跟单 → 仓储发货'},
    {id:'delay',no:'XS-2026-018-B2',label:'② 尾批延期',plan:'计划 8 吨 / 实交 0 吨',due:'2026-12-05（原 11-28）',status:'客户改期 · 待确认',action:'登记改期；重排 12-05；保留原价',owner:'销售跟单 → 生产计划'},
    {id:'diff',no:'XS-2026-018-B2-R',label:'③ 分批差异待核',plan:'计划 8 吨 / 实收 7.6 吨',due:'2026-11-28',status:'短少 0.4 吨 · 待核',action:'暂缓结算；封存磅单；发起差异核对',owner:'仓储收货 → 质量／财务'},
    {id:'cancel',no:'XS-2026-018-B3',label:'④ 客户取消剩余批',plan:'计划 8 吨 / 实交 0 吨',due:'—',status:'余量待关闭 · 待回执',action:'关闭余量；转库存或转他单；出具回执',owner:'销售跟单 → 计划／仓储'},
  ];
  const rows=data.filter(r=>(st==='全部状态'||r.status.includes(st))&&(!q.trim()||`${r.no}${r.label}${r.owner}${r.action}`.includes(q.trim())));
  // 不再回退到 rows[0]：筛选后若所选批次不在结果里，详情必须收起，不能让客户以为还在看原来那条。
  const cur=rows.find(r=>r.id===sel);
  const selRow=data.find(r=>r.id===sel);
  const destinations={
    short:['#shipping','发货工作区'],
    delay:['#order-delivery-change-draft-demo','交期变更'],
    diff:['#delivery-return-demo','交付差异与退回'],
    cancel:['#order-lifecycle','订单变更与余量'],
  };
  const destination=cur&&destinations[cur.id];
  const showPreview=action=>setPreviews(previous=>({...previous,[cur.id]:action}));
  return <main className="qj-page order-batch-page">
    <header className="qj-page-head">
      <div><p>销售订单 / 交付跟进</p><h1>订单交付跟进 · 批次明细</h1><span className="qj-badge" data-tone="warning">订单 XS-2026-018 · 4 条异常分支 · 共 20 吨</span></div>
      <a className="qj-btn" href="#workbench">返回我的工作</a>
    </header>
    <dl className="qj-fieldgrid qj-docmeta">
      <div><dt>订单号</dt><dd>XS-2026-018</dd></div>
      <div><dt>客户</dt><dd>华辰制造</dd></div>
      <div><dt>产品 / 总量</dt><dd>铝型材 A-01 · 20 吨</dd></div>
      <div><dt>原分批计划</dt><dd>首批 12 吨 / 第二批 8 吨</dd></div>
    </dl>
    <nav className="qj-actions" aria-label="订单交付与结算资料">
      <a className="qj-btn" href="#order-handoff-demo">查看分批交付接力</a>
      <a className="qj-btn" href="#order-settlement-demo">查看分批结算</a>
    </nav>
    <div className="qj-filter">
      <label>批次号／责任岗<input value={q} onChange={e=>setQ(e.target.value)} placeholder="输入批次号或岗位"/></label>
      <label>状态<select value={st} onChange={e=>setSt(e.target.value)}>{['全部状态','少交','改期','待核','待关闭'].map(s=><option key={s}>{s}</option>)}</select></label>
      <button type="button" onClick={()=>{setQ('');setSt('全部状态');}}>重置</button>
    </div>
    <div className="qj-titlebar"><h2>交付异常情形</h2><span>共 {rows.length} 条 · 各情形独立查看</span></div>
    <div className="qj-table-wrap"><table className="qj-table">
      <thead><tr><th>批次号 / 情形</th><th>计划 / 实交数量</th><th>交期</th><th>状态</th><th>允许动作</th><th>下一步责任岗</th><th>操作</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.id} data-selected={cur?.id===r.id}>
        <td data-label="批次号"><strong>{r.no}</strong><small>{r.label}</small></td>
        <td data-label="计划 / 实交数量">{r.plan}</td>
        <td data-label="交期">{r.due}</td>
        <td data-label="状态"><span className="qj-badge" data-tone={tone[r.id]}>{r.status}</span></td>
        <td data-label="允许动作">{r.action}</td>
        <td data-label="下一步责任岗">{r.owner}</td>
        <td data-label="操作"><button type="button" className="qj-link" onClick={()=>setSel(r.id)}>查看 →</button></td>
      </tr>)}</tbody>
    </table></div>
    {rows.length===0&&<p className="qj-empty">当前条件下没有批次。<button type="button" onClick={()=>{setQ('');setSt('全部状态');}}>清除条件</button>后查看全部 {data.length} 条。</p>}
    {rows.length>0&&!cur&&<p className="qj-empty">刚才查看的 {selRow?.no||'批次'} 不在当前筛选结果里，详情已收起。<button type="button" onClick={()=>{setQ('');setSt('全部状态');}}>清除条件</button>后重新选择，或在上表中点「查看」选一条。</p>}
    <p className="qj-hint">分批 ≠ 拆单（批次不改原订单数量与条款） · 已交付 ≠ 已收款（发出只确认履约，到账另核） · 改期 ≠ 改价（交期变更不动单价） · 暂收 ≠ 已入库（差异待核前不更新库存用途）</p>
    {cur&&<section className="qj-panel" aria-live="polite">
      <div className="qj-detail-head"><div><span className="qj-docno">{cur.no}</span><h2>{cur.label}</h2></div><span className="qj-badge" data-tone={tone[cur.id]}>{cur.status}</span></div>
      <dl className="qj-fieldgrid">
        <div><dt>计划 / 实交数量</dt><dd>{cur.plan}</dd></div>
        <div><dt>交期</dt><dd>{cur.due}</dd></div>
        <div><dt>允许动作</dt><dd>{cur.action}</dd></div>
        <div><dt>下一步责任岗</dt><dd>{cur.owner}</dd></div>
        <div><dt>案例订单</dt><dd>XS-2026-018</dd></div>
        <div><dt>单据状态</dt><dd>待责任岗办理</dd></div>
      </dl>
      <footer className="qj-actions">
        <button type="button" onClick={()=>showPreview('已保存业务核对草稿')}>保存核对草稿</button>
        <button type="button" onClick={()=>showPreview('拟交下一责任岗')}>预览交接</button>
        <a className="qj-btn" href={destination[0]} onClick={()=>onOpen?.(destination[0].slice(1))}>查看{destination[1]}案例 →</a>
      </footer>
      {previews[cur.id]&&<p className="qj-hint" role="status">{cur.no} · {previews[cur.id]} · {cur.owner}</p>}
      <p className="qj-hint">工作区链接打开独立案例。本批次资料见上方明细。</p>
    </section>}
  </main>;
}
export default function OrderJourney({onOpen}){return <OjTable onOpen={onOpen}/>;}
