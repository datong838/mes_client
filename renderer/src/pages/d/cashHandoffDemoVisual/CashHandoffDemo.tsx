// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './cashHandoffDemo.css';
import '../financeTaskRouteVisual/reviewShell.css';

const party={
 out:{label:'交出人',name:'林明',title:'核对交出现金',detail:'按交出清点记录核对金额，与接收人分别确认后交接才成立。',basis:[['交出清点记录','5,000.00 元 · 2026-11-13 09:20'],['现金来源','备用金 · 报销余款'],['交接说明','转交日常备用金保管'],['确认状态','待接收人确认'],['当前期间','2026 年 11 月'],['本次事项','备用金保管责任待交接']],next:'核对金额与交接说明，等待接收人独立清点。'},
 in:{label:'接收人',name:'周宁',title:'核对接收现金',detail:'按实际清点结果登记，金额不一致时先记录差额再复点。',basis:[['接收清点记录','待独立清点'],['交接说明','转交日常备用金保管'],['差额处理','未核清前不确认'],['确认状态','待确认'],['当前期间','2026 年 11 月'],['本次事项','实收金额待填写']],next:'独立清点后填写实收金额与差额说明。'},
};
const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});

export default function CashHandoffDemo({onBack}){
 const [selected,setSelected]=useWorkspaceState('cash-handoff-view','out');
 const [counts,setCounts]=useWorkspaceState('cash-handoff-counts',{out:'',in:''});
 const [notes,setNotes]=useWorkspaceState('cash-handoff-notes',{out:'',in:''});
 const [preview,setPreview]=useWorkspaceState('cash-handoff-preview',false);
 const current=party[selected];
 const raw=counts[selected]||'';
 const value=Number(raw);
 const valid=/^\d+(\.\d{1,2})?$/.test(raw)&&Number(raw)<=100000;
 const diff=valid?Number((value-5000).toFixed(2)):null;
 return <main className="rv cash-handoff-demo">
  <header className="rv-top"><div><p className="rv-kicker">财务工作台 / 现金保管</p><h1>现金交接核对</h1><p>交出人与接收人分别清点、分别确认；本页只核对交接资料，不办理现金收付。</p></div><button type="button" className="rv-back" onClick={()=>onBack?onBack():(window.location.hash='#finance-task-route')}>返回财务工作台</button></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>交接单</span><strong>XJ-2026-0187</strong><small>备用金 · 日常保管转交</small></div>
   <div className="rv-stat"><span>清点金额</span><strong>¥ 5,000.00</strong><small>人民币 · 交出记录金额</small></div>
   <div className="rv-stat"><span>交接日期 / 期间</span><strong>2026-11-13</strong><small>09:20 交出 · 期间 2026 年 11 月</small></div>
   <div className="rv-stat"><span>当前状态</span><strong>双方待确认</strong><small>责任岗 出纳 林明 / 周宁</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>交接双方</h2>
    <p>两人分别清点、分别确认，任一方未确认时交接保持待办。</p>
    <div className="rv-todo">
     {Object.entries(party).map(([id,item])=><button type="button" key={id} className="rv-todo-item" aria-pressed={selected===id} onClick={()=>{setSelected(id);setPreview(false);}}>
      <span className="rv-todo-line"><strong>{item.label} · {item.name}</strong><em className="rv-tag wait">待确认</em></span>
      <span className="rv-todo-meta"><span>XJ-2026-0187 · ¥ 5,000.00</span><span>期间 2026 年 11 月</span></span>
      <span className="rv-todo-meta"><span>{id==='out'?'交出金额 5,000.00 元':'实收金额待填写'}</span><span>{item.basis[5][1]}</span></span>
     </button>)}
    </div>
    <div className="rv-exception">
     <article className="warn"><strong>差额规则</strong>实收与交出金额不一致时，先记录差额并复点；差额未核清前不得由单方确认交接。</article>
     <article><strong>凭据</strong>双方确认后生成交接凭据，原交接单与差额说明一并保留，不做覆盖修改。</article>
     <article className="stop"><strong>责任不随填写转移</strong>本页填写只是双方各自的清点记录；保管责任仍在双方确认后才变更，库存现金与账务金额不因此变动。</article>
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>{current.label} · {current.title}</h2>
    <p>{current.detail}</p>
    <dl className="rv-facts">{current.basis.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <div className="rv-form">
     <label className="rv-field">{current.label}清点金额（元）
      <input type="number" min="0" step="0.01" inputMode="decimal" value={raw} placeholder="填写本次清点金额" onChange={event=>{const next=event.target.value;setCounts(previous=>({...previous,[selected]:next}));setPreview(false);}}/>
     </label>
     <label className="rv-field">清点备注
      <textarea rows="3" value={notes[selected]||''} placeholder="填写清点依据、差额或凭据待核事项" onChange={event=>{const next=event.target.value;setNotes(previous=>({...previous,[selected]:next}));setPreview(false);}}/>
     </label>
     <div className="rv-actions">
      <button type="button" className="rv-btn primary" disabled={!valid} onClick={()=>setPreview(true)}>预览清点结果</button>
      <button type="button" className="rv-btn" onClick={()=>{setCounts(previous=>({...previous,[selected]:''}));setNotes(previous=>({...previous,[selected]:''}));setPreview(false);}}>清空本次填写</button>
     </div>
    </div>
    {!raw?<p className="rv-note" style={{marginTop:10}}>尚未填写清点金额。</p>:!valid?<p className="rv-note warn" style={{marginTop:10}}>请填写 0 至 100,000.00 的金额，最多两位小数。</p>:null}
    {preview&&valid&&<div className={'rv-outcome'+(diff!==0?' hold':'')}>
     <strong>{current.label}清点 · 草稿未提交</strong>
     <p>交接单 XJ-2026-0187 · 2026-11-13 · 人民币 · 期间 2026 年 11 月</p>
     <p>交出金额 ¥ 5,000.00 · 本次清点 ¥ {money(value)}</p>
     <p>差额 {diff===0?'¥ 0.00（一致）':(diff>0?'多出 ¥ ':'短少 ¥ ')+money(Math.abs(diff))}</p>
     <p>备注：{(notes[selected]||'').trim()||'未填写'}</p>
     <p>{diff===0?'金额一致，仍需双方分别确认。':'差额需复点并写明原因，确认前交接不成立。'}</p>
     <p>本次填写不产生现金收支、不计入库存现金、不上账、不生成交接凭据，保管责任未变更。</p>
    </div>}
    <p className="rv-note" style={{marginTop:10}}>本次填写只在本页预览，不产生现金收支、不计入库存现金、不上账、不生成交接凭据。</p>
    <div className="rv-links">
     <a href="#mobile-cash-handoff-demo">移动交接核对 →</a>
     <a href="#finance-task-route">财务工作台 →</a>
    </div>
   </section>
  </div>
 </main>;
}
