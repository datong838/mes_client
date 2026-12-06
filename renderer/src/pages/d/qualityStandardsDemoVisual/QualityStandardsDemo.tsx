// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './qualityStandardsDemo.css';

const standards=[
 {id:'customer',name:'客户要求',version:'R2',status:'待核对',items:['来料外观：表面无划伤、无磕碰，标识与送货单一致','尺寸要求：按客户图纸 CUST-6063-R2，长度 600±1 毫米、外径 39.8～40.2 毫米','交付资料：每批附材质证明，按批号留存'],check:'客户要求 R2 与本批来料检验单 JY-2026-036 的对应关系，由质量负责人在桌面审阅确认后使用。',owner:'质量负责人 陈工 / 客户跟单 王琳'},
 {id:'enterprise',name:'企业标准',version:'R4',status:'待核对',items:['材料标识与外观：核对炉批号标识，观察表面是否有划伤','外径：按 QY-6063-R4 记录实测值，标准范围 39.8～40.2 毫米','抽样：每批抽 3 件测长度与外径，在触摸采集端逐件记录原值'],check:'检验项目与抽样件数按本批适用标准 R4 确认；缺测项保留空白，不以 0 代替。',owner:'检验员 李岚 / 质量负责人 陈工'},
];
export default function QualityStandardsDemo({onBack}){
 const [selected,setSelected]=useState('customer');const current=standards.find(item=>item.id===selected);
 return <main className="quality-standards-demo"><header className="qs-head"><div><p>质量工作台 / 来料标准</p><h1>来料检验标准查看</h1><span>按来料检验单 JY-2026-036 查看客户要求与企业标准。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#quality-journey')}>返回来料质量跟进</button></header>
 <section className="qs-summary"><div><span>适用检验单</span><strong>JY-2026-036</strong><small>收货批次 SH-2026-036</small></div><div><span>来料</span><strong>6063 铝棒</strong><small>华源材料</small></div><div><span>当前查看</span><strong>{current.name}</strong><small>{current.status}</small></div></section><p className="qs-note">以下为本页业务资料，不提交检验判定或客诉结果；实际适用标准须由质量岗位核对。</p>
 <div className="qs-grid"><section className="qs-panel"><h2>标准资料</h2><p>选择资料查看版本、检查项目和待核事项。</p><div className="qs-options" role="group" aria-label="选择标准资料">{standards.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>版本 {item.version}</small></span><em>{item.status}</em></button>)}</div></section>
 <section className="qs-panel" aria-live="polite"><div className="qs-title"><div><p className="qs-kicker">检验单 JY-2026-036 · 6063 铝棒</p><h2>{current.name}</h2></div><span className="qs-status">{current.status}</span></div><dl className="qs-facts"><div><dt>资料版本</dt><dd>{current.version}</dd></div><div><dt>适用检验单</dt><dd>JY-2026-036</dd></div><div><dt>责任岗位</dt><dd>{current.owner}</dd></div></dl><div className="qs-items"><strong>{current.name} · 检查项目</strong><ul>{current.items.map(item=><li key={item}>{item}</li>)}</ul></div><div className="qs-check"><strong>待核事项</strong><p>{current.check}</p></div><div className="qs-related"><strong>查看样品与测量记录</strong><p>查看样品记录与逐项实测值。</p><a href="#inspection-samples-demo">查看样品与测量 →</a><a href="#inspection-retest-demo">查看初测与复测 →</a><small>各页面按单号分别打开对应记录，不会自动带入本批标准。</small></div><a href="#quality-journey">查看来料质量跟进 <span aria-hidden="true">→</span></a></section></div></main>;
}
