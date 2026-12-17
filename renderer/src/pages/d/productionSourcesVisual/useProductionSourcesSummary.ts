// useProductionSourcesSummary.ts —— 需求齐套与生产来源页的真实口径（2026-12-10 Q41）
//
// 页面 0 次请求：齐套来源、工程版、备库与批准回执全来自 sourcesModel.ts 的本地对照编号（未落库）。
// 库里真实情况见 page/production-sources-summary：
//   订单 31,734 / 工单 39,035 / 规格 10,473 / 路线版本 16,661 是真的；
//   而 production_source_origin、schedule_booking_disposition 全 0 —— 工单查不到来源链。
import { useEffect, useState } from 'react';

export interface ProductionSourcesSummary {
  loading: boolean;
  error: string;
  productionOrders: number;
  sourceOrigins: number;
  bookingDispositions: number;
  salesOrders: number;
  salesOrderLines: number;
  specs: number;
  routeRevisions: number;
}

const EMPTY: ProductionSourcesSummary = {
  loading: true, error: '', productionOrders: 0, sourceOrigins: 0, bookingDispositions: 0,
  salesOrders: 0, salesOrderLines: 0, specs: 0, routeRevisions: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function describeProductionSources(s: ProductionSourcesSummary): string {
  if (s.loading) return '正在核对库里需求与生产来源记录…';
  if (s.error) return `需求与生产来源记录读取失败：${s.error}`;
  return `现有数据：销售订单 ${fmt(s.salesOrders)}（明细 ${fmt(s.salesOrderLines)}）、`
    + `生产工单 ${fmt(s.productionOrders)}、产品规格 ${fmt(s.specs)}、工艺路线版本 ${fmt(s.routeRevisions)}；`
    + `来源追溯 ${fmt(s.sourceOrigins)} 条、排程占用处置 ${fmt(s.bookingDispositions)} 条 —— `
    + (s.sourceOrigins > 0
      ? '已有工单记录了来源链（服务端来源发布链路写入），其余工单仍查不到它从哪张订单、哪个工程版来。'
      : '工单存在，但查不到它从哪张订单、哪个工程版来。');
}

export function useProductionSourcesSummary(): ProductionSourcesSummary {
  const [s, setS] = useState<ProductionSourcesSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/production-sources-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          productionOrders: n(x.productionOrders), sourceOrigins: n(x.sourceOrigins),
          bookingDispositions: n(x.bookingDispositions), salesOrders: n(x.salesOrders),
          salesOrderLines: n(x.salesOrderLines), specs: n(x.specs),
          routeRevisions: n(x.routeRevisions),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
