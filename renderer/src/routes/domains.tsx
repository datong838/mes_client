/**
 * 分域手工接线路由
 *
 * 与 generated.tsx 的区别：这里的页面 props 需要一个「客户端」实例
 * （InventoryApiClient / HttpClientLike / ApiClient / TypedHttpClient …），
 * 自动生成器判不出运行时形状，所以手工接。
 *
 * 断言方式：`liveClient as unknown as Parameters<typeof XxxPage>[0]['client']`
 * —— 用页面自己声明的 props 类型取 client 字段，不写 any，也不用额外导出类型。
 *
 * 每次接线后必须真跑一遍页面（不只是 tsc 通过）：信封键、枚举值、粒度
 * 都可能与服务端不一致，tsc 看不出来。
 */
import React from 'react';
import { liveClient } from '../lib/liveClient.js';
// 2026-12-05 P1 批次接入：这 4 页组件早就写好了，但一直没挂路由（后端路径也 404）。
// 后端已在 p1-gap.page.ts 补齐接口，这里一次挂上；页面自带 fetch client（props 可选），无需注入。
import { CostHistoryPage } from '../pages/d/costHistory/costHistory.js';
import { QualityPolicyMaterialsPage } from '../pages/d/qualityPolicyMaterials/qualityPolicyMaterials.js';
import { QuickStatsPage } from '../pages/d/quickStats/quickStats.js';
import { SchedulingConflictPage } from '../pages/d/schedulingConflict/schedulingConflict.js';
import { TransportHandoffPage } from '../pages/d/transportHandoff/transportHandoff.js';
import { BillTrackingPage } from '../pages/d/billTracking/billTracking.js';
import { YieldExceptionPage } from '../pages/d/yieldException/yieldException.js';
import MessageWorkspace from '../pages/d/messageCenter/messageCenter.js';
import CollaborationWorkspace from '../pages/d/collaborationHome/collaborationHome.js';
import CustomerDemandWorkspace from '../pages/d/customerDemand/CustomerDemandWorkspace.js';
import ProductSpecificationWorkspace from '../pages/d/productSpecification/ProductSpecificationWorkspace.js';
import EngineeringBundleWorkspace from '../pages/d/engineeringBundle/EngineeringBundleWorkspace.js';
import ParameterProfilesWorkspace from '../pages/d/parameterProfiles/ParameterProfilesWorkspace.js';
import EngineeringChangeWorkspace from '../pages/d/engineeringChangeVisual/EngineeringChangeWorkspace.js';
import ProductionSourcesWorkspace from '../pages/d/productionSourcesVisual/ProductionSourcesWorkspace.js';
import ProductionPlanIntakeWorkspace from '../pages/d/productionSourcesVisual/ProductionPlanIntakeWorkspace.js';
import DispatchCommitmentsWorkspace from '../pages/d/dispatchCommitmentsVisual/DispatchCommitmentsWorkspace.js';
import ProductionRemainderWorkspace from '../pages/d/productionRemainderVisual/ProductionRemainderWorkspace.js';
import ProcurementWorkspace from '../pages/d/procurementVisual/ProcurementWorkspace.js';
import PurchaseOrderWorkspace from '../pages/d/purchaseOrderVisual/PurchaseOrderWorkspace.js';
import SubcontractingWorkspace from '../pages/d/subcontractingVisual/SubcontractingWorkspace.js';
import MaterialConversionWorkspace from '../pages/d/materialConversionVisual/MaterialConversionWorkspace.js';
import ReceivingWorkspace from '../pages/d/receivingVisual/ReceivingWorkspace.js';
import InventoryWorkspace from '../pages/d/inventoryVisual/InventoryWorkspace.js';
import StocktakeWorkspace from '../pages/d/stocktakeVisual/StocktakeWorkspace.js';
import ShippingWorkspace from '../pages/d/shippingVisual/ShippingWorkspace.js';
import TransportDeliveryWorkspace from '../pages/d/transportDeliveryVisual/TransportDeliveryWorkspace.js';
import ExecutionEntry from '../pages/d/executionVisual/ExecutionEntry.js';
import ReportingWorkspace from '../pages/d/reportingVisual/ReportingWorkspace.js';
import ActualObservationWorkspace from '../pages/d/actualObservationVisual/ActualObservationWorkspace.js';
import InspectionStandardsRoot from '../pages/d/inspectionStandards/InspectionStandardsRoot.js';
import InspectionRoot from '../pages/d/inspectionVisual/InspectionRoot.js';
import QualityWorkspace from '../pages/d/qualityFull/QualityWorkspace.js';
import QualityScopeWorkspace from '../pages/d/qualityScopeVisual/QualityScopeWorkspace.js';
import QualityCaseWorkspace from '../pages/d/qualityCaseVisual/QualityCaseWorkspace.js';
import EquipmentCareWorkspace from '../pages/d/equipmentCareVisual/EquipmentCareWorkspace.js';
import EquipmentMaintenanceWorkspace from '../pages/d/equipmentMaintenanceVisual/EquipmentMaintenanceWorkspace.js';
import EquipmentQualificationWorkspace from '../pages/d/equipmentQualificationVisual/EquipmentQualificationWorkspace.js';
import EnergyMeteringWorkspace from '../pages/d/energyMeteringVisual/EnergyMeteringWorkspace.js';
import EnergyAllocationWorkspace from '../pages/d/energyAllocationVisual/EnergyAllocationWorkspace.js';
import ToolingWorkspace from '../pages/d/toolingVisual/ToolingWorkspace.js';
import ToolingCustodyWorkspace from '../pages/d/toolingCustodyVisual/ToolingCustodyWorkspace.js';
import ToolingLifecycleWorkspace from '../pages/d/toolingLifecycleVisual/ToolingLifecycleWorkspace.js';
import PeopleQualificationsWorkspace from '../pages/d/peopleVisual/PeopleQualificationsWorkspace.js';
import PayrollCalculationWorkspace from '../pages/d/payrollCalculationVisual/PayrollCalculationWorkspace.js';
import PayrollSettlementWorkspace from '../pages/d/payrollSettlementVisual/PayrollSettlementWorkspace.js';
import DocumentReviewWorkspace from '../pages/d/documentReviewVisual/DocumentReviewWorkspace.js';
import KnowledgeWikiWorkspace from '../pages/d/knowledgeWikiVisual/KnowledgeWikiWorkspace.js';
import RuleDraftsWorkspace from '../pages/d/ruleDraftsVisual/RuleDraftsWorkspace.js';
import QualityPolicyMaterialsWorkspace from '../pages/d/qualityPolicyMaterialsVisual/QualityPolicyMaterialsWorkspace.js';
import MasterImportsVisualWorkspace from '../pages/d/masterImportsVisual/MasterImportsWorkspace.js';
import TerminalGovernanceWorkspace from '../pages/d/terminalGovernanceVisual/TerminalGovernanceWorkspace.js';
import ConfigurationGovernanceWorkspace from '../pages/d/configurationGovernanceVisual/ConfigurationGovernanceWorkspace.js';
import ManagementOverviewWorkspace from '../pages/d/managementOverviewVisual/ManagementOverviewWorkspace.js';
import ImprovementCasesWorkspace from '../pages/d/improvementCasesVisual/ImprovementCasesWorkspace.js';
import PriceRiskPlanWorkspace from '../pages/d/priceRiskPlanVisual/PriceRiskPlanWorkspace.js';
import ControlledOutputWorkspace from '../pages/d/controlledOutputVisual/ControlledOutputWorkspace.js';
import CustomerServiceWorkspace from '../pages/d/customerServiceVisual/CustomerServiceWorkspace.js';
import QuickStats from '../pages/d/quickStatsVisual/QuickStats.js';
import MaterialConsumption from '../pages/d/materialConsumptionVisual/MaterialConsumption.js';
import CostMonthly from '../pages/d/costMonthlyVisual/CostMonthly.js';
import QuotationWorkspace from '../pages/d/quotationVisual/QuotationWorkspace.js';
import SalesOrdersWorkspace from '../pages/d/salesOrdersVisual/SalesOrdersWorkspace.js';
import OrderLifecycleWorkspace from '../pages/d/orderLifecycleVisual/OrderLifecycleWorkspace.js';
import CustomerEngineeringWorkspace from '../pages/d/customerEngineeringVisual/CustomerEngineeringWorkspace.js';
import SalesHandoffWorkspace from '../pages/d/salesHandoffVisual/SalesHandoffWorkspace.js';
import FinanceWorkspace from '../pages/d/financeVisual/FinanceWorkspace.js';
import PaymentsWorkspace from '../pages/d/paymentsVisual/PaymentsWorkspace.js';
import SalesSettlementWorkspace from '../pages/d/salesSettlementVisual/SalesSettlementWorkspace.js';
import InvoicingWorkspace from '../pages/d/invoicingVisual/InvoicingWorkspace.js';
import PeriodCloseWorkspace from '../pages/d/periodCloseVisual/PeriodCloseWorkspace.js';
import CostingWorkspace from '../pages/d/costingVisual/CostingWorkspace.js';
import ExpensesWorkspace from '../pages/d/expensesVisual/ExpensesWorkspace.js';
import OpeningStocktake from '../pages/d/openingBalanceVisual/OpeningStocktake.js';
import OpeningShipment from '../pages/d/openingBalanceVisual/OpeningShipment.js';
import OpeningReceivable from '../pages/d/openingBalanceVisual/OpeningReceivable.js';
import OpeningPayable from '../pages/d/openingBalanceVisual/OpeningPayable.js';
import WorkOrderSummary from '../pages/d/workOrderSummaryVisual/WorkOrderSummary.js';
import OperationLog from '../pages/d/operationLogVisual/OperationLog.js';
import OrderCalendar from '../pages/d/calendarVisual/OrderCalendar.js';
import ProductionCalendar from '../pages/d/calendarVisual/ProductionCalendar.js';
import MaterialCalendar from '../pages/d/calendarVisual/MaterialCalendar.js';
import OrderTransfer from '../pages/d/orderTransferVisual/OrderTransfer.js';
import StockLedger from '../pages/d/stockLedgerVisual/StockLedger.js';
import UnstartedDemand from '../pages/d/unstartedDemandVisual/UnstartedDemand.js';
import TheoreticalStock from '../pages/d/theoreticalStockVisual/TheoreticalStock.js';
import MaterialVariance from '../pages/d/materialVarianceVisual/MaterialVariance.js';
import SpotBalance from '../pages/d/spotBalanceVisual/SpotBalance.js';
import ProductFlowBalance from '../pages/d/productFlowBalanceVisual/ProductFlowBalance.js';
import MaterialStats from '../pages/d/materialStatsVisual/MaterialStats.js';
import YieldException from '../pages/d/yieldExceptionVisual/YieldException.js';
import JobSystem from '../pages/d/jobSystemVisual/JobSystem.js';
import LaborQuota from '../pages/d/laborQuotaVisual/LaborQuota.js';
import SalesFeeSettlement from '../pages/d/salesFeeSettlementVisual/SalesFeeSettlement.js';
import PayableImport from '../pages/d/payableImportVisual/PayableImport.js';
import AluminiumPrice from '../pages/d/aluminiumPriceVisual/AluminiumPrice.js';
import FuturesBook from '../pages/d/futuresBookVisual/FuturesBook.js';
import HedgeClosing from '../pages/d/hedgeClosingVisual/HedgeClosing.js';
import CustomerReconciliation from '../pages/d/customerReconciliationVisual/CustomerReconciliation.js';
import AuxMaterial from '../pages/d/auxMaterialVisual/AuxMaterial.js';
import CorrectionRecoveryWorkspace from '../pages/d/correctionRecoveryVisual/CorrectionRecoveryWorkspace.js';
import RecoveryExecutionWorkspace from '../pages/d/recoveryVisual/RecoveryExecutionWorkspace.js';
import RecoveryPlanningWorkspace from '../pages/d/recoveryVisual/RecoveryPlanningWorkspace.js';
import ProductionPlanIntakeWorkspaceAlias from '../pages/d/productionSourcesVisual/ProductionPlanIntakeWorkspace.js';
import { InspectionPage } from '../pages/d/inspection/inspection.js';
import { CorrectionJourneyPage } from '../pages/d/correctionJourney/correctionJourney.js';
import { SessionPreviewPage } from '../pages/w/sessionPreview/sessionPreview.js';
import { OrderAssistComparePage } from '../pages/d/orderAssistCompare/orderAssistCompare.js';
import { EngineeringJourneyLive } from '../pages/d/engineeringJourney/engineeringJourneyLive.js';
import { LaborQuotaPage } from '../pages/d/laborQuota/laborQuota.js';
import { MeterReadingPage } from '../pages/d/meterReading/meterReading.js';
import { QualityStandardsPage } from '../pages/d/qualityStandards/qualityStandards.js';
import { QualityExemptionPage } from '../pages/d/qualityExemption/qualityExemption.js';
import { InterfaceStatesPage } from '../pages/d/interfaceStates/interfaceStates.js';
import { OfflineQueuePage } from '../pages/d/offlineQueue/offlineQueue.js';
import { CorrectionRecoveryPage } from '../pages/d/correctionRecovery/correctionRecovery.js';
import { SyncReviewPage } from '../pages/u/syncReview/syncReview.js';
import { ImprovementJourneyPage } from '../pages/n/improvementJourney/improvementJourney.js';
import { EnergySharingPage, createEnergySharingApi } from '../pages/d/energySharing/energySharing.js';
import { EnergyUsageDraftPage } from '../pages/d/energyUsageDraft/energyUsageDraft.js';
import { NonconformingDispositionDraftPage } from '../pages/d/nonconformingDispositionDraft/nonconformingDispositionDraft.js';
import { SharedPage } from '../pages/d/shared/shared.js';
import { OrderTracePage } from '../pages/trace/orderTrace.js';
// 2026-12-05 第十七节试点：模具试模记录（已按视觉稿骨架改造后挂载）
import { MoldTrialPage } from '../pages/d/moldTrial/moldTrial.js';
import { TaskSearchPage } from '../pages/d/taskSearch/taskSearch.js';
import { OrderSecondDeliveryPage } from '../pages/d/orderSecondDelivery/orderSecondDelivery.js';
import { PlanningJourney } from '../pages/d/planningJourney/planningJourney.js';
import { ReviewPortal } from '../pages/w/reviewPortal/reviewPortal.js';
import { PriceRiskPlanPage } from '../pages/d/priceRiskPlan/priceRiskPlan.js';
import { LaborEntryPage } from '../pages/d/laborEntry/laborEntry.js';
import { CashHandoffPage } from '../pages/d/cashHandoff/cashHandoff.js';
import { PayslipAppealPage } from '../pages/d/payslipAppeal/payslipAppeal.js';
import { SettlementJourney } from '../pages/d/settlementJourney/settlementJourney.js';
import { ImportPreviewPage } from '../pages/w/importPreview/importPreview.js';
import { AluminiumExposurePage } from '../pages/d/aluminiumExposure/aluminiumExposure.js';
import {
  SupplierSelectorReview,
  createSupplierService,
  createHttpClient as createSupplierHttpClient,
} from '../pages/w/supplierSelectorReview/supplierSelectorReview.js';
import {
  PurchaseDelayHandoffPage,
  createDefaultHandler as createDelayHandler,
} from '../pages/d/purchaseDelayHandoff/purchaseDelayHandoff.js';

import { WarehouseJourney } from '../pages/d/warehouseJourney/warehouseJourney.js';
import { SubcontractMaterialsPage } from '../pages/d/subcontractMaterials/subcontractMaterials.js';
import { BankAccountPage, createBankAccountApi } from '../pages/d/bankAccount/bankAccount.js';
import { InvoiceMatchPage } from '../pages/d/invoiceMatch/invoiceMatch.js';
import { SalesFeeSettlementPage, createSalesFeeSettlementApi } from '../pages/d/salesFeeSettlement/salesFeeSettlement.js';
import {
  CustomerCreditLivePage,
  PayrollVarianceLivePage,
  SettlementSourceLivePage,
} from '../pages/d/finance/financeLive.js';
import {
  EquipmentAvailabilityLivePage,
  MoldCustodyLivePage,
  MoldRetirementLivePage,
  MoldTrialLivePage,
  ToolingLifecycleLivePage,
  ToolingOverviewLivePage,
} from '../pages/d/equipment/equipmentLive.js';
import {
  StockOverviewLivePage,
  TheoreticalStockLivePage,
  MaterialConsumptionLivePage,
  WarehouseTaskRouteLivePage,
  LocationMasterLivePage,
} from '../pages/d/stock/stockLive.js';

export interface DomainRoute {
  path: string;
  title: string;
  render: () => React.ReactElement;
}

/**
 * 票据页的服务层用的是「相对 API_BASE 的路径」（`http.get('/list')`），
 * 而 liveClient 只认绝对路径或裸路径。直接注入 liveClient 会把 `/list` 拼成 `/api/tnet/list`，
 * 后端返回 404 但页面只显示「暂无数据」—— 这里的适配器负责补上前缀。
 */
const billTrackingHttp = {
  get: <T,>(path: string, params?: Record<string, string | number | undefined>) =>
    liveClient.get<T>(`billTracking${path}`, params),
  post: <T,>(path: string, body?: unknown) => liveClient.post<T>(`billTracking${path}`, body),
};

/** 成品率页（A2 决策）组件打绝对路径 `/api/tnet/yield-exception/...`，liveClient 只认相对 tnet 路径——剥前缀适配。 */
const yieldExceptionHttp = {
  get: <T,>(path: string, params?: Record<string, string | number | undefined>) =>
    liveClient.get<T>(path.replace('/api/tnet/', ''), params),
  post: <T,>(path: string, body?: unknown) => liveClient.post<T>(path.replace('/api/tnet/', ''), body),
};

export const DOMAIN_ROUTES: DomainRoute[] = [
  {
    path: '/stock/inventory',
    title: '库存总览',
    render: () => <StockOverviewLivePage />,
  },
  {
    path: '/stock/theoretical',
    title: '理论库存',
    render: () => <TheoreticalStockLivePage />,
  },
  {
    path: '/stock/warehouse-journey',
    title: '仓库旅程',
    render: () => (
      <WarehouseJourney client={liveClient as unknown as Parameters<typeof WarehouseJourney>[0]['client']} />
    ),
  },
  {
    path: '/stock/warehouse-task-route',
    title: '仓储任务路线',
    render: () => <WarehouseTaskRouteLivePage />,
  },
  {
    path: '/stock/location-master',
    title: '库位主数据',
    render: () => <LocationMasterLivePage />,
  },
  {
    path: '/stock/material-consumption',
    title: '物料耗用',
    render: () => <MaterialConsumptionLivePage />,
  },
  {
    path: '/stock/subcontract-materials',
    title: '委外材料',
    render: () => (
      <SubcontractMaterialsPage
        client={liveClient as unknown as Parameters<typeof SubcontractMaterialsPage>[0]['client']}
      />
    ),
  },
  {
    path: '/finance/customer-credit',
    title: '客户信用',
    render: () => <CustomerCreditLivePage />,
  },
  {
    path: '/finance/bank-account',
    title: '银行账户',
    render: () => <BankAccountPage api={createBankAccountApi(liveClient)} />,
  },
  {
    path: '/finance/payroll-variance',
    title: '工资偏差',
    render: () => <PayrollVarianceLivePage />,
  },
  {
    path: '/finance/settlement-source',
    title: '结算来源',
    render: () => <SettlementSourceLivePage />,
  },
  {
    path: '/finance/sales-fee-settlement',
    title: '销售费用结算',
    render: () => <SalesFeeSettlementPage api={createSalesFeeSettlementApi(liveClient)} />,
  },
  {
    path: '/finance/invoice-match',
    title: '发票匹配',
    render: () => <InvoiceMatchPage />,
  },
  {
    path: '/equipment/availability',
    title: '设备可用性',
    render: () => <EquipmentAvailabilityLivePage />,
  },
  {
    path: '/equipment/mold-custody',
    title: '模具收发',
    render: () => <MoldCustodyLivePage />,
  },
  {
    path: '/equipment/mold-retirement',
    title: '模具报废评估',
    render: () => <MoldRetirementLivePage />,
  },
  {
    path: '/equipment/mold-trial',
    title: '试模记录',
    render: () => <MoldTrialLivePage />,
  },
  {
    path: '/equipment/tooling-lifecycle',
    title: '工装寿命',
    render: () => <ToolingLifecycleLivePage />,
  },
  {
    path: '/equipment/tooling',
    title: '模具台账',
    render: () => <ToolingOverviewLivePage />,
  },
  {
    path: '/trace/order',
    title: '订单主线穿透',
    render: () => <OrderTracePage />,
  },

  {
    path: '/equipment/mold-trial-record',
    title: '模具试模记录',
    render: () => (
      <MoldTrialPage
        apiClient={liveClient as unknown as Parameters<typeof MoldTrialPage>[0]['apiClient']}
      />
    ),
  },
  {
    path: '/page/task-search',
    title: '跨域搜索',
    render: () => (
      <TaskSearchPage client={liveClient as unknown as Parameters<typeof TaskSearchPage>[0]['client']} />
    ),
  },
  {
    path: '/purchase/delay-handoff',
    title: '采购到货延迟交接',
    render: () => (
      // 页面默认 base 是 '/api'，而它的路径已自带 /api/tnet → 会变成 /api/api/tnet，
      // 所以这里显式传空 base（vite 已把 /api 代理到 8080）
      <PurchaseDelayHandoffPage handler={createDelayHandler('')} />
    ),
  },
  {
    path: '/delivery/second-delivery',
    title: '第二批交付准备',
    render: () => (
      <OrderSecondDeliveryPage
        api={liveClient as unknown as Parameters<typeof OrderSecondDeliveryPage>[0]['api']}
      />
    ),
  },
  {
    path: '/planning/journey',
    title: '生产需求与排程跟进',
    render: () => (
      <PlanningJourney
        apiClient={liveClient as unknown as Parameters<typeof PlanningJourney>[0]['apiClient']}
      />
    ),
  },
  {
    path: '/purchase/supplier-selector',
    title: '选择供应商',
    render: () => (
      <SupplierSelectorReview
        service={createSupplierService(createSupplierHttpClient({ baseUrl: '' }) as never)}
      />
    ),
  },
  {
    path: '/review/portal',
    title: '审核门户',
    render: () => (
      <ReviewPortal
        client={liveClient as unknown as Parameters<typeof ReviewPortal>[0]['client']}
      />
    ),
  },
  {
    path: '/finance/price-risk',
    title: '价格敞口与资金计划',
    render: () => (
      <PriceRiskPlanPage
        http={liveClient as unknown as Parameters<typeof PriceRiskPlanPage>[0]['http']}
        portfolioId="ALL"
        asOfDate="2026-12-05"
      />
    ),
  },
  {
    path: '/hr/labor-entry',
    title: '登记作业工时',
    render: () => (
      <LaborEntryPage
        apiClient={liveClient as unknown as Parameters<typeof LaborEntryPage>[0]['apiClient']}
      />
    ),
  },
  {
    path: '/finance/cash-handoff',
    title: '现金交接核对',
    render: () => <CashHandoffPage />,
  },
  {
    path: '/hr/payslip-appeal',
    title: '我的工资条',
    render: () => (
      <PayslipAppealPage
        http={liveClient as unknown as Parameters<typeof PayslipAppealPage>[0]['http']}
      />
    ),
  },
  {
    path: '/finance/settlement-journey',
    title: '销售结算与收款跟进',
    render: () => (
      <SettlementJourney
        http={liveClient as unknown as Parameters<typeof SettlementJourney>[0]['http']}
      />
    ),
  },
  {
    path: '/stock/import-preview',
    title: '物料导入暂存区',
    render: () => <ImportPreviewPage />,
  },
  {
    path: '/finance/aluminium-exposure',
    title: '铝价基差暴露',
    render: () => (
      <AluminiumExposurePage
        http={liveClient as unknown as Parameters<typeof AluminiumExposurePage>[0]['http']}
      />
    ),
  },
  // ── P1 批次（2026-12-05）：源表齐的 4 页 ──────────────────────
  {
    path: '/finance/cost-history',
    title: '历史期间成本',
    render: () => <CostHistoryPage apiClient={liveClient} />,
  },
  {
    path: '/quality/policy-materials',
    title: '质量完整材料编制',
    render: () => <QualityPolicyMaterialsPage http={liveClient} />,
  },
  {
    path: '/page/quick-stats',
    title: '统计小助手',
    render: () => <QuickStatsPage client={liveClient} />,
  },
  {
    path: '/planning/scheduling-conflicts',
    title: '排程受阻',
    render: () => <SchedulingConflictPage client={liveClient} />,
  },
  // ── P2 批次（2026-12-05）：有主表缺字段，先交付能给的 ──────────
  {
    path: '/logistics/transport-handoff',
    title: '配车与运输交接',
    render: () => <TransportHandoffPage http={liveClient} />,
  },
  {
    path: '/finance/bill-tracking',
    title: '承兑票据跟进',
    render: () => <BillTrackingPage httpClient={billTrackingHttp} />,
  },
  {
    path: '/production/yield-exception',
    title: '异常成品率',
    render: () => <YieldExceptionPage httpClient={yieldExceptionHttp} />,
  },
  {
    path: '/page/messages',
    title: '任务消息',
    render: () => <MessageWorkspace />,
  },
  {
    path: '/page/collaboration',
    title: '跨岗协同',
    render: () => <CollaborationWorkspace />,
  },
  {
    path: '/page/customer-demand',
    title: '客户与需求',
    render: () => <CustomerDemandWorkspace />,
  },
  {
    path: '/page/product-specification',
    title: '产品与工程',
    render: () => <ProductSpecificationWorkspace />,
  },
  // ── 八十五节：计划与排程域五页签（视觉稿 production-sources / production-plan-intake / planning / dispatch-commitments / production-remainder）──
  {
    path: '/page/production-sources',
    title: '需求齐套与生产来源',
    render: () => <ProductionSourcesWorkspace />,
  },
  {
    path: '/page/production-plan-intake',
    title: '生产单排程接收',
    render: () => <ProductionPlanIntakeWorkspace />,
  },
  {
    path: '/page/planning',
    title: '冻结仿真与排程',
    render: () => <ProductionPlanIntakeWorkspace planning />,
  },
  {
    path: '/page/dispatch-commitments',
    title: '派工分解与资源材料承诺',
    render: () => <DispatchCommitmentsWorkspace />,
  },
  {
    path: '/page/production-remainder',
    title: '余量重排、关闭与重开',
    render: () => <ProductionRemainderWorkspace />,
  },
  // ── 八十六节：采购与供应域四页签（视觉稿 procurement / purchase-order / subcontracting / material-conversion）──
  {
    path: '/page/procurement',
    title: '需求与报价核准',
    render: () => <ProcurementWorkspace />,
  },
  {
    path: '/page/purchase-order',
    title: '采购单编制与签发',
    render: () => <PurchaseOrderWorkspace />,
  },
  {
    path: '/page/subcontracting',
    title: '委外协议与交接',
    render: () => <SubcontractingWorkspace />,
  },
  {
    path: '/page/material-conversion',
    title: '废铝换棒与转换',
    render: () => <MaterialConversionWorkspace />,
  },
  // ── 八十七节：物料与仓储域五页签（视觉稿 warehouse / inventory / stocktake / shipping / transport-delivery）──
  {
    path: '/page/warehouse',
    title: '暂收实收与计价',
    render: () => <ReceivingWorkspace />,
  },
  {
    path: '/page/inventory',
    title: '库存作业与领退',
    render: () => <InventoryWorkspace />,
  },
  {
    path: '/page/stocktake',
    title: '盘点与差额处理',
    render: () => <StocktakeWorkspace />,
  },
  {
    path: '/page/shipping',
    title: '发货通知与实际出库',
    render: () => <ShippingWorkspace />,
  },
  {
    path: '/page/transport-delivery',
    title: '运输、签收、退回与费用',
    render: () => <TransportDeliveryWorkspace />,
  },
  // ── 八十八节：生产执行域三页签（视觉稿 production / reporting / actual-observation）──
  {
    path: '/page/production',
    title: '现场执行与占用',
    render: () => <ExecutionEntry />,
  },
  {
    path: '/page/reporting',
    title: '人工自动报工与纠正',
    render: () => <ReportingWorkspace />,
  },
  {
    path: '/page/actual-observation',
    title: '现场观察与交接',
    render: () => <ActualObservationWorkspace />,
  },
  // ── 八十九节：质量与处置域五页签（视觉稿 inspection-standards / inspection / quality / quality-scope / quality-case）──
  {
    path: '/page/inspection-standards',
    title: '标准与检验准备',
    render: () => <InspectionStandardsRoot />,
  },
  {
    path: '/page/inspection',
    title: '采样、原值与检验结果',
    render: () => <InspectionRoot />,
  },
  {
    path: '/page/quality',
    title: '隔离品用途与处置',
    render: () => <QualityWorkspace />,
  },
  {
    path: '/page/quality-scope',
    title: '免检与件质量',
    render: () => <QualityScopeWorkspace />,
  },
  {
    path: '/page/quality-case',
    title: '客诉与整改验证',
    render: () => <QualityCaseWorkspace />,
  },
  // ── 九十节：资源与支撑域（设备 5 页签 / 模具 3 页签 / 人事 3 页签 / 文件知识 2 页签）──
  {
    path: '/page/equipment',
    title: '设备定义、能力与投用',
    render: () => <EquipmentCareWorkspace />,
  },
  {
    path: '/page/equipment-maintenance',
    title: '报障、维修与备件',
    render: () => <EquipmentMaintenanceWorkspace />,
  },
  {
    path: '/page/equipment-qualification',
    title: '独立复验与有限恢复',
    render: () => <EquipmentQualificationWorkspace />,
  },
  {
    path: '/page/energy-metering',
    title: '表计与读数',
    render: () => <EnergyMeteringWorkspace />,
  },
  {
    path: '/page/energy-allocation',
    title: '能源分摊与估值',
    render: () => <EnergyAllocationWorkspace />,
  },
  {
    path: '/page/tooling',
    title: '模具定义与技术验收',
    render: () => <ToolingWorkspace />,
  },
  {
    path: '/page/tooling-custody',
    title: '借还、位置与实际交接',
    render: () => <ToolingCustodyWorkspace />,
  },
  {
    path: '/page/tooling-lifecycle',
    title: '使用、维修与受控复用',
    render: () => <ToolingLifecycleWorkspace />,
  },
  {
    path: '/page/people',
    title: '任职与资格',
    render: () => <PeopleQualificationsWorkspace />,
  },
  {
    path: '/page/payroll-calculation',
    title: '工资与提成草算',
    render: () => <PayrollCalculationWorkspace />,
  },
  {
    path: '/page/payroll-settlement',
    title: '工资发布与清偿',
    render: () => <PayrollSettlementWorkspace />,
  },
  {
    path: '/page/document-review',
    title: '文件与审阅',
    render: () => <DocumentReviewWorkspace />,
  },
  {
    path: '/page/knowledge-wiki',
    title: '岗位知识库',
    render: () => <KnowledgeWikiWorkspace />,
  },
  // ── 九十一节：治理域 5 页签 + 汇总与商业 4 页签 ──
  {
    path: '/page/rule-drafts',
    title: '规则参数编制',
    render: () => <RuleDraftsWorkspace />,
  },
  {
    path: '/page/quality-policy-materials',
    title: '质量完整材料编制',
    render: () => <QualityPolicyMaterialsWorkspace />,
  },
  {
    path: '/page/master-imports',
    title: '主资料与受控导入',
    render: () => <MasterImportsVisualWorkspace />,
  },
  {
    path: '/page/terminal-governance',
    title: '终端设备与内部通知',
    render: () => <TerminalGovernanceWorkspace />,
  },
  {
    path: '/page/configuration-governance',
    title: '校验审批与能力治理',
    render: () => <ConfigurationGovernanceWorkspace />,
  },
  {
    path: '/page/management-overview',
    title: '经营指标与风险解释',
    render: () => <ManagementOverviewWorkspace />,
  },
  {
    path: '/page/improvement-cases',
    title: '跨部门决策与改进闭环',
    render: () => <ImprovementCasesWorkspace />,
  },
  {
    path: '/page/price-risk-plan',
    title: '价格敞口套保与资金计划',
    render: () => <PriceRiskPlanWorkspace />,
  },
  {
    path: '/page/controlled-output',
    title: '模板与受控输出',
    render: () => <ControlledOutputWorkspace />,
  },
  // ── 九十二节：汇总组收尾（视觉稿 customer-service）──
  {
    path: '/page/customer-service',
    title: '企业服务与模型额度',
    render: () => <CustomerServiceWorkspace />,
  },
  {
    path: '/page/quick-stats',
    title: '统计小助手',
    render: () => <QuickStats />,
  },
  {
    path: '/page/material-consumption',
    title: '物料消耗统计',
    render: () => <MaterialConsumption />,
  },
  {
    path: '/page/cost-history',
    title: '成本月度汇总',
    render: () => <CostMonthly />,
  },
  // ── 九十三节：销售域 5 页签（视觉稿 quotation / sales-orders / order-lifecycle / customer-engineering / sales-handoff）──
  {
    path: '/page/quotation',
    title: '报价与审价',
    render: () => <QuotationWorkspace />,
  },
  {
    path: '/page/sales-orders',
    title: '订单与分批交付',
    render: () => <SalesOrdersWorkspace />,
  },
  {
    path: '/page/order-lifecycle',
    title: '订单变更与余量',
    render: () => <OrderLifecycleWorkspace />,
  },
  {
    path: '/page/customer-engineering',
    title: '客户工程确认',
    render: () => <CustomerEngineeringWorkspace />,
  },
  {
    path: '/page/sales-handoff',
    title: '履约风险与岗位交接',
    render: () => <SalesHandoffWorkspace />,
  },
  // ── 九十三节：财务域 7 页签（视觉稿 period-close / sales-settlement / invoicing / payments / finance / costing / expenses）──
  {
    path: '/page/period-close',
    title: '期间结账与受控更正',
    render: () => <PeriodCloseWorkspace />,
  },
  {
    path: '/page/sales-settlement',
    title: '销售结算与来源',
    render: () => <SalesSettlementWorkspace />,
  },
  {
    path: '/page/invoicing',
    title: '税票登记与期间审核',
    render: () => <InvoicingWorkspace />,
  },
  {
    path: '/page/payments',
    title: '实际收付、票据与计划',
    render: () => <PaymentsWorkspace />,
  },
  {
    path: '/page/finance',
    title: '资金与债务核销',
    render: () => <FinanceWorkspace />,
  },
  {
    path: '/page/costing',
    title: '成本核算与用途链',
    render: () => <CostingWorkspace />,
  },
  {
    path: '/page/expenses',
    title: '费用、报销与用途控制',
    render: () => <ExpensesWorkspace />,
  },
  // ── 九十四节：31 散页（期初/台账/日历/统计/价格/回收等专项页）──
  {
    path: '/page/planning-legacy-preview',
    title: '历史固定布局预览',
    render: () => <ProductionPlanIntakeWorkspaceAlias planning />,
  },
  {
    path: '/page/opening-stocktake',
    title: '期初盘点',
    render: () => <OpeningStocktake />,
  },
  {
    path: '/page/opening-shipment',
    title: '期初发货',
    render: () => <OpeningShipment />,
  },
  {
    path: '/page/opening-receivable',
    title: '期初应收',
    render: () => <OpeningReceivable />,
  },
  {
    path: '/page/opening-payable',
    title: '期初应付',
    render: () => <OpeningPayable />,
  },
  {
    path: '/page/work-order-summary',
    title: '作业令汇总',
    render: () => <WorkOrderSummary />,
  },
  {
    path: '/page/operation-log',
    title: '操作日志',
    render: () => <OperationLog />,
  },
  {
    path: '/page/order-calendar',
    title: '订单日历',
    render: () => <OrderCalendar />,
  },
  {
    path: '/page/production-calendar',
    title: '生产日历',
    render: () => <ProductionCalendar />,
  },
  {
    path: '/page/material-calendar',
    title: '物料日历',
    render: () => <MaterialCalendar />,
  },
  {
    path: '/page/order-transfer',
    title: '订单调拨',
    render: () => <OrderTransfer />,
  },
  {
    path: '/page/stock-ledger',
    title: '库存账',
    render: () => <StockLedger />,
  },
  {
    path: '/page/unstarted-demand',
    title: '未产需求',
    render: () => <UnstartedDemand />,
  },
  {
    path: '/page/theoretical-stock',
    title: '理论库存',
    render: () => <TheoreticalStock />,
  },
  {
    path: '/page/material-variance',
    title: '材料差异',
    render: () => <MaterialVariance />,
  },
  {
    path: '/page/spot-balance',
    title: '现货余额',
    render: () => <SpotBalance />,
  },
  {
    path: '/page/product-flow-balance',
    title: '流转平衡',
    render: () => <ProductFlowBalance />,
  },
  {
    path: '/page/material-stats',
    title: '材质统计',
    render: () => <MaterialStats />,
  },
  {
    path: '/page/yield-exception',
    title: '成品率异常',
    render: () => <YieldException />,
  },
  {
    path: '/page/job-system',
    title: '作业体系',
    render: () => <JobSystem />,
  },
  {
    path: '/page/labor-quota',
    title: '工时定额',
    render: () => <LaborQuota />,
  },
  {
    path: '/page/sales-fee-settlement',
    title: '业务费结算',
    render: () => <SalesFeeSettlement />,
  },
  {
    path: '/page/payable-import',
    title: '应付导入',
    render: () => <PayableImport />,
  },
  {
    path: '/page/aluminium-price',
    title: '铝价行情',
    render: () => <AluminiumPrice />,
  },
  {
    path: '/page/futures-book',
    title: '期货账本',
    render: () => <FuturesBook />,
  },
  {
    path: '/page/hedge-closing',
    title: '套保平仓',
    render: () => <HedgeClosing />,
  },
  {
    path: '/page/customer-reconciliation',
    title: '客户对账',
    render: () => <CustomerReconciliation />,
  },
  {
    path: '/page/aux-material',
    title: '辅料管理',
    render: () => <AuxMaterial />,
  },
  {
    path: '/page/correction-recovery',
    title: '审计恢复',
    render: () => <CorrectionRecoveryWorkspace />,
  },
  {
    path: '/page/recovery-execution',
    title: '恢复执行',
    render: () => <RecoveryExecutionWorkspace />,
  },
  {
    path: '/page/recovery-scheduling',
    title: '恢复排程',
    render: () => <RecoveryPlanningWorkspace />,
  },
  // ── 八十四节：产品与工程域子工作区（视觉稿 engineering-bundle / engineering-parameters / engineering-change）──
  {
    path: '/page/engineering-bundle',
    title: '路线与用料编制',
    render: () => <EngineeringBundleWorkspace />,
  },
  {
    path: '/page/engineering-parameters',
    title: '工序参数清单',
    render: () => <ParameterProfilesWorkspace />,
  },
  {
    // 视觉稿版工程变更工作区（本地示例数据）；A 层 EngineeringChangePage 需要 api 注入，挂在旧路由。
    path: '/page/engineering-change',
    title: '工程变更与适用范围',
    render: () => <EngineeringChangeWorkspace />,
  },
  {
    path: '/quality/inspection-pending',
    title: '本单来料待检资料',
    render: () => <InspectionPage />,
  },
  {
    path: '/production/correction-journey',
    title: '生产记录差异跟进',
    render: () => <CorrectionJourneyPage client={liveClient} />,
  },
  // ── P3 批次（2026-12-05）：草稿/台账类 8 页，后端共用 CRUD 骨架 ──
  {
    path: '/production/correction-recovery',
    title: '受准更正与临时占用恢复',
    render: () => <CorrectionRecoveryPage client={liveClient as unknown as Parameters<typeof CorrectionRecoveryPage>[0]['client']} />,
  },
  {
    path: '/terminal/sync-review',
    title: '同步记录查看',
    render: () => <SyncReviewPage apiClient={liveClient as unknown as Parameters<typeof SyncReviewPage>[0]['apiClient']} />,
  },
  {
    path: '/operations/improvement-journey',
    title: '经营风险与改进跟进',
    render: () => <ImprovementJourneyPage client={liveClient as unknown as Parameters<typeof ImprovementJourneyPage>[0]['client']} />,
  },
  {
    path: '/energy/sharing',
    title: '能源共享',
    render: () => <EnergySharingPage api={createEnergySharingApi(liveClient as never)} />,
  },
  {
    path: '/energy/usage-drafts',
    title: '能源用量草稿',
    render: () => <EnergyUsageDraftPage httpClient={liveClient as unknown as Parameters<typeof EnergyUsageDraftPage>[0]['httpClient']} />,
  },
  {
    path: '/quality/nc-disposition-drafts',
    title: '不合格品处置草稿',
    render: () => <NonconformingDispositionDraftPage http={liveClient as unknown as Parameters<typeof NonconformingDispositionDraftPage>[0]['http']} />,
  },
  {
    path: '/page/shared-tasks',
    title: '恢复生产任务',
    render: () => <SharedPage apiClient={liveClient as unknown as Parameters<typeof SharedPage>[0]['apiClient']} />,
  },
  {
    path: '/workbench/session-preview',
    title: '会话预览',
    render: () => <SessionPreviewPage client={liveClient as unknown as Parameters<typeof SessionPreviewPage>[0]['client']} />,
  },
  // ── A 层清账（2026-12-05 十七节审计后的重核）──────────────────
  // orderAssistCompare：后端是「按 orderId 查询」的正常接口（十七节报 400 是因为没传必填参数），
  // 页面契约完全对齐，直接挂。默认单号取库里有数据的 2025071968。
  {
    path: '/order/assist-compare',
    title: '订单辅助对比',
    render: () => <OrderAssistComparePage client={liveClient} orderId="2025071968" />,
  },
  // A 层清账第 2 页：工程旅程（原组件模型与后端不同，Live 包装做映射 + 型材号选择）
  {
    path: '/engineering/journey',
    title: '从客户要求到生产准备',
    render: () => <EngineeringJourneyLive />,
  },
  // A1 决策落地（2026-12-05）：员工定额——统计给建议值兜底，人工可改
  {
    path: '/hr/labor-quota',
    title: '员工定额',
    render: () => <LaborQuotaPage />,
  },
  // ── C 组（2026-12-05 决策：按产品能力做，台账空=正常）──────────
  {
    path: '/energy/meter-readings',
    title: '抄表记录',
    render: () => <MeterReadingPage apiClient={liveClient as never} />,
  },
  {
    path: '/quality/standards',
    title: '来料检验标准',
    render: () => <QualityStandardsPage />,
  },
  {
    path: '/quality/exemption-scope',
    title: '免检范围',
    render: () => <QualityExemptionPage client={liveClient as never} />,
  },
  {
    path: '/terminal/interface-states',
    title: '终端接口状态',
    render: () => <InterfaceStatesPage client={liveClient as never} />,
  },
  {
    path: '/terminal/offline-queue',
    title: '弱网记录队列',
    render: () => <OfflineQueuePage api={liveClient as never} />,
  },
];
