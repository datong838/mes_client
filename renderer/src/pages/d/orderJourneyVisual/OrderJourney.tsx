// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {AiPageBlock} from '../../../components/chainNav/AiPageBlock';
import './orderJourney.css';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {useEffect,useState} from 'react';

// 真库口径：订单与明细是真的，但「分批交付异常」在新库没有承接口径（全部订单 status=draft、明细全 open），
// 老库只有发货通知/实发/发货单三张表，也没有按批次登记少交·延期·差异·取消。
// 所以本页不再展示任何示例批次：只报真库数字 + 空态，等交付异常登记表落地后再接真数据。
function useOrderJourneySummary(){
  const [s,setS]=useState(null);
  useEffect(()=>{
    let alive=true;
    fetch('/api/tnet/page/order-lifecycle-summary',{headers:{Accept:'application/json'}})
      .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
      .then(d=>{if(alive)setS(d.summary||{});})
      .catch(()=>{if(alive)setS({error:true});});
    return()=>{alive=false;};
  },[]);
  return s;
}
const nfmt=v=>typeof v==='number'?v.toLocaleString('zh-CN'):'—';

function OjTable({onOpen}){
  const real=useOrderJourneySummary();
  // 静态示例批次（四个异常分支）已按用户要求删除：真库没有分批交付异常记录。
  const data=[];
  const [sel,setSel]=useWorkspaceState('order-journey-batch','');
  const [previews,setPreviews]=useWorkspaceState('order-journey-previews',{});
  const [q,setQ]=React.useState('');
  const [st,setSt]=React.useState('全部状态');
  const tone={short:'warning',delay:'warning',diff:'danger',cancel:'info'};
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
      <div><p>销售订单 / 交付跟进</p><h1>订单交付跟进 · 批次明细</h1><span className="qj-badge" data-tone="info">现有数据没有分批交付异常记录</span></div>
      <a className="qj-btn" href="#workbench">返回我的工作</a>
    </header>
    <dl className="qj-fieldgrid qj-docmeta">
      <div><dt>销售订单</dt><dd>{real&&!real.error?`${nfmt(real.orders)} 张`:'读取中…'}</dd></div>
      <div><dt>订单明细行</dt><dd>{real&&!real.error?nfmt(real.lines):'读取中…'}</dd></div>
      <div><dt>客户数</dt><dd>{real&&!real.error?`${nfmt(real.customers)} 个`:'读取中…'}</dd></div>
      <div><dt>下单区间</dt><dd>{real&&!real.error&&real.dateRange?`${real.dateRange.from} ~ ${real.dateRange.to}`:'读取中…'}</dd></div>
    </dl>
    <p className="qj-hint" role="status">本系统里 {real&&!real.error?nfmt(real.orders):'—'} 张订单全部是 draft 状态（迁移快照，没走确认流程），明细全部 open；现有数据发货侧有通知 {real&&!real.error?nfmt(real.dispatch?.notices):'—'} 条、实发 {real&&!real.error?nfmt(real.dispatch?.execLines):'—'} 行、发货单 {real&&!real.error?nfmt(real.dispatch?.noticeHeaders):'—'} 张，但没有按批次登记少交 / 延期 / 差异 / 取消。</p>
    <nav className="qj-actions" aria-label="订单交付与结算资料">
      <a className="qj-btn" href="#order-handoff-demo">查看分批交付接力</a>
      <a className="qj-btn" href="#order-settlement-demo">查看分批结算</a>
    </nav>
    <div className="qj-filter">
      <label>批次号／责任岗<input value={q} onChange={e=>setQ(e.target.value)} placeholder="输入批次号或岗位"/></label>
      <label>状态<select value={st} onChange={e=>setSt(e.target.value)}>{['全部状态','少交','改期','待核','待关闭'].map(s=><option key={s}>{s}</option>)}</select></label>
      <button type="button" onClick={()=>{setQ('');setSt('全部状态');}}>重置</button>
    </div>
    <div className="qj-titlebar"><h2>交付异常情形</h2><span>共 {rows.length} 条</span></div>
    <div className="qj-table-wrap"><table className="qj-table">
      <thead><tr><th>批次号 / 情形</th><th>计划 / 实交数量</th><th>交期</th><th>状态</th><th>允许动作</th><th>下一步责任岗</th><th>操作</th></tr></thead>
      <tbody>{rows.length?rows.map(r=><tr key={r.id} data-selected={cur?.id===r.id}>
        <td data-label="批次号"><strong>{r.no}</strong><small>{r.label}</small></td>
        <td data-label="计划 / 实交数量">{r.plan}</td>
        <td data-label="交期">{r.due}</td>
        <td data-label="状态"><span className="qj-badge" data-tone={tone[r.id]}>{r.status}</span></td>
        <td data-label="允许动作">{r.action}</td>
        <td data-label="下一步责任岗">{r.owner}</td>
        <td data-label="操作"><button type="button" className="qj-link" onClick={()=>setSel(r.id)}>查看 →</button></td>
      </tr>):<tr><td colSpan={7}>当前没有分批交付异常记录：新库没有分批交付与异常登记表，本页不展示任何示例批次。</td></tr>}</tbody>
    </table></div>
    {q.trim()||st!=='全部状态'?<p className="qj-empty">当前条件下没有批次。<button type="button" onClick={()=>{setQ('');setSt('全部状态');}}>清除条件</button>后重新查询。</p>:null}
    {rows.length>0&&!cur&&<p className="qj-empty">刚才查看的 {selRow?.no||'批次'} 不在当前筛选结果里，详情已收起。<button type="button" onClick={()=>{setQ('');setSt('全部状态');}}>清除条件</button>后重新选择，或在上表中点「查看」选一条。</p>}
    <p className="qj-hint">分批 ≠ 拆单（批次不改原订单数量与条款） · 已交付 ≠ 已收款（发出只确认履约，到账另核） · 改期 ≠ 改价（交期变更不动单价） · 暂收 ≠ 已入库（差异待核前不更新库存用途）</p>
    {cur&&<section className="qj-panel" aria-live="polite">
      <div className="qj-detail-head"><div><span className="qj-docno">{cur.no}</span><h2>{cur.label}</h2></div><span className="qj-badge" data-tone={tone[cur.id]}>{cur.status}</span></div>
      <dl className="qj-fieldgrid">
        <div><dt>计划 / 实交数量</dt><dd>{cur.plan}</dd></div>
        <div><dt>交期</dt><dd>{cur.due}</dd></div>
        <div><dt>允许动作</dt><dd>{cur.action}</dd></div>
        <div><dt>下一步责任岗</dt><dd>{cur.owner}</dd></div>
        <div><dt>所属订单</dt><dd>{cur.no}</dd></div>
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
 <AiPageBlock ws="orderJourneyReview" group="customer-demand" role="销售内勤" summary="先让 AI 核订单交付跟进"/>
  </main>;
}
export default function OrderJourney({onOpen}){return <OjTable onOpen={onOpen}/>;}
