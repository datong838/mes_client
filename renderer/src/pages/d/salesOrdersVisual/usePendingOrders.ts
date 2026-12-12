// usePendingOrders.ts —— 「在制订单清单」改用真实未交订单（2026-12-10 Q22）
//
// 原来这块是页面里写死的 ORDER_REGISTER（6 条假单：XS-2026-041 客户（未接入主数据） 300 支…），
// 真数据是 page/orderSecondDelivery/list：**5,369 单未交**，带真实客户名与未交量。
//
// 分页、关键字、排序全部下推后端（sort=pending|order|due），
// 页面只渲染当前页——避免「只排当前页」「只筛当前页」这类假分页。
import { useEffect, useState } from 'react';

const API = '/api/tnet/page/orderSecondDelivery/list';

export interface PendingOrderRow {
  no: string;
  customer: string;
  item: string;
  qty: string;
  batches: string;
  due: string;
  open: number;
  state: string;
}

export interface PendingOrders {
  loading: boolean;
  error: string;
  rows: PendingOrderRow[];
  total: number;
}

export function usePendingOrders(page: number, pageSize: number, keyword: string, sort: string): PendingOrders {
  const [s, setS] = useState<PendingOrders>({ loading: true, error: '', rows: [], total: 0 });
  useEffect(() => {
    let alive = true;
    setS((p) => ({ ...p, loading: true, error: '' }));
    const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (keyword.trim()) qs.set('keyword', keyword.trim());
    if (sort) qs.set('sort', sort);
    fetch(`${API}?${qs}`, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const rows: PendingOrderRow[] = (d?.rows || []).map((x: any) => {
          const shipped = Number(x.firstDeliveredQty ?? 0);
          const pending = Number(x.pendingQty ?? 0);
          const ordered = Math.round((shipped + pending) * 100) / 100;
          return {
            no: String(x.orderNo ?? x.orderId ?? ''),
            customer: String(x.customerName || '客户未关联'),
            item: '—', // 老库订单行没有品名字段，不编
            qty: `${ordered.toLocaleString('zh-CN')} kg（已发 ${shipped.toLocaleString('zh-CN')}）`,
            batches: '—',
            due: String(x.updatedAt || ''),
            open: pending,
            state: x.shipmentReady ? '已备二发' : '未交',
          };
        });
        setS({ loading: false, error: '', rows, total: Number(d?.total ?? rows.length) });
      })
      .catch((e: any) => { if (alive) setS({ loading: false, error: String(e?.message || e), rows: [], total: 0 }); });
    return () => { alive = false; };
  }, [page, pageSize, keyword, sort]);
  return s;
}
