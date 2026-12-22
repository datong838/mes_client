import React from 'react';
import { TableAutoPager } from './TableAutoPager.js';
import { PageEmptyHint } from './PageEmptyHint.js';
import { readLogin, loadOrgContext, loadRoster, type LoginState } from '../lib/loginSession.js';
import { BusinessChainNavigation } from './chainNav/ChainNavigationPanel.js';
import { resolvePageKind, chainNavModeFor, PAGE_KIND_LABEL } from './pageKind.js';
import MesAssistantChat from './visualShared/mesAssistantChat/MesAssistantChat.js';
import JourneyReviewMount from './visualShared/JourneyReviewMount.js';
import JourneyDownstream from './visualShared/JourneyDownstream.js';
import { journeyStuck } from './visualShared/journeyStuck.js';
import { journeyDownstream } from './visualShared/journeyDownstreamMap.js';
import { VISUAL_ROUTES } from '../lib/visualRouteIndex.js';
import { ledgerIndexOf } from './chainNav/ledgerChainData.js';
import { VisualIcon, VISUAL_ICON_BY_LABEL } from './AppShellIcons.js';

/**
 * 业务 hash 路径 → 视觉稿域 id（bcn 的链路定位按视觉稿域口径渲染）。
 * workbench 及未知路径归「我的工作」——视觉稿同款兜底（App.jsx 779 行口径）。
 */
const VISUAL_DOMAIN: Array<[prefix: string, domain: string]> = [
  ['/page/demand-conversion', 'customer-demand'],
  ['/page/quote', 'customer-demand'],
  ['/page/order-batch-planning', 'customer-demand'],
  ['/page/order-batch-review', 'customer-demand'],
  ['/page/order-delivery-change-draft', 'customer-demand'],
  ['/page/settlement-source', 'customer-demand'],
  ['/page/order-receipt-followup', 'customer-demand'],
  ['/page/order-settlement', 'customer-demand'],
  ['/page/order-handoff', 'customer-demand'],
  ['/page/quote-review', 'customer-demand'],
  ['/page/quote-adoption', 'customer-demand'],
  // 2026-12-21 VR102 人查发现补登：quote-entry（报价填写·P6 quote 词根同族）漏登记 → activeNav=null
  ['/page/quote-entry', 'customer-demand'],
  ['/page/customer-confirm', 'customer-demand'],
  ['/page/customer-demand-draft', 'customer-demand'],
  ['/page/customer-reconciliation', 'customer-demand'],
  ['/page/delivery-return', 'customer-demand'],
  ['/trace/order', 'customer-demand'],
  ['/page/quotation', 'customer-demand'],
  ['/page/sales-orders', 'customer-demand'],
  ['/page/order-lifecycle', 'customer-demand'],
  ['/page/customer-engineering', 'customer-demand'],
  ['/page/sales-handoff', 'customer-demand'],
  ['/page/period-close', 'finance'],
  ['/page/sales-settlement', 'finance'],
  ['/page/invoicing', 'finance'],
  ['/page/payments', 'finance'],
  ['/page/finance', 'finance'],
  ['/page/costing', 'finance'],
  ['/page/expenses', 'finance'],
  ['/page/product-specification', 'product-specification'],
  ['/page/engineering-bundle', 'product-specification'],
  ['/page/engineering-parameters', 'product-specification'],
  ['/page/engineering-change', 'product-specification'],
  ['/page/production-sources', 'planning'],
  ['/page/production-plan-intake', 'planning'],
  ['/page/planning', 'planning'],
  ['/page/dispatch-commitments', 'planning'],
  ['/page/production-remainder', 'planning'],
  ['/page/procurement', 'procurement'],
  ['/page/purchase-order', 'procurement'],
  ['/page/subcontracting', 'procurement'],
  ['/page/material-conversion', 'procurement'],
  ['/page/warehouse', 'warehouse'],
  // 连字符盲区补登记：仓储域（warehouse-xxx）
  ['/page/warehouse-selector', 'warehouse'],
  ['/page/warehouse-mobile', 'warehouse'],
  // N102 R104 三合一：account-access 归 configuration 域（ADM-01 账号与权限段）
  ['/page/account-access', 'configuration'],
  // F112 V2：作业令归生产（SHOP-01 弱锚）；企业服务归文件域（platform 链 SVC-01 support 段）
  ['/page/work-order-summary', 'production'],
  ['/page/customer-service', 'document-review'],
  // B116 C3 收口表（P5 三类分治）：①个人工作类挂 workbench 域（不挂业务链）；④跨域穿透 3 条挂 reports 域
  ['/page/messages', 'workbench'],
  ['/page/collaboration', 'workbench'],
  ['/page/approval-center', 'workbench'],
  ['/page/mobile-approvals', 'workbench'],
  ['/page/task-search', 'workbench'],
  ['/page/multi-window-draft', 'workbench'],
  ['/page/role-todo-browse', 'workbench'],
  ['/page/delegation-review', 'workbench'],
  ['/page/mobile-notice-todo', 'workbench'],
  ['/page/scan-fallback', 'workbench'],
  ['/page/mobile-approval-view', 'workbench'],
  ['/page/factory-selector-review', 'workbench'],
  ['/page/session-preview', 'workbench'],
  ['/page/collaboration-conversation-workspace', 'workbench'],
  ['/page/sales-review-overview', 'reports'],
  ['/page/review-order-walkthrough', 'reports'],
  ['/review/portal', 'reports'],
  // B107 X09 挂错链 6 页归位 reports 域（P3 裁定：improvement 链逐页段位；management-overview 已通）
  ['/page/management-metrics', 'reports'],
  ['/page/management-delivery-risk', 'reports'],
  ['/page/delivery-risk-draft', 'reports'],
  ['/page/improvement-verification-draft', 'reports'],
  ['/page/aluminium-exposure', 'reports'],
  ['/page/fund-plan-compare', 'reports'],
  // B106 资金与核销域归域 21 条（方案 §4.1；P4 已拍板期初归资金；fund-plan 从 reports 改 finance §3）
  ['/page/opening-balance', 'finance'],
  ['/page/opening-payable', 'finance'],
  ['/page/opening-receivable', 'finance'],
  ['/page/bill-tracking', 'finance'],
  ['/page/bank-account', 'finance'],
  ['/page/cash-handoff', 'finance'],
  ['/page/account-balance', 'finance'],
  ['/page/invoice-history', 'finance'],
  ['/page/period-review', 'finance'],
  ['/page/payroll-review', 'finance'],
  ['/page/payslip-appeal', 'finance'],
  ['/page/payable-import', 'finance'],
  ['/page/sales-fee-settlement', 'finance'],
  ['/page/mobile-expense-draft', 'finance'],
  ['/page/foreign-currency-match', 'finance'],
  ['/page/futures-book', 'finance'],
  ['/page/hedge-closing', 'finance'],
  ['/page/fund-plan-preview', 'finance'],
  ['/page/aluminium-price', 'finance'],
  ['/page/period-reopen', 'finance'],
  // B105 六域归域（六域同构方案 §1：生产9/质量8/人事5/模具3散页/报表quick-stats；statistics-assistant 路由真名 quick-stats）
  ['/page/shop-start-check', 'production'],
  ['/page/task-preparation', 'production'],
  ['/page/labor-entry', 'production'],
  ['/page/dispatch-read', 'production'],
  ['/page/correction-recovery', 'production'],
  ['/page/shift-task-progress', 'production'],
  ['/page/equipment-fault-draft', 'production'],
  ['/page/rule-review', 'production'],
  ['/page/incoming-inspection-queue', 'quality'],
  ['/page/inspection-measurement-review', 'quality'],
  ['/page/inspection-samples', 'quality'],
  ['/page/quality-exception-journey', 'quality'],
  ['/page/quality-exception-followup', 'quality'],
  ['/page/quality-disposition-split', 'quality'],
  ['/page/personnel-history', 'people'],
  ['/page/employee-qualification', 'people'],
  ['/page/personnel-change', 'people'],
  ['/page/payroll-sources', 'people'],
  ['/page/payroll-variance', 'people'],
  ['/page/payroll-correction', 'people'],
  ['/page/people-journey', 'people'],
  ['/page/mold-life', 'tooling'],
  ['/page/tooling-journey', 'tooling'],
  ['/page/mold-retirement', 'tooling'],
  // B114 人查发现补登：4 页模具散页（试模/使用/返修/外发）未入 VISUAL_DOMAIN → activeNav=NONE。
  // 归 tooling 域（模具与工装），与 mold-life/mold-retirement 同族（B105 已定段位）。
  ['/page/mold-trial', 'tooling'],
  ['/page/mold-usage', 'tooling'],
  ['/page/mold-repair', 'tooling'],
  ['/page/mold-custody', 'tooling'],
  ['/page/quick-stats', 'reports'],
  // B104 X16 移动族归域：mobile-receiving→仓储（收货）、mobile-inspection→质量（检验）、mobile-tasks→平台功能（交接）
  ['/page/mobile-receiving', 'warehouse'],
  ['/page/mobile-inspection', 'quality'],
  ['/page/mobile-tasks', 'configuration'],
  ['/page/mobile-approvals', 'configuration'],
  ['/page/inventory', 'warehouse'],
  ['/page/stocktake', 'warehouse'],
  ['/page/shipping', 'warehouse'],
  ['/page/transport-delivery', 'warehouse'],
  // 2026-12-20 自查：生产日历/安排生产需求按业务归计划与排程（需求转排产与日历工具），排在 production 前优先命中
  ['/page/production-calendar', 'planning'],
  ['/page/production-allocation', 'planning'],
  ['/page/production', 'production'],
  // 连字符盲区补登记：生产域（production-xxx）；生产日历/安排生产需求按业务归计划与排程
  ['/page/production-shortage', 'production'],
  ['/page/reporting', 'production'],
  ['/page/actual-observation', 'production'],
  ['/page/inspection-standards', 'quality'],
  ['/page/inspection', 'quality'],
  // 2026-12-20 自查保序：quality-policy-materials（质量政策资料）归配置与终端，须排在 /page/quality 短前缀之前，否则被连字符规则截胡成质量域
  ['/page/quality-policy-materials', 'configuration'],
  ['/page/quality', 'quality'],
  // 2026-12-20 自查补漏（连字符盲区）：前缀匹配 startsWith(`${prefix}/) 命中不了 `quality-xxx`/`inspection-xxx`
  // 这类同词根连字符页名，26 条散页因此落空。质量域 9 页补登记：
  ['/page/quality-standards', 'quality'],
  ['/page/quality-exception-journey', 'quality'],
  ['/page/quality-exception-followup', 'quality'],
  ['/page/quality-disposition', 'quality'],
  ['/page/quality-exemption', 'quality'],
  ['/page/inspection-measurement', 'quality'],
  ['/page/inspection-retest', 'quality'],
  ['/page/inspection-samples', 'quality'],
  ['/page/incoming-inspection', 'quality'],
  ['/page/quality-scope', 'quality'],
  ['/page/quality-case', 'quality'],
  ['/page/equipment', 'equipment'],
  // 连字符盲区补登记：设备域 5 页
  ['/page/equipment-fault', 'equipment'],
  ['/page/equipment-availability', 'equipment'],
  ['/page/equipment-maintenance', 'equipment'],
  ['/page/equipment-repair', 'equipment'],
  ['/page/equipment-maintenance', 'equipment'],
  ['/page/equipment-qualification', 'equipment'],
  ['/page/energy-metering', 'equipment'],
  ['/page/energy-allocation', 'equipment'],
  // B103 设备域归域补登（方案 §5.1 无争议 14 条中此前漏的散页）：终端/弱网、换表、保养计划、跟进
  ['/page/endpoint-overview', 'equipment'],
  ['/page/offline-queue', 'equipment'],
  ['/terminal/offline-queue', 'equipment'],
  ['/page/meter-replacement', 'equipment'],
  ['/page/equipment-maintenance-plan', 'equipment'],
  ['/page/equipment-fault-journey', 'equipment'],
  ['/page/device-sync', 'equipment'],
  ['/page/tooling', 'tooling'],
  ['/page/tooling-custody', 'tooling'],
  ['/page/tooling-lifecycle', 'tooling'],
  // 2026-12-20 自查：people-review-walkthrough（从人员资料到工资核对）按业务归资金与核销（工资核对端），排在 people 前优先命中
  ['/page/people-review-walkthrough', 'finance'],
  ['/page/people', 'people'],
  // 连字符盲区补登记：人事域（people-qualifications）；people-review-walkthrough=从人员资料到工资核对，归资金（工资核对端）
  ['/page/people-qualifications', 'people'],

  ['/page/payroll-calculation', 'people'],
  ['/page/payroll-settlement', 'people'],
  ['/page/document-review', 'document-review'],
  ['/page/knowledge-wiki', 'document-review'],
  ['/page/rule-drafts', 'configuration'],

  ['/page/master-imports', 'configuration'],
  // 2026-12-07 补齐：视觉稿 parentRoute 把库位主数据归「配置与终端」域。
  ['/page/location-master', 'configuration'],
  // 同理：销售任务路线归「客户与需求」。
  ['/page/sales-task-route', 'customer-demand'],
  ['/page/terminal-governance', 'configuration'],
  ['/page/configuration-governance', 'configuration'],
  ['/page/management-overview', 'reports'],
  ['/page/improvement-cases', 'reports'],
  ['/page/price-risk-plan', 'reports'],
  ['/page/controlled-output', 'document-review'],
  // ── 九十八节：全量路由 → 视觉稿域映射（视觉稿 parentRoute 口径：命中表取域，否则取 route 自身）──
  ['/page/admin-task-route', 'configuration'],
  ['/page/complaint-journey', 'quality'],
  ['/page/correction-journey', 'production'],
  ['/page/cost-comparison', 'finance'],

  ['/page/customer-demand', 'customer-demand'],
  // 连字符盲区补登记：客户域（customer-demand-draft）
  ['/page/cutting-preview', 'product-specification'],
  ['/page/device-sync', 'equipment'],
  ['/page/document-journey', 'document-review'],
  ['/page/document-task-route', 'document-review'],
  ['/page/energy-allocation-preview', 'equipment'],
  ['/page/energy-journey', 'equipment'],
  ['/page/engineering-change-preview', 'product-specification'],
  ['/page/engineering-journey', 'product-specification'],
  ['/page/engineering-task-route', 'product-specification'],
  // F110 排模号版本 /page/* Visual 版：从 design 页型排除后恢复挂工程链，补归域避免 special
  ['/page/design-versions', 'product-specification'],
  // F110 工程族 3 散页（/engineering/* 真实路由）：合并「工程跟进」归工程域，A 层 /page/* 页签不受影响
  ['/engineering/customer-products', 'product-specification'],
  ['/engineering/task-route', 'product-specification'],
  ['/engineering/design-versions', 'product-specification'],
  // R106 六域批工程初筛查证补登（5 散页归工程域——规格图纸/BOM/影响评审/客户工程协同）
  // R106 报表初筛 3 浏览页归 reports（评审目录族——侧栏归域，链卡按 review 页型豁免）
  ['/page/review-business-browse', 'reports'],
  ['/page/review-stage-browse', 'reports'],
  ['/page/review-role-browse', 'reports'],
  // B117 修正 R106 误登记：design-attachments 是演示族页（designAttachmentsVisual 视觉稿移植、
  // 八类状态语义演示），非工程业务页。P5② 裁定设计系统页不挂域、不参与菜单高亮——撤 product-specification 归属。
  ['/page/drawing-spec', 'product-specification'],
  ['/page/engineering-bom', 'product-specification'],
  ['/page/engineering-impact-review', 'product-specification'],
  ['/page/equipment-task-route', 'equipment'],
  ['/page/expense-preview', 'finance'],
  ['/page/finance-task-route', 'finance'],
  // X12 · 文件与知识域 4 个专项/草稿页归 document-review 域（此前未映射→parentRoute=自身→workbench→显订单主干链）
  ['/page/document-revision-draft', 'document-review'],
  ['/page/knowledge-article-draft', 'document-review'],
  ['/page/knowledge-scope', 'document-review'],
  ['/page/knowledge-task', 'document-review'],
  ['/page/improvement-journey', 'reports'],
  ['/page/maintenance-journey', 'equipment'],
  ['/page/management-task-route', 'reports'],
  ['/page/operations-board', 'reports'],
  ['/page/order-change-preview', 'customer-demand'],
  ['/page/order-journey', 'customer-demand'],
  ['/page/order-outcome', 'customer-demand'],
  ['/page/order-preparation', 'customer-demand'],
  // B113 复验发现补登：/order/ hash 路径族（交付族合并 4 页）——
  // B101 合并后 hash 路径是 /order/xxx 而非 /page/order-xxx，VISUAL_DOMAIN 无此前缀 → activeNav=NONE（V4 断言假红根因）。
  // /order/delivery-risk 不归本族：渲染的是 DeliveryRiskDraftPage，与 /page/delivery-risk-draft 同款，归 reports 域。
  ['/order/outcome', 'customer-demand'],
  ['/order/batch-planning', 'customer-demand'],
  ['/order/link-audit', 'customer-demand'],
  ['/order/change-preview', 'customer-demand'],
  ['/order/delivery-risk', 'reports'],
  ['/page/payslip-preview', 'people'],
  ['/page/people-journey', 'people'],
  ['/page/people-task-route', 'people'],
  ['/page/planning-comparison', 'planning'],
  ['/page/planning-journey', 'planning'],
  ['/page/planning-legacy-preview', 'planning'],
  ['/page/production-journey', 'production'],
  ['/page/production-task-route', 'production'],
  ['/page/purchase-journey', 'procurement'],
  ['/page/purchase-task-route', 'procurement'],
  ['/page/quality-disposition-preview', 'quality'],
  ['/page/quality-journey', 'quality'],
  ['/page/quality-task-route', 'quality'],
  ['/page/receivable-preview', 'finance'],
  ['/page/recovery-execution', 'production'],
  ['/page/recovery-scheduling', 'planning'],
  ['/page/report-correction-preview', 'production'],
  ['/page/report-preview', 'document-review'],
  ['/page/rule-comparison', 'configuration'],
  ['/page/sales-risk-overview', 'customer-demand'],
  // 2026-12-07 补齐：视觉稿 parentRoute 把客户信用审核归「客户与需求」域（App.jsx 711 行 includes 分支）。
  ['/page/customer-credit-review', 'customer-demand'],
  ['/page/settlement-journey', 'finance'],
  ['/page/shop-floor', 'production'],
  ['/page/subcontract-journey', 'procurement'],
  ['/page/supplier-comparison', 'procurement'],
  ['/page/subcontract-return', 'procurement'],
  ['/page/subcontract-difference', 'procurement'],
  ['/page/subcontract-materials', 'procurement'],
  ['/page/purchase-order-review-draft', 'procurement'],
  ['/page/supplier-delivery-followup-workspace', 'procurement'],
  ['/page/subcontract-bill', 'procurement'],
  ['/page/subcontract-agreement', 'procurement'],
  ['/page/subcontract-quality', 'procurement'],
  ['/page/subcontract-direct', 'procurement'],
  ['/page/subcontract-cost-handoff', 'procurement'],
  ['/page/purchase-approval', 'procurement'],
  ['/page/purchase-request', 'procurement'],
  ['/page/purchase-revision', 'procurement'],
  ['/page/purchase-delivery', 'procurement'],
  ['/page/purchase-delay-handoff', 'procurement'],
  ['/page/subcontract-rework', 'procurement'],
  ['/page/tooling-journey', 'tooling'],
  ['/page/tooling-task-route', 'tooling'],
  ['/page/transport-preview', 'warehouse'],
  ['/page/warehouse-journey', 'warehouse'],
  ['/page/warehouse-task-route', 'warehouse'],
  // ── 2026-12-20 仓储域全域治理方案 §6：D 层散页挂段（此前未映射→落 workbench 显订单主干链，属挂错）──
  // 收货族 → WH-01 暂收实收段
  ['/page/receiving', 'warehouse'],
  ['/page/warehouse-receiving', 'warehouse'],
  // 领料/用料族 → WH-02 库存作业段（领料是"预约→实发"的出库端）
  ['/more/shop-material-pick', 'warehouse'],
  ['/more/shop-material-use', 'warehouse'],
  ['/page/shop-material-pick-draft', 'warehouse'],
  ['/page/shop-material-use', 'warehouse'],
  ['/page/material-requisition', 'warehouse'],
  ['/page/inventory-reservation', 'warehouse'],
  // 盘点族 → WH-03 盘点段
  ['/page/blind-stocktake', 'warehouse'],
  ['/page/opening-stocktake', 'warehouse'],
  ['/more/stocktake-variance', 'warehouse'],
  // 发货/运输族 → WH-04 / WH-05 段
  ['/page/shipping-pick', 'warehouse'],
  ['/page/transport-handoff', 'warehouse'],
  ['/page/opening-shipment', 'warehouse'],
  // 账表散页 → 对应段（只读查询层）
  ['/page/material-inbound', 'warehouse'],
  ['/page/material-outbound', 'warehouse'],
  ['/page/material-stats', 'warehouse'],
  ['/page/stock-ledger', 'warehouse'],
  ['/page/theoretical-stock', 'warehouse'],
  ['/page/material-consumption', 'warehouse'],
  ['/page/material-variance', 'warehouse'],
  ['/page/material-calendar', 'warehouse'],
  ['/page/material-substitution', 'warehouse'],
  // 辅料族 → WH-02 领退段
  ['/page/aux-material', 'warehouse'],
  // 2026-12-22 G-WH-2 拍板落地（用户「按你的建议」）：D30–D31 两页归域终版——
  //   order-transfer → customer-demand（订单替代交付，原「调拨订单」更名；页眉 SL-04 交付承诺：改用库存/替代规格交付客户订单，是销售链分支，
  //     物理扣减由仓储发货承接，决策归销售；段位锚 SAL-04 见 workspacePageMap）；
  //   spot-balance → planning（页眉 PL-06 每日供需：回答「明天补多少」的供需决策，不是库存记账——
  //     记账在仓储理论库存/库存账；段位锚 PLN-01）。
  // 2026-12-21 侧栏五问题方案（验收-协同与任务链路设计/方案/侧栏菜单治理）：
  //   invoice-match → finance（发票×结算单核对，FIN-02 段族）；order-calendar → customer-demand（订单交期视角，锚 SAL-03）；
  //   unstarted-demand → planning（未进车间余量，锚 PLN-04）。D32 quick-stats 已按业务归 reports（B105）。
  ['/page/order-transfer', 'customer-demand'],
  ['/page/spot-balance', 'planning'],
  ['/page/invoice-match', 'finance'],
  ['/page/order-calendar', 'customer-demand'],
  ['/page/unstarted-demand', 'planning'],
  ['/planning', 'planning'],
  // 连字符盲区补登记：计划域（生产准备看板按业务归计划与排程）
  ['/page/planning-readiness', 'planning'],
  ['/production', 'production'],
  ['/equipment/tooling', 'tooling'],
  ['/equipment', 'equipment'],
  ['/stock', 'warehouse'],
  ['/quality', 'quality'],
  ['/purchase', 'procurement'],
  ['/finance', 'finance'],
  ['/hr', 'people'],
  ['/documents', 'document-review'],
  ['/system', 'account-access'],
  ['/x/aux-material', 'warehouse'],
];

function isMobileWorkRoute(path: string): boolean {
  const seg = path.split('/').filter(Boolean);
  return seg[0] === 'page' && /^mobile-/.test(seg[1] || '');
}

function visualDomainOf(path: string): string {
  if (path === '/' || path === '/workbench') return 'workbench';
  // 2026-12-20 自查根修：前缀匹配补连字符词根（`prefix-xxx` 与 `prefix/xxx` 同域）。
  // 逐页自查发现 26 条散页因 startsWith(`${prefix}/`) 命中不了连字符页名而落空（quality-exception-journey 等），
  // 逐条补前缀永远追不完（quality-exception 又冒出 quality-exception-journey）；
  // 统一扩成「前缀+斜杠 或 前缀+连字符」都算命中。注意更具体的前缀（quality-policy-materials→configuration）排在更短前缀前，靠数组顺序保优。
  const hit = VISUAL_DOMAIN.find(([prefix]) =>
    path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}-`));
  // 视觉稿口径（App.jsx 711 行）：未命中映射表时 parentRoute = route 自身，
  // 而非 workbench——bcn 据此找所在链，找不到再自身兜底。
  return hit ? hit[1] : pageRouteOf(path);
}

/**
 * 业务 hash 路径 → 视觉稿页面 route（BusinessChainNavigation 的 route prop 用页面级 route，
 * parentRoute 用域 id——视觉稿 App.jsx 711/779 双参口径）。
 * /page/<name> → <name>；/quality/<x> 等域内多页 → 取段名（flowData 未收录时 bcn 自动降级 standalone）。
 */
function pageRouteOf(path: string): string {
  if (path === '/' || path === '/workbench') return 'workbench';
  const seg = path.split('/').filter(Boolean);
  return seg[seg.length - 1] || 'workbench';
}

// 视觉稿 App.jsx 717 行 currentNav 的「页面名」表（route → name）。
// 这些路由不在侧栏导航里，但视觉稿面包屑会显式带上页名（「我的工作 / 任务全程」）。
// 未列出的散页视觉稿只显示「我的工作」一级——不要用路由 title 兜底，否则会多出一段。
const PAGE_NAV_NAME: Record<string, string> = {
  'approval-center': '待我审阅',
  'mobile-approvals': '待我审阅',
  'mobile-inspection': '检验任务',
  'mobile-receiving': '到货收货',
  'mobile-tasks': '交接任务',
  'task-search': '查找工作区',
  'task-route': '任务全程',
};

export interface NavItem {
  path: string;
  label: string;
  group: string;
  /** 收起态（68px）显示的两字短名；不填则取 label 前两个字 */
  short?: string;
}

/** 侧栏导航：按视觉稿 App.jsx navigation 数组重排（2026-12-06 用户验收纠偏，七十四节）。
 *  口径与视觉稿完全一致：5 分组（我的/业务办理/资源与支撑/治理/汇总与商业），
 *  43→37 项导航（2026-12-22 撤 6 个看板/台账类菜单走链路入口：现货平衡/订单日历/理论库存/客户往来余额/异常成品率/作业令汇总——见条目处注释），短名（收起态两字）取视觉稿 short 字段。
 *  映射原则：视觉稿 id → 业务路由表现有页面；4 个无路由项按视觉稿口径挂最近页面。 */
export const NAV_ITEMS: readonly NavItem[] = [
  // ── 我的 ──
  // 2026-12-17：全站总览（业务链路地图，/overview）入口置顶；「我的工作」固定到 /workbench，
  // 这样经营/管理角色（ROLE-25）的根路径默认首页可以被改写成总览，同时仍能一键回到岗位工作台。
  { path: '/overview', short: '总览', label: '全站总览', group: '我的' },
  { path: '/workbench', short: '首页', label: '我的工作', group: '我的' },
  { path: '/page/messages', short: '消息', label: '任务消息', group: '我的' },
  { path: '/page/collaboration', short: '协同', label: '跨岗协同', group: '我的' },

  // ── 业务办理 ──
  { path: '/page/customer-demand', short: '需求', label: '客户与需求', group: '业务办理' },
  { path: '/page/product-specification', short: '工程', label: '产品与工程', group: '业务办理' },
  { path: '/page/planning', short: '计划', label: '计划与排程', group: '业务办理' },
  { path: '/page/procurement', short: '采购', label: '采购与供应', group: '业务办理' },
  { path: '/page/warehouse', short: '物料', label: '物料与仓储', group: '业务办理' },
  { path: '/page/production', short: '生产', label: '生产执行', group: '业务办理' },
  { path: '/page/inspection-standards', short: '质量', label: '质量与处置', group: '业务办理' },
  { path: '/page/period-close', short: '资金', label: '资金与核销', group: '业务办理' },
  // 2026-12-22 撤菜单：作业令汇总是生产单视图看板（筛选/打印/导出，无办理动作），入口走业务链——
  // 本页页头链（去现场执行看任务/进度异常去报工核对）。路由/域登记(production)/SHOP-01 段锚全保留，
  // 左侧高亮回退「生产执行」域。
  // 2026-12-22 撤菜单（用户拍板：孤零零放域菜单不合适，链路里更顺当）：订单日历是交期看板（看了就走），
  // 入口走业务链——订单与批次交付页「其他订单办理入口」第 5 卡 + 日历页页头对向链（去订单页看明细/改替交）。
  // 路由/VISUAL_DOMAIN(customer-demand)/SAL-03 段锚全保留，左侧高亮回退「客户与需求」域。
  // 2026-12-22 更名：调拨订单→订单替代交付（页面办的是改用库存/替代规格交付客户订单，非物流库间调拨，防误解；short 改「替交」两字）。
  { path: '/page/order-transfer', short: '替交', label: '订单替代交付', group: '业务办理' },
  // 2026-12-20 方案 A：删「库存账表」菜单项。6 本账已并入「物料与仓储」域的账表合并页，
  // 且 6 条账表路由统一按域回退高亮「物料与仓储」；账表入口改由库存作业页 ④ 库存账 段承接。
  // 2026-12-21 侧栏五问题方案 P2（方案 A：删重复入口）：material-consumption 与 quick-stats
  // 各在「业务办理」与「汇总与商业」双挂双名（菜单名还不同指向同页）——删业务办理侧，
  // 留汇总与商业侧（汇总类页归汇总组语义正确）；域回退已保证可达与高亮（WH-02 / MGT-01）。
  { path: '/page/unstarted-demand', short: '未产', label: '未产订单余量', group: '业务办理' },
  // 2026-12-21 P3：菜单 label 与页头 h1 统一（页头是视觉稿口径）——理论订单库存→理论库存、材质统计→物料耗用。
  // 2026-12-22 撤菜单：理论库存是账表族推算看板（只读、差异追查线索），入口走业务链——
  // live 页 chainLinks（去库存作业看实际占用/差异追查去截点盘点）。路由/域登记(warehouse)/WH-02 段锚全保留，
  // 左侧高亮回退「物料与仓储」域；/page/theoretical-stock 视觉稿版路由同样可达。
  // 2026-12-22 撤菜单（用户拍板）：现货平衡不足以独立成菜单项——它是供需决策的每日一张表，不是可反复办理的域。
  // 入口走业务链：未产订单余量页头「拿着这些需棒量去看当日现货缺口 →」（对向链）+ 本页前后环节卡
  // （上一环节：未产订单余量 / 下一环节：采购需求与报价）。路由/VISUAL_DOMAIN(planning)/段位锚(PLN-01)全保留，
  // 左侧高亮回退到「计划与排程」域（DOMAIN_HOME_NAV.planning），可达性不损失。
  { path: '/page/material-outbound', short: '出库', label: '材料出库单', group: '业务办理' },
  { path: '/page/material-inbound', short: '入库', label: '材料入库单', group: '业务办理' },
  // 2026-12-22 撤菜单：客户往来余额是只读台账（明确不产生核销/冲账动作），入口走业务链——
  // 页头链（去发票与结算单核对/收款确认去实际收付），与 FIN-02 段前后节点互指。
  // 路由/域登记(finance)/FIN-02 段锚全保留，左侧高亮回退「资金与核销」域。
  { path: '/stock/material-consumption', short: '材质', label: '物料耗用', group: '业务办理' },
  // 2026-12-22 撤菜单：异常成品率是按 pp 判级的监控看板，入口走业务链——报工页链行
  // 「成品率对账：看异常成品率」+ 本页页头链（去报工核对投入产出/产出异常转检验复测）。
  // 路由/域登记(production)/SHOP-02 段锚全保留，左侧高亮回退「生产执行」域；/page/yield-exception 视觉稿版同样可达。
  { path: '/finance/sales-fee-settlement', short: '业务费', label: '业务费用结算', group: '业务办理' },
  { path: '/page/payable-import', short: '应付导入', label: '导入应付明细', group: '业务办理' },
  // 2026-12-21 P3：label 改与页头一致（页头 h1=「发票与结算单核对」）；short「对账」保留。
  { path: '/page/invoice-match', short: '对账', label: '发票与结算单核对', group: '业务办理' },
  { path: '/x/aux-material', short: '辅料', label: '辅料领用与入库', group: '业务办理' },

  // ── 资源与支撑 ──
  // 2026-12-21 P4：岗位档案条目原插在业务办理注释块中间（纯源码整洁，无行为变化），移到本组。
  { path: '/page/job-station', short: '岗位', label: '岗位档案', group: '资源与支撑' },
  { path: '/page/tooling', short: '模具', label: '模具与工装', group: '资源与支撑' },
  { path: '/page/equipment', short: '设备', label: '设备与资源', group: '资源与支撑' },
  { path: '/page/people', short: '人事', label: '人事与资格', group: '资源与支撑' },
  { path: '/page/document-review', short: '文件', label: '文件与知识', group: '资源与支撑' },
  { path: '/page/job-system', short: '职务', label: '职务体系', group: '资源与支撑' },
  { path: '/hr/labor-quota', short: '定额', label: '员工定额', group: '资源与支撑' },

  // ── 治理 ──
  // 2026-12-07：指向视觉稿版「账号与权限」页（#account-access）；旧版 /system/role-browse 保留可直达，
  // 但仍被 jobSystem / taskFilterRecovery 等页面引用，不删路由。
  { path: '/page/master-imports', short: '配置', label: '配置与终端', group: '治理' },
  { path: '/stock/location-master', short: '库位', label: '库位主数据', group: '治理' },
  { path: '/page/operation-log', short: '日志', label: '操作日志', group: '治理' },
  { path: '/production/correction-recovery', short: '恢复', label: '审计恢复与安全诊断', group: '治理' },

  // ── 汇总与商业 ──
  { path: '/page/material-consumption', short: '消耗', label: '物料消耗统计', group: '汇总与商业' },
  { path: '/page/cost-monthly', short: '月成本', label: '成本月度汇总', group: '汇总与商业' },
  { path: '/page/quick-stats', short: '小助手', label: '统计小助手', group: '汇总与商业' },
  // 2026-12-07：视觉稿侧栏该项是 #reports（经营指标与风险），本侧原指向 controlled-output（视觉稿里那是
  // 文档域的输出页，同文案不同目标）。改为 reports，controlled-output 路由保留可直达。
  { path: '/page/reports', short: '报表', label: '报表与经营', group: '汇总与商业' },
  { path: '/page/customer-service', short: '服务', label: '企业服务与模型额度', group: '汇总与商业' },
];


const GROUP_ORDER = ['我的', '业务办理', '资源与支撑', '治理', '汇总与商业'];

export interface AppShellProps {
  path: string;
  title?: string;
  children: React.ReactNode;
}

/**
 * 应用外壳：左侧窄栏（68px，可展开到 228px）+ 顶栏面包屑 + 内容区。
 * 视觉口径见 docs/产品视觉交互设计 的 app-shell / sidebar / topbar。
 */
export function AppShell({ path, title, children }: AppShellProps): React.ReactElement {
  // R06：浏览器标签标题随当前路由取中文业务名（路由 title 已为业务名），不再停在全站占位「MRP-MES」
  React.useEffect(() => {
    if (typeof document === 'undefined') return;
    const businessTitle = String(title || '').trim();
    if (businessTitle) document.title = businessTitle + ' · 铝棒制造执行'; 
  }, [title, path]);
  const [expanded, setExpanded] = React.useState(false);
  const [login, setLogin] = React.useState<LoginState>(() => readLogin());
  // 经营主体名改读后端（AUTH_MODE=off 时 /api/auth/whoami 免 token 返回 tenantName），
  // 不再写死「一厂」；取不到时退回默认文案，不阻塞顶栏渲染。
  const [tenantName, setTenantName] = React.useState('');
  const [staffCount, setStaffCount] = React.useState(0);
  // 名册来自真库 employee（4,030）：先加载，避免顶栏/协同对话按「查不到人员」显示空简称。
  // 名册到位后重新校验登录人：旧 localStorage 里可能存着已删除的示例姓名（如「张工」），
  // 校验不上就回到「未选择人员」。
  React.useEffect(() => {
    loadRoster()
      .then(() => { window.dispatchEvent(new CustomEvent('mes-login-changed')); })
      .catch(() => { /* 取不到就不显示简称 */ });
  }, []);
  React.useEffect(() => {
    let alive = true;
    loadOrgContext().then((ctx) => {
      if (!alive) return;
      if (ctx.tenantName) setTenantName(ctx.tenantName);
      setStaffCount(ctx.staffCount);
    }).catch(() => { /* 取不到就保持默认文案 */ });
    return () => { alive = false; };
  }, []);
  React.useEffect(() => {
    const sync = () => setLogin(readLogin());
    window.addEventListener('storage', sync);
    window.addEventListener('hashchange', sync);
    window.addEventListener('mes-login-changed', sync); // 岗位切换（RoleHome）同页联动
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('mes-login-changed', sync);
    };
  }, []);
  // 根路径 `/` 的落地判断（经营/管理角色默认落到总览）：非总览路径仍按原口径高亮「我的工作」。
  // 2026-12-20 用户要求：主链节点页（#inventory / #stocktake / #shipping …）点开后左侧域菜单必须有选中，
  // 不能只高亮精确等于 path 的菜单项；对不在 NAV_ITEMS 的主链节点页，按所属域回退到左侧「域」菜单项。
  // 域首页在 NAV_ITEMS 中的条目路径：/page/<domainId>；个别域首页路径与 id 不同（质量→inspection-standards）。
  const DOMAIN_HOME_NAV: Record<string, string> = {
    warehouse: '/page/warehouse',
    production: '/page/production',
    planning: '/page/planning',
    procurement: '/page/procurement',
    'customer-demand': '/page/customer-demand',
    'product-specification': '/page/product-specification',
    quality: '/page/inspection-standards',
    finance: '/page/period-close',
    tooling: '/page/tooling',
    equipment: '/page/equipment',
    people: '/page/people',
    'document-review': '/page/document-review',
    // 2026-12-20 自查补漏：reports / configuration 两域此前漏登记，已挂这两域的散页
    // （management-overview、operations-board、master-imports 等 15 页）域回退落空 → 左侧无选中（R38 违规）。
    reports: '/page/reports',
    configuration: '/page/master-imports',
    // B116 P5①：个人工作类页挂 workbench 域（「我的工作」延伸，不挂业务链）
    workbench: '/workbench',
  };
  const active = NAV_ITEMS.find((n) => n.path === path)
    ?? (path === '/' ? NAV_ITEMS.find((n) => n.path === '/workbench') : undefined)
    ?? (() => {
      const dom = visualDomainOf(path);
      const navPath = DOMAIN_HOME_NAV[dom];
      return navPath ? NAV_ITEMS.find((n) => n.path === navPath) : undefined;
    })();
  const groups = GROUP_ORDER.map((g) => [g, NAV_ITEMS.filter((n) => n.group === g)] as const).filter(
    ([, items]) => items.length > 0,
  );
  const short = (item: NavItem) => item.short ?? (item.label.length <= 2 ? item.label : item.label.slice(0, 2));

  // 视觉稿口径（App.jsx 508 行）：登录页只留侧栏，不渲染顶栏与业务链导航。
  const isLoginPage = path === '/page/session-preview';
  // H01 页型（方案 §2.1）：评审目录/设计演示不挂业务链；移动作业页链收敛由链组件窄屏规则承接
  const pageKind = resolvePageKind(path);
  const chainNavMode = chainNavModeFor(pageKind);
  // 样式作用域标记（2026-12-07）：app.css 里 20 条 [class$='-xxx'] 属性选择器是旧业务系统的
  // 「偷懒式通用样式」，会误伤视觉稿的类名体系（前缀-语义，如 bcn-special-card / pln-page）。
  // 实测：业务链导航两个卡片被强加 padding/margin/border，每页多占 69px。
  // 这里按路由打标，app.css 侧用 :where(html[data-page-kind='common-style']) 前缀把规则限定回通用样式页；
  // F30 改名：legacy→common-style、visual→prefixed-style（样式体系来源标记，非代码新旧）。
  // 用 :where() 是为了保持原 specificity(0,1,0) 不变，旧页内部层叠关系不受影响。
  // 用 useLayoutEffect 在首次 paint 前写入，避免视觉稿页闪一帧旧样式。
  React.useLayoutEffect(() => {
    const r = pageRouteOf(path);
    // 账表合并页 6 路由也走前缀样式体系：否则 app.css 的 body 13px/1.55 会把主链三段式撑高，
    // 与同节点的库存作业主节点页（prefixed-style）呈现不同风格。
    document.documentElement.dataset.pageKind = VISUAL_ROUTES.has(r) || r === 'overview' || ledgerIndexOf(r) >= 0 ? 'prefixed-style' : 'common-style';
  }, [path]);
  // 视觉稿口径（App.jsx 顶栏）：面包屑 = 本页所属「导航域」的显示名（如「计划与排程」「质量与处置」），
  // 不是页名也不是分组名。域名从侧栏 NAV_ITEMS 反查（域首页条目优先）。
  const domainLabel = (() => {
    const dom = visualDomainOf(path);
    const home = NAV_ITEMS.find((n) => n.path === `/page/${dom}`);
    if (home) return home.label;
    const any = NAV_ITEMS.find((n) => visualDomainOf(n.path) === dom);
    return any ? any.label : null;
  })();
  // 面包屑严格照视觉稿 App.jsx 顶栏口径（778 行）：
  //   ① 域名解析成功 → 只显示「我的工作 / 域名」；
  //   ② 解析不到域但页面本身是侧栏项（散页有导航项）→「我的工作 / 页名」；
  //   ③ 都不成立（视觉稿 activeDomainId 回退 workbench、currentNav 也是 workbench）→ 只留「我的工作」。
  // 注意：视觉稿**没有**「全部页面」这一级。之前本侧自创的 notInNav → ['全部页面', tail]
  // 会让散页（如 quote-review-demo）多出两段面包屑，双站全文 diff 能直接抓到（2026-12-07 修）。
  const crumbsValue = domainLabel
    ? [domainLabel]
    : PAGE_NAV_NAME[pageRouteOf(path)]
      ? [PAGE_NAV_NAME[pageRouteOf(path)]]
      : active
        ? [title ?? active.label]
        : path === '/pages'
          ? ['全部页面']
          : [];

  return (
    <div className={`app-shell ${expanded ? 'nav-expanded' : 'nav-collapsed'}${path === '/overview' ? ' app-shell--overview' : ''}`} data-testid="app-shell">
      {/* 结构照视觉稿 App.jsx：brand → nav-toggle → nav(nav-group-label + nav-item) → sidebar-bottom */}
      <aside className="sidebar" aria-label="主导航">
        <a className="brand" href="#/workbench" aria-label="旭德铝制品 MES 我的工作">
          <span className="brand-symbol" aria-hidden="true">
            <VisualIcon name="Factory" active size={23} />
          </span>
          {expanded ? (
            <span>
              <strong>旭德铝制品 MES</strong>
              <small>制造协同工作空间</small>
            </span>
          ) : null}
        </a>

        <div className="nav-toggle">
          <button
            type="button"
            className="icon-button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? '收拢导航' : '展开导航'}
            aria-expanded={expanded}
          >
            <VisualIcon name="SidebarSimple" size={20} />
          </button>
        </div>

        <nav aria-label="业务工作区">
          {groups.map(([group, items]) => (
            <React.Fragment key={group}>
              {expanded ? <div className="nav-group-label">{group}</div> : null}
              {items.map((item) => (
                <a
                  key={item.path}
                  href={`#${item.path}`}
                  className={`nav-item${item.path === active?.path ? ' active' : ''}`}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={item.path === active?.path ? 'page' : undefined}
                >
                  <VisualIcon name={VISUAL_ICON_BY_LABEL[item.label]} active={item.path === active?.path} size={23} />
                  <span>{expanded ? item.label : short(item)}</span>
                </a>
              ))}
            </React.Fragment>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button type="button" className="nav-item" onClick={() => setExpanded((v) => !v)} title="显示与偏好">
            <VisualIcon name="GearSix" size={23} />
            <span>{expanded ? '显示与偏好' : '设置'}</span>
          </button>
        </div>
      </aside>

      <main className="workspace">
        {!isLoginPage && (
          <div className="topbar">
          <div className="breadcrumbs">
            <a href="#/workbench">我的工作</a>
            {crumbsValue.map((crumb, index) => (
              <React.Fragment key={`${crumb}-${index}`}>
                <span>/</span>
                {index === crumbsValue.length - 1 ? <strong>{crumb}</strong> : <span>{crumb}</span>}
              </React.Fragment>
            ))}
            </div>
          <div className="account-area">
            {/* 视觉稿三要素（2026-12-06 七十四节对齐）：查找 / 工厂范围 / 人员卡片 */}
            <a className="topbar-search" href="#/page/task-search" aria-label="查找工作区与任务" title="查找工作区与任务">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14" />
              </svg>
              <span>查找</span>
            </a>
            <span className="site-label" title={`当前工作范围：${tenantName || '未选定'}`}>
              {tenantName || '当前工作范围'}
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6l4 4 4-4" />
              </svg>
            </span>
            <span className="account-divider" />
            <button
              type="button"
              className="account-button"
              title="切换人员与工作范围"
              aria-label="切换人员与工作范围"
              onClick={() => { window.location.hash = '#/page/session-preview'; }}
            >
              <span className="avatar" aria-hidden="true">{login.person ? login.person.slice(0, 1) : '人'}</span>
              <span className="account-text">
                <strong>{login.person || '未选择人员'}</strong>
                <small>{(() => { try { const base = login.person && login.roleName ? login.roleName : '我的工作'; return staffCount ? `${base} · 在册 ${staffCount.toLocaleString('zh-CN')} 人` : base; } catch { return '我的工作'; } })()}</small>
              </span>
              <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6l4 4 4-4" />
              </svg>
            </button>
          </div>
        </div>
        )}
        {/* 业务链定位（视觉稿 App.jsx 779 行同款位置：topbar 之后、内容之前，全站级） */}
        {/* 视觉稿口径（App.jsx 711/779）：route=页面 route（hash 尾段），parentRoute=域 id。
            本侧业务路径 → 视觉稿 route：/page/<name> 取 <name>；/quality/x → quality 域页签名另查；
            工程域 4 页签已挂 /page/engineering-bundle|parameters|change，与 flowData route 同名。
            登录页（session-preview）不渲染（视觉稿 779 行 !isLoginPage 口径）。
            H01 页型豁免（2026-12-19 方案 §2.1）：评审目录/设计演示页不挂业务链，改一行页型标识；
            移动作业页链收敛（compact 由 BusinessChainNavigation 自身窄屏规则承接，此处先豁免错配形态）。 */}
        {!isLoginPage && path !== '/overview' && chainNavMode !== 'none' && (
          <BusinessChainNavigation
            route={pageRouteOf(path)}
            parentRoute={visualDomainOf(path)}
            mobileWork={isMobileWorkRoute(path)}
          />
        )}
        {!isLoginPage && path !== '/overview' && chainNavMode === 'none' && PAGE_KIND_LABEL[pageKind] && (
          <p className="page-kind-note" role="note">{PAGE_KIND_LABEL[pageKind]}</p>
        )}
        <div className="app-content">
          {children}
          {/* 视觉稿 App.jsx 790 行：旅程页 AI 核对 + 下游去向（19 页共用） */}
          {(() => { const r = pageRouteOf(path); return (journeyStuck as Record<string, unknown>)[r] ? <JourneyReviewMount key={r} route={r} /> : null; })()}
          {(() => { const r = pageRouteOf(path); return (journeyDownstream as Record<string, unknown>)[r] ? <JourneyDownstream item={(journeyDownstream as Record<string, unknown>)[r]} /> : null; })()}
          <TableAutoPager />
          <PageEmptyHint />
        </div>
        <MesAssistantChat route={pageRouteOf(path)} />
      </main>
    </div>
  );
}

export default AppShell;
