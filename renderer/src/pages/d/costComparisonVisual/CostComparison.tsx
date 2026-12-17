// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10 Q68：原来写死四项费用对比（材料 8,000→8,500 / 人工 3,000 / 能源 2,000→2,200 / 制造 1,300→1,450）、
// 单号 LL-2026-0312 / BG-2026-0451 / NY-2026-0022 / FY-2026-0187、责任岗罗敏/何芮/韩斌、生产单 SC-2026-0261。
// 实测 cost_calculation / cost_calculation_context / cost_publication_event / cost_source_allocation 全 0 行
// → 一次成本草算都没做；唯一有金额的成本材料是老库盘点明细（2024-08 2,121 行 ¥10,458.66、2024-07 1,073 行 ¥12,055.14），
// 人工与能源在老库没有单价来源，不能折成金额。
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './reviewShell.css';

const money=(v)=>Number(v||0).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtN=(v)=>Number(v||0).toLocaleString('zh-CN');
const amount=(v)=>v==null?'未计算':`¥ ${money(v)}`;
const buildItems=(data)=>{
 const latest=data?.periods?.[0];
 const material = latest? Number(latest.cents)/100 : null;
 return [
  {id:'material',name:'材料费用',prior:null,current:material,
   source:latest?`盘点明细 ${latest.period} · ${fmtN(latest.lines)} 行`:'无盘点明细',
   owner:'成本会计（未分配）',doc:latest?`盘点明细 ${latest.period}`:'无来源',status:latest?'旧口径':'来源缺失',tone:'wait',
   reason:latest?'现有盘点明细按 price×hssl 汇总，是当前唯一有金额的成本材料；新库成本草算 0 版，尚无本期草算与参考方案。':'没有盘点明细，材料费用也无从计算。'},
  {id:'labor',name:'人工费用',prior:null,current:null,
   source:'工时记录（现有数据只有工时、无单价）',owner:'成本会计（未分配）',doc:'无来源',status:'来源缺失',tone:'stop',
   reason:'produceWorkers 只有工时没有单价，折算需业务提供工价，因此不计入金额，也不按 0 计。'},
  {id:'energy',name:'能源费用',prior:null,current:null,
   source:'能源分摊（无单价表）',owner:'能源岗（未分配）',doc:'无来源',status:'来源缺失',tone:'stop',
   reason:'现有数据没有能源单价表，分摊明细也无法建立，故不计入金额。'},
  {id:'overhead',name:'制造费用',prior:null,current:null,
   source:'费用归属（fund_plan / cost_source_allocation 无记录）',owner:'成本主管（未分配）',doc:'无来源',status:'来源缺失',tone:'stop',
   reason:'制造费用需要费用归属与分摊来源，当前两张表都无记录 行，不计入金额。'},
 ];
};
export default function CostComparison(){
 const [data,setData]=useState(null),[loadErr,setLoadErr]=useState('');
 useEffect(()=>{let alive=true;fetch('/api/tnet/page/cost-comparison-reality',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(!alive)return;setData(d);})
   .catch(e=>{if(alive)setLoadErr(String(e?.message||e));});
  return()=>{alive=false;};},[]);
 const items=buildItems(data);
 const [selected,setSelected]=useWorkspaceState('cost-comparison-selected','material');
 const [draft,setDraft]=useWorkspaceState('cost-comparison-reason','');
 const [preview,setPreview]=useWorkspaceState('cost-comparison-preview',false);
 const current=items.find(item=>item.id===selected)||items[0];
 const calculable=items.filter(item=>item.current!=null);
 const totalCurrent=calculable.reduce((sum,item)=>sum+item.current,0);
 const latest=data?.periods?.[0];
 return <main className="rv cost-comparison">
  <header className="rv-top"><div><p className="rv-kicker">财务工作台 / 成本分析</p><h1>成本草算与参考方案对比</h1><p>本期草算与参考方案逐项对比，差额需有来源解释；草算未发布前不作为正式成本。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

  <div className="rv-stats" style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:10}}>
   <div className="rv-stat"><span>成本草算</span><strong>{loadErr?'读取失败':`${fmtN(data?.summary?.calculations)} 版`}</strong><small>{loadErr?loadErr:`上下文 ${fmtN(data?.summary?.contexts)} · 发布 ${fmtN(data?.summary?.publications)}`}</small></div>
   <div className="rv-stat"><span>最近盘点期间</span><strong>{latest?latest.period:'无'}</strong><small>{latest?`${fmtN(latest.lines)} 行 · ¥ ${money(Number(latest.cents)/100)}`:'盘点明细无行'}</small></div>
   <div className="rv-stat"><span>参考方案</span><strong>未编制</strong><small>参考方案须由成本草算产生</small></div>
   <div className="rv-stat"><span>可计入金额</span><strong>{amount(calculable.length?totalCurrent:null)}</strong><small>{calculable.length?`${calculable.length} 项有来源，其余缺项不补 0`:'没有可计入的成本项'}</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>成本项目对比</h2>
    <p>逐项比较参考方案与本期草算，选择一项查看差额来源。缺来源的项目保持缺项。</p>
    <div className="rv-scroll"><table className="rv-table"><thead><tr><th>项目</th><th>参考方案</th><th>本期草算</th><th>差额</th></tr></thead><tbody>
     {items.map(item=><tr key={item.id}><td><button type="button" className="rv-btn" style={{minHeight:30,padding:'4px 9px'}} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}>{item.name}</button></td><td>{amount(item.prior)}</td><td>{amount(item.current)}</td><td>{item.prior==null||item.current==null?'—':(item.current===item.prior?'0.00':(item.current>item.prior?'+':'-')+' ¥ '+money(Math.abs(item.current-item.prior)))}</td></tr>)}
     <tr><td><strong>合计</strong></td><td>未编制</td><td>{amount(calculable.length?totalCurrent:null)}</td><td>—</td></tr>
    </tbody></table></div>
    <div className="rv-todo">{items.map(item=><button type="button" key={item.id} className="rv-todo-item" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}>
     <span className="rv-todo-line"><strong>{item.doc}</strong><em className={'rv-tag '+(item.tone||'')}>{item.status}</em></span>
     <span className="rv-todo-meta"><span>{item.name} · 参考 {amount(item.prior)} → 草算 {amount(item.current)}</span></span>
     <span className="rv-todo-meta"><b>差额 —</b></span>
     <span className="rv-todo-meta"><span>{latest?latest.period:'无期间'}</span><span>责任岗 {item.owner}</span></span>
    </button>)}</div>
    <div className="rv-exception">
     <article className="warn"><strong>草算 ≠ 发布</strong>草算版本只用于核对与解释，发布后才成为正式成本；发布不改变来源原始记录。</article>
     <article className="stop"><strong>缺项不补 0</strong>来源未齐的项目保持待补，不按 0 计入合计；合计仅在有来源的项上给出，且明确标注缺项。</article>
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>{current.name}</h2>
    <p>参考方案 {amount(current.prior)} → 本期草算 {amount(current.current)}，责任岗 {current.owner}。</p>
    <dl className="rv-facts">
     <div><dt>来源单据</dt><dd>{current.doc}</dd></div>
     <div><dt>参考方案</dt><dd>{amount(current.prior)}</dd></div>
     <div><dt>本期草算</dt><dd>{amount(current.current)}</dd></div>
     <div><dt>差额</dt><dd>—（无参考方案）</dd></div>
     <div><dt>来源</dt><dd>{current.source}</dd></div>
     <div><dt>所属期间</dt><dd>{latest?latest.period:'未确定'}</dd></div>
     <div><dt>责任岗</dt><dd>{current.owner}</dd></div>
     <div><dt>当前状态</dt><dd>{current.status}</dd></div>
     <div><dt>差额说明</dt><dd>{current.reason}</dd></div>
    </dl>
    <div className="rv-form">
     <label className="rv-field">本次核对意见
      <textarea rows="3" value={draft} placeholder="填写对差额来源的核对结论或需补充的资料" onChange={event=>{setDraft(event.target.value);setPreview(false);}}/>
     </label>
     <div className="rv-actions"><button type="button" className="rv-btn primary" disabled={draft.trim().length<2} onClick={()=>setPreview(true)}>预览核对意见</button></div>
    </div>
    {preview?<div className="rv-outcome"><strong>{current.name}核对意见 · 未提交</strong>
     <p>期间 {latest?latest.period:'未确定'} · 成本草算 {fmtN(data?.summary?.calculations)} 版</p>
     <p>差额：无参考方案，暂不能计算</p>
     <p>意见：{draft.trim()}</p>
     <p>本次填写不发布成本、不生成凭证、不修改来源资料。</p>
    </div>:<p className="rv-note" style={{marginTop:10}}>填写后可预览核对意见。</p>}
    <div className="rv-note warn" style={{marginTop:10}}><strong>缺项处理</strong> 来源未齐的项目保持待补，不按 0 计入合计；合计只在有来源的项目上给出。</div>
    <p className="rv-note" style={{marginTop:10}}>本页不发布成本、不修改来源资料、不生成凭证。</p>
    <div className="rv-links"><a href="#cost-sources-demo">成本来源 →</a><a href="#cost-completeness-demo">来源完整性 →</a><a href="#cost-allocation-demo">费用归属 →</a><a href="#cost-history-demo">历史期间 →</a><a href="#period-review-demo">期间检查 →</a><a href="#costing">成本工作区 →</a></div>
   </section>
  </div>
 </main>;
}
