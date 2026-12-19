// @ts-nocheck — N31 / WH-04 发货通知与实际出库的「真发货对象」读取 hook
//
// 端点（服务端已就绪，本卡只做前端接线，不改端点、不改数据）：
//   GET /api/tnet/page/shipping          ← 销售发货单 xsfhdml（7,359 装车单，带客户/车牌/数量）
//   GET /api/tnet/page/shipping/notices  ← 发货通知层 fhdml/fhdnr（20,823 单，通知量/实发量/待发量）
//
// 纪律（R22/R10）：真发货对象只用于核对，不把本地合成会话当发货结果；
// 通知链 0 行时如实显示，任何正数出库仍需真实库存/依据，本 hook 不写业务状态。
import { useEffect, useState } from 'react';

export interface ShippingDocRow {
  docNo: string;
  shipDate: string;
  customerName: string;
  customerCode: string;
  carNo: string;
  isReturn: boolean;
  qty: number;
  weightKg: number;
  lineCount: number;
  orderCount: number;
}

export interface ShippingNoticeRow {
  docNo: string;
  shipDate: string;
  customerName: string;
  noticeQty: number;
  shippedQty: number;
  pendingQty: number;
  status: string;
}

export interface ShippingDocumentsState {
  loading: boolean;
  error: string;
  deliveries: ShippingDocRow[];
  deliveriesTotal: number;
  notices: ShippingNoticeRow[];
  noticesTotal: number;
}

const EMPTY: ShippingDocumentsState = {
  loading: true, error: '',
  deliveries: [], deliveriesTotal: 0,
  notices: [], noticesTotal: 0,
};

export function describeShippingDocuments(s: ShippingDocumentsState): string {
  if (s.loading) return '正在核对真实发货单与发货通知底数…';
  if (s.error) return `发货对象读取失败：${s.error}`;
  return `当前系统内可查发货单 ${Number(s.deliveriesTotal || 0).toLocaleString('zh-CN')} 张、`
    + `通知 ${Number(s.noticesTotal || 0).toLocaleString('zh-CN')} 单；`
    + '发货通知记录 0 行、库存预约 0 行，正数出库须另核真实库存与依据，本区只读核对，不登记发运。';
}

export function useShippingDocuments(pageSize = 20): ShippingDocumentsState {
  const [s, setS] = useState<ShippingDocumentsState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) => fetch(url, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([
      get(`/api/tnet/page/shipping?page=1&pageSize=${pageSize}`),
      get(`/api/tnet/page/shipping/notices?page=1&pageSize=${pageSize}`),
    ]).then(([del, not]) => {
      if (!alive) return;
      setS({
        loading: false, error: '',
        deliveries: del?.items || [], deliveriesTotal: Number(del?.total || 0),
        notices: not?.items || [], noticesTotal: Number(not?.total || 0),
      });
    }).catch((e) => {
      if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
    });
    return () => { alive = false; };
  }, [pageSize]);
  return s;
}
