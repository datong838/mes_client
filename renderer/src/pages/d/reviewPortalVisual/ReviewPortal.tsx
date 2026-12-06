// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import './reviewPortal.css';

const entries=[
 {tag:'业务流程',title:'销售与工厂',description:'从客户需求、工程和计划，到生产、质量、采购及仓储。',href:'#review-production-index',action:'浏览业务画面'},
 {tag:'业务支持',title:'财务与管理',description:'查看模具、财务、人事、设备、能源、知识及经营画面。',href:'#review-support-index',action:'浏览支持画面'},
 {tag:'角色体验',title:'岗位工作台',description:'切换岗位，查看各岗位的任务入口与工作台。',href:'#session-preview',action:'查看岗位入口'},
 {tag:'岗位待办',title:'查看任务与协作',description:'按状态查看销售、仓储和质量的待办任务。',href:'#role-todo-browse-demo',action:'查看岗位待办'},
 {tag:'待办筛选',title:'查找待办任务',description:'按任务状态和单号查找，查看任务并恢复筛选。',href:'#task-filter-recovery-workspace',action:'查找待办任务'},
 {tag:'来料交接',title:'采购仓储质量接力',description:'按岗位查看来料到检验的交接画面。',href:'#incoming-handoff-route-demo',action:'查看来料接力'},
 {tag:'岗位浏览',title:'按岗位浏览',description:'从销售、仓储、质量、财务等岗位进入工作画面。',href:'#review-role-browse',action:'查看岗位画面'},
 {tag:'业务阶段',title:'按阶段浏览',description:'按接单、生产、供应与经营阶段查看业务路线。',href:'#review-stage-browse',action:'查看业务阶段'},
 {tag:'业务路线',title:'按路线查看',description:'按订单、工厂、委外、薪资、设备与能源路线浏览各岗位页面。',href:'#review-walkthrough',action:'查看业务路线'},
 {tag:'业务导航',title:'按业务查找',description:'搜索采购、仓储、模具、财务、人员和设备等工作画面。',href:'#review-business-browse',action:'查找业务画面'},
 {tag:'交互状态',title:'查看页面状态',description:'查看收货页面的加载、空数据、异常和待确认状态。',href:'#interface-states-demo',action:'查看页面状态'},
 {tag:'多端体验',title:'不同工作场景',description:'查看桌面、网页、现场、移动、经营与终端的工作画面。',href:'#endpoint-overview',action:'查看多端体验'},
 {tag:'设计基础',title:'界面与交互',description:'查看状态、表格、附件、版本和设备反馈。',href:'#design-overview',action:'查看界面与交互'},
];
export default function ReviewPortal(){const [category,setCategory]=useState('全部');const groups={业务:['业务流程','业务支持','来料交接','业务阶段','业务路线','业务导航'],岗位任务:['角色体验','岗位待办','待办筛选','岗位浏览'],界面多端:['交互状态','多端体验','设计基础']};const visible=entries.filter(item=>category==='全部'||groups[category].includes(item.tag));return <main className="review-portal">
 <header><div><p>MRP / MES · 产品浏览</p><h1>产品界面浏览</h1><span>按业务、岗位或工作场景，进入对应工作页面。</span></div><a href="#workbench">进入我的工作</a></header>
 <section className="rportal-intro"><div><small>按业务查看</small><h2>从业务工作出发，查看对应页面</h2><p>按业务环节查看单据、状态与主要操作，便于各岗位协同办理。</p></div><div><strong>使用说明</strong><p>各页面按业务环节组织，进入后选择要查看的单据与状态。</p></div></section>
 <div className="rportal-heading"><div><h2>选择浏览内容</h2><p>可从业务、岗位、流程或使用场景进入。</p></div><span>业务与岗位</span></div>
 <nav className="rportal-categories" aria-label="内容类型">{['全部','业务','岗位任务','界面多端'].map(name=><button type="button" key={name} aria-pressed={category===name} onClick={()=>setCategory(name)}>{name}</button>)}</nav><p className="rportal-count" role="status">显示 {visible.length} 个入口</p><section className="rportal-grid">{visible.map(item=><article key={item.title}><small>{item.tag}</small><h3>{item.title}</h3><p>{item.description}</p><a href={item.href}>{item.action} <span aria-hidden="true">→</span></a></article>)}</section>
 <div className="rportal-heading"><div><h2>从具体工作开始</h2><p>直接查看近期补充的业务画面。</p></div></div>
 <section className="rportal-grid">
  <article><small>销售报价</small><h3>客户需求与报价</h3><p>试填报价数量、价格，查看客户需求与报价画面。</p><a href="#quote-entry-demo">查看报价画面 →</a></article>
  <article><small>采购与供应</small><h3>采购需求与供应商交期</h3><p>查看需求分配、采购单审核与分批到货跟进。</p><a href="#purchase-journey">查看采购跟进 →</a></article>
  <article><small>质量与客诉</small><h3>来料检验与质量跟进</h3><p>查看采样测量、异常处置和客诉措施验证。</p><a href="#quality-journey">查看质量跟进 →</a></article>
  <article><small>生产现场</small><h3>生产安排与现场任务</h3><p>查看生产计划、任务安排和现场记录画面。</p><a href="#production-journey">查看生产跟进 →</a></article>
  <article><small>财务结算</small><h3>结算与发票核对</h3><p>按发货批次查看结算来源，并对照发票金额。</p><a href="#settlement-journey">查看结算跟进 →</a></article>
  <article><small>采购与委外</small><h3>加工协议与回收</h3><p>查看加工协议、分次回收和费用交接。</p><a href="#subcontract-journey">查看委外跟进 →</a></article>
  <article><small>仓储与交付</small><h3>移动收货与发运</h3><p>查看收货、拣货、运输与签收画面。</p><a href="#warehouse-journey">查看仓储跟进 →</a></article>
  <article><small>人员与薪资</small><h3>任职、工资与本人疑问</h3><p>查看各岗位的工作页面和工资核对。</p><a href="#people-journey">查看人员跟进 →</a></article>
 </section>
 <p className="rportal-foot">页面使用业务资料，用于界面预览，不代表真实业务数据或线上办理结果。</p>
 </main>}
