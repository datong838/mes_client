// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './reviewShell.css';

const items=[
 {id:'material',name:'材料费用',prior:8000,current:8500,source:'领料记录 · 2026-11-01 至 11-20',owner:'成本会计 · 罗敏',doc:'LL-2026-0312',status:'待核对',tone:'wait',
  reason:'铝棒单价由 18,600 元/吨升至 18,900 元/吨，用量与标准一致。'},
 {id:'labor',name:'人工费用',prior:3000,current:3000,source:'工时记录 · 168 小时',owner:'成本会计 · 罗敏',doc:'BG-2026-0451',status:'已核对',tone:'done',
  reason:'工时与计价标准未变，金额与参考方案一致。'},
 {id:'energy',name:'能源费用',prior:2000,current:2200,source:'能源分摊 · 待成本岗确认',owner:'能源岗 · 何芮',doc:'NY-2026-0022',status:'资料未齐',tone:'stop',
  reason:'挤压线用电量增加 8%，分摊单价未变。'},
 {id:'overhead',name:'制造费用',prior:1300,current:1450,source:'费用归属 · FY-2026-0187',owner:'成本主管 · 韩斌',doc:'FY-2026-0187',status:'待核对',tone:'wait',
  reason:'模具维护费 300.00 元按产量分摊后本期多承担 150.00 元。'},
];
const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});

export default function CostComparison(){
 const [selected,setSelected]=useWorkspaceState('cost-comparison-selected','material');
 const [draft,setDraft]=useWorkspaceState('cost-comparison-reason','');
 const [preview,setPreview]=useWorkspaceState('cost-comparison-preview',false);
 const current=items.find(item=>item.id===selected)||items[0];
 const totalCurrent=items.reduce((sum,item)=>sum+item.current,0);
 const totalPrior=items.reduce((sum,item)=>sum+item.prior,0);
 const diff=totalCurrent-totalPrior;
 return <main className="rv cost-comparison">
  <header className="rv-top"><div><p className="rv-kicker">财务工作台 / 成本分析</p><h1>成本草算与参考方案对比</h1><p>本期草算与参考方案逐项对比，差额需有来源解释；草算未发布前不作为正式成本。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>本期待办</span><strong>3 项待核对</strong><small>材料 · 制造费用 · 能源资料未齐</small></div>
   <div className="rv-stat"><span>生产单</span><strong>SC-2026-0261</strong><small>铝型材 A-01 · 数量 2,000 件</small></div>
   <div className="rv-stat"><span>成本期间</span><strong>2026 年 11 月</strong><small>来源截止 2026-11-20 18:00</small></div>
   <div className="rv-stat"><span>本期草算</span><strong>¥ {money(totalCurrent)}</strong><small>第 3 版 · 未发布 · 差额 ¥ {money(Math.abs(diff))}</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>成本项目对比</h2>
    <p>逐项比较参考方案与本期草算，选择一项查看差额来源。</p>
    <div className="rv-scroll"><table className="rv-table"><thead><tr><th>项目</th><th>参考方案</th><th>本期草算</th><th>差额</th></tr></thead><tbody>
     {items.map(item=><tr key={item.id}><td><button type="button" className="rv-btn" style={{minHeight:30,padding:'4px 9px'}} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}>{item.name}</button></td><td>¥ {money(item.prior)}</td><td>¥ {money(item.current)}</td><td>{item.current-item.prior===0?'0.00':(item.current>item.prior?'+':'-')+' ¥ '+money(Math.abs(item.current-item.prior))}</td></tr>)}
     <tr><td><strong>合计</strong></td><td>¥ {money(totalPrior)}</td><td>¥ {money(totalCurrent)}</td><td>{diff>=0?'+':'-'} ¥ {money(Math.abs(diff))}</td></tr>
    </tbody></table></div>
    <div className="rv-todo">{items.map(item=><button type="button" key={item.id} className="rv-todo-item" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}>
     <span className="rv-todo-line"><strong>{item.doc}</strong><em className={'rv-tag '+(item.tone||'')}>{item.status}</em></span>
     <span className="rv-todo-meta"><span>{item.name} · 参考 ¥ {money(item.prior)} → 草算 ¥ {money(item.current)}</span></span>
     <span className="rv-todo-meta"><b>差额 {item.current-item.prior===0?'¥ 0.00':(item.current>item.prior?'+':'-')+' ¥ '+money(Math.abs(item.current-item.prior))}</b></span>
     <span className="rv-todo-meta"><span>2026 年 11 月</span><span>责任岗 {item.owner}</span></span>
    </button>)}</div>
    <div className="rv-exception">
     <article className="warn"><strong>草算 ≠ 发布</strong>草算版本只用于核对与解释，发布后才成为正式成本；发布不改变来源原始记录。</article>
     <article className="stop"><strong>缺项不补 0</strong>来源未齐的项目保持待补，不按 0 计入合计；合计仅在全部来源齐备时给出完整金额。</article>
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>{current.name}</h2>
    <p>参考方案 ¥ {money(current.prior)} → 本期草算 ¥ {money(current.current)}，责任岗 {current.owner}。</p>
    <dl className="rv-facts">
     <div><dt>来源单据</dt><dd>{current.doc}</dd></div>
     <div><dt>参考方案</dt><dd>¥ {money(current.prior)}</dd></div>
     <div><dt>本期草算</dt><dd>¥ {money(current.current)}</dd></div>
     <div><dt>差额</dt><dd>{current.current-current.prior===0?'¥ 0.00':(current.current>current.prior?'+':'-')+' ¥ '+money(Math.abs(current.current-current.prior))}</dd></div>
     <div><dt>来源</dt><dd>{current.source}</dd></div>
     <div><dt>所属期间</dt><dd>2026 年 11 月</dd></div>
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
     <p>生产单 SC-2026-0261 · 2026 年 11 月 · 第 3 版草算</p>
     <p>差额：{current.current-current.prior===0?'无差额':(current.current>current.prior?'+':'-')+' ¥ '+money(Math.abs(current.current-current.prior))}</p>
     <p>意见：{draft.trim()}</p>
     <p>草算版本保持未发布，意见未写入成本记录。</p>
     <p>本次填写不发布成本、不生成凭证、不修改来源资料。</p>
    </div>:<p className="rv-note" style={{marginTop:10}}>填写后可预览核对意见。</p>}
    <div className="rv-note warn" style={{marginTop:10}}><strong>缺项处理</strong> 来源未齐的项目保持待补，不按 0 计入合计；合计仅在全部来源齐备时给出完整金额。</div>
    <p className="rv-note" style={{marginTop:10}}>本页不发布成本、不修改来源资料、不生成凭证。</p>
    <div className="rv-links"><a href="#cost-sources-demo">成本来源 →</a><a href="#cost-completeness-demo">来源完整性 →</a><a href="#cost-allocation-demo">费用归属 →</a><a href="#cost-history-demo">历史期间 →</a><a href="#period-review-demo">期间检查 →</a><a href="#costing">成本工作区 →</a></div>
   </section>
  </div>
 </main>;
}
