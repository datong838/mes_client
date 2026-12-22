/* 自动生成：node tasknet/scripts/gen_routes.mjs —— 勿手改，改生成器 */
import React from 'react';
import { AuxMaterialPage } from '../pages/d/auxMaterial/auxMaterial.js';
import { ComplaintMeasuresPage } from '../pages/d/complaintMeasures/complaintMeasures.js';
import { CustomerServicePage } from '../pages/d/customerService/customerService.js';
import { EngineeringTaskRoutePage } from '../pages/d/engineeringTaskRoute/engineeringTaskRoute.js';
import { ExposureReviewPage } from '../pages/d/exposureReview/exposureReview.js';
import { FreightHandoffPage } from '../pages/d/freightHandoff/freightHandoff.js';
import { OrderBatchPlanningPage } from '../pages/d/orderBatchPlanning/orderBatchPlanning.js';
import { ProcessRouteDraftPage } from '../pages/d/processRouteDraft/processRouteDraft.js';
import { ProductSpecificationPage } from '../pages/d/productSpecification/productSpecification.js';
import { PurchaseArrivalDifferenceWorkspace } from '../pages/d/purchaseArrivalDifferenceWorkspace/purchaseArrivalDifferenceWorkspace.js';
import { ResourceLoadPage } from '../pages/d/resourceLoad/resourceLoad.js';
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
    title: '辅料领用与入库',
    render: () => <AuxMaterialPage />,
  },
  {
    path: '/x/complaint-measures',
    title: '客户问题与改进措施',
    render: () => <ComplaintMeasuresPage />,
  },
  {
    path: '/x/customer-service',
    title: '企业服务与客户满意度',
    render: () => <CustomerServicePage />,
  },
  {
    path: '/x/engineering-task-route',
    title: '工程任务路线',
    render: () => <EngineeringTaskRoutePage />,
  },
  {
    path: '/x/exposure-review',
    title: '铝材价格风险查看',
    render: () => <ExposureReviewPage />,
  },
  {
    path: '/x/freight-handoff',
    title: '运输费用资料交接',
    render: () => <FreightHandoffPage />,
  },
  {
    path: '/x/order-batch-planning',
    title: '分批确认',
    render: () => <OrderBatchPlanningPage />,
  },
  {
    path: '/x/process-route-draft',
    title: '工艺路线清单',
    render: () => <ProcessRouteDraftPage />,
  },
  {
    path: '/x/product-specification',
    title: '产品规格与参数编制',
    render: () => <ProductSpecificationPage />,
  },
  {
    path: '/x/purchase-arrival-difference-workspace',
    title: '采购到货差异核对',
    render: () => <PurchaseArrivalDifferenceWorkspace />,
  },
  {
    path: '/x/resource-load',
    title: '设备日程与负荷',
    render: () => <ResourceLoadPage />,
  },
  {
    path: '/x/work-report',
    title: '现场报工登记',
    render: () => <WorkReportPage />,
  },
  {
    path: '/x/shop-floor',
    title: '本班工序卡',
    render: () => <ShopFloorPage />,
  },
  {
    path: '/x/shop-observation',
    title: '现场观察事项',
    render: () => <ShopObservationPage />,
  },
];
