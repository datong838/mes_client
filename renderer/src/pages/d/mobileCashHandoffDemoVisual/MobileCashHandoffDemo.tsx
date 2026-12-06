// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './mobileCashHandoffDemo.css';
import '../financeTaskRouteVisual/reviewShell.css';

const views={
 out:{label:'交出查看',role:'交出人',person:'林明',status:'待确认',detail:'核对交出金额与交接说明，确认后等待接收人独立清点。',opposite:'接收人 · 周宁',pending:'备用金保管责任待交接'},
 receive:{label:'接收查看',role:'接收人',person:'周宁',status:'待确认',detail:'独立清点现金，与交出金额不一致时先记录差额再复点。',opposite:'交出人 · 林明',pending:'实收金额待填写'},
};
const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});

export default function MobileCashHandoffDemo({onBack}){
 const [selected,setSelected]=useState('out');
 const [counts,setCounts]=useState({});
 const [notes,setNotes]=useState({});
 const [preview,setPreview]=useState(false);
 const current=views[selected];
 const raw=counts[selected]||'';
 const valid=/^\d+(\.\d{1,2})?$/.test(raw)&&Number(raw)<=100000;
 const diff=valid?Number((Number(raw)-5000).toFixed(2)):null;
 return <main className="rv rv-mobile mobile-cash-handoff-demo">
  <header className="rv-top"><div><p className="rv-kicker">财务工作 / 现金保管</p><h1>现金交接</h1><p>交出与接收分别清点，双方确认后交接才成立。</p></div><button type="button" className="rv-back" onClick={()=>onBack?onBack():(window.location.hash='#finance-task-route')}>返回</button></header>

   <div className="rv-stats">
   <div className="rv-stat"><span>交接单</span><strong>XJ-2026-0187</strong><small>2026-11-13 · 期间 2026 年 11 月</small></div>
   <div className="rv-stat"><span>清点金额</span><strong>¥ 5,000.00</strong><small>人民币 · 交出记录</small></div>
   <div className="rv-stat"><span>当前状态</span><strong>双方待确认</strong><small>责任岗 林明 / 周宁</small></div>
   <div className="rv-stat"><span>本次事项</span><strong>{current.pending}</strong><small>保管责任未变更</small></div>
  </div>

  <section className="rv-card">
   <div className="rv-tabs" role="group" aria-label="选择交接视角">
    {Object.entries(views).map(([id,item])=><button type="button" key={id} aria-pressed={selected===id} onClick={()=>{setSelected(id);setPreview(false);}}>{item.label}</button>)}
   </div>
   <dl className="rv-facts">
    <div><dt>当前视角</dt><dd>{current.role} · {current.person}</dd></div>
    <div><dt>对方</dt><dd>{current.opposite}</dd></div>
    <div><dt>状态</dt><dd>{current.status}</dd></div>
    <div><dt>交接说明</dt><dd>转交日常备用金保管</dd></div>
   </dl>
   <p className="rv-note" style={{marginTop:10}}>{current.detail}</p>

   <div className="rv-form">
    <label className="rv-field">{current.role}清点金额（元）
     <input type="number" min="0" step="0.01" inputMode="decimal" value={raw} placeholder="填写实点金额" onChange={event=>{const next=event.target.value;setCounts(previous=>({...previous,[selected]:next}));setPreview(false);}}/>
    </label>
    <p className="rv-note" role="status" style={{marginTop:0}}>{!raw?'尚未填写清点金额':!valid?'请填写 0 至 100,000.00 的金额，最多两位小数':diff===0?'与交出金额 5,000.00 元一致':(diff>0?'多出 ':'短少 ')+'¥ '+money(Math.abs(diff))+'，需复点并写明原因'}</p>
    <label className="rv-field">清点备注
     <textarea rows="3" value={notes[selected]||''} placeholder="填写清点依据或差额原因" onChange={event=>{const next=event.target.value;setNotes(previous=>({...previous,[selected]:next}));setPreview(false);}}/>
    </label>
    <div className="rv-actions">
     <button type="button" className="rv-btn primary" disabled={!valid} onClick={()=>setPreview(true)}>预览交接凭据</button>
     <button type="button" className="rv-btn" onClick={()=>{setCounts(previous=>({...previous,[selected]:''}));setNotes(previous=>({...previous,[selected]:''}));setPreview(false);}}>清空</button>
    </div>
   </div>

   {preview&&valid?<div className={'rv-outcome'+(diff!==0?' hold':'')}><strong>交接凭据 · 草稿</strong>
    <p>交接单 XJ-2026-0187 · 人民币 · 2026-11-13 · 期间 2026 年 11 月</p>
    <p>{current.role}{current.person}清点 ¥ {money(Number(raw))}</p>
    <p>差额：{diff===0?'无':(diff>0?'多出 ¥ ':'短少 ¥ ')+money(Math.abs(diff))}</p>
    <p>备注：{(notes[selected]||'').trim()||'未填写'}</p>
    <p>移交人与接收人均待确认，凭据未生成；保管责任与库存现金金额均未变更。</p>
   </div>:<p className="rv-note" style={{marginTop:10}}>填写后预览凭据内容。</p>}

   <div className="rv-exception">
    <article className="warn"><strong>差额规则</strong>实收与交出金额不一致时先记录差额并复点，差额未核清前不得单方确认交接。</article>
    <article className="stop"><strong>本人各自确认</strong>本页只记录当前视角本人的清点结果，不代对方确认，也不代替线下交接凭据。</article>
   </div>

   <p className="rv-note" style={{marginTop:10}}>本页仅本人查看与填写，不执行现金交接、不确认、不上账；清点结果以双方现场确认为准。</p>
   <div className="rv-links"><a href="#cash-handoff-demo">桌面交接核对 →</a><a href="#finance-task-route">财务工作台 →</a></div>
  </section>
 </main>;
}
