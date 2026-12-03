/* 自动生成：node tasknet/scripts/gen_routes.mjs —— 勿手改，改生成器 */
import React from 'react';
import { AuxMaterialPage } from '../pages/d/auxMaterial/auxMaterial.js';
import { ComplaintMeasuresPage } from '../pages/d/complaintMeasures/complaintMeasures.js';
import { CustomerCreditPage } from '../pages/d/customerCredit/customerCredit.js';
import { CustomerServicePage } from '../pages/d/customerService/customerService.js';
import { EngineeringTaskRoutePage } from '../pages/d/engineeringTaskRoute/engineeringTaskRoute.js';
import { ExposureReviewPage } from '../pages/d/exposureReview/exposureReview.js';
import { FreightHandoffPage } from '../pages/d/freightHandoff/freightHandoff.js';
import { OrderBatchPlanningPage } from '../pages/d/orderBatchPlanning/orderBatchPlanning.js';
import { ProcessRouteDraftPage } from '../pages/d/processRouteDraft/processRouteDraft.js';
import { ProductSpecificationPage } from '../pages/d/productSpecification/productSpecification.js';
import { PurchaseArrivalDifferenceWorkspace } from '../pages/d/purchaseArrivalDifferenceWorkspace/purchaseArrivalDifferenceWorkspace.js';
import { ResourceLoadPage } from '../pages/d/resourceLoad/resourceLoad.js';
import { ToolingLifecyclePage } from '../pages/d/toolingLifecycle/toolingLifecycle.js';
import { ToolingTaskRoutePage } from '../pages/d/toolingTaskRoute/toolingTaskRoute.js';
import { WorkReportPage } from '../pages/d/workReport/workReport.js';
import { ShopFloorPage } from '../pages/h/shopFloor/shopFloor.js';
import { ShopObservationPage } from '../pages/h/shopObservation/shopObservation.js';

export interface GeneratedRoute {
  path: string;
  title: string;
  render: () => React.ReactElement;
}

export const GENERATED_ROUTES: GeneratedRoute[] = [
  {
    path: '/x/aux-material',
    title: 'auxMaterial',
    render: () => <AuxMaterialPage />,
  },
  {
    path: '/x/complaint-measures',
    title: 'complaintMeasures',
    render: () => <ComplaintMeasuresPage />,
  },
  {
    path: '/x/customer-credit',
    title: 'customerCredit',
    render: () => <CustomerCreditPage />,
  },
  {
    path: '/x/customer-service',
    title: 'customerService',
    render: () => <CustomerServicePage />,
  },
  {
    path: '/x/engineering-task-route',
    title: 'engineeringTaskRoute',
    render: () => <EngineeringTaskRoutePage />,
  },
  {
    path: '/x/exposure-review',
    title: 'exposureReview',
    render: () => <ExposureReviewPage />,
  },
  {
    path: '/x/freight-handoff',
    title: 'freightHandoff',
    render: () => <FreightHandoffPage />,
  },
  {
    path: '/x/order-batch-planning',
    title: 'orderBatchPlanning',
    render: () => <OrderBatchPlanningPage />,
  },
  {
    path: '/x/process-route-draft',
    title: 'processRouteDraft',
    render: () => <ProcessRouteDraftPage />,
  },
  {
    path: '/x/product-specification',
    title: 'productSpecification',
    render: () => <ProductSpecificationPage />,
  },
  {
    path: '/x/purchase-arrival-difference-workspace',
    title: 'purchaseArrivalDifferenceWorkspace',
    render: () => <PurchaseArrivalDifferenceWorkspace />,
  },
  {
    path: '/x/resource-load',
    title: 'resourceLoad',
    render: () => <ResourceLoadPage />,
  },
  {
    path: '/x/tooling-lifecycle',
    title: 'toolingLifecycle',
    render: () => <ToolingLifecyclePage />,
  },
  {
    path: '/x/tooling-task-route',
    title: 'toolingTaskRoute',
    render: () => <ToolingTaskRoutePage />,
  },
  {
    path: '/x/work-report',
    title: 'workReport',
    render: () => <WorkReportPage />,
  },
  {
    path: '/x/shop-floor',
    title: 'shopFloor',
    render: () => <ShopFloorPage />,
  },
  {
    path: '/x/shop-observation',
    title: 'shopObservation',
    render: () => <ShopObservationPage />,
  },
];
