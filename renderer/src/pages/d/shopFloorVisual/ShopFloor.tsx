// @ts-nocheck — 视觉稿移植（九十六节）
import React,{useState} from 'react';
import './shopFloor.css';
import {readChoice, saveChoice} from '../../../components/visualShared/reviewDecisions';
import {readLogin} from '../../../lib/loginSession';
const tasks=[
 {id:'SC-2026-101',product:'铝型材 A-01',process:'挤压',machine:'挤压机 EX-01',team:'一车间 · 甲班',plan:'100 支',reported:'0 支',state:'待开工',note:'查看生产单、设备和物料准备情况。',next:'班组长确认物料齐套与设备点检后开工，首件交质检确认。'},
 {id:'SC-2026-102',product:'铝型材 B-02',process:'时效',machine:'时效炉 HT-02',team:'一车间 · 甲班',plan:'100 支',reported:'60 支',state:'作业中',note:'查看当前工序的报工数量与现场记录。',next:'完成剩余 40 支后报工，转切割工序并核对炉温记录。'},
 {id:'SC-2026-103',product:'铝型材 C-03',process:'切割',machine:'切割机 CUT-03',team:'二车间 · 乙班',plan:'80 支',reported:'0 支',state:'待确认',note:'查看设备状态及生产任务的准备情况。',next:'先核设备点检与刀模状态，再由乙班班组长确认开工。'},
];
function SfTable(){
  const [sel,setSel]=React.useState(tasks[0].id),[q,setQ]=React.useState(''),[st,setSt]=React.useState('全部');   const [preview,setPreview]=React.useState(false);
  const tone={'待开工':'info','作业中':'warning','待确认':'danger'};
  const rows=tasks.filter(t=>(st==='全部'||t.state===st)&&(!q.trim()||`${t.id}${t.product}${t.process}${t.machine}`.includes(q.trim())));
  const cur=tasks.find(t=>t.id===sel)||tasks[0];
   // 交接留档：按工序卡建键；只记「这张卡交给谁」，不替对方受理。
   const handoffKey='shopfloor:handoff:'+cur.id;
   const [handed,setHanded]=React.useState(()=>readChoice(handoffKey));
   React.useEffect(()=>{setHanded(readChoice(handoffKey));},[handoffKey]);
   const nextOwner=(cur.next||'').match(/(班组长|质检员|质检|仓储|计划员|设备员|工艺员|统计员|发货员)/)?.[1] || '下一责任岗';
   const stamp=()=>new Date().toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
   const me=readLogin()?.person||'当前经办';
  const pick=(id)=>{setSel(id);if(window.matchMedia('(max-width:768px)').matches)requestAnimationFrame(()=>document.getElementById('sf-detail')?.scrollIntoView({behavior:'smooth',block:'start'}));};
  return <main className="qj-page">
    <header className="qj-page-head"><div><p>生产现场 / 班组任务</p><h1>本班工序卡 · 生产任务</h1><span className="qj-badge" data-tone="warning">甲班 · 共 {tasks.length} 项工序卡 · 1 项作业中</span></div><a className="qj-btn" href="#workbench">返回我的工作</a></header>
    <div className="qj-filter">
      <label>生产单／产品／设备<input value={q} onChange={e=>setQ(e.target.value)} placeholder="输入生产单、产品或设备"/></label>
      <label>状态<select value={st} onChange={e=>setSt(e.target.value)}>{['全部','待开工','作业中','待确认'].map(s=><option key={s}>{s}</option>)}</select></label>
      <button type="button" onClick={()=>{setQ('');setSt('全部');}}>重置</button>
    </div>
    <div className="qj-titlebar"><h2>本班工序卡</h2><span>共 {rows.length} 条 · 点选行查看工序详情</span></div>
    <div className="qj-table-wrap"><table className="qj-table">
      <thead><tr><th>生产单</th><th>产品</th><th>工序</th><th>计划 / 已完数量</th><th>设备</th><th>状态</th><th>操作</th></tr></thead>
      <tbody>{rows.map(t=><tr key={t.id} data-selected={cur.id===t.id}>
        <td data-label="生产单"><strong>{t.id}</strong></td><td data-label="产品">{t.product}</td>
        <td data-label="工序">{t.process}</td><td data-label="计划 / 已完数量">计划 {t.plan} · 已完 {t.reported}</td>
        <td data-label="设备">{t.machine}</td><td data-label="状态"><span className="qj-badge" data-tone={tone[t.state]}>{t.state}</span></td>
        <td data-label="操作"><button type="button" className="qj-link" onClick={()=>pick(t.id)}>查看 →</button></td>
      </tr>)}</tbody>
      <tfoot><tr><td colSpan="3">合计</td><td colSpan="4">计划 280 支 · 已完 60 支</td></tr></tfoot>
    </table></div>
    {rows.length===0&&<p className="qj-empty">当前条件下没有工序卡。<button type="button" onClick={()=>{setQ('');setSt('全部');}}>清除条件</button>后查看全部 {tasks.length} 条。</p>}
    <p className="qj-hint">已报数量 ≠ 已入库 · 报工只记录本班产出，不生成质量结论；暂收不等于已入库，差异待核前不更新库存用途。</p>
    <section id="sf-detail" className="qj-panel" aria-live="polite">
      <div className="qj-detail-head"><div><span className="qj-docno">{cur.id}</span><h2>{cur.product}</h2></div><span className="qj-badge" data-tone={tone[cur.state]}>{cur.state}</span></div>
      <dl className="qj-fieldgrid">
        <div><dt>当前工序</dt><dd>{cur.process}</dd></div><div><dt>设备</dt><dd>{cur.machine}</dd></div>
        <div><dt>班组</dt><dd>{cur.team}</dd></div><div><dt>计划数量</dt><dd>{cur.plan}</dd></div>
        <div><dt>已完 / 已报数量</dt><dd>{cur.reported}</dd></div><div><dt>下一步</dt><dd>{cur.next}</dd></div>
      </dl>
      {preview&&<div className="qj-receipt"><strong>交接单预览 · {cur.id}</strong><dl className="qj-fieldgrid"><div><dt>工序</dt><dd>{cur.process}</dd></div><div><dt>设备 / 班组</dt><dd>{cur.machine} / {cur.team}</dd></div><div><dt>计划 / 已报</dt><dd>{cur.plan} / {cur.reported}</dd></div><div><dt>下一步</dt><dd>{cur.next}</dd></div></dl><small>这是页面预览，不等于下一岗已受理；受理与报工在报工工作区各自留痕。</small></div>}
      <footer className="qj-actions"><button type="button" onClick={()=>setPreview(v=>!v)}>{preview?'收起交接单预览':'预览交接单'}</button>{handed?<span className="qj-handed" role="status">已交接 · {handed.by} · {handed.at} → {handed.to}</span>:<button type="button" onClick={()=>{const r={by:me,at:stamp(),to:nextOwner};saveChoice(handoffKey,r);setHanded(r)}}>记下已交接给{nextOwner}</button>}<a className="qj-primary" href="#reporting">进入报工工作区 →</a></footer>
    </section>
  </main>;
}
export default function ShopFloor({onOpen}){return <SfTable/>;}
