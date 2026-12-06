// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './costSourcesDemo.css';
import '../costComparisonVisual/reviewShell.css';

const sources=[
 {id:'material',name:'材料费用',doc:'LL-2026-0312',amount:'¥ 8,500.00',status:'待核对',tone:'wait',owner:'成本会计 · 罗敏',
  detail:'按领料记录与库存计价汇总，铝棒用量 2,120 公斤，计价采用移动加权平均。',
  facts:[['来源单据','领料单 LL-2026-0312 · 2026-11-18'],['用量','铝棒 2,120 公斤 · 辅料 36 公斤'],['计价','移动加权平均 · 18,900 元/吨'],['覆盖期间','2026-11-01 至 11-20']],
  next:'成本会计核对领料签字与计价单价后再确认来源。'},
 {id:'labor',name:'人工费用',doc:'BG-2026-0451',amount:'¥ 3,000.00',status:'待核对',tone:'wait',owner:'成本会计 · 罗敏',
  detail:'按报工工时与岗位计价汇总，与工资应付分开计算。',
  facts:[['来源单据','报工单 BG-2026-0451'],['工时','168 小时 · 4 人'],['计价','17.86 元/小时'],['覆盖期间','2026-11-01 至 11-20']],
  next:'核对工时签字与岗位计价，异常工时需附说明。'},
 {id:'energy',name:'能源费用',doc:'NY-2026-0022',amount:'待补充',status:'资料未齐',tone:'stop',owner:'能源岗 · 何芮',
  detail:'本期能源分摊单尚未出具，金额未知；缺项保持待补，不按 0 计入成本合计。',
  facts:[['来源单据','能源分摊 NY-2026-0022 · 未出具'],['用电量','挤压线 12,400 度 · 抄表待核'],['分摊单价','未确认'],['覆盖期间','2026-11-01 至 11-20']],
  next:'能源岗补充分摊单后，交成本会计核对用量与单价。'},
 {id:'overhead',name:'制造费用',doc:'FY-2026-0187',amount:'¥ 1,450.00',status:'待核对',tone:'wait',owner:'成本主管 · 韩斌',
  detail:'模具维护与设备保养费用按产量分摊到生产单，避免与其他工单重复。',
  facts:[['来源单据','费用归属 FY-2026-0187'],['费用内容','模具维护 900.00 · 设备保养 550.00'],['分摊方式','按产量 2,000 件分摊'],['覆盖期间','2026 年 11 月']],
  next:'成本主管核对归属范围与分摊基数。'},
];
const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});

export default function CostSourcesDemo({onBack}){
 const [selected,setSelected]=useState('material');
 const [notes,setNotes]=useState({});
 const [preview,setPreview]=useState('');
 const current=sources.find(item=>item.id===selected)||sources[0];
 const ready=sources.filter(item=>item.amount!=='待补充').reduce((sum,item)=>sum+Number(item.amount.replace(/[^0-9.]/g,'')),0);
 return <main className="rv cost-sources-demo">
  <header className="rv-top"><div><p className="rv-kicker">成本工作台 / 草算来源</p><h1>成本草算来源</h1><p>材料、人工、能源与制造费用分别核对；来源未齐时不汇总为正式成本。</p></div><button type="button" className="rv-back" onClick={()=>onBack?onBack():(window.location.hash='#cost-comparison')}>返回成本对比</button></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>本期待办</span><strong>4 项来源</strong><small>待核对 3 · 资料未齐 1</small></div>
   <div className="rv-stat"><span>生产单</span><strong>SC-2026-0261</strong><small>铝型材 A-01 · 2026 年 11 月</small></div>
   <div className="rv-stat"><span>已齐来源合计</span><strong>¥ {money(ready)}</strong><small>3 项已提供 · 1 项待补</small></div>
   <div className="rv-stat"><span>草算状态</span><strong>第 3 版 · 未发布</strong><small>责任岗 成本会计 罗敏 · 复核 韩斌</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>来源明细</h2>
    <p>选择项目查看来源单据、覆盖期间与待核事项。</p>
    <div className="rv-todo">{sources.map(item=><button type="button" key={item.id} className="rv-todo-item" aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);setPreview('');}}>
     <span className="rv-todo-line"><strong>{item.doc}</strong><em className={'rv-tag '+(item.tone||'')}>{item.status}</em></span>
     <span className="rv-todo-meta"><span>{item.name}</span></span>
     <span className="rv-todo-meta"><b>{item.amount}</b></span>
     <span className="rv-todo-meta"><span>2026 年 11 月</span><span>责任岗 {item.owner}</span></span>
    </button>)}</div>
    <div className="rv-exception">
     <article className="stop"><strong>缺项不补 0</strong>能源分摊未出具时保持待补；合计只汇总已齐来源，不把缺项当 0 处理。</article>
     <article className="warn"><strong>草算 ≠ 发布</strong>来源核对完成也不等于成本已发布；发布前成本只作草算，不进入正式成本。</article>
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>{current.name} · {current.doc}</h2>
    <p>{current.detail}</p>
    <dl className="rv-facts">
     <div><dt>金额</dt><dd>{current.amount}</dd></div>
     {current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
     <div><dt>资料状态</dt><dd>{current.status}</dd></div>
    </dl>
    <div className="rv-note"><strong>下一步</strong> {current.next}</div>
    <div className="rv-form">
     <label className="rv-field">核对说明
      <textarea rows="3" value={notes[selected]||''} placeholder="填写核对结论或需补充的资料" onChange={event=>{const next=event.target.value;setNotes(previous=>({...previous,[selected]:next}));setPreview('');}}/>
     </label>
     <div className="rv-actions"><button type="button" className="rv-btn primary" disabled={(notes[selected]||'').trim().length<2} onClick={()=>setPreview(selected)}>预览核对说明</button></div>
    </div>
    {preview===selected?<div className="rv-outcome"><strong>{current.name}核对说明 · 未提交</strong>
     <p>SC-2026-0261 · 2026 年 11 月 · 来源 {current.doc}</p>
     <p>金额：{current.amount} · 状态：{current.status}</p>
     <p>说明：{notes[selected].trim()}</p>
     <p>{current.id==='energy'?'能源金额仍未知，说明不替代分摊单。':'来源金额与状态未改变，说明未写入成本记录。'}</p>
     <p>本次填写不补交资料、不发布成本、不生成凭证；成本草算保持未发布。</p>
    </div>:<p className="rv-note" style={{marginTop:10}}>填写后可预览核对说明。</p>}
    <p className="rv-note" style={{marginTop:10}}>本页不补交资料、不发布成本、不改变来源状态。</p>
    <div className="rv-links"><a href="#cost-completeness-demo">来源完整性 →</a><a href="#cost-allocation-demo">费用归属 →</a><a href="#costing">成本工作区 →</a></div>
   </section>
  </div>
 </main>;
}
