/**
 * useOrderLines —— 单张订单的真实明细行（2026-12-14，P16 §40）
 *
 * 数据源：GET /api/tnet/page/orderBatchPlanning/orderLines?orderNo=<单号>
 *   老库 khddnr（订单行）19,959 行，按 wfddbh 或 khddbh 过滤；
 *   返回订货量 dhsl / 计划发 jhfhsl / 实发 sjfhsl，未发 = max(0, 订货 - 实发)。
 *   实测 2025071968：1 行 · XD-99-5800 · 342 订货 / 342 计划发 / 341.52 实发 / 未发 0.48。
 *
 * 为什么建：视觉稿 #order-lifecycle 有「订单明细与变更对照」区块，当前页只有变更记录表，
 * 但订单行数据一直在库里（29,701 行口径），属「有数据缺端面」。
 * 本 hook 只取数，不改页面其它结构。
 */
import {useEffect, useState} from 'react';

export interface OrderLine {
  orderId: string;
  orderNo: string;
  customerOrderNo: string;
  sku: string;
  quantity: number;
  plannedShipped: number;
  actualShipped: number;
  unshipped: number;
  dueDate: string;
}

interface State {
  items: OrderLine[];
  total: number;
  loading: boolean;
  error: string | null;
}

const EMPTY: State = {items: [], total: 0, loading: false, error: null};

export function useOrderLines(orderNo: string): State {
  const [state, setState] = useState<State>(EMPTY);

  useEffect(() => {
    if (!orderNo) { setState(EMPTY); return; }
    let alive = true;
    setState({items: [], total: 0, loading: true, error: null});
    const qs = new URLSearchParams({orderNo, limit: '200'});
    fetch(`/api/tnet/page/orderBatchPlanning/orderLines?${qs.toString()}`, {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        if (!alive) return;
        const items: OrderLine[] = (Array.isArray(d?.items) ? d.items : []).map((x: Record<string, unknown>) => ({
          orderId: String(x.orderId ?? ''),
          orderNo: String(x.orderNo ?? ''),
          customerOrderNo: String(x.customerOrderNo ?? ''),
          sku: String(x.sku ?? ''),
          quantity: Number(x.quantity ?? 0),
          plannedShipped: Number(x.plannedShipped ?? 0),
          actualShipped: Number(x.actualShipped ?? 0),
          unshipped: Number(x.unshipped ?? 0),
          dueDate: String(x.dueDate ?? ''),
        }));
        setState({items, total: items.length, loading: false, error: null});
      })
      .catch((e) => { if (alive) setState({items: [], total: 0, loading: false, error: String((e as Error)?.message || e)}); });
    return () => { alive = false; };
  }, [orderNo]);

  return state;
}
