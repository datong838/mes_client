// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import '../orderChangePreviewVisual/orderChangePreview.css';
import './inspectionRetest.css';

// 2026-12-10 Q68：原来写死检验单号、收货批次、样品号与两次外径原值（均为编造测量结果）。
// 实测 quality_observation 0 条、quality_measurement_attempt 0 条 —— 没有初测也没有复测，
// 因此本页只保留「原值与复测并列、复测不改写原值」的规则，不再列具体数值。
const records=[
 {id:'first',name:'初次测量',time:'无记录',value:'未测量',status:'无原值',note:'库里没有初测原值；缺测保持空白，空白不等于 0。'},
 {id:'retest',name:'复测',time:'无记录',value:'未测量',status:'无复测',note:'没有初测也就没有复测；复测不得改写原值，复测结论另行判定。'},
];
export default function InspectionRetest(){
 const [selected,setSelected]=useState('first');const current=records.find(item=>item.id===selected);
 return <main className="oc-preview"><header><div><p>质量工作 / 样品记录</p><h1>查看初测与复测</h1><span>对照初次测量原值与后续复测记录，原值与复测并列保留。</span></div><a href="#quality-journey">返回质量跟进</a></header>
 <section className="oc-order"><div><span>来料检验单</span><strong>0 张</strong><small>quality_observation 0 条</small></div><div><span>样品</span><strong>未登记</strong><small>没有测量记录，不填样品号</small></div><div><span>当前状态</span><strong>无测量记录</strong><small>无原值可对照</small></div></section>
 <section className="irt-compare" aria-label="初测与复测对照"><div className="irt-compare-head"><h2>初测与复测对照</h2><span>样品 · 无记录</span></div><div className="irt-compare-grid">{records.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.name}</span><strong>{item.value}</strong><small>{item.time} · {item.status}</small></button>)}</div><p>复测值尚未测量，保持空白；初测原值与后续复测分列保留，不相互覆盖。</p></section>
 <div className="oc-columns"><section className="oc-card"><h2>选择测量记录</h2><p>切换查看初次测量或复测。</p><label>测量记录<select value={selected} onChange={e=>setSelected(e.target.value)}>{records.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><div className="oc-next"><strong>初测原值与复测分列保留</strong><p>复测单独记录，不覆盖初测内容；失败或作废的历史记录同样保留。</p></div><small>不提交检验判定或客诉结果。</small></section>
 <section className="oc-card" aria-live="polite"><h2>{current.name}</h2><table><tbody><tr><th>测量时间</th><td>{current.time}</td></tr><tr><th>外径原值</th><td>{current.value}</td></tr><tr><th>当前状态</th><td>{current.status}</td></tr></tbody></table><p>{current.note}</p><details className="irt-detail" key={selected}><summary>查看{current.name}详情</summary><p>样品：YP-042 · 6063 铝棒</p><p>测量项目：外径；原值：{current.value}</p><p>记录时间：{current.time}；状态：{current.status}</p><small>{selected==='first'?'初测原记录单独留存，复测另行记录，不覆盖原值。':'复测尚未测量，空白不等于 0。'}</small></details><div className="irt-links"><a href="#inspection-samples-demo">查看样品测量记录 →</a><a href="#inspection">查看检验工作区 →</a></div><p><small>各页面按单号分别打开对应记录。</small></p></section></div></main>;
}
