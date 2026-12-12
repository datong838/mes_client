// useOrderLifecycleSummary.ts —— 订单变更与生命周期页的「全库口径」（2026-12-10 Q20）
//
// 为什么需要：这页此前 0 次请求，页面上的订单号、客户名、批次量全部是视觉稿 fixture
// （假单号、假客户名、假批次量）。真数据其实都在：
// sales_order 31,734 / sales_order_line 29,701 / 老库发货三表 24,801+31,661+20,823。
//
// 这里只取「全库汇总」，用于在页头说清真实边界；页面上的变更案例仍是状态机本机对照，
// 两者必须在视觉上分开，不能让人把案例数字当库里的某一张单。
import { useEffect, useState } from 'react';

const API = '/api/tnet/page/order-lifecycle-summary';

export interface OrderLifecycleSummary {
  loading: boolean;
  error: string;
  orders: number;
  lines: number;
  customers: number;
  from: string;
  to: string;
  orderStatus: Array<{ status: string; count: number }>;
  dispatch: { notices: number; execLines: number; noticeHeaders: number; legacyOrderHeads: number };
  dataNote: string;
  legalEntity: string;
  topCustomer: string;
  topCustomerOrders: number;
}

const EMPTY: OrderLifecycleSummary = {
  loading: true, error: '', orders: 0, lines: 0, customers: 0, from: '', to: '',
  orderStatus: [], dispatch: { notices: 0, execLines: 0, noticeHeaders: 0, legacyOrderHeads: 0 },
  dataNote: '', legalEntity: '张家港旭德铝制品有限公司', topCustomer: '', topCustomerOrders: 0,
};

export function useOrderLifecycleSummary(): OrderLifecycleSummary {
  const [s, setS] = useState<OrderLifecycleSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch(API, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const sm = d.summary || {};
        setS({
          loading: false,
          error: '',
          orders: Number(sm.orders ?? 0),
          lines: Number(sm.lines ?? 0),
          customers: Number(sm.customers ?? 0),
          from: sm.dateRange?.from || '',
          to: sm.dateRange?.to || '',
          orderStatus: sm.orderStatus || [],
          dispatch: {
            notices: Number(sm.dispatch?.notices ?? 0),
            execLines: Number(sm.dispatch?.execLines ?? 0),
            noticeHeaders: Number(sm.dispatch?.noticeHeaders ?? 0),
            legacyOrderHeads: Number(sm.dispatch?.legacyOrderHeads ?? 0),
          },
          dataNote: String(sm.dataNote ?? ''),
          legalEntity: '张家港旭德铝制品有限公司',
          topCustomer: String(sm.topCustomer ?? ''),
          topCustomerOrders: Number(sm.topCustomerOrders ?? 0),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
