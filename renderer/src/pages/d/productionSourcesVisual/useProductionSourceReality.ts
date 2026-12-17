// useProductionSourceReality.ts —— 需求齐套与生产来源的真单底（2026-12-11 Q79）
//
// 页面编制区原来整套读 productionSourcesVisual/fixtures.json（label「独立合成教学原件」）：
// 一厂·6063型材 / 规格第7版·路线第4版·用料第6版 / 计划主量 100 支 / 已分配 80·未分配 40 /
// 2026-10-26 时点 / 「已发布，查原回执」。
//
// 这里读真端点 page/production-source-reality：
//   工单 39,035 张全部 draft；有量 39,006 张；
//   来源追溯 production_source_origin 0 行 → 没有一张工单记录「从哪张订单来」；
//   用料版本 bom_revision_id 39,035 张全空 → 齐套依据不存在；
//   规格/路线/产品引用全部有效（悬空 0）。
import { useEffect, useState } from 'react';

export interface ProductionSourceOrder {
  orderNo: string;
  status: string;
  plannedQty: string;
  plannedPieces: string | null;
  plannedWeightKg: string | null;
  dueAt: string;
  priority: number;
  uomCode: string;
  uomName: string;
  itemCode: string;
  itemName: string;
  siteCode: string;
  siteName: string;
  specRevisionNo: string;
  routeRevisionNo: string;
  routeCode: string;
  hasBom: boolean;
  sourceOriginCount: number;
}

export interface ProductionSourceReality {
  loading: boolean;
  error: string;
  summary: Record<string, any>;
  orders: ProductionSourceOrder[];
  orderListNote: string;
  authoringAvailable: boolean;
  authoringBlockedReason: string;
  note: string;
}

const EMPTY: ProductionSourceReality = {
  loading: true, error: '', summary: {}, orders: [], orderListNote: '',
  authoringAvailable: false, authoringBlockedReason: '', note: '',
};

export function useProductionSourceReality(): ProductionSourceReality {
  const [s, setS] = useState<ProductionSourceReality>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/production-source-reality', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        setS({
          loading: false, error: '',
          summary: d?.summary ?? {},
          orders: Array.isArray(d?.orders) ? d.orders : [],
          orderListNote: String(d?.orderListNote || ''),
          authoringAvailable: d?.authoringAvailable === true,
          authoringBlockedReason: String(d?.authoringBlockedReason || ''),
          note: String(d?.note || ''),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}

const fmt = (v: unknown): string => Number(v || 0).toLocaleString('zh-CN');

export function describeOrderCount(r: ProductionSourceReality): string {
  if (r.loading) return '正在核对库里生产工单…';
  if (r.error) return `生产工单读取失败：${r.error}`;
  const x = r.summary || {};
  return `现有生产工单 ${fmt(x.productionOrders)} 张（draft ${fmt(x.draftOrders)}、有计划量 ${fmt(x.qtyGt0)}、计划量 0 共 ${fmt(x.qtyZero)}）；`
    + `来源追溯 ${fmt(x.sourceOrigins)} 条、有来源的工单 ${fmt(x.ordersWithOrigin)} 张；`
    + `用料版本缺失 ${fmt(x.bomMissing)} 张。`;
}
