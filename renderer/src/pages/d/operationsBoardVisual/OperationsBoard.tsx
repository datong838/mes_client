// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {readChoice, saveChoice} from '../../../components/visualShared/reviewDecisions';
import {readLogin} from '../../../lib/loginSession';
import './operationsBoard.css';
const views={production:{label:'生产',metric:'今日生产',value:'12.6',unit:'吨',change:'今日计划 15 吨',bars:[48,62,53,72,67,84,72],tasks:[['挤压机 EX-01','生产中','铝型材 A-01 · 3.2 吨'],['时效炉 HT-02','待开始','铝型材 B-02 · 2.4 吨'],['挤压机 EX-03','待确认','铝型材 C-03 · 1.8 吨']],href:'#production',action:'进入生产工作区',basis:'统计区间 2026-11-14 00:00–24:00；按挤压、时效工序的合格报工产出计，不含期初在制、返工与报废。',source:'来源：当班报工记录 · 最近刷新 10:30',complete:'完整性：3 个班组已上传，2 个班组延迟上传。'},delivery:{label:'交付',metric:'今日发货',value:'8.4',unit:'吨',change:'今日待发 10 吨',bars:[38,51,60,55,73,69,84],tasks:[['华辰制造','待发货','销售订单 XS-2026-018 · 4 吨'],['德信工业','配货中','销售订单 XS-2026-021 · 2.4 吨'],['远航科技','待确认','销售订单 XS-2026-026 · 2 吨']],href:'#shipping',action:'进入发货工作区',basis:'统计区间 2026-11-14 00:00–24:00；按仓库发货过账计，不含已拣未发、在途与客户未签收。',source:'来源：发货过账记录 · 最近刷新 10:25',complete:'完整性：2 张发货单待补签收，1 张待补磅单。'}};
function OpTable(){
  const [sel,setSel]=React.useState('p1'),[q,setQ]=React.useState(''),[st,setSt]=React.useState('全部状态');   const [preview,setPreview]=React.useState(false);
  const rows0=[
    {id:'p1',metric:'今日生产',basis:'统计区间 11-14；按挤压、时效合格报工产出计，不含期初在制、返工与报废',value:'12.6 吨',state:'完成 84%',tone:'success',owner:'计划员 何静'},
    {id:'p2',metric:'今日发货',basis:'统计区间 11-14；按仓库发货过账计，不含已拣未发、在途与客户未签收',value:'8.4 吨',state:'待发 10 吨',tone:'warning',owner:'仓储发货 周敏'},
    {id:'p3',metric:'待检批次',basis:'来料检验待判定批次，含 2 批待采样；放行前保持隔离',value:'5 批',state:'2 批待采样',tone:'warning',owner:'检验员 李岚'},
    {id:'p4',metric:'需关注设备',basis:'待维修与待确认设备台数，不含已复验放行',value:'2 台',state:'1 台待维修',tone:'danger',owner:'设备管理员 何工'},
    {id:'p5',metric:'计划达成',basis:'按当日计划 15 吨对照合格报工；延迟上传班组单列，不并入完成量',value:'84%',state:'2 班组延迟上传',tone:'info',owner:'计划员 何静'},
  ];
  const rows=rows0.filter(r=>(st==='全部状态'||r.state===st)&&(!q.trim()||`${r.metric}${r.basis}${r.owner}`.includes(q.trim())));
  const cur=rows0.find(r=>r.id===sel)||rows0[0];
   // 交接留档：按指标卡建键；只记「这张卡交给谁」，不替对方受理。
   const handoffKey='opboard:handoff:'+cur.id;
   const [handed,setHanded]=React.useState(()=>readChoice(handoffKey));
   React.useEffect(()=>{setHanded(readChoice(handoffKey));},[handoffKey]);
   const nextOwner=(cur.owner||'下一责任岗').split(' ')[0];
   const stamp=()=>new Date().toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
   const me=readLogin()?.person||'当前经办';
  return <main className="qj-page">
    <header className="qj-page-head"><div><p>经营工作台 / 今日概览</p><h1>经营与生产概览</h1><span className="qj-badge" data-tone="warning">今日生产 12.6 / 15 吨 · 发货 8.4 / 10 吨</span></div><a className="qj-btn" href="#management-task-route">返回经营路线</a></header>
    <dl className="qj-fieldgrid qj-docmeta">
      <div><dt>今日生产</dt><dd>12.6 吨</dd></div><div><dt>今日发货</dt><dd>8.4 吨</dd></div>
      <div><dt>待检批次</dt><dd>5 批</dd></div><div><dt>需关注设备</dt><dd>2 台</dd></div>
    </dl>
    <div className="qj-filter">
      <label>指标／口径／责任岗<input value={q} onChange={e=>setQ(e.target.value)} placeholder="输入指标或岗位"/></label>
      <label>状态<select value={st} onChange={e=>setSt(e.target.value)}>{['全部状态',...new Set(rows0.map(r=>r.state))].map(s=><option key={s}>{s}</option>)}</select></label>
      <button type="button" onClick={()=>{setQ('');setSt('全部状态');}}>重置</button>
    </div>
    <div className="qj-titlebar"><h2>事项明细表</h2><span>共 {rows.length} 条 · 口径作为表格列，点选行查看详情</span></div>
    <div className="qj-table-wrap"><table className="qj-table">
      <thead><tr><th>指标</th><th>口径</th><th>本期值</th><th>状态</th><th>责任岗</th><th>操作</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.id} data-selected={cur.id===r.id}>
        <td data-label="指标"><strong>{r.metric}</strong></td><td data-label="口径">{r.basis}</td>
        <td data-label="本期值">{r.value}</td><td data-label="状态"><span className="qj-badge" data-tone={r.tone}>{r.state}</span></td>
        <td data-label="责任岗">{r.owner}</td><td data-label="操作"><button type="button" className="qj-link" onClick={()=>setSel(r.id)}>查看 →</button></td>
      </tr>)}</tbody>
    </table></div>
    {rows.length===0&&<p className="qj-empty">当前条件下没有事项。<button type="button" onClick={()=>{setQ('');setSt('全部状态');}}>清除条件</button>后查看全部 {rows0.length} 条。</p>}
    <p className="qj-hint">看板数字 ≠ 财务收入，也不等于客户已签收；未过账记录、期初在制、返工与报废不并入今日完成量。</p>
    <section className="qj-panel" aria-live="polite">
      <div className="qj-detail-head"><div><span className="qj-docno">ZB-2026-114</span><h2>{cur.metric}</h2></div><span className="qj-badge" data-tone={cur.tone}>{cur.state}</span></div>
      <dl className="qj-fieldgrid">
        <div><dt>指标</dt><dd>{cur.metric}</dd></div><div><dt>本期值</dt><dd>{cur.value}</dd></div>
        <div><dt>统计口径</dt><dd>{cur.basis}</dd></div><div><dt>状态</dt><dd>{cur.state}</dd></div>
        <div><dt>责任岗</dt><dd>{cur.owner}</dd></div><div><dt>数据来源</dt><dd>当班报工 / 发货过账记录 · 最近刷新 10:30</dd></div>
      </dl>
      {preview&&<div className="qj-receipt"><strong>报表摘要 · ZB-2026-114</strong><dl className="qj-fieldgrid"><div><dt>指标</dt><dd>{cur.metric}</dd></div><div><dt>本期值</dt><dd>{cur.value}</dd></div><div><dt>统计口径</dt><dd>{cur.basis}</dd></div><div><dt>责任岗</dt><dd>{cur.owner}</dd></div></dl><small>这是指标摘要，不是财务收入；未过账记录、期初在制、返工与报废不并入。</small></div>}
      <footer className="qj-actions"><button type="button" onClick={()=>setPreview(v=>!v)}>{preview?'收起报表摘要':'预览报表'}</button>{handed?<span className="qj-handed" role="status">已交接 · {handed.by} · {handed.at} → {handed.to}</span>:<button type="button" onClick={()=>{const r={by:me,at:stamp(),to:nextOwner};saveChoice(handoffKey,r);setHanded(r)}}>记下已交接给{nextOwner}</button>}<a className="qj-primary" href="#management-overview">进入对应工作区 →</a></footer>
    </section>
  </main>;
}
export default function OperationsBoard(){return <OpTable/>;}
