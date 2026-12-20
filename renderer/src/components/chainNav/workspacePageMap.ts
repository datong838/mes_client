// @ts-nocheck — 视觉稿原样移植（七十六节）：类型放宽，行为以视觉稿为准
// 页签 ↔ 链上工作区段：逐项对照 workspaceFlowData.js 的现行页签标题与
// workspaceDutyBriefs.js 已登记的 56 个工作区职责名称，按业务语义登记，不改写业务结论。
// 一个工作区段可以覆盖多个页签（同段多页）：页级顺序由 A 本域办理流程负责，
// B 业务链定位只按工作区段高亮。数组顺序决定该段的代表页，即点击链路节点进入的页面。
// 未单列工作区的分支 / 横向衔接页（BUY-04 废铝换棒、FIN-07 费用报销、ENG 工序参数、
// 配置规则草稿等）按其所属链的 branches / support 归并到同一工作区段。
export const domainTabWorkspaces={
 planning:[
  ['production-sources','PLN-01'],
  ['planning','PLN-02'],
  ['production-plan-intake','PLN-02'],
  ['dispatch-commitments','PLN-03'],
  ['production-remainder','PLN-04']
 ],
 configuration:[
  ['master-imports','ADM-02'],
  ['rule-drafts','ADM-02'],
  ['quality-policy-materials','ADM-02'],
  ['terminal-governance','ADM-02'],
  ['configuration-governance','ADM-03']
 ],
 reports:[
  ['management-overview','MGT-01'],
  ['improvement-cases','MGT-02'],
  ['price-risk-plan','MGT-03'],
  ['controlled-output','DOC-03']
 ],
 'document-review':[
  ['document-review','DOC-01'],
  ['knowledge-wiki','DOC-02'],
  ['controlled-output','DOC-03']
 ],
 'customer-demand':[
  ['customer-demand','SAL-01'],
  ['quotation','SAL-02'],
  ['sales-orders','SAL-03'],
  ['order-lifecycle','SAL-04'],
  ['customer-engineering','SAL-05'],
  ['sales-handoff','SAL-06']
 ],
 'product-specification':[
  ['product-specification','ENG-01'],
  ['engineering-bundle','ENG-02'],
  ['engineering-parameters','ENG-02'],
  ['engineering-change','ENG-03']
 ],
 people:[
  ['people','HR-01'],
  ['payroll-calculation','HR-02'],
  ['payroll-settlement','HR-03']
 ],
 procurement:[
  ['procurement','BUY-01'],
  ['purchase-order','BUY-02'],
  ['subcontracting','BUY-03'],
  ['material-conversion','BUY-03']
 ],
 quality:[
  ['inspection-standards','QLT-01'],
  ['inspection','QLT-02'],
  ['quality','QLT-03'],
  ['quality-scope','QLT-03'],
  ['quality-case','QLT-04']
 ],
 finance:[
  ['sales-settlement','FIN-01'],
  ['invoicing','FIN-02'],
  ['payments','FIN-04'],
  ['finance','FIN-03'],
  ['costing','FIN-05'],
  ['expenses','FIN-05'],
  ['period-close','FIN-06']
 ],
 equipment:[
  ['equipment','EQ-01'],
  ['equipment-maintenance','EQ-02'],
  ['equipment-qualification','EQ-03'],
  ['energy-metering','ENE-01'],
  ['energy-allocation','ENE-02']
 ],
 production:[
  ['production','SHOP-01'],
  ['reporting','SHOP-02'],
  ['actual-observation','SHOP-03']
 ],
 tooling:[
  ['tooling','MOLD-01'],
  ['tooling-custody','MOLD-02'],
  ['tooling-lifecycle','MOLD-03']
 ],
 warehouse:[
  ['warehouse','WH-01'],
  ['inventory','WH-02'],
  // 2026-12-20 锚定补登记（R36：散页/账表页不得落域默认段）。
  // 散页/账表页以 exact 条目登记页面级锚（pageIdFor 只做精确匹配，不影响段入口代表页：
  // representativeTabByPageId 取先登记者，WH-02 代表页仍是 inventory）。
  // receipts（材料入库台账 /stock/receipts）挂 WH-02：链定位显示前序=暂收实收、后续=盘点。
  ['receipts','WH-02'],
  ['stocktake','WH-03'],
  ['shipping','WH-04'],
  ['transport-delivery','WH-05'],
  // 2026-12-20 仓储域全域治理方案 §6 D 层散页挂段（此前未映射→落 workbench 显订单主干链，属挂错）：
  // 收货族 → WH-01；领料/用料/辅料/账表族 → WH-02；盘点族 → WH-03；发货/运输族 → WH-04/05。
  ['receiving','WH-01'],
  ['warehouse-receiving','WH-01'],
  ['shop-material-pick','WH-02'],
  ['shop-material-use','WH-02'],
  ['shop-material-pick-draft','WH-02'],
  ['material-requisition','WH-02'],
  ['inventory-reservation','WH-02'],
  ['aux-material','WH-02'],
  ['blind-stocktake','WH-03'],
  ['stocktake-variance','WH-03'],
  ['opening-stocktake','WH-03'],
  ['shipping-pick','WH-04'],
  ['opening-shipment','WH-04'],
  ['transport-handoff','WH-05'],
  ['material-inbound','WH-02'],
  ['material-outbound','WH-02'],
  // 2026-12-20 账表族两页漏登记（用户实测"4 个账表按钮有的有主链节点有的没有"）：
  // /stock/material-flow→route material-flow、/stock/flow-balance→route flow-balance，
  // 此前只登记了 /page/material-stats 的 material-stats，这两页落默认域→主链无高亮。
  // 挂 WH-02 领退段（与材料入库台账 receipts 同段），插在代表页之后不抢 WH-02 代表页。
  ['material-flow','WH-02'],
  ['flow-balance','WH-02'],
  ['material-stats','WH-02'],
  ['stock-ledger','WH-02'],
  ['theoretical-stock','WH-02'],
  ['material-consumption','WH-02'],
  ['material-variance','WH-02'],
  ['material-calendar','WH-02'],
  ['material-substitution','WH-02']
 ]
};

// 两个域首页与某个页签渲染同一份业务内容（现行页签条把二者一起标 aria-current）：
// 域首页是页签的别名，不是独立的第 0 步。登记别名后，页级流程与工作区段都能精确命中。
export const domainHomeAliases={
 configuration:'master-imports',
 reports:'management-overview'
};
export const aliasTabFor=(domainId,route)=>route===domainId?domainHomeAliases[domainId]||null:null;

// 当前页属于链上哪个工作区段；未登记的域（我的工作、账号与访问、协同与消息等）返回 null。
export const pageIdFor=(domainId,route)=>{
 const entries=domainTabWorkspaces[domainId]||[];
 const direct=entries.find(([tab])=>tab===route)?.[1];
 if(direct)return direct;
 const alias=aliasTabFor(domainId,route);
 return alias?entries.find(([tab])=>tab===alias)?.[1]||null:null;
};

// 每个工作区段的代表页：先登记者为该段入口，同段多页不覆盖。
export const representativeTabByPageId=(()=>{
 const map={};
 for(const entries of Object.values(domainTabWorkspaces))
  for(const [tab,pageId] of entries) if(!map[pageId]) map[pageId]=tab;
 return map;
})();

// 页签是否直接落在某条业务链的 pages 上（而非 support / branches 归并段）。
export const isMappedTab=(domainId,route)=>pageIdFor(domainId,route)!==null;
