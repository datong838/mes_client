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
// 2026-12-07 补齐：视觉稿 `#task-route`（任务全程）路由在本侧漏挂，页面 404。
// 组件本身早已移植（visualShared/TaskJourneyView.tsx），这里只补路由。
import TaskJourneyView from '../components/visualShared/TaskJourneyView.js';
import CustomerCreditReviewWorkspace from '../pages/d/customerCreditVisual/CustomerCreditReviewWorkspace.js';
import SalesTaskRoute from '../pages/d/salesTaskRouteVisual/SalesTaskRoute.js';
import LocationMasterWorkspace from '../pages/d/locationMasterVisual/LocationMasterWorkspace.js';
import AccountAccessWorkspace from '../pages/d/accountAccessVisual/AccountAccessWorkspace.js';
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
import QualityEntry from '../pages/d/qualityFull/QualityEntry.js';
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
import PurchaseTaskRoute from '../pages/d/purchaseTaskRouteVisual/PurchaseTaskRoute.js';
import FinanceTaskRoute from '../pages/d/financeTaskRouteVisual/FinanceTaskRoute.js';
import QualityTaskRoute from '../pages/d/qualityTaskRouteVisual/QualityTaskRoute.js';
import WarehouseTaskRoute from '../pages/d/warehouseTaskRouteVisual/WarehouseTaskRoute.js';
import EngineeringTaskRoute from '../pages/d/engineeringTaskRouteVisual/EngineeringTaskRoute.js';
import PeopleTaskRoute from '../pages/d/peopleTaskRouteVisual/PeopleTaskRoute.js';
import DocumentTaskRoute from '../pages/d/documentTaskRouteVisual/DocumentTaskRoute.js';
import EquipmentTaskRoute from '../pages/d/equipmentTaskRouteVisual/EquipmentTaskRoute.js';
import ManagementTaskRoute from '../pages/d/managementTaskRouteVisual/ManagementTaskRoute.js';
import ToolingTaskRoute from '../pages/d/toolingTaskRouteVisual/ToolingTaskRoute.js';
import AdminTaskRoute from '../pages/d/adminTaskRouteVisual/AdminTaskRoute.js';
import ProductionTaskRoute from '../pages/d/productionTaskRouteVisual/ProductionTaskRoute.js';
import EquipmentFaultJourney from '../pages/d/equipmentFaultJourneyVisual/EquipmentFaultJourney.js';
import QualityExceptionJourney from '../pages/d/qualityExceptionJourneyVisual/QualityExceptionJourney.js';
import ImprovementJourney2 from '../pages/d/improvementJourneyVisual/ImprovementJourney.js';
import PlanningJourney2 from '../pages/d/planningJourneyVisual/PlanningJourney.js';
import CorrectionJourney2 from '../pages/d/correctionJourneyVisual/CorrectionJourney.js';
import ComplaintJourney2 from '../pages/d/complaintJourneyVisual/ComplaintJourney.js';
import OrderPreparation from '../pages/d/orderPreparationVisual/OrderPreparation.js';
import OrderChangePreview from '../pages/d/orderChangePreviewVisual/OrderChangePreview.js';
import QualityDispositionPreview from '../pages/d/qualityDispositionPreviewVisual/QualityDispositionPreview.js';
import ExpensePreview from '../pages/d/expensePreviewVisual/ExpensePreview.js';
import EnergyAllocationPreview from '../pages/d/energyAllocationPreviewVisual/EnergyAllocationPreview.js';
import SalesRiskOverview from '../pages/d/salesRiskOverviewVisual/SalesRiskOverview.js';
import OrderOutcome from '../pages/d/orderOutcomeVisual/OrderOutcome.js';
import MobileTasks from '../pages/d/mobileTasksVisual/MobileTasks.js';
import MobileReceiving from '../pages/d/mobileReceivingVisual/MobileReceiving.js';
import MobileInspection from '../pages/d/mobileInspectionVisual/MobileInspection.js';
import MobileApprovals from '../pages/d/mobileApprovalsVisual/MobileApprovals.js';
import ShopFloor from '../pages/d/shopFloorVisual/ShopFloor.js';
import RuleComparison2 from '../pages/d/ruleComparisonVisual/RuleComparison.js';
import PlanningComparison from '../pages/d/planningComparisonVisual/PlanningComparison.js';
import TransportPreviewV from '../pages/d/transportPreviewVisual/TransportPreview.js';
import ApprovalCenterV from '../pages/d/approvalCenterVisual/ApprovalCenter.js';
import ReportPreviewV from '../pages/d/reportPreviewVisual/ReportPreview.js';
import OrderJourneyV from '../pages/d/orderJourneyVisual/OrderJourney.js';
import EngineeringJourneyV from '../pages/d/engineeringJourneyVisual/EngineeringJourney.js';
import PurchaseJourneyV from '../pages/d/purchaseJourneyVisual/PurchaseJourney.js';
import QualityJourneyV from '../pages/d/qualityJourneyVisual/QualityJourney.js';
import ProductionJourneyV from '../pages/d/productionJourneyVisual/ProductionJourney.js';
import WarehouseJourneyV from '../pages/d/warehouseJourneyVisual/WarehouseJourney.js';
import SettlementJourneyV from '../pages/d/settlementJourneyVisual/SettlementJourney.js';
import MaintenanceJourneyV from '../pages/d/maintenanceJourneyVisual/MaintenanceJourney.js';
import EnergyJourneyV from '../pages/d/energyJourneyVisual/EnergyJourney.js';
import ToolingJourneyV from '../pages/d/toolingJourneyVisual/ToolingJourney.js';
import DocumentJourneyV from '../pages/d/documentJourneyVisual/DocumentJourney.js';
import SubcontractJourneyV from '../pages/d/subcontractJourneyVisual/SubcontractJourney.js';
import PeopleJourneyV from '../pages/d/peopleJourneyVisual/PeopleJourney.js';
import FactorySelectorReview from '../pages/d/factorySelectorReviewVisual/FactorySelectorReview.js';
import TaskFilterRecoveryWorkspace from '../pages/d/taskFilterRecoveryWorkspaceVisual/TaskFilterRecoveryWorkspace.js';
import DesignAttachments from '../pages/d/designAttachmentsVisual/DesignAttachments.js';
import DesignVersions from '../pages/d/designVersionsVisual/DesignVersions.js';
import DemandConversionDemo from '../pages/d/demandConversionDemoVisual/DemandConversionDemo.js';
import QuoteReviewDemo from '../pages/d/quoteReviewDemoVisual/QuoteReviewDemo.js';
import QuoteAdoptionDemo from '../pages/d/quoteAdoptionDemoVisual/QuoteAdoptionDemo.js';
import OrderChangeScopeDemo from '../pages/d/orderChangeScopeDemoVisual/OrderChangeScopeDemo.js';
import SalesReviewOverview from '../pages/d/salesReviewOverviewVisual/SalesReviewOverview.js';
import CustomerDemandDraftDemo from '../pages/d/customerDemandDraftDemoVisual/CustomerDemandDraftDemo.js';
import OrderDeliveryChangeDraftDemo from '../pages/d/orderDeliveryChangeDraftDemoVisual/OrderDeliveryChangeDraftDemo.js';
import SalesDemandDemo from '../pages/d/salesDemandDemoVisual/SalesDemandDemo.js';
import CustomerConfirmDemo from '../pages/d/customerConfirmDemoVisual/CustomerConfirmDemo.js';
import MultiWindowDraftDemo from '../pages/d/multiWindowDraftDemoVisual/MultiWindowDraftDemo.js';
import PrintFallbackDemo from '../pages/d/printFallbackDemoVisual/PrintFallbackDemo.js';
import ScanFallbackDemo from '../pages/d/scanFallbackDemoVisual/ScanFallbackDemo.js';
import OfflineQueueDemo from '../pages/d/offlineQueueDemoVisual/OfflineQueueDemo.js';
import EndpointOverview from '../pages/d/endpointOverviewVisual/EndpointOverview.js';
import SharedTerminalDemo from '../pages/d/sharedTerminalDemoVisual/SharedTerminalDemo.js';
import SessionExpiryDemo from '../pages/d/sessionExpiryDemoVisual/SessionExpiryDemo.js';
import MobileApprovalViewDemo from '../pages/d/mobileApprovalViewDemoVisual/MobileApprovalViewDemo.js';
import TerminalVersionDemo from '../pages/d/terminalVersionDemoVisual/TerminalVersionDemo.js';
import WarehouseSelectorReview from '../pages/d/warehouseSelectorReviewVisual/WarehouseSelectorReview.js';
import ResourceSelectorReview from '../pages/d/resourceSelectorReviewVisual/ResourceSelectorReview.js';
import CustomerSelectorReview from '../pages/d/customerSelectorReviewVisual/CustomerSelectorReview.js';
import SupplierSelectorReviewVisual from '../pages/d/supplierSelectorReviewVisual/SupplierSelectorReview.js';
import MaterialSelectorReview from '../pages/d/materialSelectorReviewVisual/MaterialSelectorReview.js';
import QuantityUnitReview from '../pages/d/quantityUnitReviewVisual/QuantityUnitReview.js';
import DesignOverview from '../pages/d/designOverviewVisual/DesignOverview.js';
import DesignStates from '../pages/d/designStatesVisual/DesignStates.js';
import DesignForms from '../pages/d/designFormsVisual/DesignForms.js';
import SessionPreview from '../pages/d/sessionPreviewVisual/SessionPreview.js';
import RoleTodoBrowseDemo from '../pages/d/roleTodoBrowseDemoVisual/RoleTodoBrowseDemo.js';
import IncomingHandoffRouteDemo from '../pages/d/incomingHandoffRouteDemoVisual/IncomingHandoffRouteDemo.js';
import TaskPreparationDemo from '../pages/d/taskPreparationDemoVisual/TaskPreparationDemo.js';
import TaskHandoffTimelineDemo from '../pages/d/taskHandoffTimelineDemoVisual/TaskHandoffTimelineDemo.js';
import CollaborationConversationWorkspace from '../pages/d/collaborationConversationWorkspaceVisual/CollaborationConversationWorkspace.js';
import TaskSearch from '../pages/d/taskSearchVisual/TaskSearch.js';
import BankAccountDemo from '../pages/d/bankAccountDemoVisual/BankAccountDemo.js';
import PaymentAllocationDemo from '../pages/d/paymentAllocationDemoVisual/PaymentAllocationDemo.js';
import CashHandoffDemo from '../pages/d/cashHandoffDemoVisual/CashHandoffDemo.js';
import BillTrackingDemo from '../pages/d/billTrackingDemoVisual/BillTrackingDemo.js';
import DeviceSyncWorkspace from '../pages/d/deviceSyncVisual/DeviceSyncWorkspace.js';
import DelegationReviewDemo from '../pages/d/delegationReviewDemoVisual/DelegationReviewDemo.js';
import ImportPreviewDemo from '../pages/d/importPreviewDemoVisual/ImportPreviewDemo.js';
import ShopMaterialUseDemo from '../pages/d/shopMaterialUseDemoVisual/ShopMaterialUseDemo.js';
import LaborEntryDemo from '../pages/d/laborEntryDemoVisual/LaborEntryDemo.js';
import ShopObservationDemo from '../pages/d/shopObservationDemoVisual/ShopObservationDemo.js';
import ReportAmendDemo from '../pages/d/reportAmendDemoVisual/ReportAmendDemo.js';
import ShiftHandoffDemo from '../pages/d/shiftHandoffDemoVisual/ShiftHandoffDemo.js';
import ShopStartCheckDemo from '../pages/d/shopStartCheckDemoVisual/ShopStartCheckDemo.js';
import MobileInspectionDraftDemo from '../pages/d/mobileInspectionDraftDemoVisual/MobileInspectionDraftDemo.js';
import ShopMaterialPickDraftDemo from '../pages/d/shopMaterialPickDraftDemoVisual/ShopMaterialPickDraftDemo.js';
import ShiftTaskProgressDemo from '../pages/d/shiftTaskProgressDemoVisual/ShiftTaskProgressDemo.js';
import WorkReportDemo from '../pages/d/workReportDemoVisual/WorkReportDemo.js';
import SubcontractCostHandoffDemo from '../pages/d/subcontractCostHandoffDemoVisual/SubcontractCostHandoffDemo.js';
import SubcontractReworkDemo from '../pages/d/subcontractReworkDemoVisual/SubcontractReworkDemo.js';
import ProductionAllocationDemo from '../pages/d/productionAllocationDemoVisual/ProductionAllocationDemo.js';
import SpecEntryDemo from '../pages/d/specEntryDemoVisual/SpecEntryDemo.js';
import QuoteEntryDemo from '../pages/d/quoteEntryDemoVisual/QuoteEntryDemo.js';
import OrderBatchPlanningDemo from '../pages/d/orderBatchPlanningDemoVisual/OrderBatchPlanningDemo.js';
import ReviewQualityWalkthrough from '../pages/d/reviewQualityWalkthroughVisual/ReviewQualityWalkthrough.js';
import OrderSecondDelivery from '../pages/d/orderSecondDeliveryVisual/OrderSecondDelivery.js';
import MobileNoticeTodo from '../pages/d/mobileNoticeTodoVisual/MobileNoticeTodo.js';
import TerminalCapabilityFallback from '../pages/d/terminalCapabilityFallbackVisual/TerminalCapabilityFallback.js';
import PurchaseTableInteractionDemo from '../pages/d/purchaseTableInteractionDemoVisual/PurchaseTableInteractionDemo.js';
import PurchaseStepFormDemo from '../pages/d/purchaseStepFormDemoVisual/PurchaseStepFormDemo.js';
import PurchaseBulkEntry from '../pages/d/purchaseBulkEntryVisual/PurchaseBulkEntry.js';
import ProductVersionComparison from '../pages/d/productVersionComparisonVisual/ProductVersionComparison.js';
import OrderChangeHandoff from '../pages/d/orderChangeHandoffVisual/OrderChangeHandoff.js';
import PurchaseDelayHandoff from '../pages/d/purchaseDelayHandoffVisual/PurchaseDelayHandoff.js';
import ReviewBusinessBrowse from '../pages/d/reviewBusinessBrowseVisual/ReviewBusinessBrowse.js';
import InterfaceStatesDemo from '../pages/d/interfaceStatesDemoVisual/InterfaceStatesDemo.js';
import ReviewToolingWalkthrough from '../pages/d/reviewToolingWalkthroughVisual/ReviewToolingWalkthrough.js';
import ReviewFinanceWalkthrough from '../pages/d/reviewFinanceWalkthroughVisual/ReviewFinanceWalkthrough.js';
import ReviewEquipmentWalkthrough from '../pages/d/reviewEquipmentWalkthroughVisual/ReviewEquipmentWalkthrough.js';
import EnergyReviewWalkthrough from '../pages/d/energyReviewWalkthroughVisual/EnergyReviewWalkthrough.js';
import ReviewPurchaseSubcontract from '../pages/d/reviewPurchaseSubcontractVisual/ReviewPurchaseSubcontract.js';
import PeopleReviewWalkthrough from '../pages/d/peopleReviewWalkthroughVisual/PeopleReviewWalkthrough.js';
import KnowledgeTaskDemo from '../pages/d/knowledgeTaskDemoVisual/KnowledgeTaskDemo.js';
import OrderAssistCompare from '../pages/d/orderAssistCompareVisual/OrderAssistCompare.js';
import ReportCapabilityDemo from '../pages/d/reportCapabilityDemoVisual/ReportCapabilityDemo.js';
import MobileTaskHandoffDraftDemo from '../pages/d/mobileTaskHandoffDraftDemoVisual/MobileTaskHandoffDraftDemo.js';
import TerminalSyncRecordsDemo from '../pages/d/terminalSyncRecordsDemoVisual/TerminalSyncRecordsDemo.js';
import CrossDeviceHandoffDemo from '../pages/d/crossDeviceHandoffDemoVisual/CrossDeviceHandoffDemo.js';
import SharedDraftHandoffDemo from '../pages/d/sharedDraftHandoffDemoVisual/SharedDraftHandoffDemo.js';
import SyncReviewDemo from '../pages/d/syncReviewDemoVisual/SyncReviewDemo.js';
import DeliveryRiskDraftDemo from '../pages/d/deliveryRiskDraftDemoVisual/DeliveryRiskDraftDemo.js';
import ImprovementVerificationDraftDemo from '../pages/d/improvementVerificationDraftDemoVisual/ImprovementVerificationDraftDemo.js';
import ManagementDeliveryRiskDemo from '../pages/d/managementDeliveryRiskDemoVisual/ManagementDeliveryRiskDemo.js';
import MobileImprovementProgressDemo from '../pages/d/mobileImprovementProgressDemoVisual/MobileImprovementProgressDemo.js';
import AluminiumExposureDemo from '../pages/d/aluminiumExposureDemoVisual/AluminiumExposureDemo.js';
import PurchaseRuleSimulationDemo from '../pages/d/purchaseRuleSimulationDemoVisual/PurchaseRuleSimulationDemo.js';
import ReportColumnsDraftDemo from '../pages/d/reportColumnsDraftDemoVisual/ReportColumnsDraftDemo.js';
import RuleReviewDemo from '../pages/d/ruleReviewDemoVisual/RuleReviewDemo.js';
import MobileDocumentCommentDemo from '../pages/d/mobileDocumentCommentDemoVisual/MobileDocumentCommentDemo.js';
import ReportOutputReviewDemo from '../pages/d/reportOutputReviewDemoVisual/ReportOutputReviewDemo.js';
import EquipmentAvailabilityDemo from '../pages/d/equipmentAvailabilityDemoVisual/EquipmentAvailabilityDemo.js';
import MobileRepairDraftDemo from '../pages/d/mobileRepairDraftDemoVisual/MobileRepairDraftDemo.js';
import MeterReadingDemo from '../pages/d/meterReadingDemoVisual/MeterReadingDemo.js';
import EmployeeQualificationDemo from '../pages/d/employeeQualificationDemoVisual/EmployeeQualificationDemo.js';
import MobilePayrollQuestionDemo from '../pages/d/mobilePayrollQuestionDemoVisual/MobilePayrollQuestionDemo.js';
import PayrollReviewDemo from '../pages/d/payrollReviewDemoVisual/PayrollReviewDemo.js';
import PeriodReopenDemo from '../pages/d/periodReopenDemoVisual/PeriodReopenDemo.js';
import CostCompletenessDemo from '../pages/d/costCompletenessDemoVisual/CostCompletenessDemo.js';
import ForeignCurrencyMatchDemo from '../pages/d/foreignCurrencyMatchDemoVisual/ForeignCurrencyMatchDemo.js';
import MobileCashHandoffDemo from '../pages/d/mobileCashHandoffDemoVisual/MobileCashHandoffDemo.js';
import CashForecastReviewDemo from '../pages/d/cashForecastReviewDemoVisual/CashForecastReviewDemo.js';
import InvoiceHistoryDemo from '../pages/d/invoiceHistoryDemoVisual/InvoiceHistoryDemo.js';
import MobileExpenseDraftDemo from '../pages/d/mobileExpenseDraftDemoVisual/MobileExpenseDraftDemo.js';
import SettlementSourcesDemo from '../pages/d/settlementSourcesDemoVisual/SettlementSourcesDemo.js';
import MoldUsageDemo from '../pages/d/moldUsageDemoVisual/MoldUsageDemo.js';
import MobileMoldHandoffDemo from '../pages/d/mobileMoldHandoffDemoVisual/MobileMoldHandoffDemo.js';
import MoldRetirementDemo from '../pages/d/moldRetirementDemoVisual/MoldRetirementDemo.js';
import MobilePickDemo from '../pages/d/mobilePickDemoVisual/MobilePickDemo.js';
import TransportHandoffDemo from '../pages/d/transportHandoffDemoVisual/TransportHandoffDemo.js';
import FreightHandoffDemo from '../pages/d/freightHandoffDemoVisual/FreightHandoffDemo.js';
import WarehouseMobileReceivingDemo from '../pages/d/warehouseMobileReceivingDemoVisual/WarehouseMobileReceivingDemo.js';
import InventoryReservationDemo from '../pages/d/inventoryReservationDemoVisual/InventoryReservationDemo.js';
import StocktakeVarianceDemo from '../pages/d/stocktakeVarianceDemoVisual/StocktakeVarianceDemo.js';
import SubcontractQualityDemo from '../pages/d/subcontractQualityDemoVisual/SubcontractQualityDemo.js';
import SubcontractAgreementDemo from '../pages/d/subcontractAgreementDemoVisual/SubcontractAgreementDemo.js';
import SubcontractDifferenceDemo from '../pages/d/subcontractDifferenceDemoVisual/SubcontractDifferenceDemo.js';
import SubcontractDirectDemo from '../pages/d/subcontractDirectDemoVisual/SubcontractDirectDemo.js';
import SubcontractMaterialsDemo from '../pages/d/subcontractMaterialsDemoVisual/SubcontractMaterialsDemo.js';
import SubcontractReturnDemo from '../pages/d/subcontractReturnDemoVisual/SubcontractReturnDemo.js';
import AluminiumExchangeDemo from '../pages/d/aluminiumExchangeDemoVisual/AluminiumExchangeDemo.js';
import ExposureReviewDemo from '../pages/d/exposureReviewDemoVisual/ExposureReviewDemo.js';
import FundPlanCompareDemo from '../pages/d/fundPlanCompareDemoVisual/FundPlanCompareDemo.js';
import ManagementMetricsDemo from '../pages/d/managementMetricsDemoVisual/ManagementMetricsDemo.js';
import ImprovementVerifyDemo from '../pages/d/improvementVerifyDemoVisual/ImprovementVerifyDemo.js';
import ShippingPickDemo from '../pages/d/shippingPickDemoVisual/ShippingPickDemo.js';
import DeliveryReturnDemo from '../pages/d/deliveryReturnDemoVisual/DeliveryReturnDemo.js';
import WarehouseReceivingDemo from '../pages/d/warehouseReceivingDemoVisual/WarehouseReceivingDemo.js';
import BlindStocktakeDemo from '../pages/d/blindStocktakeDemoVisual/BlindStocktakeDemo.js';
import ResourceLoadDemo from '../pages/d/resourceLoadDemoVisual/ResourceLoadDemo.js';
import ScheduleReviewDemo from '../pages/d/scheduleReviewDemoVisual/ScheduleReviewDemo.js';
import SchedulingConflictDemo from '../pages/d/schedulingConflictDemoVisual/SchedulingConflictDemo.js';
import ProductionRemainderDemo from '../pages/d/productionRemainderDemoVisual/ProductionRemainderDemo.js';
import ProductionShortageReviewDemo from '../pages/d/productionShortageReviewDemoVisual/ProductionShortageReviewDemo.js';
import ScheduleCandidateCompareDemo from '../pages/d/scheduleCandidateCompareDemoVisual/ScheduleCandidateCompareDemo.js';
import PlanningReadinessDemo from '../pages/d/planningReadinessDemoVisual/PlanningReadinessDemo.js';
import DispatchReadDemo from '../pages/d/dispatchReadDemoVisual/DispatchReadDemo.js';
import ReportCorrectionPreview from '../pages/d/reportCorrectionPreviewVisual/ReportCorrectionPreview.js';
import OrderHandoffDemo from '../pages/d/orderHandoffDemoVisual/OrderHandoffDemo.js';
import OrderBatchReviewDemo from '../pages/d/orderBatchReviewDemoVisual/OrderBatchReviewDemo.js';
import OrderReceiptFollowupDemo from '../pages/d/orderReceiptFollowupDemoVisual/OrderReceiptFollowupDemo.js';
import OrderSettlementDemo from '../pages/d/orderSettlementDemoVisual/OrderSettlementDemo.js';
import ReviewPortalVisual from '../pages/d/reviewPortalVisual/ReviewPortal.js';
import ReviewProductionIndex from '../pages/d/reviewProductionIndexVisual/ReviewProductionIndex.js';
import ReviewSupportIndex from '../pages/d/reviewSupportIndexVisual/ReviewSupportIndex.js';
import ReviewRoleBrowse from '../pages/d/reviewRoleBrowseVisual/ReviewRoleBrowse.js';
import ReviewStageBrowse from '../pages/d/reviewStageBrowseVisual/ReviewStageBrowse.js';
import ReviewWalkthrough from '../pages/d/reviewWalkthroughVisual/ReviewWalkthrough.js';
import ReviewOrderWalkthrough from '../pages/d/reviewOrderWalkthroughVisual/ReviewOrderWalkthrough.js';
import ReviewFactoryWalkthrough from '../pages/d/reviewFactoryWalkthroughVisual/ReviewFactoryWalkthrough.js';
import OrderAssistDemo from '../pages/d/orderAssistDemoVisual/OrderAssistDemo.js';
import OutputHistoryDemo from '../pages/d/outputHistoryDemoVisual/OutputHistoryDemo.js';
import EngineeringChangePreview from '../pages/d/engineeringChangePreviewVisual/EngineeringChangePreview.js';
import CuttingPreview from '../pages/d/cuttingPreviewVisual/CuttingPreview.js';
import SupplierComparison from '../pages/d/supplierComparisonVisual/SupplierComparison.js';
import ReceivablePreview from '../pages/d/receivablePreviewVisual/ReceivablePreview.js';
import CostAllocationDemo from '../pages/d/costAllocationDemoVisual/CostAllocationDemo.js';
import CostHistoryDemo from '../pages/d/costHistoryDemoVisual/CostHistoryDemo.js';
import CostSourcesDemo from '../pages/d/costSourcesDemoVisual/CostSourcesDemo.js';
import PeriodReviewDemo from '../pages/d/periodReviewDemoVisual/PeriodReviewDemo.js';
import CostComparison from '../pages/d/costComparisonVisual/CostComparison.js';
import PayslipPreview from '../pages/d/payslipPreviewVisual/PayslipPreview.js';
import RuleUsageDemo from '../pages/d/ruleUsageDemoVisual/RuleUsageDemo.js';
import KnowledgeScopeDemo from '../pages/d/knowledgeScopeDemoVisual/KnowledgeScopeDemo.js';
import FundPlanPreview from '../pages/d/fundPlanPreviewVisual/FundPlanPreview.js';
import OperationsBoard from '../pages/d/operationsBoardVisual/OperationsBoard.js';
import PurchaseQuoteCompareDemo from '../pages/d/purchaseQuoteCompareDemoVisual/PurchaseQuoteCompareDemo.js';
import PurchaseOrderDraftDemo from '../pages/d/purchaseOrderDraftDemoVisual/PurchaseOrderDraftDemo.js';
import PurchaseApprovalDemo from '../pages/d/purchaseApprovalDemoVisual/PurchaseApprovalDemo.js';
import PurchaseRevisionDemo from '../pages/d/purchaseRevisionDemoVisual/PurchaseRevisionDemo.js';
import PurchaseDemandAllocationDemo from '../pages/d/purchaseDemandAllocationDemoVisual/PurchaseDemandAllocationDemo.js';
import SupplierDeliveryFollowupWorkspace from '../pages/d/supplierDeliveryFollowupWorkspaceVisual/SupplierDeliveryFollowupWorkspace.js';
import PurchaseOrderReviewDraftDemo from '../pages/d/purchaseOrderReviewDraftDemoVisual/PurchaseOrderReviewDraftDemo.js';
import PurchaseArrivalDifferenceWorkspace from '../pages/d/purchaseArrivalDifferenceWorkspaceVisual/PurchaseArrivalDifferenceWorkspace.js';
import PurchaseRequestDemo from '../pages/d/purchaseRequestDemoVisual/PurchaseRequestDemo.js';
import PurchaseDeliveryDemo from '../pages/d/purchaseDeliveryDemoVisual/PurchaseDeliveryDemo.js';
import QualityDispositionSplitDemo from '../pages/d/qualityDispositionSplitDemoVisual/QualityDispositionSplitDemo.js';
import QualityExemptionDemo from '../pages/d/qualityExemptionDemoVisual/QualityExemptionDemo.js';
import InspectionMeasurementReviewDemo from '../pages/d/inspectionMeasurementReviewDemoVisual/InspectionMeasurementReviewDemo.js';
import QualityExceptionFollowupDemo from '../pages/d/qualityExceptionFollowupDemoVisual/QualityExceptionFollowupDemo.js';
import InspectionSamplingArrangementDemo from '../pages/d/inspectionSamplingArrangementDemoVisual/InspectionSamplingArrangementDemo.js';
import ComplaintVerificationWorkspace from '../pages/d/complaintVerificationWorkspaceVisual/ComplaintVerificationWorkspace.js';
import IncomingInspectionQueueDemo from '../pages/d/incomingInspectionQueueDemoVisual/IncomingInspectionQueueDemo.js';
import NonconformingDispositionDraftDemo from '../pages/d/nonconformingDispositionDraftDemoVisual/NonconformingDispositionDraftDemo.js';
import QualityStandardsDemo from '../pages/d/qualityStandardsDemoVisual/QualityStandardsDemo.js';
import InspectionRetestDemo from '../pages/d/inspectionRetestDemoVisual/InspectionRetestDemo.js';
import InspectionSamplesDemo from '../pages/d/inspectionSamplesDemoVisual/InspectionSamplesDemo.js';
import ComplaintMeasuresDemo from '../pages/d/complaintMeasuresDemoVisual/ComplaintMeasuresDemo.js';
import SettlementSourceDemo from '../pages/d/settlementSourceDemoVisual/SettlementSourceDemo.js';
import TaxComparisonDemo from '../pages/d/taxComparisonDemoVisual/TaxComparisonDemo.js';
import InvoiceMatchDemo from '../pages/d/invoiceMatchDemoVisual/InvoiceMatchDemo.js';
import ExpenseReviewDemo from '../pages/d/expenseReviewDemoVisual/ExpenseReviewDemo.js';
import ProcessRouteDraftDemo from '../pages/d/processRouteDraftDemoVisual/ProcessRouteDraftDemo.js';
import EngineeringImpactReviewDemo from '../pages/d/engineeringImpactReviewDemoVisual/EngineeringImpactReviewDemo.js';
import EngineeringReviewDemo from '../pages/d/engineeringReviewDemoVisual/EngineeringReviewDemo.js';
import MaterialSubstitutionDemo from '../pages/d/materialSubstitutionDemoVisual/MaterialSubstitutionDemo.js';
import EngineeringBomDemo from '../pages/d/engineeringBomDemoVisual/EngineeringBomDemo.js';
import DrawingSpecDemo from '../pages/d/drawingSpecDemoVisual/DrawingSpecDemo.js';
import MoldTrialDemo from '../pages/d/moldTrialDemoVisual/MoldTrialDemo.js';
import MoldRepairDemo from '../pages/d/moldRepairDemoVisual/MoldRepairDemo.js';
import MoldCustodyDemo from '../pages/d/moldCustodyDemoVisual/MoldCustodyDemo.js';
import MoldLifeDemo from '../pages/d/moldLifeDemoVisual/MoldLifeDemo.js';
import EquipmentMaintenancePlanDemo from '../pages/d/equipmentMaintenancePlanDemoVisual/EquipmentMaintenancePlanDemo.js';
import EnergySharingDemo from '../pages/d/energySharingDemoVisual/EnergySharingDemo.js';
import EquipmentFaultDraftDemo from '../pages/d/equipmentFaultDraftDemoVisual/EquipmentFaultDraftDemo.js';
import EnergyUsageDraftDemo from '../pages/d/energyUsageDraftDemoVisual/EnergyUsageDraftDemo.js';
import EquipmentRepairDemo from '../pages/d/equipmentRepairDemoVisual/EquipmentRepairDemo.js';
import MeterReplacementDemo from '../pages/d/meterReplacementDemoVisual/MeterReplacementDemo.js';
import PayrollSourcesDemo from '../pages/d/payrollSourcesDemoVisual/PayrollSourcesDemo.js';
import PersonnelChangeDemo from '../pages/d/personnelChangeDemoVisual/PersonnelChangeDemo.js';
import PayrollVarianceDemo from '../pages/d/payrollVarianceDemoVisual/PayrollVarianceDemo.js';
import PayrollCorrectionDemo from '../pages/d/payrollCorrectionDemoVisual/PayrollCorrectionDemo.js';
import PersonnelHistoryDemo from '../pages/d/personnelHistoryDemoVisual/PersonnelHistoryDemo.js';
import PayslipAppealDemo from '../pages/d/payslipAppealDemoVisual/PayslipAppealDemo.js';
import DocumentRevisionDraftDemo from '../pages/d/documentRevisionDraftDemoVisual/DocumentRevisionDraftDemo.js';
import KnowledgeArticleDraftDemo from '../pages/d/knowledgeArticleDraftDemoVisual/KnowledgeArticleDraftDemo.js';
import DocumentReviewDemo from '../pages/d/documentReviewDemoVisual/DocumentReviewDemo.js';
import WikiDraftDemo from '../pages/d/wikiDraftDemoVisual/WikiDraftDemo.js';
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
    render: () => <QualityEntry />,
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
  // 2026-12-07：删除 /page/cost-history 别名，统一为视觉稿的 cost-monthly。
  // 别名会让「双站同路由比对」出现恒红（视觉稿没有 cost-history → 落 workbench），且无任何页面引用它。
  // 旧业务版「历史期间成本」仍在 /finance/cost-history（CostHistoryPage），不受影响。
  {
    path: '/page/cost-monthly',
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
  // ── 九十五节补：journey 散页 ──
  {
    path: '/page/order-journey',
    title: 'order-journey',
    render: () => <OrderJourneyV onOpen={() => {}} />,
  },
  {
    path: '/page/engineering-journey',
    title: 'engineering-journey',
    render: () => <EngineeringJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-journey',
    title: 'purchase-journey',
    render: () => <PurchaseJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quality-journey',
    title: 'quality-journey',
    render: () => <QualityJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/production-journey',
    title: 'production-journey',
    render: () => <ProductionJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/warehouse-journey',
    title: 'warehouse-journey',
    render: () => <WarehouseJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/settlement-journey',
    title: 'settlement-journey',
    render: () => <SettlementJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/maintenance-journey',
    title: 'maintenance-journey',
    render: () => <MaintenanceJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/energy-journey',
    title: 'energy-journey',
    render: () => <EnergyJourneyV onOpen={() => {}} />,
  },
  {
    path: '/page/tooling-journey',
    title: 'tooling-journey',
    render: () => <ToolingJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/document-journey',
    title: 'document-journey',
    render: () => <DocumentJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/subcontract-journey',
    title: 'subcontract-journey',
    render: () => <SubcontractJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/people-journey',
    title: 'people-journey',
    render: () => <PeopleJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/transport-preview',
    title: 'transport-preview',
    render: () => <TransportPreviewV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/approval-center',
    title: 'approval-center',
    render: () => <ApprovalCenterV onOpen={() => {}} />,
  },
  {
    path: '/page/report-preview',
    title: 'report-preview',
    render: () => <ReportPreviewV />,
  },
  // ── 2026-12-07 补齐：视觉稿有、本侧漏挂的 2 条路由 ──
  // 核对方式：视觉稿 App.jsx 的 navigation + DomainView 映射表 vs 本侧 path 集合求差集。
  {
    path: '/page/task-route',
    title: '任务全程',
    render: () => <TaskJourneyView />,
  },
  {
    path: '/page/customer-credit-review',
    title: '客户信用审核',
    render: () => <CustomerCreditReviewWorkspace />,
  },
  // sales-task-route 组件早已移植（salesTaskRouteVisual/SalesTaskRoute.tsx）但一直没挂路由。
  {
    path: '/page/sales-task-route',
    title: '从客户需求到销售订单',
    render: () => <SalesTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  // location-master：视觉稿版库位主数据（本侧原来只有旧业务版 /stock/location-master）。
  {
    path: '/page/location-master',
    title: '库位主数据',
    render: () => <LocationMasterWorkspace />,
  },
  // account-access：视觉稿版账号、角色与权限（本侧原来只有旧业务版 /system/role-browse）。
  {
    path: '/page/account-access',
    title: '账号与权限',
    render: () => <AccountAccessWorkspace />,
  },
  // configuration / reports：视觉稿的域首页路由名，本侧原来只有 master-imports / management-overview，
  // 访问视觉稿同名地址会 404。组件复用，补别名路由（不改现有路由，避免影响已验收页面）。
  {
    path: '/page/configuration',
    title: '配置与终端',
    render: () => <MasterImportsVisualWorkspace />,
  },
  {
    path: '/page/reports',
    title: '报表与经营',
    render: () => <ManagementOverviewWorkspace />,
  },
  // ── 九十六节：最后 32 特殊页（task-route/journey 内联包装/preview/mobile/shop-floor）──
  {
    path: '/page/purchase-task-route',
    title: 'purchase-task-route',
    render: () => <PurchaseTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/finance-task-route',
    title: 'finance-task-route',
    render: () => <FinanceTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quality-task-route',
    title: 'quality-task-route',
    render: () => <QualityTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/warehouse-task-route',
    title: 'warehouse-task-route',
    render: () => <WarehouseTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/engineering-task-route',
    title: 'engineering-task-route',
    render: () => <EngineeringTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/people-task-route',
    title: 'people-task-route',
    render: () => <PeopleTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/document-task-route',
    title: 'document-task-route',
    render: () => <DocumentTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/equipment-task-route',
    title: 'equipment-task-route',
    render: () => <EquipmentTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/management-task-route',
    title: 'management-task-route',
    render: () => <ManagementTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/tooling-task-route',
    title: 'tooling-task-route',
    render: () => <ToolingTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/admin-task-route',
    title: 'admin-task-route',
    render: () => <AdminTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/production-task-route',
    title: 'production-task-route',
    render: () => <ProductionTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/equipment-fault-journey',
    title: 'equipment-fault-journey',
    render: () => <EquipmentFaultJourney onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quality-exception-journey',
    title: 'quality-exception-journey',
    render: () => <QualityExceptionJourney onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/improvement-journey',
    title: 'improvement-journey',
    render: () => <ImprovementJourney2 onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/planning-journey',
    title: 'planning-journey',
    render: () => <PlanningJourney2 onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/correction-journey',
    title: 'correction-journey',
    render: () => <CorrectionJourney2 onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/complaint-journey',
    title: 'complaint-journey',
    render: () => <ComplaintJourney2 onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-preparation',
    title: 'order-preparation',
    render: () => <OrderPreparation onOpen={() => {}} />,
  },
  {
    path: '/page/order-change-preview',
    title: 'order-change-preview',
    render: () => <OrderChangePreview onOpen={() => {}} />,
  },
  {
    path: '/page/quality-disposition-preview',
    title: 'quality-disposition-preview',
    render: () => <QualityDispositionPreview onOpen={() => {}} />,
  },
  {
    path: '/page/expense-preview',
    title: 'expense-preview',
    render: () => <ExpensePreview onOpen={() => {}} />,
  },
  {
    path: '/page/energy-allocation-preview',
    title: 'energy-allocation-preview',
    render: () => <EnergyAllocationPreview onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/sales-risk-overview',
    title: 'sales-risk-overview',
    render: () => <SalesRiskOverview onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-outcome',
    title: 'order-outcome',
    render: () => <OrderOutcome onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/mobile-tasks',
    title: 'mobile-tasks',
    render: () => <MobileTasks />,
  },
  {
    path: '/page/mobile-receiving',
    title: 'mobile-receiving',
    render: () => <MobileReceiving onOpen={() => {}} />,
  },
  {
    path: '/page/mobile-inspection',
    title: 'mobile-inspection',
    render: () => <MobileInspection onOpen={() => {}} />,
  },
  {
    path: '/page/mobile-approvals',
    title: 'mobile-approvals',
    render: () => <MobileApprovals onOpen={() => {}} />,
  },
  {
    path: '/page/shop-floor',
    title: 'shop-floor',
    render: () => <ShopFloor onOpen={() => {}} />,
  },
  {
    path: '/page/rule-comparison',
    title: 'rule-comparison',
    render: () => <RuleComparison2 />,
  },
  {
    path: '/page/planning-comparison',
    title: 'planning-comparison',
    render: () => <PlanningComparison onOpen={() => {}} />,
  },

  // ── 九十五节：227 demo/preview/review 散页（视觉稿条件分支全量）──
  {
    path: '/page/factory-selector-review',
    title: 'factory-selector-review',
    render: () => <FactorySelectorReview />,
  },
  {
    path: '/page/task-filter-recovery-workspace',
    title: 'task-filter-recovery-workspace',
    render: () => <TaskFilterRecoveryWorkspace onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/design-attachments',
    title: 'design-attachments',
    render: () => <DesignAttachments onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/design-versions',
    title: 'design-versions',
    render: () => <DesignVersions />,
  },
  {
    path: '/page/demand-conversion-demo',
    title: 'demand-conversion-demo',
    render: () => <DemandConversionDemo />,
  },
  {
    path: '/page/quote-review-demo',
    title: 'quote-review-demo',
    render: () => <QuoteReviewDemo />,
  },
  {
    path: '/page/quote-adoption-demo',
    title: 'quote-adoption-demo',
    render: () => <QuoteAdoptionDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-change-scope-demo',
    title: 'order-change-scope-demo',
    render: () => <OrderChangeScopeDemo />,
  },
  {
    path: '/page/sales-review-overview',
    title: 'sales-review-overview',
    render: () => <SalesReviewOverview />,
  },
  {
    path: '/page/customer-demand-draft-demo',
    title: 'customer-demand-draft-demo',
    render: () => <CustomerDemandDraftDemo />,
  },
  {
    path: '/page/order-delivery-change-draft-demo',
    title: 'order-delivery-change-draft-demo',
    render: () => <OrderDeliveryChangeDraftDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/sales-demand-demo',
    title: 'sales-demand-demo',
    render: () => <SalesDemandDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/customer-confirm-demo',
    title: 'customer-confirm-demo',
    render: () => <CustomerConfirmDemo />,
  },
  {
    path: '/page/multi-window-draft-demo',
    title: 'multi-window-draft-demo',
    render: () => <MultiWindowDraftDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/print-fallback-demo',
    title: 'print-fallback-demo',
    render: () => <PrintFallbackDemo />,
  },
  {
    path: '/page/scan-fallback-demo',
    title: 'scan-fallback-demo',
    render: () => <ScanFallbackDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/offline-queue-demo',
    title: 'offline-queue-demo',
    render: () => <OfflineQueueDemo />,
  },
  {
    path: '/page/endpoint-overview',
    title: 'endpoint-overview',
    render: () => <EndpointOverview />,
  },
  {
    path: '/page/shared-terminal-demo',
    title: 'shared-terminal-demo',
    render: () => <SharedTerminalDemo />,
  },
  {
    path: '/page/session-expiry-demo',
    title: 'session-expiry-demo',
    render: () => <SessionExpiryDemo />,
  },
  {
    path: '/page/mobile-approval-view-demo',
    title: 'mobile-approval-view-demo',
    render: () => <MobileApprovalViewDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/terminal-version-demo',
    title: 'terminal-version-demo',
    render: () => <TerminalVersionDemo />,
  },
  {
    path: '/page/warehouse-selector-review',
    title: 'warehouse-selector-review',
    render: () => <WarehouseSelectorReview onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/resource-selector-review',
    title: 'resource-selector-review',
    render: () => <ResourceSelectorReview />,
  },
  {
    path: '/page/customer-selector-review',
    title: 'customer-selector-review',
    render: () => <CustomerSelectorReview onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/supplier-selector-review',
    title: 'supplier-selector-review',
    render: () => <SupplierSelectorReviewVisual />,
  },
  {
    path: '/page/material-selector-review',
    title: 'material-selector-review',
    render: () => <MaterialSelectorReview onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quantity-unit-review',
    title: 'quantity-unit-review',
    render: () => <QuantityUnitReview />,
  },
  {
    path: '/page/design-overview',
    title: 'design-overview',
    render: () => <DesignOverview />,
  },
  {
    path: '/page/design-states',
    title: 'design-states',
    render: () => <DesignStates onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/design-forms',
    title: 'design-forms',
    render: () => <DesignForms />,
  },
  {
    path: '/page/session-preview',
    title: 'session-preview',
    render: () => <SessionPreview />,
  },
  {
    path: '/page/role-todo-browse-demo',
    title: 'role-todo-browse-demo',
    render: () => <RoleTodoBrowseDemo />,
  },
  {
    path: '/page/incoming-handoff-route-demo',
    title: 'incoming-handoff-route-demo',
    render: () => <IncomingHandoffRouteDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/task-preparation-demo',
    title: 'task-preparation-demo',
    render: () => <TaskPreparationDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/task-handoff-timeline-demo',
    title: 'task-handoff-timeline-demo',
    render: () => <TaskHandoffTimelineDemo />,
  },
  {
    path: '/page/collaboration-conversation-workspace',
    title: 'collaboration-conversation-workspace',
    render: () => <CollaborationConversationWorkspace onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/collaboration',
    title: 'collaboration',
    render: () => <CollaborationWorkspace />,
  },
  {
    path: '/page/messages',
    title: 'messages',
    render: () => <MessageWorkspace />,
  },
  {
    path: '/page/task-search',
    title: 'task-search',
    render: () => <TaskSearch />,
  },
  {
    path: '/page/bank-account-demo',
    title: 'bank-account-demo',
    render: () => <BankAccountDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/payment-allocation-demo',
    title: 'payment-allocation-demo',
    render: () => <PaymentAllocationDemo />,
  },
  {
    path: '/page/cash-handoff-demo',
    title: 'cash-handoff-demo',
    render: () => <CashHandoffDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/bill-tracking-demo',
    title: 'bill-tracking-demo',
    render: () => <BillTrackingDemo />,
  },
  {
    path: '/page/device-sync',
    title: 'device-sync',
    render: () => <DeviceSyncWorkspace />,
  },
  {
    path: '/page/delegation-review-demo',
    title: 'delegation-review-demo',
    render: () => <DelegationReviewDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/import-preview-demo',
    title: 'import-preview-demo',
    render: () => <ImportPreviewDemo />,
  },
  {
    path: '/page/shop-material-use-demo',
    title: 'shop-material-use-demo',
    render: () => <ShopMaterialUseDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/labor-entry-demo',
    title: 'labor-entry-demo',
    render: () => <LaborEntryDemo />,
  },
  {
    path: '/page/shop-observation-demo',
    title: 'shop-observation-demo',
    render: () => <ShopObservationDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/report-amend-demo',
    title: 'report-amend-demo',
    render: () => <ReportAmendDemo />,
  },
  {
    path: '/page/shift-handoff-demo',
    title: 'shift-handoff-demo',
    render: () => <ShiftHandoffDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/shop-start-check-demo',
    title: 'shop-start-check-demo',
    render: () => <ShopStartCheckDemo />,
  },
  {
    path: '/page/mobile-inspection-draft-demo',
    title: 'mobile-inspection-draft-demo',
    render: () => <MobileInspectionDraftDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/shop-material-pick-draft-demo',
    title: 'shop-material-pick-draft-demo',
    render: () => <ShopMaterialPickDraftDemo />,
  },
  {
    path: '/page/shift-task-progress-demo',
    title: 'shift-task-progress-demo',
    render: () => <ShiftTaskProgressDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/work-report-demo',
    title: 'work-report-demo',
    render: () => <WorkReportDemo />,
  },
  {
    path: '/page/subcontract-cost-handoff-demo',
    title: 'subcontract-cost-handoff-demo',
    render: () => <SubcontractCostHandoffDemo />,
  },
  {
    path: '/page/subcontract-rework-demo',
    title: 'subcontract-rework-demo',
    render: () => <SubcontractReworkDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/production-allocation-demo',
    title: 'production-allocation-demo',
    render: () => <ProductionAllocationDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/spec-entry-demo',
    title: 'spec-entry-demo',
    render: () => <SpecEntryDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quote-entry-demo',
    title: 'quote-entry-demo',
    render: () => <QuoteEntryDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-batch-planning-demo',
    title: 'order-batch-planning-demo',
    render: () => <OrderBatchPlanningDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/review-quality-walkthrough',
    title: 'review-quality-walkthrough',
    render: () => <ReviewQualityWalkthrough onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-second-delivery',
    title: 'order-second-delivery',
    render: () => <OrderSecondDelivery />,
  },
  {
    path: '/page/mobile-notice-todo',
    title: 'mobile-notice-todo',
    render: () => <MobileNoticeTodo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/terminal-capability-fallback',
    title: 'terminal-capability-fallback',
    render: () => <TerminalCapabilityFallback onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-table-interaction-demo',
    title: 'purchase-table-interaction-demo',
    render: () => <PurchaseTableInteractionDemo />,
  },
  {
    path: '/page/purchase-step-form-demo',
    title: 'purchase-step-form-demo',
    render: () => <PurchaseStepFormDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-bulk-entry',
    title: 'purchase-bulk-entry',
    render: () => <PurchaseBulkEntry onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/product-version-comparison',
    title: 'product-version-comparison',
    render: () => <ProductVersionComparison onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-change-handoff',
    title: 'order-change-handoff',
    render: () => <OrderChangeHandoff onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-delay-handoff',
    title: 'purchase-delay-handoff',
    render: () => <PurchaseDelayHandoff onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/review-business-browse',
    title: 'review-business-browse',
    render: () => <ReviewBusinessBrowse onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/interface-states-demo',
    title: 'interface-states-demo',
    render: () => <InterfaceStatesDemo />,
  },
  {
    path: '/page/review-tooling-walkthrough',
    title: 'review-tooling-walkthrough',
    render: () => <ReviewToolingWalkthrough />,
  },
  {
    path: '/page/review-finance-walkthrough',
    title: 'review-finance-walkthrough',
    render: () => <ReviewFinanceWalkthrough onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/review-equipment-walkthrough',
    title: 'review-equipment-walkthrough',
    render: () => <ReviewEquipmentWalkthrough onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/energy-review-walkthrough',
    title: 'energy-review-walkthrough',
    render: () => <EnergyReviewWalkthrough onBack={() => { window.history.back(); }} onOpen={() => {}} />,
  },
  {
    path: '/page/review-purchase-subcontract',
    title: 'review-purchase-subcontract',
    render: () => <ReviewPurchaseSubcontract onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/people-review-walkthrough',
    title: 'people-review-walkthrough',
    render: () => <PeopleReviewWalkthrough />,
  },
  {
    path: '/page/knowledge-task-demo',
    title: 'knowledge-task-demo',
    render: () => <KnowledgeTaskDemo />,
  },
  {
    path: '/page/order-assist-compare',
    title: 'order-assist-compare',
    render: () => <OrderAssistCompare onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/report-capability-demo',
    title: 'report-capability-demo',
    render: () => <ReportCapabilityDemo />,
  },
  {
    path: '/page/mobile-task-handoff-draft-demo',
    title: 'mobile-task-handoff-draft-demo',
    render: () => <MobileTaskHandoffDraftDemo />,
  },
  {
    path: '/page/terminal-sync-records-demo',
    title: 'terminal-sync-records-demo',
    render: () => <TerminalSyncRecordsDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/cross-device-handoff-demo',
    title: 'cross-device-handoff-demo',
    render: () => <CrossDeviceHandoffDemo />,
  },
  {
    path: '/page/shared-draft-handoff-demo',
    title: 'shared-draft-handoff-demo',
    render: () => <SharedDraftHandoffDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/sync-review-demo',
    title: 'sync-review-demo',
    render: () => <SyncReviewDemo />,
  },
  {
    path: '/page/delivery-risk-draft-demo',
    title: 'delivery-risk-draft-demo',
    render: () => <DeliveryRiskDraftDemo />,
  },
  {
    path: '/page/improvement-verification-draft-demo',
    title: 'improvement-verification-draft-demo',
    render: () => <ImprovementVerificationDraftDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/management-delivery-risk-demo',
    title: 'management-delivery-risk-demo',
    render: () => <ManagementDeliveryRiskDemo />,
  },
  {
    path: '/page/mobile-improvement-progress-demo',
    title: 'mobile-improvement-progress-demo',
    render: () => <MobileImprovementProgressDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/aluminium-exposure-demo',
    title: 'aluminium-exposure-demo',
    render: () => <AluminiumExposureDemo />,
  },
  {
    path: '/page/purchase-rule-simulation-demo',
    title: 'purchase-rule-simulation-demo',
    render: () => <PurchaseRuleSimulationDemo />,
  },
  {
    path: '/page/report-columns-draft-demo',
    title: 'report-columns-draft-demo',
    render: () => <ReportColumnsDraftDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/rule-review-demo',
    title: 'rule-review-demo',
    render: () => <RuleReviewDemo />,
  },
  {
    path: '/page/mobile-document-comment-demo',
    title: 'mobile-document-comment-demo',
    render: () => <MobileDocumentCommentDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/report-output-review-demo',
    title: 'report-output-review-demo',
    render: () => <ReportOutputReviewDemo />,
  },
  {
    path: '/page/equipment-availability-demo',
    title: 'equipment-availability-demo',
    render: () => <EquipmentAvailabilityDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/mobile-repair-draft-demo',
    title: 'mobile-repair-draft-demo',
    render: () => <MobileRepairDraftDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/meter-reading-demo',
    title: 'meter-reading-demo',
    render: () => <MeterReadingDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/employee-qualification-demo',
    title: 'employee-qualification-demo',
    render: () => <EmployeeQualificationDemo />,
  },
  {
    path: '/page/mobile-payroll-question-demo',
    title: 'mobile-payroll-question-demo',
    render: () => <MobilePayrollQuestionDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/payroll-review-demo',
    title: 'payroll-review-demo',
    render: () => <PayrollReviewDemo />,
  },
  {
    path: '/page/period-reopen-demo',
    title: 'period-reopen-demo',
    render: () => <PeriodReopenDemo />,
  },
  {
    path: '/page/cost-completeness-demo',
    title: 'cost-completeness-demo',
    render: () => <CostCompletenessDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/foreign-currency-match-demo',
    title: 'foreign-currency-match-demo',
    render: () => <ForeignCurrencyMatchDemo />,
  },
  {
    path: '/page/mobile-cash-handoff-demo',
    title: 'mobile-cash-handoff-demo',
    render: () => <MobileCashHandoffDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/cash-forecast-review-demo',
    title: 'cash-forecast-review-demo',
    render: () => <CashForecastReviewDemo />,
  },
  {
    path: '/page/invoice-history-demo',
    title: 'invoice-history-demo',
    render: () => <InvoiceHistoryDemo />,
  },
  {
    path: '/page/mobile-expense-draft-demo',
    title: 'mobile-expense-draft-demo',
    render: () => <MobileExpenseDraftDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/settlement-sources-demo',
    title: 'settlement-sources-demo',
    render: () => <SettlementSourcesDemo />,
  },
  {
    path: '/page/mold-usage-demo',
    title: 'mold-usage-demo',
    render: () => <MoldUsageDemo />,
  },
  {
    path: '/page/mobile-mold-handoff-demo',
    title: 'mobile-mold-handoff-demo',
    render: () => <MobileMoldHandoffDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/mold-retirement-demo',
    title: 'mold-retirement-demo',
    render: () => <MoldRetirementDemo />,
  },
  {
    path: '/page/mobile-pick-demo',
    title: 'mobile-pick-demo',
    render: () => <MobilePickDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/transport-handoff-demo',
    title: 'transport-handoff-demo',
    render: () => <TransportHandoffDemo />,
  },
  {
    path: '/page/freight-handoff-demo',
    title: 'freight-handoff-demo',
    render: () => <FreightHandoffDemo />,
  },
  {
    path: '/page/warehouse-mobile-receiving-demo',
    title: 'warehouse-mobile-receiving-demo',
    render: () => <WarehouseMobileReceivingDemo />,
  },
  {
    path: '/page/inventory-reservation-demo',
    title: 'inventory-reservation-demo',
    render: () => <InventoryReservationDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/stocktake-variance-demo',
    title: 'stocktake-variance-demo',
    render: () => <StocktakeVarianceDemo />,
  },
  {
    path: '/page/subcontract-quality-demo',
    title: 'subcontract-quality-demo',
    render: () => <SubcontractQualityDemo />,
  },
  {
    path: '/page/subcontract-agreement-demo',
    title: 'subcontract-agreement-demo',
    render: () => <SubcontractAgreementDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/subcontract-difference-demo',
    title: 'subcontract-difference-demo',
    render: () => <SubcontractDifferenceDemo />,
  },
  {
    path: '/page/subcontract-direct-demo',
    title: 'subcontract-direct-demo',
    render: () => <SubcontractDirectDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/subcontract-materials-demo',
    title: 'subcontract-materials-demo',
    render: () => <SubcontractMaterialsDemo />,
  },
  {
    path: '/page/subcontract-return-demo',
    title: 'subcontract-return-demo',
    render: () => <SubcontractReturnDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/aluminium-exchange-demo',
    title: 'aluminium-exchange-demo',
    render: () => <AluminiumExchangeDemo />,
  },
  {
    path: '/page/exposure-review-demo',
    title: 'exposure-review-demo',
    render: () => <ExposureReviewDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/fund-plan-compare-demo',
    title: 'fund-plan-compare-demo',
    render: () => <FundPlanCompareDemo />,
  },
  {
    path: '/page/management-metrics-demo',
    title: 'management-metrics-demo',
    render: () => <ManagementMetricsDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/improvement-verify-demo',
    title: 'improvement-verify-demo',
    render: () => <ImprovementVerifyDemo />,
  },
  {
    path: '/page/shipping-pick-demo',
    title: 'shipping-pick-demo',
    render: () => <ShippingPickDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/delivery-return-demo',
    title: 'delivery-return-demo',
    render: () => <DeliveryReturnDemo />,
  },
  {
    path: '/page/warehouse-receiving-demo',
    title: 'warehouse-receiving-demo',
    render: () => <WarehouseReceivingDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/blind-stocktake-demo',
    title: 'blind-stocktake-demo',
    render: () => <BlindStocktakeDemo />,
  },
  {
    path: '/page/resource-load-demo',
    title: 'resource-load-demo',
    render: () => <ResourceLoadDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/schedule-review-demo',
    title: 'schedule-review-demo',
    render: () => <ScheduleReviewDemo />,
  },
  {
    path: '/page/scheduling-conflict-demo',
    title: 'scheduling-conflict-demo',
    render: () => <SchedulingConflictDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/production-remainder-demo',
    title: 'production-remainder-demo',
    render: () => <ProductionRemainderDemo />,
  },
  {
    path: '/page/production-shortage-review-demo',
    title: 'production-shortage-review-demo',
    render: () => <ProductionShortageReviewDemo />,
  },
  {
    path: '/page/schedule-candidate-compare-demo',
    title: 'schedule-candidate-compare-demo',
    render: () => <ScheduleCandidateCompareDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/planning-readiness-demo',
    title: 'planning-readiness-demo',
    render: () => <PlanningReadinessDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/dispatch-read-demo',
    title: 'dispatch-read-demo',
    render: () => <DispatchReadDemo />,
  },
  {
    path: '/page/report-correction-preview',
    title: 'report-correction-preview',
    render: () => <ReportCorrectionPreview />,
  },
  {
    path: '/page/order-handoff-demo',
    title: 'order-handoff-demo',
    render: () => <OrderHandoffDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-batch-review-demo',
    title: 'order-batch-review-demo',
    render: () => <OrderBatchReviewDemo />,
  },
  {
    path: '/page/order-receipt-followup-demo',
    title: 'order-receipt-followup-demo',
    render: () => <OrderReceiptFollowupDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-settlement-demo',
    title: 'order-settlement-demo',
    render: () => <OrderSettlementDemo />,
  },
  {
    path: '/page/review-portal',
    title: 'review-portal',
    render: () => <ReviewPortalVisual />,
  },
  {
    path: '/page/review-production-index',
    title: 'review-production-index',
    render: () => <ReviewProductionIndex onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/review-support-index',
    title: 'review-support-index',
    render: () => <ReviewSupportIndex />,
  },
  {
    path: '/page/review-role-browse',
    title: 'review-role-browse',
    render: () => <ReviewRoleBrowse />,
  },
  {
    path: '/page/review-stage-browse',
    title: 'review-stage-browse',
    render: () => <ReviewStageBrowse onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/review-walkthrough',
    title: 'review-walkthrough',
    render: () => <ReviewWalkthrough />,
  },
  {
    path: '/page/review-order-walkthrough',
    title: 'review-order-walkthrough',
    render: () => <ReviewOrderWalkthrough onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/review-factory-walkthrough',
    title: 'review-factory-walkthrough',
    render: () => <ReviewFactoryWalkthrough />,
  },
  {
    path: '/page/order-assist-demo',
    title: 'order-assist-demo',
    render: () => <OrderAssistDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/output-history-demo',
    title: 'output-history-demo',
    render: () => <OutputHistoryDemo />,
  },
  {
    path: '/page/engineering-change-preview',
    title: 'engineering-change-preview',
    render: () => <EngineeringChangePreview />,
  },
  {
    path: '/page/cutting-preview',
    title: 'cutting-preview',
    render: () => <CuttingPreview />,
  },
  {
    path: '/page/supplier-comparison',
    title: 'supplier-comparison',
    render: () => <SupplierComparison />,
  },
  {
    path: '/page/receivable-preview',
    title: 'receivable-preview',
    render: () => <ReceivablePreview />,
  },
  {
    path: '/page/cost-allocation-demo',
    title: 'cost-allocation-demo',
    render: () => <CostAllocationDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/cost-history-demo',
    title: 'cost-history-demo',
    render: () => <CostHistoryDemo />,
  },
  {
    path: '/page/cost-sources-demo',
    title: 'cost-sources-demo',
    render: () => <CostSourcesDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/period-review-demo',
    title: 'period-review-demo',
    render: () => <PeriodReviewDemo />,
  },
  {
    path: '/page/cost-comparison',
    title: 'cost-comparison',
    render: () => <CostComparison />,
  },
  {
    path: '/page/payslip-preview',
    title: 'payslip-preview',
    render: () => <PayslipPreview />,
  },
  {
    path: '/page/rule-usage-demo',
    title: 'rule-usage-demo',
    render: () => <RuleUsageDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/knowledge-scope-demo',
    title: 'knowledge-scope-demo',
    render: () => <KnowledgeScopeDemo />,
  },
  {
    path: '/page/fund-plan-preview',
    title: 'fund-plan-preview',
    render: () => <FundPlanPreview />,
  },
  {
    path: '/page/operations-board',
    title: 'operations-board',
    render: () => <OperationsBoard />,
  },
  {
    path: '/page/quality-scope',
    title: 'quality-scope',
    render: () => <QualityScopeWorkspace />,
  },
  {
    path: '/page/purchase-quote-compare-demo',
    title: 'purchase-quote-compare-demo',
    render: () => <PurchaseQuoteCompareDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-order-draft-demo',
    title: 'purchase-order-draft-demo',
    render: () => <PurchaseOrderDraftDemo />,
  },
  {
    path: '/page/purchase-approval-demo',
    title: 'purchase-approval-demo',
    render: () => <PurchaseApprovalDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-revision-demo',
    title: 'purchase-revision-demo',
    render: () => <PurchaseRevisionDemo />,
  },
  {
    path: '/page/purchase-demand-allocation-demo',
    title: 'purchase-demand-allocation-demo',
    render: () => <PurchaseDemandAllocationDemo />,
  },
  {
    path: '/page/supplier-delivery-followup-workspace',
    title: 'supplier-delivery-followup-workspace',
    render: () => <SupplierDeliveryFollowupWorkspace onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-order-review-draft-demo',
    title: 'purchase-order-review-draft-demo',
    render: () => <PurchaseOrderReviewDraftDemo />,
  },
  {
    path: '/page/purchase-arrival-difference-workspace',
    title: 'purchase-arrival-difference-workspace',
    render: () => <PurchaseArrivalDifferenceWorkspace onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-request-demo',
    title: 'purchase-request-demo',
    render: () => <PurchaseRequestDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-delivery-demo',
    title: 'purchase-delivery-demo',
    render: () => <PurchaseDeliveryDemo />,
  },
  {
    path: '/page/quality-disposition-split-demo',
    title: 'quality-disposition-split-demo',
    render: () => <QualityDispositionSplitDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quality-exemption-demo',
    title: 'quality-exemption-demo',
    render: () => <QualityExemptionDemo />,
  },
  {
    path: '/page/inspection-measurement-review-demo',
    title: 'inspection-measurement-review-demo',
    render: () => <InspectionMeasurementReviewDemo />,
  },
  {
    path: '/page/quality-exception-followup-demo',
    title: 'quality-exception-followup-demo',
    render: () => <QualityExceptionFollowupDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/inspection-sampling-arrangement-demo',
    title: 'inspection-sampling-arrangement-demo',
    render: () => <InspectionSamplingArrangementDemo />,
  },
  {
    path: '/page/complaint-verification-workspace',
    title: 'complaint-verification-workspace',
    render: () => <ComplaintVerificationWorkspace onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/incoming-inspection-queue-demo',
    title: 'incoming-inspection-queue-demo',
    render: () => <IncomingInspectionQueueDemo />,
  },
  {
    path: '/page/nonconforming-disposition-draft-demo',
    title: 'nonconforming-disposition-draft-demo',
    render: () => <NonconformingDispositionDraftDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quality-standards-demo',
    title: 'quality-standards-demo',
    render: () => <QualityStandardsDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/inspection-retest-demo',
    title: 'inspection-retest-demo',
    render: () => <InspectionRetestDemo />,
  },
  {
    path: '/page/inspection-samples-demo',
    title: 'inspection-samples-demo',
    render: () => <InspectionSamplesDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/complaint-measures-demo',
    title: 'complaint-measures-demo',
    render: () => <ComplaintMeasuresDemo />,
  },
  {
    path: '/page/settlement-source-demo',
    title: 'settlement-source-demo',
    render: () => <SettlementSourceDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/tax-comparison-demo',
    title: 'tax-comparison-demo',
    render: () => <TaxComparisonDemo />,
  },
  {
    path: '/page/invoice-match-demo',
    title: 'invoice-match-demo',
    render: () => <InvoiceMatchDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/expense-review-demo',
    title: 'expense-review-demo',
    render: () => <ExpenseReviewDemo />,
  },
  {
    path: '/page/process-route-draft-demo',
    title: 'process-route-draft-demo',
    render: () => <ProcessRouteDraftDemo />,
  },
  {
    path: '/page/engineering-impact-review-demo',
    title: 'engineering-impact-review-demo',
    render: () => <EngineeringImpactReviewDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/engineering-review-demo',
    title: 'engineering-review-demo',
    render: () => <EngineeringReviewDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/material-substitution-demo',
    title: 'material-substitution-demo',
    render: () => <MaterialSubstitutionDemo />,
  },
  {
    path: '/page/engineering-bom-demo',
    title: 'engineering-bom-demo',
    render: () => <EngineeringBomDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/drawing-spec-demo',
    title: 'drawing-spec-demo',
    render: () => <DrawingSpecDemo />,
  },
  {
    path: '/page/mold-trial-demo',
    title: 'mold-trial-demo',
    render: () => <MoldTrialDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/mold-repair-demo',
    title: 'mold-repair-demo',
    render: () => <MoldRepairDemo />,
  },
  {
    path: '/page/mold-custody-demo',
    title: 'mold-custody-demo',
    render: () => <MoldCustodyDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/mold-life-demo',
    title: 'mold-life-demo',
    render: () => <MoldLifeDemo />,
  },
  {
    path: '/page/equipment-maintenance-plan-demo',
    title: 'equipment-maintenance-plan-demo',
    render: () => <EquipmentMaintenancePlanDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/energy-sharing-demo',
    title: 'energy-sharing-demo',
    render: () => <EnergySharingDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/equipment-fault-draft-demo',
    title: 'equipment-fault-draft-demo',
    render: () => <EquipmentFaultDraftDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/energy-usage-draft-demo',
    title: 'energy-usage-draft-demo',
    render: () => <EnergyUsageDraftDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/equipment-repair-demo',
    title: 'equipment-repair-demo',
    render: () => <EquipmentRepairDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/meter-replacement-demo',
    title: 'meter-replacement-demo',
    render: () => <MeterReplacementDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/payroll-sources-demo',
    title: 'payroll-sources-demo',
    render: () => <PayrollSourcesDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/personnel-change-demo',
    title: 'personnel-change-demo',
    render: () => <PersonnelChangeDemo />,
  },
  {
    path: '/page/payroll-variance-demo',
    title: 'payroll-variance-demo',
    render: () => <PayrollVarianceDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/payroll-correction-demo',
    title: 'payroll-correction-demo',
    render: () => <PayrollCorrectionDemo />,
  },
  {
    path: '/page/personnel-history-demo',
    title: 'personnel-history-demo',
    render: () => <PersonnelHistoryDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/payslip-appeal-demo',
    title: 'payslip-appeal-demo',
    render: () => <PayslipAppealDemo />,
  },
  {
    path: '/page/document-revision-draft-demo',
    title: 'document-revision-draft-demo',
    render: () => <DocumentRevisionDraftDemo />,
  },
  {
    path: '/page/knowledge-article-draft-demo',
    title: 'knowledge-article-draft-demo',
    render: () => <KnowledgeArticleDraftDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/document-review-demo',
    title: 'document-review-demo',
    render: () => <DocumentReviewDemo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/wiki-draft-demo',
    title: 'wiki-draft-demo',
    render: () => <WikiDraftDemo />,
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
