// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import '../orderChangePreviewVisual/orderChangePreview.css';
import './inspectionRetestDemo.css';

const records=[
 {id:'first',name:'初次测量',time:'11 月 25 日 09:20',value:'40.26 毫米',status:'原值已记录',note:'样品 YP-042 外径初测 40.26 毫米，略高于标准上限 40.2 毫米，故安排复测；该原值由检验员李岚记录并单独留存，不因复测覆盖。'},
 {id:'second',name:'复测记录',time:'待安排',value:'尚未测量',status:'待复测',note:'复测由另一名检验员在移动采集端另行记录；当前无复测数值，缺测保持空白，不以 0 代替，也不改写初测原值。'},
];
export default function InspectionRetestDemo(){
 const [selected,setSelected]=useState('first');const current=records.find(item=>item.id===selected);
 return <main className="oc-preview"><header><div><p>质量工作 / 样品记录</p><h1>查看初测与复测</h1><span>对照初次测量原值与后续复测记录，原值与复测并列保留。</span></div><a href="#quality-journey">返回质量跟进</a></header>
 <section className="oc-order"><div><span>来料检验单</span><strong>JY-2026-042</strong><small>收货批次 SH-2026-042</small></div><div><span>样品</span><strong>YP-042</strong><small>6063 铝棒 · 外径测量</small></div><div><span>当前状态</span><strong>复测待安排</strong><small>初测原值保留</small></div></section>
 <section className="irt-compare" aria-label="初测与复测对照"><div className="irt-compare-head"><h2>外径测量对照</h2><span>样品 YP-042</span></div><div className="irt-compare-grid">{records.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.name}</span><strong>{item.value}</strong><small>{item.time} · {item.status}</small></button>)}</div><p>复测值尚未测量，保持空白；初测原值与后续复测分列保留，不相互覆盖。</p></section>
 <div className="oc-columns"><section className="oc-card"><h2>选择测量记录</h2><p>切换查看初次测量或复测。</p><label>测量记录<select value={selected} onChange={e=>setSelected(e.target.value)}>{records.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><div className="oc-next"><strong>初测原值与复测分列保留</strong><p>复测单独记录，不覆盖初测内容；失败或作废的历史记录同样保留。</p></div><small>以下为本页业务资料，不提交检验判定或客诉结果。</small></section>
 <section className="oc-card" aria-live="polite"><h2>{current.name}</h2><table><tbody><tr><th>测量时间</th><td>{current.time}</td></tr><tr><th>外径原值</th><td>{current.value}</td></tr><tr><th>当前状态</th><td>{current.status}</td></tr></tbody></table><p>{current.note}</p><details className="irt-detail" key={selected}><summary>查看{current.name}详情</summary><p>样品：YP-042 · 6063 铝棒</p><p>测量项目：外径；原值：{current.value}</p><p>记录时间：{current.time}；状态：{current.status}</p><small>{selected==='first'?'初测原记录单独留存，复测另行记录，不覆盖原值。':'复测尚未测量，空白不等于 0。'}</small></details><div className="irt-links"><a href="#inspection-samples-demo">查看样品测量记录 →</a><a href="#inspection">查看检验工作区 →</a></div><p><small>各页面按单号分别打开对应记录。</small></p></section></div></main>;
}
