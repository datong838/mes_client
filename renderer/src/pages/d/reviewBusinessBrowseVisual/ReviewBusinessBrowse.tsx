// @ts-nocheck — 视觉稿移植（九十五节）
import roleViews from '../roleTaskHomeVisual/roleViews.json';
import React, { useState } from 'react';
import './reviewBusinessBrowse.css';

const groups=[
 {name:'销售与订单',description:'客户需求、报价、订单与交付',links:[['客户需求','#sales-demand-demo'],['报价填写','#quote-entry-demo'],['订单分批安排','#order-batch-planning-demo'],['订单跟进','#order-journey'],['订单业务路线','#review-order-walkthrough']]},
 {name:'工程与生产',description:'产品工程、排产与现场生产',links:[['工程工作路线','#engineering-task-route'],['排程方案','#schedule-review-demo'],['现场报工草稿','#work-report-demo'],['生产跟进','#production-journey'],['工厂业务路线','#review-factory-walkthrough']]},
 {name:'质量',description:'来料检验、质量处理与复核',links:[['质量跟进','#quality-journey'],['检验复测记录','#inspection-retest-demo'],['质量工作路线','#quality-task-route'],['来料岗位知识','#knowledge-task-demo']]},
 {name:'采购与委外',description:'采购申请、供应商交付和委外加工',links:[['采购申请','#purchase-request-demo'],['供应商报价比较','#purchase-quote-compare-demo'],['委外协议','#subcontract-agreement-demo'],['采购跟进','#purchase-journey'],['采购到委外路线','#review-purchase-subcontract'],['委外加工','#subcontract-journey']]},
 {name:'仓储与物流',description:'收货、库存、发货与运输',links:[['仓储跟进','#warehouse-journey'],['盲盘填写','#blind-stocktake-demo'],['库存工作区','#inventory'],['运输交付','#transport-delivery']]},
 {name:'模具',description:'模具资料、交接与维护',links:[['模具跟进','#tooling-journey'],['试模记录','#mold-trial-demo'],['模具资料','#tooling'],['借还交接','#tooling-custody']]},
 {name:'财务',description:'结算、发票、收付款及费用',links:[['财务工作路线','#finance-task-route'],['结算跟进','#settlement-journey'],['费用核对','#expense-review-demo'],['收款核销预览','#payment-allocation-demo'],['费用工作区','#expenses']]},
 {name:'人员',description:'人员资料、工资和工作事项',links:[['人员跟进','#people-journey'],['人员资料','#people'],['工资来源核对','#payroll-sources-demo'],['工资草算','#payroll-calculation']]},
 {name:'设备与能源',description:'设备保养维修与能源计量',links:[['设备维修跟进','#maintenance-journey'],['设备维修路线','#review-equipment-walkthrough'],['换表读数','#meter-replacement-demo'],['能源跟进','#energy-journey']]},
 {name:'文件与知识',description:'文件审阅、岗位知识及报表',links:[['文件与知识跟进','#document-journey'],['文件修订','#document-review-demo'],['知识文章草稿','#wiki-draft-demo'],['报表预览','#report-output-review-demo']]},
 {name:'经营管理',description:'经营指标、交付风险和改进措施',links:[['经营跟进','#improvement-journey'],['交付风险','#management-delivery-risk-demo'],['改进措施与验证','#improvement-verify-demo'],['经营指标','#management-metrics-demo']]},
];
const workspacesById = new Map(
 [...roleViews.roles.flatMap(role=>role.pages),...roleViews.unassignedPages]
  .map(page=>[page.id,page])
);
const workspaces=[...workspacesById.values()].sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));

export default function ReviewBusinessBrowse({onBack}){
 const [query,setQuery]=useState('');
 const text=query.trim().toLowerCase();
 const matchingWorkspaces=workspaces.filter(page=>[page.id,page.name].some(value=>value.toLowerCase().includes(text)));
 const visible=groups.filter(group=>[group.name,group.description,...group.links.map(link=>link[0])].some(value=>value.toLowerCase().includes(text)));
 return <main className="review-business-browse"><header className="rbb-head"><div><p>业务画面 / 浏览</p><h1>按业务浏览</h1><span>选择业务，直接进入相关工作页面。</span></div><button type="button" onClick={()=>onBack?onBack():window.location.hash='#review-portal'}>返回浏览首页</button></header>
 <div className="rbb-intro"><p>按业务分类进入对应工作页面；页面使用业务资料，不代表真实业务数据，进入工作区后需重新选择要办理的单据。</p><label>查找业务<input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="搜索业务或页面名称" /></label></div>
 <div className="rbb-heading"><h2>业务分类</h2><div className="rbb-result"><span role="status">{text?`“${query.trim()}”：找到 ${visible.length} 类`:`全部 ${visible.length} 类`}</span>{text&&<button type="button" onClick={()=>setQuery('')}>查看全部</button>}</div></div>{visible.length?<section className="rbb-grid">{visible.map(group=><article className="rbb-card" key={group.name}><h3>{group.name}</h3><p>{group.description}</p><div>{group.links.filter(([label])=>!text||group.name.toLowerCase().includes(text)||group.description.toLowerCase().includes(text)||label.toLowerCase().includes(text)).map(([label,href])=><a key={href} href={href}>{label}<span aria-hidden="true">→</span></a>)}</div></article>)}</section>:<div className="rbb-empty"><strong>没有找到相关业务分类</strong><p>试试其他名称，或清除搜索查看全部分类。</p><button type="button" onClick={()=>setQuery('')}>清除搜索</button></div>}
 <details className="rbb-workspace-directory" open={Boolean(text)||undefined}>
  <summary>全部工作区目录 · {matchingWorkspaces.length} / {workspaces.length}</summary>
  {matchingWorkspaces.length?<ul>{matchingWorkspaces.map(page=><li key={page.id}>
   <a href={page.href}>{page.name}</a><small>{page.id}</small>
  </li>)}</ul>:<p role="status">没有匹配的工作区。</p>}
 </details>
 </main>;
}
