// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useMemo,useState,useEffect} from 'react';
import {useWorkspaceState,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';
import roles from '../roleTaskHomeVisual/roleViews.json';
import labels from '../roleTaskHomeVisual/businessEntryLabels.json';
import {useHandoffFacts, buildHandoffs} from '../collaborationVisual/handoffFacts';
import './taskSearch.css';

const entries=Object.values(roles.roles.reduce((all,role)=>{role.pages.forEach(page=>{const key=page.href.replace(/^#/,'');const label=labels[key]||{};if(!all[key])all[key]={key,name:page.name,href:page.href,description:label.description||'查看工作区和办理事项',action:label.action||'进入工作区',roles:[]};all[key].roles.push(role.name);});return all;},{}));
entries.push({key:'purchase-task-route',name:'采购办理路线',href:'#purchase-task-route',description:'查看采购需求、采购单和收货环节。',action:'查看采购路线',roles:['采购员','采购主管/委外协调']});
entries.push({key:'subcontract-journey',name:'委外加工跟进',href:'#subcontract-journey',description:'查看加工安排、发出、分次回收和检验。',action:'查看委外加工跟进',roles:['采购员','采购主管/委外协调','收货员/仓管']});
entries.push({key:'supplier-comparison',name:'供应商报价比较',href:'#supplier-comparison',description:'比较供应商报价和预计到货时间。',action:'查看报价比较',roles:['采购员','采购主管/委外协调']});
entries.push({key:'purchase-journey',name:'采购到货跟进',href:'#purchase-journey',description:'查看采购申请、采购单、到货收货和来料检验。',action:'查看采购跟进',roles:['采购员','采购主管/委外协调','收货员/仓管']});
entries.push({key:'quality-task-route',name:'检验与处置路线',href:'#quality-task-route',description:'查看检验标准、采样测量和质量处置环节。',action:'查看质量路线',roles:['检验员/化验员','质量负责人']});
entries.push({key:'quality-disposition-preview',name:'质量处置建议',href:'#quality-disposition-preview',description:'预览待处理批次的处理方式和交接。',action:'查看处置建议',roles:['检验员/化验员','质量负责人']});
entries.push({key:'quality-journey',name:'来料质量与处置跟进',href:'#quality-journey',description:'查看检验、隔离、质量处置和库存核对环节。',action:'查看质量跟进',roles:['检验员/化验员','质量负责人','收货员/仓管']});
entries.push({key:'complaint-journey',name:'客户问题与整改跟进',href:'#complaint-journey',description:'查看客户反馈、质量调查、整改措施和后续沟通。',action:'查看客户问题跟进',roles:['客服跟单','检验员/化验员','质量负责人']});
entries.push({key:'quality-scope',name:'免检与件质量',href:'#quality-scope',description:'查看免检范围、生产单和单件质量资料。',action:'查看质量资料',roles:['检验员/化验员','质量负责人']});
entries.push({key:'mobile-inspection',name:'检验任务',href:'#mobile-inspection',description:'查看待检批次、数量和检验标准。',action:'查看检验任务',roles:['检验员/化验员','质量负责人']});
entries.push({key:'cost-comparison',name:'成本方案对比',href:'#cost-comparison',description:'查看材料、能源和人工费用的构成差异。',action:'查看成本对比',roles:['财务主管/成本会计']});
entries.push({key:'receivable-preview',name:'收款跟进',href:'#receivable-preview',description:'查看应收、已收和待跟进金额。',action:'查看收款跟进',roles:['结算会计','出纳','财务主管/成本会计']});
entries.push({key:'expense-preview',name:'费用申请',href:'#expense-preview',description:'填写并预览费用类别、金额和用途。',action:'查看费用申请',roles:['结算会计','出纳','财务主管/成本会计']});
entries.push({key:'finance-task-route',name:'结算与收付款路线',href:'#finance-task-route',description:'查看结算、发票、收付款和核销环节。',action:'查看财务路线',roles:['结算会计','出纳','财务主管/成本会计']});
entries.push({key:'settlement-journey',name:'销售结算与收款跟进',href:'#settlement-journey',description:'查看结算资料、发票、收款和核销环节。',action:'查看结算跟进',roles:['结算会计','出纳','财务主管/成本会计']});
entries.push({key:'transport-preview',name:'运输与签收',href:'#transport-preview',description:'查看运输、签收和差异核对情形。',action:'查看运输签收',roles:['发货员/物流调度','收货员/仓管']});
entries.push({key:'warehouse-journey',name:'库存与交付跟进',href:'#warehouse-journey',description:'查看库存、盘点、发货和运输环节。',action:'查看库存与交付跟进',roles:['收货员/仓管','发货员/物流调度']});
entries.push({key:'warehouse-task-route',name:'仓储办理路线',href:'#warehouse-task-route',description:'查看收货、库存和发货环节。',action:'查看仓储路线',roles:['收货员/仓管','发货员/物流调度']});
entries.push({key:'mobile-receiving',name:'到货收货',href:'#mobile-receiving',description:'查看收货单、供应商和到货数量。',action:'查看到货收货',roles:['收货员/仓管']});
entries.push({key:'device-sync',name:'设备与数据同步',href:'#device-sync',description:'查看现场终端连接和待同步记录。',action:'查看终端状态',roles:['维修员/设备主管','能源管理员']});
entries.push({key:'energy-allocation-preview',name:'能源用量分摊',href:'#energy-allocation-preview',description:'查看各车间的电力用量分摊。',action:'查看用量分摊',roles:['能源管理员']});
entries.push({key:'energy-journey',name:'能源读数与用量跟进',href:'#energy-journey',description:'查看计量读数、能源分摊、成本资料和经营指标。',action:'查看能源跟进',roles:['能源管理员','财务主管/成本会计','厂长/经营管理']});
entries.push({key:'cutting-preview',name:'切割方案',href:'#cutting-preview',description:'查看型材长度和切割方案安排。',action:'查看切割方案',roles:['产品工程师','工艺负责人']});
entries.push({key:'engineering-change-preview',name:'工程规格变更对比',href:'#engineering-change-preview',description:'对比产品规格调整前后的内容。',action:'查看工程变更',roles:['产品工程师','工艺负责人']});
entries.push({key:'engineering-task-route',name:'产品工程办理路线',href:'#engineering-task-route',description:'查看客户工程、产品规格和工艺用料环节。',action:'查看工程路线',roles:['产品工程师','工艺负责人']});
entries.push({key:'people-task-route',name:'人事薪资办理路线',href:'#people-task-route',description:'查看人员资料、薪资计算和结算环节。',action:'查看人事薪资路线',roles:['人事/薪资专员']});
entries.push({key:'payslip-preview',name:'工资明细',href:'#payslip-preview',description:'查看工资构成和疑问预览。',action:'查看工资明细',roles:['人事/薪资专员']});
entries.push({key:'people-journey',name:'人员与薪资跟进',href:'#people-journey',description:'查看员工、工资草算和工资结算环节。',action:'查看人员薪资跟进',roles:['人事/薪资专员']});
entries.push({key:'document-task-route',name:'文件与知识办理路线',href:'#document-task-route',description:'查看文件审阅、知识文章与受控输出环节。',action:'查看文件路线',roles:['文控员/审阅人']});
entries.push({key:'report-preview',name:'报表预览',href:'#report-preview',description:'查看库存明细和生产日报内容。',action:'查看报表',roles:['文控员/审阅人']});
entries.push({key:'document-journey',name:'文件与岗位知识跟进',href:'#document-journey',description:'查看文件审阅、知识文章、本人阅读和受控输出。',action:'查看文件知识跟进',roles:['文控员/审阅人']});
entries.push({key:'equipment-task-route',name:'设备与能源办理路线',href:'#equipment-task-route',description:'查看设备、维修、能源读数和终端同步。',action:'查看设备路线',roles:['维修员/设备主管','能源管理员']});
entries.push({key:'tooling-task-route',name:'模具办理路线',href:'#tooling-task-route',description:'查看模具资料、交接与维修环节。',action:'查看模具路线',roles:['模具管理员']});
entries.push({key:'management-task-route',name:'经营查看与跟进',href:'#management-task-route',description:'查看经营指标、改进事项、风险和报表。',action:'查看经营路线',roles:['厂长/经营管理']});
entries.push({key:'fund-plan-preview',name:'资金计划',href:'#fund-plan-preview',description:'查看预计收款、付款和计划差额。',action:'查看资金计划',roles:['厂长/经营管理']});
entries.push({key:'improvement-journey',name:'经营风险与改进跟进',href:'#improvement-journey',description:'查看经营指标、改进措施和效果验证。',action:'查看经营改进跟进',roles:['厂长/经营管理']});
entries.push({key:'operations-board',name:'经营与生产概览',href:'#operations-board',description:'查看生产、发货、待检和设备事项。',action:'查看经营概览',roles:['厂长/经营管理']});
entries.push({key:'rule-comparison',name:'规则调整',href:'#rule-comparison',description:'对比现行规则与拟调整草稿。',action:'查看规则调整',roles:['系统管理员']});
entries.push({key:'admin-task-route',name:'系统管理工作路线',href:'#admin-task-route',description:'查看账号、主资料、规则和终端工作区。',action:'查看系统管理路线',roles:['系统管理员']});
entries.push({key:'production-task-route',name:'生产任务与现场报工',href:'#production-task-route',description:'查看生产计划、派工任务和报工环节。',action:'查看生产任务路线',roles:['计划员','生产主管','班组长','操作工']});
entries.push({key:'report-correction-preview',name:'报工数量更正对比',href:'#report-correction-preview',description:'对比原报工与拟更正数量。',action:'查看报工更正',roles:['生产主管','班组长']});
entries.push({key:'correction-journey',name:'生产记录差异跟进',href:'#correction-journey',description:'查看报工差异、质量核对与后续处理。',action:'查看记录差异',roles:['生产主管','班组长','质量负责人']});
entries.push({key:'session-preview',name:'登录与岗位选择',href:'#session-preview',description:'查看登录、工厂与岗位选择页面。',action:'查看登录页面',roles:['计划员','生产主管','检验员/化验员','收货员/仓管']});
entries.push({key:'planning-comparison',name:'排程方案比较',href:'#planning-comparison',description:'比较各排程方案的设备与时间安排。',action:'查看排程方案',roles:['计划员','生产主管']});
entries.push({key:'planning-journey',name:'齐套与排程跟进',href:'#planning-journey',description:'查看物料准备、排程、派工和余量。',action:'查看齐套与排程',roles:['计划员','生产主管']});
entries.push({key:'production-journey',name:'生产单跟进',href:'#production-journey',description:'查看生产单的计划、现场与报工进度。',action:'查看生产单跟进',roles:['计划员','生产主管','班组长','操作工']});
entries.push({key:'shop-floor',name:'现场生产任务',href:'#shop-floor',description:'查看生产单、工序、设备和报工数量。',action:'查看现场任务',roles:['班组长','操作工']});
entries.push({key:'sales-risk-overview',name:'订单履约风险与交接',href:'#sales-risk-overview',description:'查看交期、生产准备和结算跟进事项。',action:'查看履约风险',roles:['销售业务员','客服跟单','销售主管']});
entries.push({key:'order-change-preview',name:'订单交期变更对比',href:'#order-change-preview',description:'对比第二批交付数量和交期的调整建议。',action:'查看交期变更',roles:['销售业务员','客服跟单','销售主管']});
entries.push({key:'order-outcome',name:'订单交付结果与历史',href:'#order-outcome',description:'查看分批交付结果、历史和待确认事项。',action:'查看交付结果',roles:['销售业务员','客服跟单','销售主管']});
entries.push({key:'order-preparation',name:'订单交付准备',href:'#order-preparation',description:'查看订单、工程资料、物料与发货准备。',action:'查看交付准备',roles:['销售业务员','客服跟单','销售主管']});
entries.push({key:'order-journey',name:'销售订单跟进',href:'#order-journey',description:'查看销售订单、生产计划和发货环节。',action:'查看订单跟进',roles:['销售业务员','客服跟单','销售主管']});
// 2026-12-11 Q73：原来这里按 5 个编造单号写死交期分档（今日到期 / 3 天内 / 已逾期 / 本月内）。
// 改为按单据真实 due_at 与当前时间算（handoffFacts.dueBucket）；其余单据无交期字段就写「未登记交期」。
const dueOptions=['全部交期','已逾期','今日到期','3 天内','本月内','本月之后','未登记交期'];
export default function TaskSearch(){
 const navigate=useWorkspaceNavigationState();
 const facts=useHandoffFacts();
 const handoffs=useMemo(()=>buildHandoffs(facts),[facts]);
 const openHandoff=id=>{
  navigate('handoff-filter','全部事项');
  navigate('handoff-query',id);
  navigate('handoff-selected',id);
  navigate('handoff-perspective','receive');
 };
 const [due,setDue]=useWorkspaceState('task-search-due','全部交期');
 const [query,setQuery]=useWorkspaceState('task-search-query',''),[role,setRole]=useWorkspaceState('task-search-role','全部岗位'),[kind,setKind]=useWorkspaceState('task-search-kind','工作区');
 const [category,setCategory]=useWorkspaceState('task-search-category','全部状态');const categories=[...new Set(handoffs.map(item=>item.category).filter(Boolean))];
 const [recent,setRecent]=useWorkspaceState('task-search-recent',[]);const [recentOnly,setRecentOnly]=useWorkspaceState('task-search-recent-only',false);const remember=item=>setRecent(previous=>[item.key,...previous.filter(key=>key!==item.key)].slice(0,4));const recentEntries=recent.map(key=>entries.find(item=>item.key===key)).filter(Boolean); const [visibleCount,setVisibleCount]=useState(12);
 useEffect(()=>setVisibleCount(12),[query,role,kind,category,recentOnly]);
 const results=useMemo(()=>{const term=query.trim().toLocaleLowerCase();return entries.filter(item=>(!recentOnly||recent.includes(item.key))&&(role==='全部岗位'||item.roles.includes(role))&&[item.name,item.description,item.action,...item.roles].some(value=>value.toLocaleLowerCase().includes(term)));},[query,role,recentOnly,recent]);
 const documents=useMemo(()=>{const term=query.trim().toLocaleLowerCase();return handoffs.filter(item=>(category==='全部状态'||item.category===category)&&(due==='全部交期'||item.due===due)&&[item.id,item.document,item.title,item.from,item.to].some(value=>value.toLocaleLowerCase().includes(term)));},[query,category,due,handoffs]);
 return <main className="find-work"><header><div><p>我的工作 / 查找工作区</p><h1>查找工作区与任务</h1><span>按业务名称查找工作区，或按单号查找交接中的单据。</span></div><a className="find-back" href="#workbench">返回我的工作</a></header>
 <nav className="find-tabs" aria-label="查找范围">{['工作区','交接单据'].map(name=><button key={name} type="button" aria-pressed={kind===name} onClick={()=>setKind(name)}>{name}</button>)}</nav>
 <section className="find-controls"><label>查找内容<input autoFocus value={query} onChange={event=>setQuery(event.target.value)} placeholder={kind==='工作区'?'例如：采购、报工、报价':'例如：交接编号、生产单或收货批次'}/></label>{kind==='工作区'&&<label>岗位<select value={role} onChange={event=>setRole(event.target.value)}><option>全部岗位</option>{roles.roles.map(item=><option key={item.id}>{item.name}</option>)}</select></label>}{kind==='交接单据'&&<label>交接状态<select value={category} onChange={event=>setCategory(event.target.value)}><option>全部状态</option>{categories.map(name=><option key={name}>{name}</option>)}</select></label>}{kind==='交接单据'&&<label>交期<select value={due} onChange={event=>setDue(event.target.value)}><option>全部交期</option>{dueOptions.slice(1).map(name=><option key={name}>{name}</option>)}</select></label>}{query&&<button type="button" onClick={()=>setQuery('')}>清除搜索</button>}{(query||(kind==='工作区'?(role!=='全部岗位'||recentOnly):(category!=='全部状态'||due!=='全部交期')))&&<button type="button" onClick={()=>{setQuery('');if(kind==='工作区'){setRole('全部岗位');setRecentOnly(false);}else{setCategory('全部状态');setDue('全部交期');}}}>恢复全部结果</button>}<div className="find-suggestions"><span>常用查找</span>{['采购','报工','报价','质量','库存'].map(word=><button type="button" key={word} onClick={()=>setQuery(word)}>{word}</button>)}</div></section>
 {kind==='工作区'&&<div className="find-recent-filter"><label><input type="checkbox" checked={recentOnly} onChange={event=>setRecentOnly(event.target.checked)}/> 只看最近查看</label>{recentEntries.length>0&&<button type="button" onClick={()=>{setRecent([]);setRecentOnly(false);}}>清除最近查看</button>}</div>}{kind==='工作区'&&!query&&recentEntries.length>0&&<section className="find-recent"><strong>最近查看</strong><div>{recentEntries.map(item=><a key={item.key} href={item.href} onClick={()=>remember(item)}>{item.name} →</a>)}</div></section>}{kind==='工作区'?<section className="find-results"><header><div><h2>工作区和办理入口</h2><p aria-live="polite">共 {results.length} 条</p></div><small>进入后核对单据并办理，完成后可返回本页继续查找</small></header><div className="si-table-wrap"><table className="si-table"><thead><tr><th>工作区</th><th>办理内容</th><th>相关岗位</th><th>操作</th></tr></thead><tbody>{results.slice(0,visibleCount).map(item=><tr key={item.key}><td data-label="工作区"><strong>{item.name}</strong></td><td data-label="办理内容">{item.description}</td><td data-label="相关岗位">{item.roles.join('、')}</td><td data-label="操作"><a className="si-link" href={item.href} onClick={()=>remember(item)}>{item.action} →</a></td></tr>)}</tbody></table></div>{results.length>visibleCount&&<button className="find-more" type="button" onClick={()=>setVisibleCount(count=>count+12)}>查看更多工作区（剩余 {results.length-visibleCount} 条）</button>}{!results.length&&<div className="si-empty"><strong>当前条件下没有工作区</strong><button type="button" onClick={()=>{setQuery('');setRole('全部岗位');setRecentOnly(false);}}>清除条件</button></div>}</section>:<section className="find-results"><header><div><h2>交接中的单据</h2><p aria-live="polite">共 {documents.length} 条</p></div><small>先查看交接详情，再进入接收岗位的工作区</small></header><div className="si-table-wrap"><table className="si-table"><thead><tr><th>单据号</th><th>交接事项</th><th>交出 / 当前办理</th><th>操作</th></tr></thead><tbody>{documents.slice(0,visibleCount).map(item=><tr key={item.id}><td data-label="单据号"><strong>{item.document}</strong></td><td data-label="交接事项">{item.title} · {item.category}</td><td data-label="交出 / 当前办理">{item.id} · {item.from} → {item.to}</td><td data-label="操作"><a className="si-link" href="#collaboration" onClick={()=>openHandoff(item.id)}>查看交接详情 →</a></td></tr>)}</tbody></table></div>{documents.length>visibleCount&&<button className="find-more" type="button" onClick={()=>setVisibleCount(count=>count+12)}>查看更多单据（剩余 {documents.length-visibleCount} 条）</button>}{!documents.length&&<div className="si-empty"><strong>当前条件下没有单据</strong><button type="button" onClick={()=>{setQuery('');setCategory('全部状态');setDue('全部交期');}}>清除条件</button></div>}</section>}
 </main>;
}
