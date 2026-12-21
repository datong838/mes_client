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
import {RealDataNote} from '../components/visualShared/RealDataNote.js';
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
import AccountBalance from '../pages/d/accountBalanceVisual/AccountBalance.js';
import MaterialOutbound from '../pages/d/materialOutboundVisual/MaterialOutbound.js';
import MaterialInbound from '../pages/d/materialInboundVisual/MaterialInbound.js';
import SubcontractBill from '../pages/d/subcontractBillVisual/SubcontractBill.js';
import JobStation from '../pages/d/jobStationVisual/JobStation.js';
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
import MaterialRequisition from '../pages/d/materialRequisition/MaterialRequisition.js';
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
import { EquipmentFollowWorkspace } from '../components/EquipmentFollowWorkspace.js';
import { ProductionReadyWorkspace } from '../components/ProductionReadyWorkspace.js';
import { MoldFollowWorkspace } from '../components/MoldFollowWorkspace.js';
import { PriceRiskWorkspace } from '../components/PriceRiskWorkspace.js';
import EnergyJourneyV from '../pages/d/energyJourneyVisual/EnergyJourney.js';
import ToolingJourneyV from '../pages/d/toolingJourneyVisual/ToolingJourney.js';
import DocumentJourneyV from '../pages/d/documentJourneyVisual/DocumentJourney.js';
import SubcontractJourneyV from '../pages/d/subcontractJourneyVisual/SubcontractJourney.js';
import PeopleJourneyV from '../pages/d/peopleJourneyVisual/PeopleJourney.js';
import FactorySelectorReview from '../pages/d/factorySelectorReviewVisual/FactorySelectorReview.js';
import TaskFilterRecoveryWorkspace from '../pages/d/taskFilterRecoveryWorkspaceVisual/TaskFilterRecoveryWorkspace.js';
import DesignAttachments from '../pages/d/designAttachmentsVisual/DesignAttachments.js';
import DesignVersions from '../pages/d/designVersionsVisual/DesignVersions.js';
import QuoteReview from '../pages/d/quoteReviewVisual/QuoteReview.js';
import QuoteAdoption from '../pages/d/quoteAdoptionVisual/QuoteAdoption.js';
import SalesReviewOverview from '../pages/d/salesReviewOverviewVisual/SalesReviewOverview.js';
import CustomerDemandDraft from '../pages/d/customerDemandDraftVisual/CustomerDemandDraft.js';
import OrderDeliveryChangeDraft from '../pages/d/orderDeliveryChangeDraftVisual/OrderDeliveryChangeDraft.js';
import SalesDemand from '../pages/d/salesDemandVisual/SalesDemand.js';
import CustomerConfirm from '../pages/d/customerConfirmVisual/CustomerConfirm.js';
import MultiWindowDraft from '../pages/d/multiWindowDraftVisual/MultiWindowDraft.js';
import PrintFallback from '../pages/d/printFallbackVisual/PrintFallback.js';
import ScanFallback from '../pages/d/scanFallbackVisual/ScanFallback.js';
import OfflineQueue from '../pages/d/offlineQueueVisual/OfflineQueue.js';
import EndpointOverview from '../pages/d/endpointOverviewVisual/EndpointOverview.js';
import SharedTerminal from '../pages/d/sharedTerminalVisual/SharedTerminal.js';
import SessionExpiry from '../pages/d/sessionExpiryVisual/SessionExpiry.js';
import MobileApprovalView from '../pages/d/mobileApprovalViewVisual/MobileApprovalView.js';
import TerminalVersion from '../pages/d/terminalVersionVisual/TerminalVersion.js';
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
import RoleTodoBrowse from '../pages/d/roleTodoBrowseVisual/RoleTodoBrowse.js';
import IncomingHandoffRoute from '../pages/d/incomingHandoffRouteVisual/IncomingHandoffRoute.js';
import TaskPreparation from '../pages/d/taskPreparationVisual/TaskPreparation.js';
import TaskHandoffTimeline from '../pages/d/taskHandoffTimelineVisual/TaskHandoffTimeline.js';
import CollaborationConversationWorkspace from '../pages/d/collaborationConversationWorkspaceVisual/CollaborationConversationWorkspace.js';
import TaskSearch from '../pages/d/taskSearchVisual/TaskSearch.js';
import BankAccount from '../pages/d/bankAccountVisual/BankAccount.js';
import PaymentAllocation from '../pages/d/paymentAllocationVisual/PaymentAllocation.js';
import CashHandoff from '../pages/d/cashHandoffVisual/CashHandoff.js';
import BillTracking from '../pages/d/billTrackingVisual/BillTracking.js';
import DeviceSyncWorkspace from '../pages/d/deviceSyncVisual/DeviceSyncWorkspace.js';
import DelegationReview from '../pages/d/delegationReviewVisual/DelegationReview.js';
import ImportPreview from '../pages/d/importPreviewVisual/ImportPreview.js';
import ShopMaterialUse from '../pages/d/shopMaterialUseVisual/ShopMaterialUse.js';
import LaborEntry from '../pages/d/laborEntryVisual/LaborEntry.js';
import ReportAmend from '../pages/d/reportAmendVisual/ReportAmend.js';
import ShopStartCheck from '../pages/d/shopStartCheckVisual/ShopStartCheck.js';
import MobileInspectionDraft from '../pages/d/mobileInspectionDraftVisual/MobileInspectionDraft.js';
import ShopMaterialPickDraft from '../pages/d/shopMaterialPickDraftVisual/ShopMaterialPickDraft.js';
import SubcontractCostHandoff from '../pages/d/subcontractCostHandoffVisual/SubcontractCostHandoff.js';
import ProductionAllocation from '../pages/d/productionAllocationVisual/ProductionAllocation.js';
import QuoteEntry from '../pages/d/quoteEntryVisual/QuoteEntry.js';
import ReviewQualityWalkthrough from '../pages/d/reviewQualityWalkthroughVisual/ReviewQualityWalkthrough.js';
import OrderSecondDelivery from '../pages/d/orderSecondDeliveryVisual/OrderSecondDelivery.js';
import MobileNoticeTodo from '../pages/d/mobileNoticeTodoVisual/MobileNoticeTodo.js';
import TerminalCapabilityFallback from '../pages/d/terminalCapabilityFallbackVisual/TerminalCapabilityFallback.js';
import PurchaseTableInteraction from '../pages/d/purchaseTableInteractionVisual/PurchaseTableInteraction.js';
import PurchaseStepForm from '../pages/d/purchaseStepFormVisual/PurchaseStepForm.js';
import PurchaseBulkEntry from '../pages/d/purchaseBulkEntryVisual/PurchaseBulkEntry.js';
import ProductVersionComparison from '../pages/d/productVersionComparisonVisual/ProductVersionComparison.js';
import OrderChangeHandoff from '../pages/d/orderChangeHandoffVisual/OrderChangeHandoff.js';
import PurchaseDelayHandoff from '../pages/d/purchaseDelayHandoffVisual/PurchaseDelayHandoff.js';
import ReviewBusinessBrowse from '../pages/d/reviewBusinessBrowseVisual/ReviewBusinessBrowse.js';
import InterfaceStates from '../pages/d/interfaceStatesVisual/InterfaceStates.js';
import ReviewToolingWalkthrough from '../pages/d/reviewToolingWalkthroughVisual/ReviewToolingWalkthrough.js';
import ReviewFinanceWalkthrough from '../pages/d/reviewFinanceWalkthroughVisual/ReviewFinanceWalkthrough.js';
import ReviewEquipmentWalkthrough from '../pages/d/reviewEquipmentWalkthroughVisual/ReviewEquipmentWalkthrough.js';
import EnergyReviewWalkthrough from '../pages/d/energyReviewWalkthroughVisual/EnergyReviewWalkthrough.js';
import ReviewPurchaseSubcontract from '../pages/d/reviewPurchaseSubcontractVisual/ReviewPurchaseSubcontract.js';
import PeopleReviewWalkthrough from '../pages/d/peopleReviewWalkthroughVisual/PeopleReviewWalkthrough.js';
import KnowledgeTask from '../pages/d/knowledgeTaskVisual/KnowledgeTask.js';
import OrderAssistCompare from '../pages/d/orderAssistCompareVisual/OrderAssistCompare.js';
import ReportCapability from '../pages/d/reportCapabilityVisual/ReportCapability.js';
import MobileTaskHandoffDraft from '../pages/d/mobileTaskHandoffDraftVisual/MobileTaskHandoffDraft.js';
import TerminalSyncRecords from '../pages/d/terminalSyncRecordsVisual/TerminalSyncRecords.js';
import CrossDeviceHandoff from '../pages/d/crossDeviceHandoffVisual/CrossDeviceHandoff.js';
import SharedDraftHandoff from '../pages/d/sharedDraftHandoffVisual/SharedDraftHandoff.js';
import SyncReview from '../pages/d/syncReviewVisual/SyncReview.js';
import DeliveryRiskDraft from '../pages/d/deliveryRiskDraftVisual/DeliveryRiskDraft.js';
import ImprovementVerificationDraft from '../pages/d/improvementVerificationDraftVisual/ImprovementVerificationDraft.js';
import ManagementDeliveryRisk from '../pages/d/managementDeliveryRiskVisual/ManagementDeliveryRisk.js';
import MobileImprovementProgress from '../pages/d/mobileImprovementProgressVisual/MobileImprovementProgress.js';
import AluminiumExposure from '../pages/d/aluminiumExposureVisual/AluminiumExposure.js';
import PurchaseRuleSimulation from '../pages/d/purchaseRuleSimulationVisual/PurchaseRuleSimulation.js';
import ReportColumnsDraft from '../pages/d/reportColumnsDraftVisual/ReportColumnsDraft.js';
import RuleReview from '../pages/d/ruleReviewVisual/RuleReview.js';
import MobileDocumentComment from '../pages/d/mobileDocumentCommentVisual/MobileDocumentComment.js';
import ReportOutputReview from '../pages/d/reportOutputReviewVisual/ReportOutputReview.js';
import EquipmentAvailability from '../pages/d/equipmentAvailabilityVisual/EquipmentAvailability.js';
import MeterReading from '../pages/d/meterReadingVisual/MeterReading.js';
import MobilePayrollQuestion from '../pages/d/mobilePayrollQuestionVisual/MobilePayrollQuestion.js';
import PayrollReview from '../pages/d/payrollReviewVisual/PayrollReview.js';
import PeriodReopen from '../pages/d/periodReopenVisual/PeriodReopen.js';
import CostCompleteness from '../pages/d/costCompletenessVisual/CostCompleteness.js';
import ForeignCurrencyMatch from '../pages/d/foreignCurrencyMatchVisual/ForeignCurrencyMatch.js';
import CashForecastReview from '../pages/d/cashForecastReviewVisual/CashForecastReview.js';
import InvoiceHistory from '../pages/d/invoiceHistoryVisual/InvoiceHistory.js';
import MobileExpenseDraft from '../pages/d/mobileExpenseDraftVisual/MobileExpenseDraft.js';
import SettlementSources from '../pages/d/settlementSourcesVisual/SettlementSources.js';
import MoldUsage from '../pages/d/moldUsageVisual/MoldUsage.js';
import MobilePick from '../pages/d/mobilePickVisual/MobilePick.js';
import TransportHandoff from '../pages/d/transportHandoffVisual/TransportHandoff.js';
import WarehouseMobileReceiving from '../pages/d/warehouseMobileReceivingVisual/WarehouseMobileReceiving.js';
import InventoryReservation from '../pages/d/inventoryReservationVisual/InventoryReservation.js';
import SubcontractQuality from '../pages/d/subcontractQualityVisual/SubcontractQuality.js';
import SubcontractAgreement from '../pages/d/subcontractAgreementVisual/SubcontractAgreement.js';
import FundPlanCompare from '../pages/d/fundPlanCompareVisual/FundPlanCompare.js';
import ManagementMetrics from '../pages/d/managementMetricsVisual/ManagementMetrics.js';
import ImprovementVerify from '../pages/d/improvementVerifyVisual/ImprovementVerify.js';
import ShippingPick from '../pages/d/shippingPickVisual/ShippingPick.js';
import BlindStocktake from '../pages/d/blindStocktakeVisual/BlindStocktake.js';
import SchedulingConflict from '../pages/d/schedulingConflictVisual/SchedulingConflict.js';
import ProductionShortageReview from '../pages/d/productionShortageReviewVisual/ProductionShortageReview.js';
import ScheduleCandidateCompare from '../pages/d/scheduleCandidateCompareVisual/ScheduleCandidateCompare.js';
import DispatchRead from '../pages/d/dispatchReadVisual/DispatchRead.js';
import ReportCorrectionPreview from '../pages/d/reportCorrectionPreviewVisual/ReportCorrectionPreview.js';
import OrderHandoff from '../pages/d/orderHandoffVisual/OrderHandoff.js';
import OrderSettlement from '../pages/d/orderSettlementVisual/OrderSettlement.js';
import ReviewPortalVisual from '../pages/d/reviewPortalVisual/ReviewPortal.js';
import ReviewProductionIndex from '../pages/d/reviewProductionIndexVisual/ReviewProductionIndex.js';
import ReviewSupportIndex from '../pages/d/reviewSupportIndexVisual/ReviewSupportIndex.js';
import ReviewRoleBrowse from '../pages/d/reviewRoleBrowseVisual/ReviewRoleBrowse.js';
import ReviewStageBrowse from '../pages/d/reviewStageBrowseVisual/ReviewStageBrowse.js';
import ReviewWalkthrough from '../pages/d/reviewWalkthroughVisual/ReviewWalkthrough.js';
import ReviewOrderWalkthrough from '../pages/d/reviewOrderWalkthroughVisual/ReviewOrderWalkthrough.js';
import ReviewFactoryWalkthrough from '../pages/d/reviewFactoryWalkthroughVisual/ReviewFactoryWalkthrough.js';
import OrderAssist from '../pages/d/orderAssistVisual/OrderAssist.js';
import OutputHistory from '../pages/d/outputHistoryVisual/OutputHistory.js';
import EngineeringChangePreview from '../pages/d/engineeringChangePreviewVisual/EngineeringChangePreview.js';
import CuttingPreview from '../pages/d/cuttingPreviewVisual/CuttingPreview.js';
import SupplierComparison from '../pages/d/supplierComparisonVisual/SupplierComparison.js';
import ReceivablePreview from '../pages/d/receivablePreviewVisual/ReceivablePreview.js';
import CostAllocation from '../pages/d/costAllocationVisual/CostAllocation.js';
import CostHistory from '../pages/d/costHistoryVisual/CostHistory.js';
import CostSources from '../pages/d/costSourcesVisual/CostSources.js';
import PeriodReview from '../pages/d/periodReviewVisual/PeriodReview.js';
import CostComparison from '../pages/d/costComparisonVisual/CostComparison.js';
import PayslipPreview from '../pages/d/payslipPreviewVisual/PayslipPreview.js';
import RuleUsage from '../pages/d/ruleUsageVisual/RuleUsage.js';
import KnowledgeScope from '../pages/d/knowledgeScopeVisual/KnowledgeScope.js';
import FundPlanPreview from '../pages/d/fundPlanPreviewVisual/FundPlanPreview.js';
import OperationsBoard from '../pages/d/operationsBoardVisual/OperationsBoard.js';
import PurchaseQuoteCompare from '../pages/d/purchaseQuoteCompareVisual/PurchaseQuoteCompare.js';
import PurchaseOrderDraft from '../pages/d/purchaseOrderDraftVisual/PurchaseOrderDraft.js';
import PurchaseApproval from '../pages/d/purchaseApprovalVisual/PurchaseApproval.js';
import SupplierDeliveryFollowupWorkspace from '../pages/d/supplierDeliveryFollowupWorkspaceVisual/SupplierDeliveryFollowupWorkspace.js';
import PurchaseOrderReviewDraft from '../pages/d/purchaseOrderReviewDraftVisual/PurchaseOrderReviewDraft.js';
import PurchaseArrivalDifferenceWorkspace from '../pages/d/purchaseArrivalDifferenceWorkspaceVisual/PurchaseArrivalDifferenceWorkspace.js';
import PurchaseRequest from '../pages/d/purchaseRequestVisual/PurchaseRequest.js';
import PurchaseDelivery from '../pages/d/purchaseDeliveryVisual/PurchaseDelivery.js';
import QualityDispositionSplit from '../pages/d/qualityDispositionSplitVisual/QualityDispositionSplit.js';
import QualityExemption from '../pages/d/qualityExemptionVisual/QualityExemption.js';
import InspectionMeasurementReview from '../pages/d/inspectionMeasurementReviewVisual/InspectionMeasurementReview.js';
import QualityExceptionFollowup from '../pages/d/qualityExceptionFollowupVisual/QualityExceptionFollowup.js';
import InspectionSamplingArrangement from '../pages/d/inspectionSamplingArrangementVisual/InspectionSamplingArrangement.js';
import ComplaintVerificationWorkspace from '../pages/d/complaintVerificationWorkspaceVisual/ComplaintVerificationWorkspace.js';
import IncomingInspectionQueue from '../pages/d/incomingInspectionQueueVisual/IncomingInspectionQueue.js';
import NonconformingDispositionDraft from '../pages/d/nonconformingDispositionDraftVisual/NonconformingDispositionDraft.js';
import QualityStandards from '../pages/d/qualityStandardsVisual/QualityStandards.js';
import InspectionRetest from '../pages/d/inspectionRetestVisual/InspectionRetest.js';
import InspectionSamples from '../pages/d/inspectionSamplesVisual/InspectionSamples.js';
import TaxComparison from '../pages/d/taxComparisonVisual/TaxComparison.js';
import ExpenseReview from '../pages/d/expenseReviewVisual/ExpenseReview.js';
import EngineeringImpactReview from '../pages/d/engineeringImpactReviewVisual/EngineeringImpactReview.js';
import EngineeringReview from '../pages/d/engineeringReviewVisual/EngineeringReview.js';
import MaterialSubstitution from '../pages/d/materialSubstitutionVisual/MaterialSubstitution.js';
import EngineeringBom from '../pages/d/engineeringBomVisual/EngineeringBom.js';
import DrawingSpec from '../pages/d/drawingSpecVisual/DrawingSpec.js';
import MoldTrial from '../pages/d/moldTrialVisual/MoldTrial.js';
import MoldRepair from '../pages/d/moldRepairVisual/MoldRepair.js';
import MoldCustody from '../pages/d/moldCustodyVisual/MoldCustody.js';
import EquipmentMaintenancePlan from '../pages/d/equipmentMaintenancePlanVisual/EquipmentMaintenancePlan.js';
import EnergySharing from '../pages/d/energySharingVisual/EnergySharing.js';
import EquipmentFaultDraft from '../pages/d/equipmentFaultDraftVisual/EquipmentFaultDraft.js';
import EnergyUsageDraft from '../pages/d/energyUsageDraftVisual/EnergyUsageDraft.js';
import EquipmentRepair from '../pages/d/equipmentRepairVisual/EquipmentRepair.js';
import MeterReplacement from '../pages/d/meterReplacementVisual/MeterReplacement.js';
import PayrollSources from '../pages/d/payrollSourcesVisual/PayrollSources.js';
import PersonnelChange from '../pages/d/personnelChangeVisual/PersonnelChange.js';
import PayrollCorrection from '../pages/d/payrollCorrectionVisual/PayrollCorrection.js';
import PayslipAppeal from '../pages/d/payslipAppealVisual/PayslipAppeal.js';
import DocumentRevisionDraft from '../pages/d/documentRevisionDraftVisual/DocumentRevisionDraft.js';
import KnowledgeArticleDraft from '../pages/d/knowledgeArticleDraftVisual/KnowledgeArticleDraft.js';
import WikiDraft from '../pages/d/wikiDraftVisual/WikiDraft.js';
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
    render: () => <><RealDataNote
      url="/api/tnet/page/reporting?pageSize=1"
      pick={(d: any) => `报工 ${Number(d.totalRows || 0).toLocaleString('zh-CN')} 行 / 重量 ${(Number(d.totalWeightKg || 0) / 1000).toFixed(0)} 吨（全工序相加会重复计量）；`}
    /><ReportingWorkspace /></>,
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
    render: () => <><RealDataNote
      url="/api/tnet/page/ruleDrafts?pageSize=1"
      pick={(d: any) => `现有数据规则草稿 ${d.total ?? 0} 条（ruleDraft 表为空时页面按空态展示）`}
    /><RuleDraftsWorkspace /></>,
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
    render: () => <><RealDataNote
      url="/api/tnet/page/configurationGovernance?pageSize=1"
      pick={(d: any) => `现有数据校验项 ${(d.derivedChecks || []).length} 个，违规合计 ${(d.derivedChecks || []).reduce((a: number, c: any) => a + Number(c.violations || 0), 0).toLocaleString('zh-CN')} 处（口径见每项 rule）；`}
    /><ConfigurationGovernanceWorkspace /></>,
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
    title: '数据模板与受控输出',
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
    path: '/page/account-balance',
    title: '客户往来余额',
    render: () => <AccountBalance />,
  },
  {
    path: '/page/material-outbound',
    title: '材料出库单',
    render: () => <MaterialOutbound />,
  },
  {
    path: '/page/material-inbound',
    title: '材料入库单',
    render: () => <MaterialInbound />,
  },
  {
    path: '/page/subcontract-bill',
    title: '委外单',
    render: () => <SubcontractBill />,
  },
  {
    path: '/page/job-station',
    title: '岗位档案',
    render: () => <JobStation />,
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
    title: '职务体系',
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
    render: () => <PriceRiskWorkspace
      initial="/finance/aluminium-price"
      panels={{
            '/finance/aluminium-price': <AluminiumPrice />,
            '/finance/hedge-closing': <HedgeClosing />,
            '/page/fund-plan-preview': <FundPlanPreview />,
            '/page/period-reopen': <PeriodReopen />,
          }}
    />,
  },
  {
    path: '/page/futures-book',
    title: '期货账本',
    render: () => <><RealDataNote
      url="/api/tnet/page/futures-book?pageSize=1"
      pick={(d: any) => `现有数据铝价 ${d.total ?? 0} 天${(d.prices || [])[0] ? `，最近 ${(d.prices || [])[0].date}：${(d.prices || [])[0].topPrice ?? '—'} / ${(d.prices || [])[0].downPrice ?? '—'}` : ''}；期货成交与持仓无源，显示 —；`}
    /><FuturesBook /></>,
  },
  {
    path: '/page/hedge-closing',
    title: '套保平仓',
    render: () => <PriceRiskWorkspace
      initial="/finance/hedge-closing"
      panels={{
            '/finance/aluminium-price': <AluminiumPrice />,
            '/finance/hedge-closing': <HedgeClosing />,
            '/page/fund-plan-preview': <FundPlanPreview />,
            '/page/period-reopen': <PeriodReopen />,
          }}
    />,
  },
  {
    path: '/page/customer-reconciliation',
    title: '客户对账',
    render: () => <CustomerReconciliation />,
  },
  {
    path: '/page/material-requisition',
    title: '物料需求申请',
    render: () => <MaterialRequisition />,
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
    title: '订单流程',
    render: () => <OrderJourneyV onOpen={() => {}} />,
  },
  {
    path: '/page/engineering-journey',
    title: '从客户要求到生产准备',
    render: () => <EngineeringJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-journey',
    title: '采购跟进',
    render: () => <PurchaseJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quality-journey',
    title: '来料质量与处置跟进',
    render: () => <QualityJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/production-journey',
    title: '生产任务跟进',
    render: () => <ProductionJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/warehouse-journey',
    title: '仓储物料跟进',
    render: () => <WarehouseJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/settlement-journey',
    title: '结算跟进',
    render: () => <SettlementJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/maintenance-journey',
    title: '设备维修与复验跟进',
    render: () => <EquipmentFollowWorkspace
      initial="/equipment/maintenance-journey"
      panels={{
            '/equipment/ledger': <EquipmentAvailability onBack={() => { window.history.back(); }} />,
            '/equipment/maintenance-journey': <MaintenanceJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
            '/equipment/task-route': <EquipmentTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
          }}
    />,
  },
  {
    path: '/page/energy-journey',
    title: '能源读数与用量跟进',
    render: () => <EnergyJourneyV onOpen={() => {}} />,
  },
  {
    path: '/page/tooling-journey',
    title: '模具交接与维护跟进',
    render: () => <MoldFollowWorkspace
      initial="/page/tooling-journey"
      panels={{
            '/page/mold-life': null,
            '/page/tooling-journey': <ToolingJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
            '/page/mold-retirement': null,
          }}
    />,
  },
  {
    path: '/page/document-journey',
    title: '文件与岗位知识跟进',
    render: () => <DocumentJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/subcontract-journey',
    title: '委外加工跟进',
    render: () => <><RealDataNote
      url="/api/tnet/page/subcontract-journey?pageSize=1"
      pick={(d: any) => `现有委外单 ${d.total ?? 0} 张${Number(d.totalQty || 0) > 0 ? `，合计数量 ${Number(d.totalQty).toLocaleString('zh-CN')}` : '，数量暂无来源，按 — 显示'}；`}
    /><SubcontractJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} /></>,
  },
  {
    path: '/page/people-journey',
    title: '人员与薪资跟进',
    render: () => <PeopleJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/transport-preview',
    title: '运输与物流',
    render: () => <TransportPreviewV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/approval-center',
    title: '审批中心',
    render: () => <ApprovalCenterV onOpen={() => {}} />,
  },
  {
    path: '/page/report-preview',
    title: '查看报表对照',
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
    render: () => <><RealDataNote
      url="/api/tnet/page/location-master?pageSize=1"
      pick={(d: any) => `现有数据库位 ${d.total ?? 0} 个，分布在 ${(d.stores || []).length} 个库房（${(d.stores || []).map((x: any) => x.storeName).join('、')}）；`}
    /><LocationMasterWorkspace /></>,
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
    title: '采购任务与办理入口',
    render: () => <PurchaseTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/finance-task-route',
    title: '资金财务任务与办理入口',
    render: () => <FinanceTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quality-task-route',
    title: '检验与质量处置',
    render: () => <QualityTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/warehouse-task-route',
    title: '仓储任务与办理入口',
    render: () => <WarehouseTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/engineering-task-route',
    title: '工程任务路线',
    render: () => <EngineeringTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/people-task-route',
    title: '从人员资料到工资支付',
    render: () => <PeopleTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/document-task-route',
    title: '文件审阅、岗位知识与受控输出',
    render: () => <DocumentTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/equipment-task-route',
    title: '设备维护与现场数据',
    render: () => <EquipmentFollowWorkspace
      initial="/equipment/task-route"
      panels={{
            '/equipment/ledger': <EquipmentAvailability onBack={() => { window.history.back(); }} />,
            '/equipment/maintenance-journey': <MaintenanceJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
            '/equipment/task-route': <EquipmentTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
          }}
    />,
  },
  {
    path: '/page/management-task-route',
    title: '经营管理任务路线',
    render: () => <ManagementTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/tooling-task-route',
    title: '模具资料、借还与维护',
    render: () => <ToolingTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/admin-task-route',
    title: '账号、资料与终端管理',
    render: () => <AdminTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/production-task-route',
    title: '生产任务与现场报工',
    render: () => <ProductionTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/equipment-fault-journey',
    title: '设备故障处理跟进',
    render: () => <EquipmentFaultJourney onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quality-exception-journey',
    title: '质量异常处理跟进',
    render: () => <QualityExceptionJourney onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/improvement-journey',
    title: '经营风险与改进跟进',
    render: () => <ImprovementJourney2 onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/planning-journey',
    title: '生产需求与排程跟进',
    render: () => <PlanningJourney2 onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/correction-journey',
    title: '生产更正跟进',
    render: () => <CorrectionJourney2 onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/complaint-journey',
    title: '客户问题跟进路线',
    render: () => <ComplaintJourney2 onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-preparation',
    title: '订单备料准备',
    render: () => <OrderPreparation onOpen={() => {}} />,
  },
  {
    path: '/page/order-change-preview',
    title: '订单变更预览',
    render: () => <OrderChangePreview onOpen={() => {}} />,
  },
  {
    path: '/page/quality-disposition-preview',
    title: '质量处置建议',
    render: () => <QualityDispositionPreview onOpen={() => {}} />,
  },
  {
    path: '/page/expense-preview',
    title: '费用申请对照',
    render: () => <ExpensePreview onOpen={() => {}} />,
  },
  {
    path: '/page/energy-allocation-preview',
    title: '能源分摊明细',
    render: () => <EnergyAllocationPreview onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/sales-risk-overview',
    title: '销售风险概览',
    render: () => <SalesRiskOverview onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-outcome',
    title: '订单交付结果',
    render: () => <OrderOutcome onOpen={() => {}} onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/mobile-tasks',
    title: '交接任务',
    render: () => <MobileTasks />,
  },
  {
    path: '/page/mobile-receiving',
    title: '到货收货',
    render: () => <MobileReceiving onOpen={() => {}} />,
  },
  {
    path: '/page/mobile-inspection',
    title: '检验任务',
    render: () => <MobileInspection onOpen={() => {}} />,
  },
  {
    path: '/page/mobile-approvals',
    title: '待我审阅',
    render: () => <MobileApprovals onOpen={() => {}} />,
  },
  {
    path: '/page/shop-floor',
    title: '车间现场',
    render: () => <><RealDataNote
      url="/api/tnet/page/shop-floor?pageSize=1"
      pick={(d: any) => `现场工序任务 ${Number(d.total || 0).toLocaleString('zh-CN')} 条（状态：${(d.statuses || []).join('/') || '—'}）；`}
    /><ShopFloor onOpen={() => {}} /></>,
  },
  {
    path: '/page/rule-comparison',
    title: '查看规则调整对照',
    render: () => <RuleComparison2 />,
  },
  {
    path: '/page/planning-comparison',
    title: '比较生产排程方案',
    render: () => <PlanningComparison onOpen={() => {}} />,
  },

  // ── 九十五节：227 demo/preview/review 散页（视觉稿条件分支全量）──
  {
    path: '/page/factory-selector-review',
    title: '选择工厂',
    render: () => <FactorySelectorReview />,
  },
  {
    path: '/page/task-filter-recovery-workspace',
    title: '任务筛选恢复工作区',
    render: () => <TaskFilterRecoveryWorkspace onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/design-attachments',
    title: '附件与上传',
    render: () => <DesignAttachments onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/design-versions',
    title: '产品规格版本',
    render: () => <DesignVersions />,
  },
  {
    path: '/page/quote-review',
    title: '报价审价',
    render: () => <QuoteReview />,
  },
  {
    path: '/page/quote-adoption',
    title: '报价采用',
    render: () => <QuoteAdoption onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/sales-review-overview',
    title: '销售评审概览',
    render: () => <SalesReviewOverview />,
  },
  {
    path: '/page/customer-demand-draft',
    title: '客户需求草稿',
    render: () => <CustomerDemandDraft />,
  },
  {
    path: '/page/order-delivery-change-draft',
    title: '订单交付变更草稿',
    render: () => <OrderDeliveryChangeDraft onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/sales-demand',
    title: '销售需求',
    render: () => <SalesDemand onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/customer-confirm',
    title: '客户确认',
    render: () => <CustomerConfirm />,
  },
  {
    path: '/page/multi-window-draft',
    title: '多窗口草稿',
    render: () => <MultiWindowDraft onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/print-fallback',
    title: '生产日报补打',
    render: () => <PrintFallback />,
  },
  {
    path: '/page/scan-fallback',
    title: '扫码失败手工输入单号',
    render: () => <ScanFallback onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/offline-queue',
    title: '查看弱网记录队列',
    render: () => <OfflineQueue />,
  },
  {
    path: '/page/endpoint-overview',
    title: '终端清单',
    render: () => <EndpointOverview />,
  },
  {
    path: '/page/shared-terminal',
    title: '共享终端',
    render: () => <SharedTerminal />,
  },
  {
    path: '/page/session-expiry',
    title: '会话过期提醒',
    render: () => <SessionExpiry />,
  },
  {
    path: '/page/mobile-approval-view',
    title: '查看待审单据',
    render: () => <MobileApprovalView onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/terminal-version',
    title: '终端版本管理',
    render: () => <TerminalVersion />,
  },
  {
    path: '/page/warehouse-selector-review',
    title: '选择仓库或待检区',
    render: () => <WarehouseSelectorReview onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/resource-selector-review',
    title: '选择设备或资源池',
    render: () => <ResourceSelectorReview />,
  },
  {
    path: '/page/customer-selector-review',
    title: '选择报价客户',
    render: () => <CustomerSelectorReview onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/supplier-selector-review',
    title: '选择供应商',
    render: () => <SupplierSelectorReviewVisual />,
  },
  {
    path: '/page/material-selector-review',
    title: '选择采购物料',
    render: () => <MaterialSelectorReview onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quantity-unit-review',
    title: '数量单位核对',
    render: () => <QuantityUnitReview />,
  },
  {
    path: '/page/design-overview',
    title: '常用界面与交互',
    render: () => <DesignOverview />,
  },
  {
    path: '/page/design-states',
    title: '状态与反馈',
    render: () => <DesignStates onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/design-forms',
    title: '表单与预览',
    render: () => <DesignForms />,
  },
  {
    path: '/page/session-preview',
    title: '进入工作台',
    render: () => <SessionPreview />,
  },
  {
    path: '/page/role-todo-browse',
    title: '角色待办查看',
    render: () => <RoleTodoBrowse />,
  },
  {
    path: '/page/incoming-handoff-route',
    title: '收货交接安排',
    render: () => <IncomingHandoffRoute onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/task-preparation',
    title: '生产任务准备情况',
    render: () => <ProductionReadyWorkspace
      initial="/page/task-preparation"
      panels={{
            '/page/shop-start-check': <ShopStartCheck />,
            '/page/production-allocation': <ProductionAllocation onBack={() => { window.history.back(); }} />,
            '/page/task-preparation': <TaskPreparation onBack={() => { window.history.back(); }} />,
            '/page/production-shortage-review': <ProductionShortageReview />,
          }}
    />,
  },
  {
    path: '/page/task-handoff-timeline',
    title: '任务交接时间线',
    render: () => <TaskHandoffTimeline />,
  },
  {
    path: '/page/collaboration-conversation-workspace',
    title: '协同会话工作区',
    render: () => <CollaborationConversationWorkspace onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/task-search',
    title: '跨域搜索',
    render: () => <TaskSearch />,
  },
  {
    path: '/page/bank-account',
    title: '银行账户',
    render: () => <BankAccount onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/payment-allocation',
    title: '付款分摊',
    render: () => <PaymentAllocation />,
  },
  {
    path: '/page/cash-handoff',
    title: '现金交接',
    render: () => <CashHandoff onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/bill-tracking',
    title: '承兑票据跟进',
    render: () => <BillTracking />,
  },
  {
    path: '/page/device-sync',
    title: '设备同步',
    render: () => <DeviceSyncWorkspace />,
  },
  {
    path: '/page/delegation-review',
    title: '授权代办复核',
    render: () => <DelegationReview onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/import-preview',
    title: '物料导入预览',
    render: () => <ImportPreview />,
  },
  {
    path: '/page/shop-material-use',
    title: '车间用料登记',
    render: () => <ShopMaterialUse onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/labor-entry',
    title: '工时登记',
    render: () => <LaborEntry />,
  },
  {
    path: '/page/report-amend',
    title: '报表更正',
    render: () => <ReportAmend />,
  },
  {
    path: '/page/shop-start-check',
    title: '开工前基线核对',
    render: () => <ProductionReadyWorkspace
      initial="/page/shop-start-check"
      panels={{
            '/page/shop-start-check': <ShopStartCheck />,
            '/page/production-allocation': <ProductionAllocation onBack={() => { window.history.back(); }} />,
            '/page/task-preparation': <TaskPreparation onBack={() => { window.history.back(); }} />,
            '/page/production-shortage-review': <ProductionShortageReview />,
          }}
    />,
  },
  {
    path: '/page/mobile-inspection-draft',
    title: '样品测量草稿',
    render: () => <MobileInspectionDraft onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/shop-material-pick-draft',
    title: '车间领料草稿',
    render: () => <ShopMaterialPickDraft />,
  },
  {
    path: '/page/subcontract-cost-handoff',
    title: '委外成本交接',
    render: () => <SubcontractCostHandoff />,
  },
  {
    path: '/page/production-allocation',
    title: '安排生产需求',
    render: () => <ProductionReadyWorkspace
      initial="/page/production-allocation"
      panels={{
            '/page/shop-start-check': <ShopStartCheck />,
            '/page/production-allocation': <ProductionAllocation onBack={() => { window.history.back(); }} />,
            '/page/task-preparation': <TaskPreparation onBack={() => { window.history.back(); }} />,
            '/page/production-shortage-review': <ProductionShortageReview />,
          }}
    />,
  },
  {
    path: '/page/quote-entry',
    title: '报价填写',
    render: () => <QuoteEntry onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/review-quality-walkthrough',
    title: '检验到客诉改进',
    render: () => <ReviewQualityWalkthrough onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-second-delivery',
    title: '二次发货',
    render: () => <OrderSecondDelivery />,
  },
  {
    path: '/page/mobile-notice-todo',
    title: '通知与待办',
    render: () => <MobileNoticeTodo onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/terminal-capability-fallback',
    title: '终端能力降级',
    render: () => <TerminalCapabilityFallback onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-table-interaction',
    title: '采购表格操作',
    render: () => <PurchaseTableInteraction />,
  },
  {
    path: '/page/purchase-step-form',
    title: '采购分步填写',
    render: () => <PurchaseStepForm onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-bulk-entry',
    title: '采购批量录入',
    render: () => <PurchaseBulkEntry onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/product-version-comparison',
    title: '产品工艺版本对照',
    render: () => <ProductVersionComparison onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-change-handoff',
    title: '订单变更交接',
    render: () => <OrderChangeHandoff onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-delay-handoff',
    title: '采购延期交接',
    render: () => <PurchaseDelayHandoff onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/review-business-browse',
    title: '按业务浏览',
    render: () => <ReviewBusinessBrowse onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/interface-states',
    title: '收货与报工终端状态',
    render: () => <InterfaceStates />,
  },
  {
    path: '/page/review-tooling-walkthrough',
    title: '模具从试模到维护',
    render: () => <ReviewToolingWalkthrough />,
  },
  {
    path: '/page/review-finance-walkthrough',
    title: '结算到费用报销',
    render: () => <ReviewFinanceWalkthrough onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/review-equipment-walkthrough',
    title: '设备维修跟进',
    render: () => <ReviewEquipmentWalkthrough onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/energy-review-walkthrough',
    title: '能源分摊路线',
    render: () => <EnergyReviewWalkthrough onBack={() => { window.history.back(); }} onOpen={() => {}} />,
  },
  {
    path: '/page/review-purchase-subcontract',
    title: '采购到委外跟进',
    render: () => <ReviewPurchaseSubcontract onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/people-review-walkthrough',
    title: '从人员资料到工资核对',
    render: () => <PeopleReviewWalkthrough />,
  },
  {
    path: '/page/knowledge-task',
    title: '来料任务知识参考',
    render: () => <KnowledgeTask />,
  },
  {
    path: '/page/order-assist-compare',
    title: '订单协同对照',
    render: () => <OrderAssistCompare onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/report-capability',
    title: '报表能力查看',
    render: () => <ReportCapability />,
  },
  {
    path: '/page/mobile-task-handoff-draft',
    title: '任务交接草稿',
    render: () => <MobileTaskHandoffDraft />,
  },
  {
    path: '/page/terminal-sync-records',
    title: '查看终端同步记录',
    render: () => <TerminalSyncRecords onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/cross-device-handoff',
    title: '跨设备交接',
    render: () => <CrossDeviceHandoff />,
  },
  {
    path: '/page/shared-draft-handoff',
    title: '换人前核对草稿',
    render: () => <SharedDraftHandoff onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/sync-review',
    title: '同步记录查看',
    render: () => <SyncReview />,
  },
  {
    path: '/page/delivery-risk-draft',
    title: '交付风险草稿',
    render: () => <DeliveryRiskDraft />,
  },
  {
    path: '/page/improvement-verification-draft',
    title: '措施验证草稿',
    render: () => <ImprovementVerificationDraft onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/management-delivery-risk',
    title: '订单交付风险跟进',
    render: () => <ManagementDeliveryRisk />,
  },
  {
    path: '/page/mobile-improvement-progress',
    title: '改进进度跟进',
    render: () => <MobileImprovementProgress onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/aluminium-exposure',
    title: '铝价敞口与覆盖',
    render: () => <AluminiumExposure />,
  },
  {
    path: '/page/purchase-rule-simulation',
    title: '采购规则试算',
    render: () => <PurchaseRuleSimulation />,
  },
  {
    path: '/page/report-columns-draft',
    title: '报表列草稿',
    render: () => <ReportColumnsDraft onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/rule-review',
    title: '数量提醒规则对照',
    render: () => <RuleReview />,
  },
  {
    path: '/page/mobile-document-comment',
    title: '单据意见跟进',
    render: () => <MobileDocumentComment onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/report-output-review',
    title: '查看报表数据与输出状态',
    render: () => <ReportOutputReview />,
  },
  {
    path: '/page/equipment-availability',
    title: '设备台账与部门分布',
    render: () => <EquipmentFollowWorkspace
      initial="/equipment/ledger"
      panels={{
            '/equipment/ledger': <EquipmentAvailability onBack={() => { window.history.back(); }} />,
            '/equipment/maintenance-journey': <MaintenanceJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
            '/equipment/task-route': <EquipmentTaskRoute onOpen={() => {}} onBack={() => { window.history.back(); }} />,
          }}
    />,
  },
  {
    path: '/page/meter-reading',
    title: '我的计量待办',
    render: () => <MeterReading onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/mobile-payroll-question',
    title: '工资疑问填写',
    render: () => <MobilePayrollQuestion onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/payroll-review',
    title: '工资复核',
    render: () => <PayrollReview />,
  },
  {
    path: '/page/period-reopen',
    title: '期间重新打开',
    render: () => <PriceRiskWorkspace
      initial="/page/period-reopen"
      panels={{
            '/finance/aluminium-price': <AluminiumPrice />,
            '/finance/hedge-closing': <HedgeClosing />,
            '/page/fund-plan-preview': <FundPlanPreview />,
            '/page/period-reopen': <PeriodReopen />,
          }}
    />,
  },
  {
    path: '/page/cost-completeness',
    title: '成本完整性',
    render: () => <CostCompleteness onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/foreign-currency-match',
    title: '外币匹配',
    render: () => <ForeignCurrencyMatch />,
  },
  {
    path: '/page/cash-forecast-review',
    title: '现金预测复核',
    render: () => <CashForecastReview />,
  },
  {
    path: '/page/invoice-history',
    title: '发票历史',
    render: () => <InvoiceHistory />,
  },
  {
    path: '/page/mobile-expense-draft',
    title: '报销草稿',
    render: () => <MobileExpenseDraft onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/settlement-sources',
    title: '结算来源',
    render: () => <SettlementSources />,
  },
  {
    path: '/page/mold-usage',
    title: '模具使用与维护提醒',
    render: () => <MoldUsage />,
  },
  {
    path: '/page/mobile-pick',
    title: '待拣批次',
    render: () => <MobilePick onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/transport-handoff',
    title: '运输交接',
    render: () => <TransportHandoff />,
  },
  {
    path: '/page/warehouse-mobile-receiving',
    title: '移动来料收货',
    render: () => <WarehouseMobileReceiving />,
  },
  {
    path: '/page/inventory-reservation',
    title: '库存预留',
    render: () => <InventoryReservation onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/subcontract-quality',
    title: '委外质量',
    render: () => <SubcontractQuality />,
  },
  {
    path: '/page/subcontract-agreement',
    title: '委外协议',
    render: () => <SubcontractAgreement onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/fund-plan-compare',
    title: '资金计划对照',
    render: () => <FundPlanCompare />,
  },
  {
    path: '/page/management-metrics',
    title: '经营指标概览',
    render: () => <ManagementMetrics onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/improvement-verify',
    title: '措施与验证',
    render: () => <ImprovementVerify />,
  },
  {
    path: '/page/shipping-pick',
    title: '发货拣配',
    render: () => <ShippingPick onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/blind-stocktake',
    title: '盲盘任务',
    render: () => <BlindStocktake />,
  },
  {
    path: '/page/scheduling-conflict',
    title: '排程冲突',
    render: () => <SchedulingConflict onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/production-shortage-review',
    title: '查看生产准备缺口',
    render: () => <ProductionReadyWorkspace
      initial="/page/production-shortage-review"
      panels={{
            '/page/shop-start-check': <ShopStartCheck />,
            '/page/production-allocation': <ProductionAllocation onBack={() => { window.history.back(); }} />,
            '/page/task-preparation': <TaskPreparation onBack={() => { window.history.back(); }} />,
            '/page/production-shortage-review': <ProductionShortageReview />,
          }}
    />,
  },
  {
    path: '/page/schedule-candidate-compare',
    title: '查看排程候选方案',
    render: () => <ScheduleCandidateCompare onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/dispatch-read',
    title: '派工安排与现场交接',
    render: () => <DispatchRead />,
  },
  {
    path: '/page/report-correction-preview',
    title: '报工数量更正',
    render: () => <ReportCorrectionPreview />,
  },
  {
    path: '/page/order-handoff',
    title: '订单交接',
    render: () => <OrderHandoff onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/order-settlement',
    title: '订单结算',
    render: () => <OrderSettlement />,
  },
  {
    path: '/page/review-portal',
    title: '评审门户',
    render: () => <ReviewPortalVisual />,
  },
  {
    path: '/page/review-production-index',
    title: '生产域浏览',
    render: () => <ReviewProductionIndex onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/review-support-index',
    title: '支撑域浏览',
    render: () => <ReviewSupportIndex />,
  },
  {
    path: '/page/review-role-browse',
    title: '按岗位浏览',
    render: () => <ReviewRoleBrowse />,
  },
  {
    path: '/page/review-stage-browse',
    title: '按业务阶段浏览',
    render: () => <ReviewStageBrowse onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/review-walkthrough',
    title: '业务办理路线',
    render: () => <ReviewWalkthrough />,
  },
  {
    path: '/page/review-order-walkthrough',
    title: '订单交付浏览路线',
    render: () => <ReviewOrderWalkthrough onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/review-factory-walkthrough',
    title: '从来料到现场与交付',
    render: () => <ReviewFactoryWalkthrough />,
  },
  {
    path: '/page/order-assist',
    title: '订单协同',
    render: () => <OrderAssist onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/output-history',
    title: '生产日报生成记录',
    render: () => <OutputHistory />,
  },
  {
    path: '/page/engineering-change-preview',
    title: '工程规格变更对照',
    render: () => <EngineeringChangePreview />,
  },
  {
    path: '/page/cutting-preview',
    title: '切割计算',
    render: () => <CuttingPreview />,
  },
  {
    path: '/page/supplier-comparison',
    title: '供应商对比',
    render: () => <SupplierComparison />,
  },
  {
    path: '/page/receivable-preview',
    title: '应收与收款跟进',
    render: () => <ReceivablePreview />,
  },
  {
    path: '/page/cost-allocation',
    title: '成本分摊',
    render: () => <CostAllocation onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/cost-history',
    title: '成本历史',
    render: () => <CostHistory />,
  },
  {
    path: '/page/cost-sources',
    title: '成本来源',
    render: () => <CostSources onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/period-review',
    title: '期间复核',
    render: () => <PeriodReview />,
  },
  {
    path: '/page/cost-comparison',
    title: '成本对比',
    render: () => <CostComparison />,
  },
  {
    path: '/page/payslip-preview',
    title: '本人工资明细',
    render: () => <PayslipPreview />,
  },
  {
    path: '/page/rule-usage',
    title: '采购金额审核规则',
    render: () => <RuleUsage onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/knowledge-scope',
    title: '查看车间交班知识',
    render: () => <KnowledgeScope />,
  },
  {
    path: '/page/fund-plan-preview',
    title: '期间资金计划',
    render: () => <PriceRiskWorkspace
      initial="/page/fund-plan-preview"
      panels={{
            '/finance/aluminium-price': <AluminiumPrice />,
            '/finance/hedge-closing': <HedgeClosing />,
            '/page/fund-plan-preview': <FundPlanPreview />,
            '/page/period-reopen': <PeriodReopen />,
          }}
    />,
  },
  {
    path: '/page/operations-board',
    title: '经营与生产概览看板',
    render: () => <OperationsBoard />,
  },
  {
    path: '/page/purchase-quote-compare',
    title: '采购报价对照',
    render: () => <PurchaseQuoteCompare onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-order-draft',
    title: '采购单草稿',
    render: () => <PurchaseOrderDraft />,
  },
  {
    path: '/page/purchase-approval',
    title: '采购审批',
    render: () => <PurchaseApproval onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/supplier-delivery-followup-workspace',
    title: '供应商交付跟进',
    render: () => <SupplierDeliveryFollowupWorkspace onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-order-review-draft',
    title: '采购单审核草稿',
    render: () => <PurchaseOrderReviewDraft />,
  },
  {
    path: '/page/purchase-arrival-difference-workspace',
    title: '采购到货差异核对',
    render: () => <PurchaseArrivalDifferenceWorkspace onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-request',
    title: '采购申请',
    render: () => <PurchaseRequest onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/purchase-delivery',
    title: '采购到货',
    render: () => <PurchaseDelivery />,
  },
  {
    path: '/page/quality-disposition-split',
    title: '不合格批次分量查看',
    render: () => <QualityDispositionSplit onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quality-exemption',
    title: '查看免检范围',
    render: () => <QualityExemption />,
  },
  {
    path: '/page/inspection-measurement-review',
    title: '检验测量复核',
    render: () => <InspectionMeasurementReview />,
  },
  {
    path: '/page/quality-exception-followup',
    title: '查看质量异常处理',
    render: () => <QualityExceptionFollowup onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/inspection-sampling-arrangement',
    title: '安排来料采样',
    render: () => <InspectionSamplingArrangement />,
  },
  {
    path: '/page/complaint-verification-workspace',
    title: '客户问题处理核实',
    render: () => <ComplaintVerificationWorkspace onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/incoming-inspection-queue',
    title: '来料检验任务',
    render: () => <IncomingInspectionQueue />,
  },
  {
    path: '/page/nonconforming-disposition-draft',
    title: '填写处置数量草稿',
    render: () => <NonconformingDispositionDraft onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/quality-standards',
    title: '来料检验标准查看',
    render: () => <QualityStandards onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/inspection-retest',
    title: '查看初测与复测',
    render: () => <InspectionRetest />,
  },
  {
    path: '/page/inspection-samples',
    title: '检验样品',
    render: () => <InspectionSamples onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/tax-comparison',
    title: '税负对比',
    render: () => <TaxComparison />,
  },
  {
    path: '/page/expense-review',
    title: '费用审核',
    render: () => <ExpenseReview />,
  },
  {
    path: '/page/engineering-impact-review',
    title: '工程变更影响分析',
    render: () => <EngineeringImpactReview onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/engineering-review',
    title: '工程包资料查看',
    render: () => <EngineeringReview onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/material-substitution',
    title: '代用料登记',
    render: () => <MaterialSubstitution />,
  },
  {
    path: '/page/engineering-bom',
    title: '产品工程资料',
    render: () => <EngineeringBom onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/drawing-spec',
    title: '查看图纸与规格参数',
    render: () => <DrawingSpec />,
  },
  {
    path: '/page/mold-trial',
    title: '模具试模记录查看',
    render: () => <MoldTrial onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/mold-repair',
    title: '查看模具返修与资格',
    render: () => <MoldRepair />,
  },
  {
    path: '/page/mold-custody',
    title: '模具外发加工台账',
    render: () => <MoldCustody onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/equipment-maintenance-plan',
    title: '设备保养计划',
    render: () => <EquipmentMaintenancePlan onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/energy-sharing',
    title: '能源分摊比例与成本',
    render: () => <EnergySharing onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/equipment-fault-draft',
    title: '现场报障登记',
    render: () => <EquipmentFaultDraft onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/energy-usage-draft',
    title: '能源用量草稿',
    render: () => <EnergyUsageDraft onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/equipment-repair',
    title: '设备维修与独立复验',
    render: () => <EquipmentRepair onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/meter-replacement',
    title: '换表业务',
    render: () => <MeterReplacement onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/payroll-sources',
    title: '工资来源',
    render: () => <PayrollSources onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/personnel-change',
    title: '人员变更',
    render: () => <PersonnelChange />,
  },
  {
    path: '/page/payroll-correction',
    title: '工资更正',
    render: () => <PayrollCorrection />,
  },
  {
    path: '/page/payslip-appeal',
    title: '工资条申诉',
    render: () => <PayslipAppeal />,
  },
  {
    path: '/page/document-revision-draft',
    title: '文件修订草稿',
    render: () => <DocumentRevisionDraft />,
  },
  {
    path: '/page/knowledge-article-draft',
    title: '编写岗位知识草稿',
    render: () => <KnowledgeArticleDraft onBack={() => { window.history.back(); }} />,
  },
  {
    path: '/page/wiki-draft',
    title: '编辑车间知识草稿',
    render: () => <WikiDraft />,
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
    // 视觉稿版工程变更工作区（本地数据）；A 层 EngineeringChangePage 需要 api 注入，挂在旧路由。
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
