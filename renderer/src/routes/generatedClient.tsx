/* 自动生成：node tasknet/scripts/gen_client_routes.mjs —— 勿手改，改生成器
 *
 * 只接「接口 200 + 组件只缺一个客户端注入」的页面（95 条）。
 * 注入的 liveClient 见 src/lib/liveClient.ts；`as never` 仅用于抹平各页不同的
 * client 类型名，运行时形状一致（get/post）。
 */
import React from 'react';
import { MoldFollowWorkspace } from '../components/MoldFollowWorkspace.js';
import { liveClient } from '../lib/liveClient.js';
import { AdminTaskRoutePage } from '../pages/d/adminTaskRoute/adminTaskRoute.js';
import { AluminiumExchangePage } from '../pages/d/aluminiumExchange/aluminiumExchange.js';
import { CollaborationPage } from '../pages/w/collaboration/collaboration.js';
import { CollaborationConversationWorkspace } from '../pages/w/collaborationConversationWorkspace/collaborationConversationWorkspace.js';
import { ComplaintMeasuresPage } from '../pages/d/complaintMeasures/complaintMeasures.js';
import { ConfigurationGovernancePage } from '../pages/d/configurationGovernance/configurationGovernance.js';
import { CustomerSelectorReview } from '../pages/w/customerSelectorReview/customerSelectorReview.js';
import { CustomerServicePage } from '../pages/d/customerService/customerService.js';
import { DeliveryReturnPage } from '../pages/d/deliveryReturn/deliveryReturn.js';
import { DemandConversionPage } from '../pages/d/demandConversion/demandConversion.js';
import { DesignOverviewPage } from '../pages/d/designOverview/designOverview.js';
import { DesignStatesPage } from '../pages/d/designStates/designStates.js';
import { DeviceSyncPage } from '../pages/u/deviceSync/deviceSync.js';
import { DispatchCommitmentsPage } from '../pages/d/dispatchCommitments/dispatchCommitments.js';
import { DocumentTaskRoute } from '../pages/w/documentTaskRoute/documentTaskRoute.js';
import { EmployeeQualificationPage } from '../pages/d/employeeQualification/employeeQualification.js';
import { EngineeringTaskRoutePage } from '../pages/d/engineeringTaskRoute/engineeringTaskRoute.js';
import { EquipmentTaskRoutePage } from '../pages/d/equipmentTaskRoute/equipmentTaskRoute.js';
import { ExposureReviewPage } from '../pages/d/exposureReview/exposureReview.js';
import { FactorySelectorReview } from '../pages/w/factorySelectorReview/factorySelectorReview.js';
import { FreightHandoffPage } from '../pages/d/freightHandoff/freightHandoff.js';
import { FuturesBookPage } from '../pages/d/futuresBook/futuresBook.js';
import { HedgeClosingPage } from '../pages/d/hedgeClosing/hedgeClosing.js';
import { InvoiceMatchPage } from '../pages/d/invoiceMatch/invoiceMatch.js';
import { JobSystemPage } from '../pages/d/jobSystem/jobSystem.js';
import { LocationMasterPage } from '../pages/d/locationMaster/locationMaster.js';
import { MaintenanceJourney } from '../pages/d/maintenanceJourney/maintenanceJourney.js';
import { MasterImportsPage } from '../pages/d/masterImports/masterImports.js';
import { MaterialConsumptionPage } from '../pages/d/materialConsumption/materialConsumption.js';
import { MobileApprovals } from '../pages/m/mobileApprovals/mobileApprovals.js';
import { MobileCashHandoff } from '../pages/m/mobileCashHandoff/mobileCashHandoff.js';
import { MobileMoldHandoff } from '../pages/m/mobileMoldHandoff/mobileMoldHandoff.js';
import { MobileRepairDraft } from '../pages/m/mobileRepairDraft/mobileRepairDraft.js';
import { MoldLifePage } from '../pages/d/moldLife/moldLife.js';
import { MoldRetirementPage } from '../pages/d/moldRetirement/moldRetirement.js';
import { OpeningBalancePage } from '../pages/d/openingBalance/openingBalance.js';
import { OperationLogPageView } from '../pages/d/operationLog/operationLog.js';
import { OrderBatchPlanningPage } from '../pages/d/orderBatchPlanning/orderBatchPlanning.js';
import { OrderBatchReview } from '../pages/d/orderBatchReview/orderBatchReview.js';
import { OrderChangeScope } from '../pages/d/orderChangeScope/orderChangeScope.js';
import { OrderReceiptFollowupPage } from '../pages/d/orderReceiptFollowup/orderReceiptFollowup.js';
import { OrderTransferPage } from '../pages/d/orderTransfer/orderTransfer.js';
import { PayableImportPage } from '../pages/d/payableImport/payableImport.js';
import { PayrollVariancePage } from '../pages/d/payrollVariance/payrollVariance.js';
import { PeopleJourneyPage } from '../pages/d/peopleJourney/peopleJourney.js';
import { PeopleQualificationsPage } from '../pages/d/peopleQualifications/peopleQualifications.js';
import { PersonnelHistoryPageView } from '../pages/d/personnelHistory/personnelHistory.js';
import { PlanningComparisonPage } from '../pages/d/planningComparison/planningComparison.js';
import { PlanningReadinessPage } from '../pages/d/planningReadiness/planningReadiness.js';
import { ProcessRouteDraftPage } from '../pages/d/processRouteDraft/processRouteDraft.js';
import { ProductSpecificationPage } from '../pages/d/productSpecification/productSpecification.js';
import { ProductionRemainderPageView } from '../pages/d/productionRemainder/productionRemainder.js';
import { ProductionTaskRoute } from '../pages/d/productionTaskRoute/productionTaskRoute.js';
import { PurchaseArrivalDifferenceWorkspace } from '../pages/d/purchaseArrivalDifferenceWorkspace/purchaseArrivalDifferenceWorkspace.js';
import { PurchaseDemandAllocation } from '../pages/d/purchaseDemandAllocation/purchaseDemandAllocation.js';
import { PurchaseRevisionPage } from '../pages/d/purchaseRevision/purchaseRevision.js';
import { PurchaseTaskRoutePage } from '../pages/d/purchaseTaskRoute/purchaseTaskRoute.js';
import { QuantityUnitReviewPage } from '../pages/w/quantityUnitReview/quantityUnitReview.js';
import { ReceivingPage } from '../pages/d/receiving/receiving.js';
import { ReportingPage } from '../pages/n/reporting/reporting.js';
import { ResourceLoadPage } from '../pages/d/resourceLoad/resourceLoad.js';
import { ReviewFactoryWalkthrough } from '../pages/w/reviewFactoryWalkthrough/reviewFactoryWalkthrough.js';
import { ReviewFinanceWalkthrough } from '../pages/w/reviewFinanceWalkthrough/reviewFinanceWalkthrough.js';
import { ReviewProductionIndex } from '../pages/w/reviewProductionIndex/reviewProductionIndex.js';
import { RuleComparisonPage } from '../pages/d/ruleComparison/ruleComparison.js';
import { RuleDraftsPage } from '../pages/d/ruleDrafts/ruleDrafts.js';
import { SalesFeeSettlementPage } from '../pages/d/salesFeeSettlement/salesFeeSettlement.js';
import { SalesHandoffPage } from '../pages/d/salesHandoff/salesHandoff.js';
import { SalesRiskOverview } from '../pages/d/salesRiskOverview/salesRiskOverview.js';
import { SalesTaskRoutePage } from '../pages/d/salesTaskRoute/salesTaskRoute.js';
import { ScheduleReviewPage } from '../pages/d/scheduleReview/scheduleReview.js';
import { SettlementSourcePageView } from '../pages/d/settlementSource/settlementSource.js';
import { ShiftHandoffPage } from '../pages/h/shiftHandoff/shiftHandoff.js';
import { ShiftTaskProgressPage } from '../pages/h/shiftTaskProgress/shiftTaskProgress.js';
import { ShopFloorPage } from '../pages/h/shopFloor/shopFloor.js';
import { ShopObservationPage } from '../pages/h/shopObservation/shopObservation.js';
import { SpecEntryPage } from '../pages/d/specEntry/specEntry.js';
import { SpotBalancePage } from '../pages/d/spotBalance/spotBalance.js';
import { StocktakeVariancePage } from '../pages/d/stocktakeVariance/stocktakeVariance.js';
import { SubcontractDifferencePage } from '../pages/d/subcontractDifference/subcontractDifference.js';
import { SubcontractDirectPage } from '../pages/d/subcontractDirect/subcontractDirect.js';
import { SubcontractJourneyPage } from '../pages/d/subcontractJourney/subcontractJourney.js';
import { SubcontractMaterialsPage } from '../pages/d/subcontractMaterials/subcontractMaterials.js';
import { SubcontractReturnPage } from '../pages/d/subcontractReturn/subcontractReturn.js';
import { SubcontractReworkPage } from '../pages/d/subcontractRework/subcontractRework.js';
import { TaskFilterRecoveryWorkspace } from '../pages/d/taskFilterRecoveryWorkspace/taskFilterRecoveryWorkspace.js';
import { TheoreticalStockPage } from '../pages/d/theoreticalStock/theoreticalStock.js';
import { ToolingLifecyclePage } from '../pages/d/toolingLifecycle/toolingLifecycle.js';
import { ToolingTaskRoutePage } from '../pages/d/toolingTaskRoute/toolingTaskRoute.js';
import { UnstartedDemandPage } from '../pages/d/unstartedDemand/unstartedDemand.js';
import { WarehouseJourney } from '../pages/d/warehouseJourney/warehouseJourney.js';
import { WarehouseReceivingPage } from '../pages/d/warehouseReceiving/warehouseReceiving.js';
import { WarehouseTaskRoutePage } from '../pages/d/warehouseTaskRoute/warehouseTaskRoute.js';
import { WorkOrderSummaryPage } from '../pages/d/workOrderSummary/workOrderSummary.js';
import { WorkReportPage } from '../pages/d/workReport/workReport.js';

export interface GeneratedClientRoute {
  path: string;
  title: string;
  render: () => React.ReactElement;
}

export const GENERATED_CLIENT_ROUTES: GeneratedClientRoute[] = [
  {
    path: '/page/admin-task-route',
    title: '账号、资料与终端管理',
    render: () => <AdminTaskRoutePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof AdminTaskRoutePage>[0])} />,
  },
  {
    path: '/page/aluminium-exchange',
    title: '废铝换棒',
    render: () => <AluminiumExchangePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof AluminiumExchangePage>[0])} />,
  },
  {
    path: '/page/collaboration',
    title: '跨岗协同',
    render: () => <CollaborationPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof CollaborationPage>[0])} />,
  },
  {
    path: '/page/collaboration-conversation-workspace',
    title: '协同会话工作区',
    render: () => <CollaborationConversationWorkspace {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof CollaborationConversationWorkspace>[0])} />,
  },
  {
    path: '/page/complaint-measures',
    title: '客户问题与改进措施',
    render: () => <ComplaintMeasuresPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ComplaintMeasuresPage>[0])} />,
  },
  {
    path: '/page/configuration-governance',
    title: '校验审批与能力治理',
    render: () => <ConfigurationGovernancePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ConfigurationGovernancePage>[0])} />,
  },
  {
    path: '/page/customer-selector-review',
    title: '选择报价客户',
    render: () => <CustomerSelectorReview {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof CustomerSelectorReview>[0])} />,
  },
  {
    path: '/page/customer-service',
    title: '企业服务与模型额度',
    render: () => <CustomerServicePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof CustomerServicePage>[0])} />,
  },
  {
    path: '/page/delivery-return',
    title: '客户退回跟进',
    render: () => <DeliveryReturnPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof DeliveryReturnPage>[0])} />,
  },
  {
    path: '/page/demand-conversion',
    title: '预测需求转订单',
    render: () => <DemandConversionPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof DemandConversionPage>[0])} />,
  },
  {
    path: '/page/design-overview',
    title: '常用界面与交互',
    render: () => <DesignOverviewPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof DesignOverviewPage>[0])} />,
  },
  {
    path: '/page/design-states',
    title: '状态与反馈',
    render: () => <DesignStatesPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof DesignStatesPage>[0])} />,
  },
  {
    path: '/page/device-sync',
    title: '设备同步',
    render: () => <DeviceSyncPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof DeviceSyncPage>[0])} />,
  },
  {
    path: '/page/dispatch-commitments',
    title: '派工分解与资源材料承诺',
    render: () => <DispatchCommitmentsPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof DispatchCommitmentsPage>[0])} />,
  },
  {
    path: '/page/document-task-route',
    title: '文件审阅、岗位知识与受控输出',
    render: () => <DocumentTaskRoute {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof DocumentTaskRoute>[0])} />,
  },
  {
    path: '/page/employee-qualification',
    title: '员工任职与岗位资格',
    render: () => <EmployeeQualificationPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof EmployeeQualificationPage>[0])} />,
  },
  {
    path: '/page/engineering-task-route',
    title: '工程任务路线',
    render: () => <EngineeringTaskRoutePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof EngineeringTaskRoutePage>[0])} />,
  },
  {
    path: '/page/equipment-task-route',
    title: '设备维护与现场数据',
    render: () => <EquipmentTaskRoutePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof EquipmentTaskRoutePage>[0])} />,
  },
  {
    path: '/page/exposure-review',
    title: '铝材价格风险查看',
    render: () => <ExposureReviewPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ExposureReviewPage>[0])} />,
  },
  {
    path: '/page/factory-selector-review',
    title: '选择工厂',
    render: () => <FactorySelectorReview {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof FactorySelectorReview>[0])} />,
  },
  {
    path: '/page/freight-handoff',
    title: '运输费用资料交接',
    render: () => <FreightHandoffPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof FreightHandoffPage>[0])} />,
  },
  {
    path: '/page/futures-book',
    title: '期货账本',
    render: () => <FuturesBookPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof FuturesBookPage>[0])} />,
  },
  {
    path: '/page/hedge-closing',
    title: '套保平仓',
    render: () => <HedgeClosingPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof HedgeClosingPage>[0])} />,
  },
  {
    path: '/page/invoice-match',
    title: '发票与结算单核对',
    render: () => <InvoiceMatchPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof InvoiceMatchPage>[0])} />,
  },
  {
    path: '/page/job-system',
    title: '职务体系',
    render: () => <JobSystemPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof JobSystemPage>[0])} />,
  },
  {
    path: '/page/location-master',
    title: '库位主数据',
    render: () => <LocationMasterPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof LocationMasterPage>[0])} />,
  },
  {
    path: '/page/maintenance-journey',
    title: '设备维修与复验跟进',
    render: () => <MaintenanceJourney {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof MaintenanceJourney>[0])} />,
  },
  {
    path: '/page/master-imports',
    title: '主资料与受控导入',
    render: () => <MasterImportsPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof MasterImportsPage>[0])} />,
  },
  {
    path: '/page/material-consumption',
    title: '物料消耗统计',
    render: () => <MaterialConsumptionPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof MaterialConsumptionPage>[0])} />,
  },
  {
    path: '/page/mobile-approvals',
    title: '待我审阅',
    render: () => <MobileApprovals {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof MobileApprovals>[0])} />,
  },
  {
    path: '/page/mobile-cash-handoff',
    title: '现金交接',
    render: () => <MobileCashHandoff {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof MobileCashHandoff>[0])} />,
  },
  {
    path: '/page/mobile-mold-handoff',
    title: '模具交接',
    render: () => <MobileMoldHandoff {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof MobileMoldHandoff>[0])} />,
  },
  {
    path: '/page/mobile-repair-draft',
    title: '维修草稿',
    render: () => <MobileRepairDraft {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof MobileRepairDraft>[0])} />,
  },
  {
    path: '/page/mold-life',
    title: '模具寿命与维修复验',
    render: () => <MoldFollowWorkspace
      initial="/page/mold-life"
      panels={{
            '/page/mold-life': <MoldLifePage />,
            '/page/tooling-journey': null,
            '/page/mold-retirement': <MoldRetirementPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof MoldRetirementPage>[0])} />,
          }}
    />,
  },
  {
    path: '/page/mold-retirement',
    title: '模具退役与再评估',
    render: () => <MoldFollowWorkspace
      initial="/page/mold-retirement"
      panels={{
            '/page/mold-life': <MoldLifePage />,
            '/page/tooling-journey': null,
            '/page/mold-retirement': <MoldRetirementPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof MoldRetirementPage>[0])} />,
          }}
    />,
  },
  {
    path: '/page/opening-balance',
    title: '客户期初应付',
    render: () => <OpeningBalancePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof OpeningBalancePage>[0])} />,
  },
  {
    path: '/page/operation-log',
    title: '操作日志',
    render: () => <OperationLogPageView {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof OperationLogPageView>[0])} />,
  },
  {
    path: '/page/order-batch-planning',
    title: '分批确认',
    render: () => <OrderBatchPlanningPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof OrderBatchPlanningPage>[0])} />,
  },
  {
    path: '/page/order-batch-review',
    title: '订单分批交付批次',
    render: () => <OrderBatchReview {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof OrderBatchReview>[0])} />,
  },
  {
    path: '/page/order-change-scope',
    title: '交期变更审批',
    render: () => <OrderChangeScope {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof OrderChangeScope>[0])} />,
  },
  {
    path: '/page/order-receipt-followup',
    title: '交付回执跟进',
    render: () => <OrderReceiptFollowupPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof OrderReceiptFollowupPage>[0])} />,
  },
  {
    path: '/page/order-transfer',
    title: '订单调拨',
    render: () => <OrderTransferPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof OrderTransferPage>[0])} />,
  },
  {
    path: '/page/payable-import',
    title: '应付导入',
    render: () => <PayableImportPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof PayableImportPage>[0])} />,
  },
  {
    path: '/page/payroll-variance',
    title: '工资草算差异核对',
    render: () => <PayrollVariancePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof PayrollVariancePage>[0])} />,
  },
  {
    path: '/page/people-journey',
    title: '人员与薪资跟进',
    render: () => <PeopleJourneyPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof PeopleJourneyPage>[0])} />,
  },
  {
    path: '/page/people-qualifications',
    title: '人员任职与资格',
    render: () => <PeopleQualificationsPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof PeopleQualificationsPage>[0])} />,
  },
  {
    path: '/page/personnel-history',
    title: '岗位调动历史',
    render: () => <PersonnelHistoryPageView {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof PersonnelHistoryPageView>[0])} />,
  },
  {
    path: '/page/planning-comparison',
    title: '比较生产排程方案',
    render: () => <PlanningComparisonPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof PlanningComparisonPage>[0])} />,
  },
  {
    path: '/page/planning-readiness',
    title: '生产准备看板',
    render: () => <PlanningReadinessPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof PlanningReadinessPage>[0])} />,
  },
  {
    path: '/page/process-route-draft',
    title: '工艺路线清单',
    render: () => <ProcessRouteDraftPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ProcessRouteDraftPage>[0])} />,
  },
  {
    path: '/page/product-specification',
    title: '产品与工程',
    render: () => <ProductSpecificationPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ProductSpecificationPage>[0])} />,
  },
  {
    path: '/page/production-remainder',
    title: '余量重排、关闭与重开',
    render: () => <ProductionRemainderPageView {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ProductionRemainderPageView>[0])} />,
  },
  {
    path: '/page/production-task-route',
    title: '生产任务与现场报工',
    render: () => <ProductionTaskRoute {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ProductionTaskRoute>[0])} />,
  },
  {
    path: '/page/purchase-arrival-difference-workspace',
    title: '采购到货差异核对',
    render: () => <PurchaseArrivalDifferenceWorkspace {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof PurchaseArrivalDifferenceWorkspace>[0])} />,
  },
  {
    path: '/page/purchase-demand-allocation',
    title: '采购需求分配',
    render: () => <PurchaseDemandAllocation {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof PurchaseDemandAllocation>[0])} />,
  },
  {
    path: '/page/purchase-revision',
    title: '采购价格调整',
    render: () => <PurchaseRevisionPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof PurchaseRevisionPage>[0])} />,
  },
  {
    path: '/page/purchase-task-route',
    title: '采购任务与办理入口',
    render: () => <PurchaseTaskRoutePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof PurchaseTaskRoutePage>[0])} />,
  },
  {
    path: '/page/quantity-unit-review',
    title: '数量单位核对',
    render: () => <QuantityUnitReviewPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof QuantityUnitReviewPage>[0])} />,
  },
  {
    path: '/page/receiving',
    title: '收货管理',
    render: () => <ReceivingPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ReceivingPage>[0])} />,
  },
  {
    path: '/page/reporting',
    title: '人工自动报工与纠正',
    render: () => <ReportingPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ReportingPage>[0])} />,
  },
  {
    path: '/page/resource-load',
    title: '设备日程与负荷',
    render: () => <ResourceLoadPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ResourceLoadPage>[0])} />,
  },
  {
    path: '/page/review-factory-walkthrough',
    title: '从来料到现场与交付',
    render: () => <ReviewFactoryWalkthrough {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ReviewFactoryWalkthrough>[0])} />,
  },
  {
    path: '/page/review-finance-walkthrough',
    title: '结算到费用报销',
    render: () => <ReviewFinanceWalkthrough {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ReviewFinanceWalkthrough>[0])} />,
  },
  {
    path: '/page/review-production-index',
    title: '生产域浏览',
    render: () => <ReviewProductionIndex {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ReviewProductionIndex>[0])} />,
  },
  {
    path: '/page/rule-comparison',
    title: '查看规则调整对照',
    render: () => <RuleComparisonPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof RuleComparisonPage>[0])} />,
  },
  {
    path: '/page/rule-drafts',
    title: '规则参数编制',
    render: () => <RuleDraftsPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof RuleDraftsPage>[0])} />,
  },
  {
    path: '/page/sales-fee-settlement',
    title: '业务费结算',
    render: () => <SalesFeeSettlementPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SalesFeeSettlementPage>[0])} />,
  },
  {
    path: '/page/sales-handoff',
    title: '履约风险与岗位交接',
    render: () => <SalesHandoffPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SalesHandoffPage>[0])} />,
  },
  {
    path: '/page/sales-risk-overview',
    title: '销售风险概览',
    render: () => <SalesRiskOverview {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SalesRiskOverview>[0])} />,
  },
  {
    path: '/page/sales-task-route',
    title: '从客户需求到销售订单',
    render: () => <SalesTaskRoutePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SalesTaskRoutePage>[0])} />,
  },
  {
    path: '/page/schedule-review',
    title: '排程候选方案审核',
    render: () => <ScheduleReviewPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ScheduleReviewPage>[0])} />,
  },
  {
    path: '/page/settlement-source',
    title: '分批结算来源查看',
    render: () => <SettlementSourcePageView {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SettlementSourcePageView>[0])} />,
  },
  {
    path: '/page/shift-handoff',
    title: '班次交接与现场观察',
    render: () => <ShiftHandoffPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ShiftHandoffPage>[0])} />,
  },
  {
    path: '/page/shift-task-progress',
    title: '班组产出与工时',
    render: () => <ShiftTaskProgressPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ShiftTaskProgressPage>[0])} />,
  },
  {
    path: '/page/shop-floor',
    title: '车间现场',
    render: () => <ShopFloorPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ShopFloorPage>[0])} />,
  },
  {
    path: '/page/shop-observation',
    title: '现场观察事项',
    render: () => <ShopObservationPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ShopObservationPage>[0])} />,
  },
  {
    path: '/page/spec-entry',
    title: '物料尺寸规格录入',
    render: () => <SpecEntryPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SpecEntryPage>[0])} />,
  },
  {
    path: '/page/spot-balance',
    title: '现货余额',
    render: () => <SpotBalancePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SpotBalancePage>[0])} />,
  },
  {
    path: '/page/stocktake-variance',
    title: '盘点差异',
    render: () => <StocktakeVariancePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof StocktakeVariancePage>[0])} />,
  },
  {
    path: '/page/subcontract-difference',
    title: '委外回收重量差异',
    render: () => <SubcontractDifferencePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SubcontractDifferencePage>[0])} />,
  },
  {
    path: '/page/subcontract-direct',
    title: '供应商直交加工方',
    render: () => <SubcontractDirectPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SubcontractDirectPage>[0])} />,
  },
  {
    path: '/page/subcontract-journey',
    title: '委外加工跟进',
    render: () => <SubcontractJourneyPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SubcontractJourneyPage>[0])} />,
  },
  {
    path: '/page/subcontract-materials',
    title: '委外辅料与在外保管',
    render: () => <SubcontractMaterialsPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SubcontractMaterialsPage>[0])} />,
  },
  {
    path: '/page/subcontract-return',
    title: '委外加工回收',
    render: () => <SubcontractReturnPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SubcontractReturnPage>[0])} />,
  },
  {
    path: '/page/subcontract-rework',
    title: '委外回收返工跟进',
    render: () => <SubcontractReworkPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof SubcontractReworkPage>[0])} />,
  },
  {
    path: '/page/task-filter-recovery-workspace',
    title: '任务筛选恢复工作区',
    render: () => <TaskFilterRecoveryWorkspace {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof TaskFilterRecoveryWorkspace>[0])} />,
  },
  {
    path: '/page/theoretical-stock',
    title: '理论库存',
    render: () => <TheoreticalStockPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof TheoreticalStockPage>[0])} />,
  },
  {
    path: '/page/tooling-lifecycle',
    title: '使用、维修与受控复用',
    render: () => <ToolingLifecyclePage />,
  },
  {
    path: '/page/tooling-task-route',
    title: '模具资料、借还与维护',
    render: () => <ToolingTaskRoutePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof ToolingTaskRoutePage>[0])} />,
  },
  {
    path: '/page/unstarted-demand',
    title: '未产需求',
    render: () => <UnstartedDemandPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof UnstartedDemandPage>[0])} />,
  },
  {
    path: '/page/warehouse-journey',
    title: '仓储物料跟进',
    render: () => <WarehouseJourney {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof WarehouseJourney>[0])} />,
  },
  {
    path: '/page/warehouse-receiving',
    title: '来料收货与检验准备',
    render: () => <WarehouseReceivingPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof WarehouseReceivingPage>[0])} />,
  },
  {
    path: '/page/warehouse-task-route',
    title: '仓储任务与办理入口',
    render: () => <WarehouseTaskRoutePage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof WarehouseTaskRoutePage>[0])} />,
  },
  {
    path: '/page/work-order-summary',
    title: '作业令汇总',
    render: () => <WorkOrderSummaryPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof WorkOrderSummaryPage>[0])} />,
  },
  {
    path: '/page/work-report',
    title: '现场报工登记',
    render: () => <WorkReportPage {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof WorkReportPage>[0])} />,
  },
];
