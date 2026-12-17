// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useEffect} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './cashHandoff.css';
import '../financeTaskRouteVisual/reviewShell.css';

// 2026-12-10（Q68 · p044）：这页原来整套现金交接是编的 ——
// 交接单 XJ-2026-0187、交出人「林明」/ 接收人「周宁」、交出金额 ¥5,000.00、日期 2026-11-13 09:20、
// 期间 2026 年 11 月。实测真况（page/finance-reality-summary）：
// cash_vault 0 / cash_vault_custody_event 0 / cash_account_opening 0 / cash_account_movement 0 ——
// 没有金库、没有保管交接事件、没有现金流水。所以没有交接单，也没有「交出金额」这个基准。
// 双方分别清点、分别确认的规则保留；清点试算改成两栏都由办理人自己填（纯本地，不落库、不上账）。
const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');
const emptyBasis = (side) => [
  ['交接单号', '无（库里没有现金交接单）'],
  ['交出清点记录', side === 'out' ? '无（没有金库与保存事件）' : '无'],
  ['现金来源', '无（cash_account_opening 无记录）'],
  ['交接说明', '未发生'],
  ['确认状态', '待确认（无单可确认）'],
  ['当前期间', '未指定'],
];
const party={
 out:{label:'交出人',name:'（不写具体人）',title:'核对交出现金',detail:'按交出清点记录核对金额，与接收人分别确认后交接才成立。本库没有交出清点记录。',basis:emptyBasis('out'),next:'先有金库与保管交接记录，才有可核对的交出金额。'},
 in:{label:'接收人',name:'（不写具体人）',title:'核对接收现金',detail:'按实际清点结果登记，金额不一致时先记录差额再复点。本库没有接收清点记录。',basis:emptyBasis('in'),next:'独立清点后填写实收金额与差额；没有交出基准时只做本地试算。'},
};

const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});

export default function CashHandoff({onBack}){
 const [selected,setSelected]=useWorkspaceState('cash-handoff-view','out');
 const [counts,setCounts]=useWorkspaceState('cash-handoff-counts',{out:'',in:''});
 const [bench,setBench]=useWorkspaceState('cash-handoff-bench','');
 const [notes,setNotes]=useWorkspaceState('cash-handoff-notes',{out:'',in:''});
 const [preview,setPreview]=useWorkspaceState('cash-handoff-preview',false);
 const [real,setReal]=React.useState(null);
 const [err,setErr]=React.useState('');
 useEffect(()=>{
  let alive=true;
  fetch('/api/tnet/page/finance-reality-summary',{headers:{Accept:'application/json'}})
   .then((r)=>(r.ok?r.json():Promise.reject(new Error('HTTP '+r.status))))
   .then((d)=>{ if(alive) setReal(d.summary||null); })
   .catch((e)=>{ if(alive) setErr(String(e.message||e)); });
  return ()=>{alive=false;};
 },[]);
 const current=party[selected];
 const raw=counts[selected]||'';
 const value=Number(raw);
 const valid=/^\d+(\.\d{1,2})?$/.test(raw)&&Number(raw)<=100000;
 const benchNum=Number(bench);
 const benchOk=/^\d+(\.\d{1,2})?$/.test(bench)&&Number(bench)<=100000;
 const diff=valid&&benchOk?Number((value-benchNum).toFixed(2)):null;
 return <main className="rv cash-handoff-demo">
  <header className="rv-top"><div><p className="rv-kicker">财务工作台 / 现金保管</p><h1>现金交接核对</h1><p>交出人与接收人分别清点、分别确认；本页只核对交接资料，不办理现金收付。</p></div><button type="button" className="rv-back" onClick={()=>onBack?onBack():(window.location.hash='#finance-task-route')}>返回财务工作台</button></header>

  <div className="rv-stats" style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:10}}>
   <div className="rv-stat"><span>金库</span><strong>{real?fmtN(real.cashVaults):'…'} 个</strong><small>cash_vault 实测</small></div>
   <div className="rv-stat"><span>保管交接事件</span><strong>{real?fmtN(real.cashCustody):'…'} 条</strong><small>cash_vault_custody_event 实测</small></div>
   <div className="rv-stat"><span>现金期初</span><strong>{real?fmtN(real.cashOpenings):'…'} 条</strong><small>cash_account_opening 实测</small></div>
   <div className="rv-stat"><span>现金流水</span><strong>{real?fmtN(real.cashMovements):'…'} 条</strong><small>cash_account_movement 实测</small></div>
  </div>

   <p className="rv-note">{err?`现金口径读取失败（${err}），本页不摆任何编造的交接单与金额。`:'现有数据口径：金库尚未建账、保管交接事件 无记录、现金期初 无记录、现金流水 无记录 —— 没有现金交接单。本页只做双方清点的本地试算，不产生现金收支、不上账、不生成凭据。'}</p>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>交接双方</h2>
    <p>两人分别清点、分别确认，任一方未确认时交接保持待办。</p>
    <div className="rv-todo">
     {Object.entries(party).map(([id,item])=><button type="button" key={id} className="rv-todo-item" aria-pressed={selected===id} onClick={()=>{setSelected(id);setPreview(false);}}>
      <span className="rv-todo-line"><strong>{item.label} · {item.name}</strong><em className="rv-tag wait">待确认</em></span>
      <span className="rv-todo-meta"><span>无交接单号</span><span>未指定期间</span></span>
      <span className="rv-todo-meta"><span>{id==='out'?'交出金额：未产生':'实收金额：待填写'}</span><span>本页不上账</span></span>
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
     <label className="rv-field">交出基准金额（元，本页填写）
      <input type="number" min="0" step="0.01" inputMode="decimal" value={bench} placeholder="填写交出方清点金额" onChange={event=>{setBench(event.target.value);setPreview(false);}} />
     </label>
     <label className="rv-field">{current.label}清点金额（元）
      <input type="number" min="0" step="0.01" inputMode="decimal" value={raw} placeholder="填写本次清点金额" onChange={event=>{const next=event.target.value;setCounts(previous=>({...previous,[selected]:next}));setPreview(false);}}/>
     </label>
     <label className="rv-field">清点备注
      <textarea rows="3" value={notes[selected]||''} placeholder="填写清点依据、差额或凭据待核事项" onChange={event=>{const next=event.target.value;setNotes(previous=>({...previous,[selected]:next}));setPreview(false);}}/>
     </label>
     <div className="rv-actions">
      <button type="button" className="rv-btn primary" disabled={!valid||!benchOk} onClick={()=>setPreview(true)}>预览清点结果</button>
      <button type="button" className="rv-btn" onClick={()=>{setCounts(previous=>({...previous,[selected]:''}));setNotes(previous=>({...previous,[selected]:''}));setPreview(false);}}>清空本次填写</button>
     </div>
    </div>
    {!benchOk?<p className="rv-note" style={{marginTop:10}}>请先填写交出基准金额（0 至 100,000.00，最多两位小数）。</p>:!raw?<p className="rv-note" style={{marginTop:10}}>尚未填写清点金额。</p>:!valid?<p className="rv-note warn" style={{marginTop:10}}>请填写 0 至 100,000.00 的金额，最多两位小数。</p>:null}
    {preview&&valid&&<div className={'rv-outcome'+(diff!==0?' hold':'')}>
     <strong>{current.label}清点 · 草稿未提交</strong>
     <p>无交接单号 · 未指定期间 · 本地试算（不落库）</p>
     <p>交出基准（本页填写）¥ {benchOk?money(benchNum):'未填'} · 本次清点 ¥ {money(value)}</p>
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
