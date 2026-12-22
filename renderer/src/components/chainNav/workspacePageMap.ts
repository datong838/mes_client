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
  // 2026-12-21 R19：PLN-02「冻结仿真与排程」的代表页改回域首页 planning（生产单排程 / 冻结仿真与排程）；
  // 此前 production-allocation（安排生产需求，属开工准备段）排在前面，链节点「冻结仿真与排程」点进去落在另一页。
  // F107 复验修复保留：production-allocation 仍登记在 planning 域（段位锚 PLN-02 不丢），只是不再抢代表页。
  ['planning','PLN-02'],
  ['production-plan-intake','PLN-02'],
  ['production-allocation','PLN-02'],
  ['dispatch-commitments','PLN-03'],
  ['production-remainder','PLN-04'],
  // 2026-12-22 G-WH-2 拍板落地：unstarted-demand（未产订单余量，PLN-04 余量族）与 spot-balance（现货平衡，页眉 PL-06 每日供需）
  // 归计划域。未产余量锚 PLN-04（余量重排关闭重开——同族数据源）；现货平衡锚 PLN-01（需求齐套与生产来源——
  // 缺口→明天要补的量，供需平衡属需求来源段；四条数据线下游链接库存/采购/委外/未产余量均为真实路由，已实测）。
  ['unstarted-demand','PLN-04'],
  ['spot-balance','PLN-01']
 ],
 configuration:[
  ['master-imports','ADM-02'],
  ['rule-drafts','ADM-02'],
  ['quality-policy-materials','ADM-02'],
  // N102 R104：terminal-governance 归 ADM-01（账号与权限段——终端治理是账号权限的终端形态）
  ['terminal-governance','ADM-01'],
  ['configuration-governance','ADM-03'],
  // N102：account-access 锚 ADM-01（账号与权限段）
  ['account-access','ADM-01']
 ],
 reports:[
  ['management-overview','MGT-01'],
  ['improvement-cases','MGT-02'],
  ['price-risk-plan','MGT-03'],
  ['controlled-output','DOC-03'],
  // B105 报表散页补锚（quick-stats=统计小助手归 MGT-01 经营总览）
  ['quick-stats','MGT-01'],
  // B107 X09 挂错链 6 页归位 improvement 链（P3 裁定逐页段位）
  ['management-metrics','MGT-01'],
  ['management-delivery-risk','MGT-02'],
  ['delivery-risk-draft','MGT-02'],
  // B113 复验补登：/order/delivery-risk（交付风险池）渲染 DeliveryRiskDraftPage，
  // 与 delivery-risk-draft 同款同段（MGT-02 交付风险），hash 尾段 delivery-risk 单独登记。
  ['delivery-risk','MGT-02'],
  ['improvement-verification-draft','MGT-02'],
  ['aluminium-exposure','MGT-03'],
  ['fund-plan-compare','MGT-03']
 ],
 'document-review':[
  ['document-review','DOC-01'],
  ['knowledge-wiki','DOC-02'],
  ['controlled-output','DOC-03'],
  // B111 X12 补 4 锚（P2 裁定 A：知识三页 DOC-02 岗位知识库段；修订草稿 DOC-01 文件修订与审阅段）
  ['knowledge-task','DOC-02'],
  ['knowledge-scope','DOC-02'],
  ['knowledge-article-draft','DOC-02'],
  ['document-revision-draft','DOC-01'],
  // F106 文档族 3 页合并「文件与知识跟进」：/documents/ 3 路由尾段锚（文件旅程/任务路线 DOC-01，岗位知识 DOC-02）
  ['journey','DOC-01'],
  ['knowledge','DOC-02'],
  ['task-route','DOC-01'],
  // F112 V2：企业服务锚 SVC-01（platform 链 support 段）
  ['customer-service','SVC-01']
 ],
 'customer-demand':[
  ['customer-demand','SAL-01'],
  ['quotation','SAL-02'],
  ['sales-orders','SAL-03'],
  ['order-lifecycle','SAL-04'],
  ['customer-engineering','SAL-05'],
  ['sales-handoff','SAL-06'],
  // B113 复验发现补锚：/order/ 交付族 4 页合并后 hash 尾段（outcome/batch-planning/link-audit/change-preview）
  // 未登记 → cur 落空。方案 §4：交付族锚 SAL-03（订单与分批交付段）。delivery-risk 挂 MGT-02（B107 已定）。
  ['outcome','SAL-03'],
  ['batch-planning','SAL-03'],
  ['link-audit','SAL-03'],
  ['change-preview','SAL-03'],
  // 2026-12-22 G-WH-2 拍板落地：order-calendar（订单日历，订单交期视角）与 order-transfer（订单替代交付，原菜单名「调拨订单」2026-12-22 更名；页眉 SL-04 交付承诺）
  // 归客户与需求域。日历是全链视图不占段位，锚 SAL-03（订单与批次交付——交期看板挂在交付段）；
  // 替代交付锚 SAL-04（变更影响与生命周期——改用库存/替代规格交付属变更分支，与 order-lifecycle 同段不抢代表页）。
  ['order-calendar','SAL-03'],
  ['order-transfer','SAL-04']
 ],
 'product-specification':[
  ['product-specification','ENG-01'],
  ['engineering-bundle','ENG-02'],
  ['engineering-parameters','ENG-02'],
  ['engineering-change','ENG-03'],
  // F110 工程族 3 散页合并锚（/engineering/* 真实路由）——客户工程档案/排模号版本 ENG-01，工程任务路线 ENG-02
  ['customer-products','ENG-01'],
  ['engineering-task-route','ENG-01'],
  ['design-versions','ENG-01'],
  ['task-route','ENG-02']
 ],
 people:[
  ['people','HR-01'],
  ['payroll-calculation','HR-02'],
  ['payroll-settlement','HR-03'],
  // B105 special 补锚（people-journey 归 HR-01；人事散页同段）
  ['people-journey','HR-01'],
  ['personnel-history','HR-01'],
  // F109 复验修复：任职与资格路由实际为 people-qualifications（非 employee-qualification），未登记导致 cur=null+special=true；补登 HR-01。
  ['people-qualifications','HR-01'],
  ['employee-qualification','HR-01'],
  ['personnel-change','HR-01'],
  ['payroll-sources','HR-02'],
  ['payroll-variance','HR-02'],
  ['payroll-correction','HR-02']
 ],
 procurement:[
  ['procurement','BUY-01'],
  ['purchase-order','BUY-02'],
  ['subcontracting','BUY-03'],
  ['material-conversion','BUY-03'],
  // F101 委外族 4 页合并「委外收发与回收」：4 条旧路由尾段锚 BUY-03（点段不跳页，主链锚不变）
  ['subcontract-journey','BUY-03'],
  ['subcontract-return','BUY-03'],
  ['subcontract-difference','BUY-03'],
  ['subcontract-materials','BUY-03'],
  // F102 采购族 4 页合并「采购跟进与评审」：/purchase/ 4 条旧路由尾段锚 BUY-02
  ['order-review','BUY-02'],
  ['supplier-comparison','BUY-02'],
  ['delivery-followup','BUY-02'],
  ['journeys','BUY-02']
 ],
 quality:[
  ['inspection-standards','QLT-01'],
  ['inspection','QLT-02'],
  ['quality','QLT-03'],
  ['quality-scope','QLT-03'],
  ['quality-case','QLT-04'],
  // B105 special 补锚（§3：散页按业务段，quality-exception 族归 QLT-03 处置）
  ['quality-exception-journey','QLT-03'],
  ['quality-exception-followup','QLT-03'],
  ['inspection-samples','QLT-02'],
  ['incoming-inspection-queue','QLT-02'],
  ['inspection-measurement-review','QLT-02'],
  ['quality-disposition-split','QLT-03']
 ],
 finance:[
  ['sales-settlement','FIN-01'],
  ['invoicing','FIN-02'],
  ['payments','FIN-04'],
  ['finance','FIN-03'],
  ['costing','FIN-05'],
  ['expenses','FIN-05'],
  ['period-close','FIN-06'],
  // 2026-12-22 侧栏治理收尾：invoice-match（发票与结算单核对——发票×结算单逐笔核对）锚 FIN-02（发票账款段）；
  // order-calendar 相关说明见 customer-demand 域；unstarted-demand / spot-balance 见 planning 域。
  ['invoice-match','FIN-02'],
  // 2026-12-22 孤页复扫（业务办理组 15 散页审计）：财务 3 散页已挂 finance 域但无段位锚 → 链导航只显示
  // 「专项办理页」卡、不高亮本段。按业务段补锚（纯登记，不动业务）：
  //   account-balance（客户往来余额）：应收账款台账，看各客户还欠多少 → FIN-02（发票账款与期间审核，与 invoicing 同段）；
  //   payable-import（导入应付明细）：外部导入的发票/账单先核对再入账 → FIN-02（发票账款段，与 invoice-match 同段族）；
  //   sales-fee-settlement（业务费用结算）：费用结算来源单（外部费用先有来源单再结算）→ FIN-01（结算来源与价税确认）。
  ['account-balance','FIN-02'],
  ['payable-import','FIN-02'],
  ['sales-fee-settlement','FIN-01']
 ],
 equipment:[
  ['equipment','EQ-01'],
  ['equipment-maintenance','EQ-02'],
  ['equipment-qualification','EQ-03'],
  ['energy-metering','ENE-01'],
  ['energy-allocation','ENE-02'],
  // B103 设备族合并页散页段位（§4：台账/跟进/任务路线归 EQ-02 维修段，锚段后 special 消失）
  ['ledger','EQ-02'],
  ['maintenance-journey','EQ-02'],
  ['task-route','EQ-02'],
  ['equipment-availability','EQ-02'],
  ['equipment-task-route','EQ-02'],
  ['device-sync','EQ-02']
 ],
 production:[
  ['production','SHOP-01'],
  ['reporting','SHOP-02'],
  ['actual-observation','SHOP-03'],
  // B105 生产散页补锚（§1 归域后 cur 落段：开工/派工/报工归 SHOP-01/01/02）
  ['shop-start-check','SHOP-01'],
  ['production-allocation','SHOP-01'],
  ['task-preparation','SHOP-01'],
  ['production-shortage-review','SHOP-01'],
  ['labor-entry','SHOP-02'],
  ['dispatch-read','SHOP-01'],
  ['correction-recovery','SHOP-02'],
  ['shift-task-progress','SHOP-02'],
  ['equipment-fault-draft','SHOP-01'],
  ['rule-review','SHOP-02'],
  // F112 V2：作业令汇总真锚 SHOP-01（方案 §2 作业令=生产单视图）
  ['work-order-summary','SHOP-01'],
  // 2026-12-22 孤页复扫（业务办理组 15 散页审计）：异常成品率 live 路由 /production/yield-exception
  // 尾段 yield-exception 漏登记（锚表无此条目）→ 落域默认段。成品率=报工产出/投入的比值，
  // 异常处置要看投入与产出的执行事实 → SHOP-02（人工自动报工与纠正，与 reporting 同段族）。
  ['yield-exception','SHOP-02']
 ],
 tooling:[
  ['tooling','MOLD-01'],
  ['tooling-custody','MOLD-02'],
  ['tooling-lifecycle','MOLD-03'],
  // B105 模具 3 散页补锚（mold-life/tooling-journey 归 MOLD-01 跟进段；mold-retirement 归 MOLD-03）
  ['mold-life','MOLD-01'],
  ['tooling-journey','MOLD-01'],
  ['mold-retirement','MOLD-03'],
  // B114 人查补锚：4 页模具散页按链定义归段——
  // MOLD-01 模具身份试模验收与适配：试模记录、使用与维护提醒、返修与资格；
  // MOLD-02 借还位置与返修交接：外发加工台账。
  ['mold-trial','MOLD-01'],
  ['mold-usage','MOLD-01'],
  ['mold-repair','MOLD-01'],
  ['mold-custody','MOLD-02']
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
  ['material-substitution','WH-02'],
  // 2026-12-22 孤页复扫（业务办理组 15 散页审计）：理论库存 live 路由 /stock/theoretical 尾段 theoretical
  // 漏登记（锚表此前只登记视觉稿版 theoretical-stock）→ pageIdFor 未命中 → 落域默认段、
  // 链导航只显示「专项办理页」卡。账表族惯例补锚 WH-02（同 material-consumption 尾段处理）。
  ['theoretical','WH-02']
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
