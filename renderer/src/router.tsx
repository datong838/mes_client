import React from 'react';
import { AppShell } from './components/AppShell.js';
import { RouteErrorBoundary } from './components/RouteErrorBoundary.js';
import { LedgerWorkspace } from './components/LedgerWorkspace.js';
import { SystemOverview } from './components/SystemOverview.js';
import { RoleHome } from './pages/d/roleHome/roleHome.js';
import { SiteMapPage } from './pages/overview/SiteMapPage.js';
import { readLogin } from './lib/loginSession.js';
import { GENERATED_ROUTES } from './routes/generated.js';
import { DOMAIN_ROUTES } from './routes/domains.js';
import { GENERATED_CLIENT_ROUTES } from './routes/generatedClient.js';
import { RouteIndexPage } from './pages/routeIndex/routeIndex.js';
import { ShiftHandoffLivePage } from './pages/h/shiftHandoff/shiftHandoff.js';
import { ShiftTaskProgressLivePage } from './pages/h/shiftTaskProgress/shiftTaskProgress.js';
import { PurchaseJourneyPage, createHttpPurchaseJourneyApi } from './pages/d/purchaseJourney/purchaseJourney.js';
import { PurchaseOrderReviewDraft } from './pages/d/purchaseOrderReviewDraft/purchaseOrderReviewDraft.js';
import { SupplierDeliveryFollowupWorkspace } from './pages/d/supplierDeliveryFollowupWorkspace/supplierDeliveryFollowupWorkspace.js';
import { SupplierComparisonPage } from './pages/d/supplierComparison/supplierComparison.js';
import { FinanceTaskRoutePage, createHttpFinanceTaskRouteApi } from './pages/d/financeTaskRoute/financeTaskRoute.js';
import { MasterImportsPage, createHttpMasterImportApi } from './pages/d/masterImports/masterImports.js';
import { MaintenanceJourney, createHttpMaintenanceJourneyApi } from './pages/d/maintenanceJourney/maintenanceJourney.js';
import { EquipmentTaskRoutePage, createHttpEquipmentTaskRouteApi } from './pages/d/equipmentTaskRoute/equipmentTaskRoute.js';
import { QuantityUnitReviewPage, createHttpQuantityUnitReviewApi } from './pages/w/quantityUnitReview/quantityUnitReview.js';
import { PayrollCalculationPage, createHttpPayrollCalculationApi } from './pages/d/payrollCalculation/payrollCalculation.js';
import {
  PeopleReviewWalkthrough,
  createPeopleRepo,
  createFetchHttpClient,
} from './pages/w/peopleReviewWalkthrough/peopleReviewWalkthrough.js';
import { PayrollSettlementPage, createHttpPayrollSettlementApi } from './pages/d/payrollSettlement/payrollSettlement.js';
import { HedgeClosingPage, createHttpHedgeClosingApi } from './pages/d/hedgeClosing/hedgeClosing.js';
import { DocumentTaskRoute, createHttpDocumentTaskRouteApi } from './pages/w/documentTaskRoute/documentTaskRoute.js';
import { WikiDraftPage } from './pages/w/wikiDraft/wikiDraft.js';
import { DocumentJourney, createHttpDocumentJourneyApi } from './pages/w/documentJourney/documentJourney.js';
import { ProductVersionComparison, createHttpProductVersionComparisonApi } from './pages/d/productVersionComparison/productVersionComparison.js';
import { ReviewRoleBrowse, createHttpReviewRoleBrowseApi } from './pages/w/reviewRoleBrowse/reviewRoleBrowse.js';
import { MoldLifePage, createHttpMoldLifeApi } from './pages/d/moldLife/moldLife.js';
import { OrderJourneyPage, createHttpOrderJourneyApi } from './pages/d/orderJourney/orderJourney.js';
import { ToolingPage, createHttpToolingApi } from './pages/d/tooling/tooling.js';
import { EngineeringTaskRoutePage } from './pages/d/engineeringTaskRoute/engineeringTaskRoute.js';
import { DesignVersions } from './pages/d/designVersions/designVersions.js';
import { CustomerEngineeringPage } from './pages/d/customerEngineering/customerEngineering.js';
import { ReportColumnsDraft } from './pages/d/reportColumnsDraft/reportColumnsDraft.js';
import { ReviewFinanceWalkthrough, createHttpReviewFinanceWalkthroughApi } from './pages/w/reviewFinanceWalkthrough/reviewFinanceWalkthrough.js';
import { OrderOutcomePage } from './pages/d/orderOutcome/orderOutcome.js';
import { OrderBatchPlanningPage } from './pages/d/orderBatchPlanning/orderBatchPlanning.js';
import { ReviewOrderWalkthrough } from './pages/d/reviewOrderWalkthrough/reviewOrderWalkthrough.js';
import { OrderDeliveryWorkspace } from './components/OrderDeliveryWorkspace.js';
import { SubcontractLedgerWorkspace } from './components/SubcontractLedgerWorkspace.js';
import { PurchaseFollowupWorkspace } from './components/PurchaseFollowupWorkspace.js';
import { DocumentFollowWorkspace } from './components/DocumentFollowWorkspace.js';
import { MoldFollowWorkspace } from './components/MoldFollowWorkspace.js';
import { PeopleFollowWorkspace } from './components/PeopleFollowWorkspace.js';
import { EngineeringFollowWorkspace } from './components/EngineeringFollowWorkspace.js';
import { EquipmentFollowWorkspace } from './components/EquipmentFollowWorkspace.js';
import { PriceRiskWorkspace } from './components/PriceRiskWorkspace.js';
import { liveClient } from './lib/liveClient.js';
import { PeopleQualificationsPage } from './pages/d/peopleQualifications/peopleQualifications.js';
import { PersonnelHistoryPageView } from './pages/d/personnelHistory/personnelHistory.js';
import { SubcontractJourneyPage } from './pages/d/subcontractJourney/subcontractJourney.js';
import { SubcontractReturnPage } from './pages/d/subcontractReturn/subcontractReturn.js';
import { SubcontractDifferencePage } from './pages/d/subcontractDifference/subcontractDifference.js';
import { SubcontractMaterialsPage } from './pages/d/subcontractMaterials/subcontractMaterials.js';
import { DeliveryRiskDraftPage } from './pages/d/deliveryRiskDraft/deliveryRiskDraft.js';
import { OrderChangePreviewPage } from './pages/d/orderChangePreview/orderChangePreview.js';
import { CalendarPage } from './pages/d/calendar/calendar.js';
import { AluminiumPricePage, createHttpAluminiumPriceApi } from './pages/d/aluminiumPrice/aluminiumPrice.js';
import { OutputHistory, createHttpOutputHistoryApi } from './pages/d/outputHistory/outputHistory.js';
import { ProductionShortageReview } from './pages/w/productionShortageReview/productionShortageReview.js';
import { ProductionAllocationPage } from './pages/d/productionAllocation/productionAllocation.js';
import { TaskPreparationPage } from './pages/d/taskPreparation/taskPreparation.js';
import { ActualObservationPage } from './pages/d/actualObservation/actualObservation.js';
import { ProductionJourney } from './pages/d/productionJourney/productionJourney.js';
import { ShopStartCheckPage } from './pages/h/shopStartCheck/shopStartCheck.js';
import { InvoicingPage } from './pages/d/invoicing/invoicing.js';
import { CustomerCreditPage } from './pages/d/customerCredit/customerCredit.js';
import { PeriodReopenPage } from './pages/d/periodReopen/periodReopen.js';
import { ToolingJourneyPage } from './pages/d/toolingJourney/toolingJourney.js';
import ToolingJourneyV from './pages/d/toolingJourneyVisual/ToolingJourney.js';
import { MoldRetirementPage } from './pages/d/moldRetirement/moldRetirement.js';
import { MoldCustodyPage } from './pages/d/moldCustody/moldCustody.js';
import { ShippingLedgerPage } from './pages/d/shipping/shipping.js';
import { EquipmentAvailabilityPage } from './pages/d/equipmentAvailability/equipmentAvailability.js';
import { QuotationPage } from './pages/d/quotation/quotation.js';
import { TaxComparisonPage } from './pages/d/taxComparison/taxComparison.js';
import { FundPlanPreview } from './pages/w/fundPlanPreview/fundPlanPreview.js';

export interface RouteDefinition {
  path: string;
  title: string;
  render: () => React.ReactElement;
}

export interface RouterProviderProps {
  initialPath?: string;
}

/**
 * Normalizes a raw location hash/path into a canonical route path.
 * Accepts '#workbench', 'workbench', '/workbench', '#/workbench'.
 * Returns '/' when the input is empty or invalid.
 */
export function normalizePath(raw: string | undefined | null): string {
  if (typeof raw !== 'string') {
    return '/';
  }
  let value = raw.trim();
  if (value.length === 0) {
    return '/';
  }
  if (value.startsWith('#')) {
    value = value.slice(1);
  }
  if (!value.startsWith('/')) {
    value = '/' + value;
  }
  // Collapse duplicate slashes and strip trailing slash (except root).
  value = value.replace(/\/{2,}/g, '/');
  if (value.length > 1 && value.endsWith('/')) {
    value = value.slice(0, -1);
  }
  return value;
}

/**
 * 视觉稿页面跳转一律写裸 hash（#customer-engineering），正式端把同一页面
 * 注册在 /page/<id>。历史遗留造成大量 404，这里做单向兼容：
 *   ① 已注册路径直接保留（含 ?query）；
 *   ② 裸 id 未注册、但 /page/<id> 已注册 → 补 /page 前缀；
 *   ③ 其它路径原样返回，仍然落到 404（不掩盖真缺页）。
 * 改写只发生在路由解析层，地址栏 hash 不变；页面内从 location.hash 读 query 不受影响。
 */
export function resolveAliasPath(
  path: string,
  table: ReadonlyArray<RouteDefinition> = routes,
): string {
  const normalized = normalizePath(path);
  const qIndex = normalized.indexOf('?');
  const base = qIndex >= 0 ? normalized.slice(0, qIndex) : normalized;
  const query = qIndex >= 0 ? normalized.slice(qIndex) : '';
  if (table.some((route) => route.path === base)) return base + query;
  // ④ 旧 `-demo` 路径兼容（2026-12-09 D-66）：129 条视觉页已去掉 `-demo` 后缀，
  //    旧地址（收藏/文档里的 #xxx-demo）自动落到新路径，不再 404。
  //    注意：40 条与数据版同名的 `-demo` 路由仍注册（属 D-37 双轨），会在上面的 ① 直接命中，不走到这里。
  if (base.endsWith('-demo')) {
    const stripped = base.slice(0, -5);
    if (table.some((route) => route.path === stripped)) return stripped + query;
    const withPage = `/page${stripped}`;
    if (table.some((route) => route.path === withPage)) return withPage + query;
  }
  const id = base.slice(1);
  if (!id || id.includes('/')) return normalized;
  const aliased = `/page/${id}`;
  return table.some((route) => route.path === aliased) ? aliased + query : normalized;
}

/** 路由匹配只取路径段，?query 交给页面自己从 location.hash 读。 */
function routeBase(path: string): string {
  const index = path.indexOf('?');
  return index >= 0 ? path.slice(0, index) : path;
}

function WorkbenchRoute(): React.ReactElement {
  return <RoleHome />;
}

/**
 * 系统根路径 `/` 的落地页：经营/管理角色（ROLE-25）默认首页 = 全站总览（#/overview），
 * 其余角色仍落到「我的工作」。「我的工作」本身固定在 /workbench（侧栏入口与右上角返回都用它），
 * 所以经营/管理角色随时可以从侧栏回到岗位工作台，不会被默认首页锁住。
 */
// 2026-12-18：ROLE-26「系统运维管理」= 全站功能/页面/业务只读视角，同样默认落全站总览。
const OVERVIEW_LANDING_ROLES = new Set(['ROLE-25', 'ROLE-26']);
function LandingRoute(): React.ReactElement {
  const [redirecting, setRedirecting] = React.useState(false);
  React.useEffect(() => {
    let isBoss = false;
    try { isBoss = OVERVIEW_LANDING_ROLES.has(readLogin().role); } catch { isBoss = false; }
    if (!isBoss) return;
    setRedirecting(true);
    if (window.location.hash !== '#/overview') window.location.hash = '#/overview';
  }, []);
  if (redirecting) return <div className="overview-landing" data-testid="overview-landing" aria-hidden="true" />;
  // 首帧在 effect 之前还不知道是否经营/管理角色：先用登录态同步判断，避免工作台闪一帧。
  let isBossNow = false;
  try { isBossNow = OVERVIEW_LANDING_ROLES.has(readLogin().role); } catch { isBossNow = false; }
  if (isBossNow) return <div className="overview-landing" data-testid="overview-landing" aria-hidden="true" />;
  return <RoleHome />;
}

function NotFoundRoute({ path }: { path: string }): React.ReactElement {
  return (
    <section className="not-found" data-testid="not-found">
      <h1>404</h1>
      <p>No route matched: {path}</p>
    </section>
  );
}

/**
 * Route table for the renderer shell. The #workbench route is the default
 * landing surface for the desktop application.
 *
 * 2026-12-02：已接通的业务页正式挂载（经真服务验证的 6 页里，5 页只需注入 api；
 * orderPreparation 需要批次入参，等入口表单后再挂）。baseUrl 传空串 → 走相对路径
 * `/api/tnet/*`，由 vite 代理（开发）或 Electron 主进程（生产）转发给后端。
 * 同日：六·规格改造的 9 页里，masterImports 已在首批挂载，其余 8 页一并挂入。
 */
const httpApis = {
  purchaseJourney: createHttpPurchaseJourneyApi({ baseUrl: '' }),
  financeTaskRoute: createHttpFinanceTaskRouteApi({ baseUrl: '' }),
  masterImports: createHttpMasterImportApi({ baseUrl: '' }),
  maintenanceJourney: createHttpMaintenanceJourneyApi({ baseUrl: '' }),
  equipmentTaskRoute: createHttpEquipmentTaskRouteApi({ baseUrl: '' }),
  quantityUnitReview: createHttpQuantityUnitReviewApi({ baseUrl: '' }),
  payrollCalculation: createHttpPayrollCalculationApi({ baseUrl: '' }),
  payrollSettlement: createHttpPayrollSettlementApi({ baseUrl: '' }),
  hedgeClosing: createHttpHedgeClosingApi({ baseUrl: '' }),
  documentTaskRoute: createHttpDocumentTaskRouteApi({ baseUrl: '' }),
  documentJourney: createHttpDocumentJourneyApi({ baseUrl: '' }),
  productVersionComparison: createHttpProductVersionComparisonApi({ baseUrl: '' }),
  reviewRoleBrowse: createHttpReviewRoleBrowseApi({ baseUrl: '' }),
  reviewFinanceWalkthrough: createHttpReviewFinanceWalkthroughApi({ baseUrl: '' }),
};

function PageShell({ title, children }: { title: string; children: React.ReactNode }): React.ReactElement {
  return (
    <div className="page-shell" data-testid="page-shell">
      <nav className="page-shell__nav">
        <a href="#workbench">← 工作台</a>
        <span className="page-shell__title">{title}</span>
      </nav>
      {children}
    </div>
  );
}

export const routes: ReadonlyArray<RouteDefinition> = [
  { path: '/', title: 'Workbench', render: () => <LandingRoute /> },
  { path: '/workbench', title: 'Workbench', render: () => <WorkbenchRoute /> },
  // 全站总览 · 业务链路（2026-12-17）：由 docs/产品可视化/新MES全站业务链路地图.html 迁移进代码区，
  // 适合做高层/新人/跨部门协同/评审讲解入口，也是经营/管理角色（ROLE-25）的默认首页。
  { path: '/overview', title: '全站总览 · 业务链路', render: () => <SiteMapPage /> },
  // F102 · 采购族 4 页合并「采购跟进与评审」：4 段一页，点段不跳页、主链锚 BUY-02 不变。
  // 各页 embedded 形式撤旧跨页页签与自写采购链；PurchaseJourneyPage 保留其真实 api 注入。
  ...[
    ['/purchase/order-review', '采购单评审'],
    ['/purchase/supplier-comparison', '同物料多供应商比价'],
    ['/purchase/delivery-followup', '采购交期跟进'],
    ['/purchase/journeys', '采购到货跟进'],
  ].map(([path, title]) => ({
    path,
    title,
    render: () => (
      <PageShell title={title}>
        <PurchaseFollowupWorkspace
          initial={path}
          panels={{
            '/purchase/supplier-comparison': <SupplierComparisonPage embedded http={liveClient as never} />,
            '/purchase/order-review': <PurchaseOrderReviewDraft embedded api={liveClient as never} />,
            '/purchase/journeys': <PurchaseJourneyPage embedded api={httpApis.purchaseJourney} />,
            '/purchase/delivery-followup': <SupplierDeliveryFollowupWorkspace embedded http={liveClient as never} />,
          }}
        />
      </PageShell>
    ),
  })),
  {
    path: '/finance/task-route',
    title: '资金收付任务',
    render: () => (
      <PageShell title="资金收付任务">
        <FinanceTaskRoutePage api={httpApis.financeTaskRoute} />
      </PageShell>
    ),
  },
  {
    path: '/master/imports',
    title: '主数据导入',
    render: () => (
      <PageShell title="主数据导入">
        <MasterImportsPage api={httpApis.masterImports} />
      </PageShell>
    ),
  },
  {
    path: '/equipment/maintenance-journey',
    title: '设备保养旅程',
    render: () => (
      <PageShell title="设备保养旅程">
        <EquipmentFollowWorkspace
          initial="/equipment/maintenance-journey"
          panels={{
            '/equipment/ledger': <EquipmentAvailabilityPage />,
            '/equipment/maintenance-journey': <MaintenanceJourney api={httpApis.maintenanceJourney} />,
            '/equipment/task-route': <EquipmentTaskRoutePage api={httpApis.equipmentTaskRoute} />,
          }}
        />
      </PageShell>
    ),
  },
  {
    path: '/equipment/ledger',
    title: '设备台账与部门分布',
    render: () => (
      <PageShell title="设备台账与部门分布">
        <EquipmentFollowWorkspace
          initial="/equipment/ledger"
          panels={{
            '/equipment/ledger': <EquipmentAvailabilityPage />,
            '/equipment/maintenance-journey': <MaintenanceJourney api={httpApis.maintenanceJourney} />,
            '/equipment/task-route': <EquipmentTaskRoutePage api={httpApis.equipmentTaskRoute} />,
          }}
        />
      </PageShell>
    ),
  },
  {
    path: '/equipment/task-route',
    title: '设备任务路线',
    render: () => (
      <PageShell title="设备任务路线">
        <EquipmentFollowWorkspace
          initial="/equipment/task-route"
          panels={{
            '/equipment/ledger': <EquipmentAvailabilityPage />,
            '/equipment/maintenance-journey': <MaintenanceJourney api={httpApis.maintenanceJourney} />,
            '/equipment/task-route': <EquipmentTaskRoutePage api={httpApis.equipmentTaskRoute} />,
          }}
        />
      </PageShell>
    ),
  },
  {
    path: '/quality/quantity-unit-review',
    title: '数量单位核对',
    render: () => (
      <PageShell title="数量单位核对">
        <QuantityUnitReviewPage api={httpApis.quantityUnitReview} />
      </PageShell>
    ),
  },
  {
    path: '/finance/people-review-walkthrough',
    title: '人事发薪前走查',
    render: () => (
      <PageShell title="人事发薪前走查">
        <PeopleReviewWalkthrough repo={createPeopleRepo(createFetchHttpClient(''))} />
      </PageShell>
    ),
  },
  {
    path: '/finance/payroll-calculation',
    title: '薪资计算',
    render: () => (
      <PageShell title="薪资计算">
        <PayrollCalculationPage api={httpApis.payrollCalculation} />
      </PageShell>
    ),
  },
  {
    path: '/finance/payroll-settlement',
    title: '工资结算',
    render: () => (
      <PageShell title="工资结算">
        <PayrollSettlementPage api={httpApis.payrollSettlement} />
      </PageShell>
    ),
  },
  {
    path: '/finance/hedge-closing',
    title: '锁价平仓',
    render: () => (
      <PageShell title="锁价平仓">
        <PriceRiskWorkspace
          initial="/finance/hedge-closing"
          panels={{
            '/finance/aluminium-price': <AluminiumPricePage api={createHttpAluminiumPriceApi('')} />,
            '/finance/hedge-closing': <HedgeClosingPage api={httpApis.hedgeClosing} />,
            '/page/fund-plan-preview': <FundPlanPreview />,
            '/page/period-reopen': <PeriodReopenPage />,
          }}
        />
      </PageShell>
    ),
  },
  // F106 · 文档族 3 页合并「文件与知识跟进」：3 段一页，点段不跳页、平台链 DOC 段锚稳定。
  // 各页 embedded 形式撤旧跨页页签与自写文档链；DocumentJourney 保留其真实 api 注入。
  ...[
    ['/documents/task-route', '文档任务派发'],
    ['/documents/journey', '文档旅程'],
    ['/documents/knowledge', '知识文档清单'],
  ].map(([path, title]) => ({
    path,
    title,
    render: () => (
      <PageShell title={title}>
        <DocumentFollowWorkspace
          initial={path}
          panels={{
            '/documents/journey': <DocumentJourney embedded api={httpApis.documentJourney} />,
            '/documents/knowledge': <WikiDraftPage embedded />,
            '/documents/task-route': <DocumentTaskRoute embedded api={httpApis.documentTaskRoute} />,
          }}
        />
      </PageShell>
    ),
  })),
  {
    path: '/master/version-comparison',
    title: '产品版本对照',
    render: () => (
      <PageShell title="产品版本对照">
        <ProductVersionComparison api={httpApis.productVersionComparison} />
      </PageShell>
    ),
  },
  {
    path: '/system/role-browse',
    title: '用户与权限浏览',
    render: () => (
      <PageShell title="用户与权限浏览">
        <ReviewRoleBrowse api={httpApis.reviewRoleBrowse} />
      </PageShell>
    ),
  },
  {
    path: '/stock/receipts',
    title: '材料入库台账',
    render: () => (
      <PageShell title="材料入库台账">
        <LedgerWorkspace initial="/stock/receipts" />
      </PageShell>
    ),
  },
  {
    path: '/delivery/shipping',
    title: '发货台账',
    render: () => (
      <PageShell title="发货台账">
        <ShippingLedgerPage />
      </PageShell>
    ),
  },
  {
    path: '/stock/material-flow',
    title: '物料收发统计',
    render: () => (
      <PageShell title="物料收发统计">
        <LedgerWorkspace initial="/stock/material-flow" />
      </PageShell>
    ),
  },
  {
    path: '/stock/flow-balance',
    title: '物料收发平衡',
    render: () => (
      <PageShell title="物料收发平衡">
        <LedgerWorkspace initial="/stock/flow-balance" />
      </PageShell>
    ),
  },
  {
    path: '/stock/report-columns',
    title: '报表字段清单',
    render: () => (
      <PageShell title="报表字段清单">
        <ReportColumnsDraft />
      </PageShell>
    ),
  },
  // F110 · 工程族 3 散页合并「工程跟进」：3 段一页（客户产品工程档案/工程任务路线/排模号版本），点段不跳页、主链锚 ENG-01 不变。
  // 三页 embedded 撤旧跨页页签与自写工程链；/page/customer-engineering（销售域 SAL-05 A 层页签）不受影响。
  ...[
    ['/engineering/customer-products', '客户产品工程档案'],
    ['/engineering/task-route', '工程任务路线'],
    ['/engineering/design-versions', '排模号版本'],
  ].map(([path, title]) => ({
    path,
    title,
    render: () => (
      <PageShell title={title}>
        <EngineeringFollowWorkspace
          initial={path}
          panels={{
            '/engineering/customer-products': <CustomerEngineeringPage embedded />,
            '/engineering/task-route': <EngineeringTaskRoutePage embedded />,
            '/engineering/design-versions': <DesignVersions embedded />,
          }}
        />
      </PageShell>
    ),
  })),
  {
    path: '/finance/review-walkthrough',
    title: '资金流水审批',
    render: () => (
      <PageShell title="资金流水审批">
        <ReviewFinanceWalkthrough api={httpApis.reviewFinanceWalkthrough} />
      </PageShell>
    ),
  },
  {
    path: '/order/outcome',
    title: '订单交付结果',
    render: () => (
      <PageShell title="订单交付结果">
        {/* B101 交付族合并：4 段一页（分批排产→交付结果→改单预览→链路走查），点段不跳页主链锚不变 */}
        <OrderDeliveryWorkspace
          initial="/order/outcome"
          panels={{
            '/order/outcome': <OrderOutcomePage />,
            '/order/batch-planning': <OrderBatchPlanningPage />,
            '/order/change-preview': <OrderChangePreviewPage initialOrderNo="2024070001" />,
            '/order/link-audit': <ReviewOrderWalkthrough />,
          }}
        />
      </PageShell>
    ),
  },
  {
    path: '/order/batch-planning',
    title: '订单分批排产',
    render: () => (
      <PageShell title="订单分批排产">
        <OrderDeliveryWorkspace
          initial="/order/batch-planning"
          panels={{
            '/order/outcome': <OrderOutcomePage />,
            '/order/batch-planning': <OrderBatchPlanningPage />,
            '/order/change-preview': <OrderChangePreviewPage initialOrderNo="2024070001" />,
            '/order/link-audit': <ReviewOrderWalkthrough />,
          }}
        />
      </PageShell>
    ),
  },
  {
    path: '/order/link-audit',
    title: '订单链路走查',
    render: () => (
      <PageShell title="订单链路走查">
        <OrderDeliveryWorkspace
          initial="/order/link-audit"
          panels={{
            '/order/outcome': <OrderOutcomePage />,
            '/order/batch-planning': <OrderBatchPlanningPage />,
            '/order/change-preview': <OrderChangePreviewPage initialOrderNo="2024070001" />,
            '/order/link-audit': <ReviewOrderWalkthrough />,
          }}
        />
      </PageShell>
    ),
  },
  {
    path: '/order/delivery-risk',
    title: '交付风险池',
    render: () => (
      <PageShell title="交付风险池">
        <DeliveryRiskDraftPage />
      </PageShell>
    ),
  },
  {
    path: '/order/change-preview',
    title: '改单影响预览',
    render: () => (
      <PageShell title="改单影响预览">
        {/* 2026-12-04：原默认单号 2026110831 在库里不存在，页面一进来就是错误态，
            换成库里真实存在的订单（2024070001）便于直接看数据 */}
        <OrderDeliveryWorkspace
          initial="/order/change-preview"
          panels={{
            '/order/outcome': <OrderOutcomePage />,
            '/order/batch-planning': <OrderBatchPlanningPage />,
            '/order/change-preview': <OrderChangePreviewPage initialOrderNo="2024070001" />,
            '/order/link-audit': <ReviewOrderWalkthrough />,
          }}
        />
      </PageShell>
    ),
  },
  // F109 · 人事族 2 散页合并「人事跟进」：2 段一页（任职与资格/岗位调动历史），点段不跳页、主链锚 HR-01 不变。
  // 覆盖 generatedClient 同路径（本数组在前、find 首个命中）；两页 embedded 撤旧跨页页签与自写人事链。
  ...[
    ['/page/people-qualifications', '人员任职与资格'],
    ['/page/personnel-history', '岗位调动历史'],
  ].map(([path, title]) => ({
    path,
    title,
    render: () => (
      <PageShell title={title}>
        <PeopleFollowWorkspace
          initial={path}
          panels={{
            '/page/people-qualifications': <PeopleQualificationsPage embedded {...({ client: liveClient, http: liveClient, api: liveClient } as unknown as Parameters<typeof PeopleQualificationsPage>[0])} />,
            '/page/personnel-history': <PersonnelHistoryPageView embedded {...({ client: liveClient } as unknown as Parameters<typeof PersonnelHistoryPageView>[0])} />,
          }}
        />
      </PageShell>
    ),
  })),
  // F108 · 模具族 3 散页合并「模具跟进」：3 段一页（寿命/交接维护/退役再评估），点段不跳页、主链锚 MOLD-01 不变。
  // 覆盖 domains/generatedClient 同路径（本数组在前、find 首个命中）；补齐三个路由缺失的对方面板，mold-life/mold-retirement 以 embedded 撤旧跨页页签与自写模具链。
  ...[
    ['/page/mold-life', '模具寿命与维修复验'],
    ['/page/tooling-journey', '模具交接与维护跟进'],
    ['/page/mold-retirement', '模具退役与再评估'],
  ].map(([path, title]) => ({
    path,
    title,
    render: () => (
      <PageShell title={title}>
        <MoldFollowWorkspace
          initial={path}
          panels={{
            '/page/mold-life': <MoldLifePage embedded api={createHttpMoldLifeApi()} />,
            '/page/tooling-journey': <ToolingJourneyV onOpen={() => {}} onBack={() => { window.history.back(); }} />,
            '/page/mold-retirement': <MoldRetirementPage embedded {...({ client: liveClient, http: liveClient, api: liveClient, apiClient: liveClient, httpClient: liveClient, baseUrl: '', apiBaseUrl: '' } as unknown as Parameters<typeof MoldRetirementPage>[0])} />,
          }}
        />
      </PageShell>
    ),
  })),
  // F101 · 委外族 4 页合并「委外收发与回收」：4 段一页，点段不跳页、主链锚 BUY-03 不变。
  // 覆盖 generatedClient 同路径（本数组在前、find 首个命中）；各页 embedded 形式撤旧跨页页签与自写委外链。
  ...[
    ['/page/subcontract-journey', '委外加工跟进'],
    ['/page/subcontract-return', '委外加工回收'],
    ['/page/subcontract-difference', '回收重量差异'],
    ['/page/subcontract-materials', '辅料与在外保管'],
  ].map(([path, title]) => ({
    path,
    title,
    render: () => (
      <PageShell title={title}>
        <SubcontractLedgerWorkspace
          initial={path}
          panels={{
            '/page/subcontract-journey': <SubcontractJourneyPage {...({ http: liveClient, client: liveClient, embedded: true } as unknown as Parameters<typeof SubcontractJourneyPage>[0])} />,
            '/page/subcontract-return': <SubcontractReturnPage {...({ http: liveClient, client: liveClient, embedded: true } as unknown as Parameters<typeof SubcontractReturnPage>[0])} />,
            '/page/subcontract-difference': <SubcontractDifferencePage {...({ client: liveClient, http: liveClient, embedded: true } as unknown as Parameters<typeof SubcontractDifferencePage>[0])} />,
            '/page/subcontract-materials': <SubcontractMaterialsPage {...({ client: liveClient, http: liveClient, embedded: true } as unknown as Parameters<typeof SubcontractMaterialsPage>[0])} />,
          }}
        />
      </PageShell>
    ),
  })),
  {
    path: '/finance/aluminium-price',
    title: '铝锭价格',
    render: () => (
      <PageShell title="铝锭价格">
        <PriceRiskWorkspace
          initial="/finance/aluminium-price"
          panels={{
            '/finance/aluminium-price': <AluminiumPricePage api={createHttpAluminiumPriceApi('')} />,
            '/finance/hedge-closing': <HedgeClosingPage api={httpApis.hedgeClosing} />,
            '/page/fund-plan-preview': <FundPlanPreview />,
            '/page/period-reopen': <PeriodReopenPage />,
          }}
        />
      </PageShell>
    ),
  },
  {
    path: '/finance/fund-plan-preview',
    title: '期间资金计划预览',
    render: () => (
      <PageShell title="期间资金计划预览">
        <FundPlanPreview />
      </PageShell>
    ),
  },
  {
    path: '/finance/periods',
    title: '会计期间台账',
    render: () => (
      <PageShell title="会计期间台账">
        <PeriodReopenPage />
      </PageShell>
    ),
  },
  {
    path: '/finance/customer-credit',
    title: '客户结算与授信',
    render: () => (
      <PageShell title="客户结算与授信">
        <CustomerCreditPage />
      </PageShell>
    ),
  },
  {
    path: '/finance/invoicing',
    title: '税票登记与期间审核',
    render: () => (
      <PageShell title="税票登记与期间审核">
        <InvoicingPage />
      </PageShell>
    ),
  },
  {
    path: '/production/start-check',
    title: '开工前基线核对',
    render: () => (
      <PageShell title="开工前基线核对">
        <ShopStartCheckPage />
      </PageShell>
    ),
  },
  {
    path: '/production/output-summary',
    title: '生产产出汇总',
    render: () => (
      <PageShell title="生产产出汇总">
        <ProductionJourney />
      </PageShell>
    ),
  },
  {
    path: '/production/actual-observation',
    title: '现场观察与班次交接',
    render: () => (
      <PageShell title="现场观察与班次交接">
        <ActualObservationPage />
      </PageShell>
    ),
  },
  {
    path: '/production/demand-allocation',
    title: '生产需求派工',
    render: () => (
      <PageShell title="生产需求派工">
        <ProductionAllocationPage />
      </PageShell>
    ),
  },
  {
    path: '/production/task-preparation',
    title: '备产（待开工订单）',
    render: () => (
      <PageShell title="备产（待开工订单）">
        <TaskPreparationPage />
      </PageShell>
    ),
  },
  {
    path: '/production/shortage-review',
    title: '生产备料缺口',
    render: () => (
      <PageShell title="生产备料缺口">
        <ProductionShortageReview />
      </PageShell>
    ),
  },
  {
    path: '/production/output-history',
    title: '生产日报生成记录',
    render: () => (
      <PageShell title="生产日报生成记录">
        <OutputHistory api={createHttpOutputHistoryApi('')} />
      </PageShell>
    ),
  },
  {
    path: '/quotation/ledger',
    title: '报价单台账',
    render: () => (
      <PageShell title="报价单台账">
        <QuotationPage />
      </PageShell>
    ),
  },
  {
    path: '/quotation/tax-comparison',
    title: '报价加工价的价税口径核对',
    render: () => (
      <PageShell title="报价加工价的价税口径核对">
        <TaxComparisonPage />
      </PageShell>
    ),
  },
  {
    path: '/planning/calendar',
    title: '生产日历',
    render: () => (
      <PageShell title="生产日历">
        <CalendarPage />
      </PageShell>
    ),
  },
  {
    path: '/more/mold-life',
    title: '模具寿命',
    render: () => (
      <PageShell title="模具寿命">
        <MoldLifePage api={createHttpMoldLifeApi()} />
      </PageShell>
    ),
  },
  {
    path: '/more/mold-out',
    title: '模具外发加工台账',
    render: () => (
      <PageShell title="模具外发加工台账">
        <MoldCustodyPage />
      </PageShell>
    ),
  },
  {
    path: '/more/mold-records',
    title: '模具处置台账',
    render: () => (
      <PageShell title="模具处置台账">
        <ToolingJourneyPage />
      </PageShell>
    ),
  },
  {
    path: '/more/stocktake-variance',
    title: '盘点差异',
    render: () => (
      <PageShell title="盘点差异">
        <LedgerWorkspace initial="/more/stocktake-variance" />
      </PageShell>
    ),
  },
  {
    path: '/more/order-journey',
    title: '订单旅程',
    render: () => (
      <PageShell title="订单旅程">
        <OrderJourneyPage api={createHttpOrderJourneyApi({ baseUrl: '' })} />
      </PageShell>
    ),
  },
  {
    path: '/more/tooling',
    title: '模具台账',
    render: () => (
      <PageShell title="模具台账">
        <ToolingPage api={createHttpToolingApi()} />
      </PageShell>
    ),
  },
  {
    path: '/more/shop-material-use',
    title: '现场用料',
    render: () => (
      <PageShell title="现场用料">
        <LedgerWorkspace initial="/more/shop-material-use" />
      </PageShell>
    ),
  },
  {
    path: '/more/shop-material-pick',
    title: '现场领料与材料出库',
    render: () => (
      <PageShell title="现场领料与材料出库">
        <LedgerWorkspace initial="/more/shop-material-pick" />
      </PageShell>
    ),
  },
  {
    path: '/more/shift-handoff',
    title: '班次交接',
    render: () => (
      <PageShell title="班次交接">
        <ShiftHandoffLivePage />
      </PageShell>
    ),
  },
  {
    path: '/more/shift-task-progress',
    title: '班组产出与工时',
    render: () => (
      <PageShell title="班组产出与工时">
        <ShiftTaskProgressLivePage />
      </PageShell>
    ),
  },
  ...DOMAIN_ROUTES,
  ...GENERATED_CLIENT_ROUTES,
  {
    // 索引页必须放在其他路由之后声明：它读的是上面几张表，不参与自身列表
    path: '/pages',
    title: '全部页面',
    render: () => (
      <PageShell title="全部页面">
        <RouteIndexPage
          entries={[
            ...DOMAIN_ROUTES.map((r) => ({ path: r.path, title: r.title })),
            ...GENERATED_ROUTES.map((r) => ({ path: r.path, title: r.title })),
            ...GENERATED_CLIENT_ROUTES.map((r) => ({ path: r.path, title: r.title })),
            ...WORKBENCH_LINKS.map((l) => ({ path: l.path, title: l.label })),
          ]}
        />
      </PageShell>
    ),
  },
  ...GENERATED_ROUTES,
];

/** 工作台可点入口（与 routes 里的业务页一一对应）。P10/F33：note 不写死业务数字，数量由各页现算。 */
export const WORKBENCH_LINKS: ReadonlyArray<{ path: string; label: string; note: string }> = [
  { path: '/purchase/journeys', label: '采购到货跟进', note: '现有采购到货单，行数见页内现算' },
  { path: '/finance/task-route', label: '资金收付任务', note: '现有数据资金流水，行数见页内现算' },
  { path: '/master/imports', label: '主数据导入', note: '按导入源暂存（批次数见导入页）' },
  { path: '/equipment/maintenance-journey', label: '设备保养旅程', note: '空态（业务未开始）' },
  { path: '/equipment/task-route', label: '设备任务路线', note: '空态（业务未开始）' },
  { path: '/quality/quantity-unit-review', label: '数量单位核对', note: '缺件按 perBoxCount 核对' },
  { path: '/finance/payroll-calculation', label: '薪资计算', note: '按期间+部门计算，生成工资单' },
  { path: '/finance/payroll-settlement', label: '工资结算', note: '工资单发布/清偿（PR-2026-11 已验证）' },
  { path: '/finance/hedge-closing', label: '锁价平仓', note: '铝价快照+平仓登记（写通道已验证）' },
  { path: '/documents/task-route', label: '文档任务派发', note: '按文档建任务（写通道已验证）' },
  { path: '/documents/journey', label: '文档旅程', note: '版本链+任务列表' },
  { path: '/documents/knowledge', label: '知识文档清单', note: '现有文档清单，份数见页内现算' },
  { path: '/master/version-comparison', label: '产品版本对照', note: '模号摊平+工艺参数对照' },
  { path: '/system/role-browse', label: '用户与权限浏览', note: '操作员账号与权限名，数量见页内现算' },
  { path: '/engineering/task-route', label: '工程任务路线', note: '现有订单行，行数见页内现算' },
  { path: '/finance/review-walkthrough', label: '资金流水审批', note: 'hkhl 资金流水，行数见页内现算；审批为新能力' },
  { path: '/order/outcome', label: '订单交付结果', note: '交付状态按发货数推导，客户名仅代号' },
  { path: '/order/batch-planning', label: '订单分批排产', note: '数量×交期真实数据，优先级无概念' },
  { path: '/planning/calendar', label: '生产日历', note: '自建事件台账（新能力）' },

];

/**
 * Resolves a route definition for the given path, falling back to undefined
 * when no route matches.
 */
export function resolveRoute(
  path: string,
  table: ReadonlyArray<RouteDefinition> = routes,
): RouteDefinition | undefined {
  return table.find((route) => route.path === routeBase(resolveAliasPath(path, table)));
}

/**
 * Minimal hash-based router provider. It keeps the current path in component
 * state and syncs with window.location.hash when available, so the renderer
 * works both inside Electron and in a plain browser/test environment.
 */
export function RouterProvider({ initialPath }: RouterProviderProps): React.ReactElement {
  const readLocation = (): string => {
    if (typeof initialPath === 'string') {
      return routeBase(resolveAliasPath(initialPath));
    }
    if (typeof window !== 'undefined' && typeof window.location !== 'undefined') {
      // 本原型是 hash 路由（#/page/xxx）。但用户/文档常把路由写成 pathname
      // （/page/equipment-repair），此前 hash 为空时归一化到 '/' 落到「我的工作」。
      // 兼容：hash 为空时，若 pathname 命中已注册路由则采用它，粘路径即可打开。
      // hash 非空一律优先用 hash——保持现有导航行为与地址栏不变。
      const viaHash = window.location.hash;
      if (viaHash && viaHash.length > 1) {
        return routeBase(resolveAliasPath(viaHash));
      }
      const viaPath = window.location.pathname;
      if (viaPath && viaPath !== '/' && resolveRoute(viaPath)) {
        return routeBase(resolveAliasPath(viaPath));
      }
      return routeBase(resolveAliasPath(viaHash || viaPath || '/'));
    }
    return '/';
  };

  const [path, setPath] = React.useState<string>(readLocation);

  React.useEffect(() => {
    if (typeof initialPath === 'string') {
      return;
    }
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
      return;
    }
    const onHashChange = (): void => {
      setPath(routeBase(resolveAliasPath(window.location.hash)));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [initialPath]);

  const matched = resolveRoute(path);

  return (
    <AppShell path={path} title={matched?.title}>
      <div className="router-shell" data-testid="router-shell" data-path={path}>
        <RouteErrorBoundary resetKey={path}>
          {matched ? matched.render() : <NotFoundRoute path={path} />}
        </RouteErrorBoundary>
      </div>
    </AppShell>
  );
}

export default RouterProvider;
