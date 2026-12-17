// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState, useEffect} from 'react';
import './costSources.css';
import '../costComparisonVisual/reviewShell.css';
import {useFinanceReality,fmtN} from '../shared/useFinanceReality';

// 2026-12-10（Q68）：原来四项来源各带编好的单据与金额（LL-2026-0312 ¥8,500 / BG-2026-0451 ¥3,000 /
// NY-2026-0022 / FY-2026-0187 ¥1,450，成本会计罗敏 / 能源岗何芮 / 成本主管韩斌），生产单还写着 SC-2026-0261。
// 库里 cost_calculation 0、cost_source_allocation 0 —— 成本一次都没算过；真数只有老库工时
// （statWorkerMonthly 4,577 条 / 77,466,129 分钟 / 839 人，page/cost-monthly）。
const sources=[
 {id:'material',name:'材料费用',doc:'未产生',amount:'未产生',status:'无来源单据',tone:'wait',owner:'成本会计岗',
  detail:'按领料记录与库存计价汇总；本库没有领料成本记录，也没有计价结果。',
  facts:[['来源单据','无（没有领料成本记录）'],['用量','无'],['计价','未确定'],['覆盖期间','未指定']],
  next:'要有领料单 + 库存计价口径，才能算出材料费用。'},
 {id:'labor',name:'人工费用',doc:'未产生',amount:'未产生',status:'只有工时',tone:'wait',owner:'成本会计岗',
  detail:'按报工工时与岗位计价汇总，与工资应付分开计算。工时是真的，计价没有。',
  facts:[['工时来源','现有数据 statWorkerMonthly（条数见上方口径）'],['总工时','77,466,129 分钟'],['涉及人数','按端点现算（见上方口径卡）'],['覆盖期间','按工资期间统计']],
  next:'工时有了；缺岗位计价率与工资应付口径，才能把工时折成钱。'},
 {id:'energy',name:'能源费用',doc:'未产生',amount:'未产生',status:'无分摊',tone:'stop',owner:'能源岗',
  detail:'能源费用来自分摊单；本库分摊运行尚无记录，所以没有金额，缺项保持待补，不按 0 计入合计。',
  facts:[['来源单据','无（energy_allocation_run 无记录）'],['用电量','无真实读数'],['分摊单价','未确认'],['覆盖期间','未指定']],
  next:'能源分摊先跑起来，成本这边才有能源费用。'},
 {id:'overhead',name:'制造费用',doc:'未产生',amount:'未产生',status:'无归属记录',tone:'wait',owner:'成本主管岗',
  detail:'模具维护与设备保养费用按产量分摊到生产单；本库没有模具保养与费用归属记录。',
  facts:[['来源单据','无（mold_maintenance 无记录）'],['费用内容','无'],['分摊方式','按产量分摊（未执行）'],['覆盖期间','未指定']],
  next:'要有维护工单与费用归属，才能摊到生产单。'},
];
const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});

export default function CostSources({onBack}){
 const real=useFinanceReality();
 const [labor,setLabor]=useState(null);
 useEffect(()=>{
  let alive=true;
  fetch('/api/tnet/page/cost-monthly',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(alive)setLabor(d.labor||null);}).catch(()=>{if(alive)setLabor(false);});
  return()=>{alive=false;};
 },[]);
 const [selected,setSelected]=useState('material');
 const [notes,setNotes]=useState({});
 const [preview,setPreview]=useState('');
 const current=sources.find(item=>item.id===selected)||sources[0];
 const ready=sources.filter(item=>item.amount!=='待补充').reduce((sum,item)=>sum+Number(item.amount.replace(/[^0-9.]/g,'')),0);
 return <main className="rv cost-sources-demo">
  <header className="rv-top"><div><p className="rv-kicker">成本工作台 / 草算来源</p><h1>成本草算来源</h1><p>材料、人工、能源与制造费用分别核对；来源未齐时不汇总为正式成本。</p></div><button type="button" className="rv-back" onClick={()=>onBack?onBack():(window.location.hash='#cost-comparison')}>返回成本对比</button></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>成本计算</span><strong>{real.loading?'…':fmtN(real.costCalcs)} 次</strong><small>cost_calculation 实测行数</small></div>
   <div className="rv-stat"><span>来源分摊</span><strong>{real.loading?'…':fmtN(real.costAllocs)} 条</strong><small>cost_source_allocation 实测行数</small></div>
   <div className="rv-stat"><span>可折人工工时</span><strong>{labor===null?'…':labor===false?'—':fmtN(labor.totalMinutes)} 分钟</strong><small>{labor&&labor.records?`${fmtN(labor.records)} 条 / ${fmtN(labor.workers)} 人（现有数据真数）`:'读取失败'}</small></div>
   <div className="rv-stat"><span>草算状态</span><strong>未发生</strong><small>没有成本计算，谈不上版本与发布</small></div>
  </div>
  <p className="rv-note">现有数据口径：成本计算 0 次、来源分摊 0 条 —— 成本一次都没算过。唯一真实的量是工时（现有数据 4,577 条 / 77,466,129 分钟 / 839 人），但缺岗位计价率与工资应付口径，折不成金额。</p>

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
     {current.facts.map(([label,value])=>{
       // P10/F33：labor facts 的数字原誊写死 4,577/77,466,129/839，改为端点现算
       let shown=value;
       if(current.id==='labor'&&labor&&typeof labor==='object'){
         if(label==='工时来源')shown=`现有数据 statWorkerMonthly ${Number(labor.records).toLocaleString('zh-CN')} 条`;
         if(label==='总工时')shown=`${Number(labor.totalMinutes).toLocaleString('zh-CN')} 分钟`;
         if(label==='涉及人数')shown=`${Number(labor.workers).toLocaleString('zh-CN')} 人`;
       }
       return <div key={label}><dt>{label}</dt><dd>{shown}</dd></div>;
     })}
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
