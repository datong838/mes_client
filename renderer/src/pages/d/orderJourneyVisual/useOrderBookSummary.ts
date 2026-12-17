// 订单家族（order*Visual 九页）共用真库口径：销售订单与明细是真的，但「分批交付」这件事在新库还没有承接。
// 数据源：GET /api/tnet/page/order-lifecycle-summary（Q20 建，读 sales_order / sales_order_line + 老库发货三表）。
import {useEffect,useState} from 'react';

export interface OrderBookSummary {
  orders: number; lines: number; customers: number;
  from: string; to: string;
  notices: number; execLines: number; noticeHeaders: number;
  error?: boolean;
}

const EMPTY: OrderBookSummary = {
  orders: 0, lines: 0, customers: 0, from: '', to: '',
  notices: 0, execLines: 0, noticeHeaders: 0,
};

export function useOrderBookSummary(): OrderBookSummary | null {
  const [s, setS] = useState<OrderBookSummary | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/order-lifecycle-summary', {headers: {Accept: 'application/json'}})
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then(d => {
        const x = (d && d.summary) || {};
        if (!alive) return;
        setS({
          orders: Number(x.orders) || 0,
          lines: Number(x.lines) || 0,
          customers: Number(x.customers) || 0,
          from: (x.dateRange && x.dateRange.from) || '',
          to: (x.dateRange && x.dateRange.to) || '',
          notices: Number(x.dispatch && x.dispatch.notices) || 0,
          execLines: Number(x.dispatch && x.dispatch.execLines) || 0,
          noticeHeaders: Number(x.dispatch && x.dispatch.noticeHeaders) || 0,
        });
      })
      .catch(() => { if (alive) setS({...EMPTY, error: true}); });
    return () => { alive = false; };
  }, []);
  return s;
}

export const fmtNum = (v: number) => (typeof v === 'number' ? v.toLocaleString('zh-CN') : '—');

export function describeOrderBook(s: OrderBookSummary | null): string {
  if (!s) return '正在读取现有订单口径……';
  if (s.error) return '现有订单口径读取失败：请稍后重试，页面不展示订单行。';
  return `现有数据：销售订单 ${fmtNum(s.orders)} 张、明细 ${fmtNum(s.lines)} 行、客户 ${fmtNum(s.customers)} 个`
    + `（下单区间 ${s.from} ~ ${s.to}）；现有数据发货侧：发货通知 ${fmtNum(s.notices)} 条、实发 ${fmtNum(s.execLines)} 行、发货单 ${fmtNum(s.noticeHeaders)} 张。`
    + '本系统订单全部是 draft（迁移快照），明细全部 open —— 没有「已确认订单」「已交付批次」这种口径，'
    + '也没有按批次登记少交 / 延期 / 差异 / 取消的表，所以本页不展示任何具体订单与批次。';
}

export const ORDER_EMPTY_TEXT = '当前没有可展示的订单批次：现有数据没有分批交付与异常登记记录。';
