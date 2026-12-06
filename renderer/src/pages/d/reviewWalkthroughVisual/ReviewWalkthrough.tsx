// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './reviewWalkthrough.css';

const entries=[
 {id:'01',title:'从客户需求到交付结算',desc:'按销售、工程、仓储和财务的顺序查看订单相关画面。',href:'#review-order-walkthrough',link:'查看订单路线'},
 {id:'02',title:'从来料到现场与仓储',desc:'查看采购到货、质量、生产和仓储岗位的工作画面。',href:'#review-factory-walkthrough',link:'查看工厂路线'},
 {id:'03',title:'采购到委外回收',desc:'按采购、直交、回收和费用交接查看工作画面。',href:'#review-purchase-subcontract',link:'查看采购委外路线'},
 {id:'04',title:'从人员任职到本人工资',desc:'查看任职、工资资料、支付核实和本人疑问。',href:'#people-review-walkthrough',link:'查看人员薪资路线'},
 {id:'05',title:'设备维修与复验',desc:'查看设备计划、维修、复验和现场恢复条件。',href:'#review-equipment-walkthrough',link:'查看设备维修路线'},
 {id:'06',title:'能源抄表到成本',desc:'查看换表读数、用量分摊和成本交接。',href:'#energy-review-walkthrough',link:'查看能源路线'},
 {id:'07',title:'质量检验与客户问题',desc:'查看检验标准、样品、处置和客诉措施。',href:'#review-quality-walkthrough',link:'查看质量业务路线'},
 {id:'08',title:'经营风险与改进',desc:'查看经营指标、交付风险、措施和效果验证。',href:'#improvement-journey',link:'查看经营改进路线'},
 {id:'11',title:'模具资格与维护',desc:'查看试模、交接、使用与返修画面。',href:'#review-tooling-walkthrough',link:'查看模具路线'},
 {id:'12',title:'财务结算与收付',desc:'查看结算、发票、收款核销和费用报销画面。',href:'#review-finance-walkthrough',link:'查看财务路线'},
 {id:'09',title:'六端工作体验',desc:'查看桌面、网页、现场、移动、经营与终端的工作画面。',href:'#endpoint-overview',link:'查看多端画面'},
 {id:'10',title:'常用界面与交互',desc:'查看状态提示、表格表单、附件和版本对照。',href:'#design-overview',link:'查看界面与交互'},
];
export default function ReviewWalkthrough(){const [query,setQuery]=useState(''),[category,setCategory]=useState('全部');const text=query.trim().toLowerCase();const visible=entries.filter(item=>(category==='全部'||(category==='业务流程'?!['09','10'].includes(item.id):['09','10'].includes(item.id)))&&[item.title,item.desc,item.link].some(value=>value.toLowerCase().includes(text)));return <main className="review-walkthrough">
 <header><div><p>业务路线 / 浏览</p><h1>业务办理路线</h1><span>选择一条业务路线，按岗位查看对应工作页面。</span></div><a href="#workbench">返回我的工作</a></header>
 <section className="rw-note"><strong>浏览说明</strong><p>按业务路线查看相关工作页面，进入后选择要查看的单据与状态。</p></section>
 <div className="rw-heading"><div><h2>选择业务路线</h2><p>按业务路线进入对应工作区</p></div><span>按路线分类</span></div>
 <nav className="rw-categories" aria-label="业务路线类型">{['全部','业务流程','工作界面'].map(name=><button type="button" key={name} aria-pressed={category===name} onClick={()=>setCategory(name)}>{name}</button>)}</nav><div className="rw-search"><label>查找业务路线<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="输入订单、质量、设备等关键词" /></label><span aria-live="polite">显示 {visible.length} 条路线</span>{query&&<button type="button" onClick={()=>setQuery('')}>清除搜索</button>}</div>
 {visible.length===0&&<div className="rw-empty" role="status"><strong>没有找到相关路线</strong><p>试试其他业务关键词，或调整路线类型。</p></div>}
 <section className="rw-grid">{visible.map(item=><article key={item.id}><small>{item.id} / 业务路线</small><h3>{item.title}</h3><p>{item.desc}</p><a href={item.href}>{item.link} <span aria-hidden="true">→</span></a></article>)}</section>
 <p className="rw-foot">页面使用业务资料，用于界面预览，不代表真实业务数据或线上办理结果。</p>
 </main>}
