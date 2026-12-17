/**
 * useOrderChangeRecords —— 订单变更记录真实数据层（2026-12-14，P16 §24 B1）
 *
 * 数据源：GET /api/tnet/page/orderChangeScope（实打 200，返回 4 条真实变更记录）
 *   字段：orderNo / customerName / originalDeliveryDate / changedDeliveryDate /
 *         reason / status / requestedAt / requestedBy / requestedByCode / customerOrderNo
 *   实测：4 条，status 全 RECORDED，reason 全「客户单号变更」。
 *
 * 为什么单独建：页面原先只调 `useOrderLifecycleSummary` 拿订单总数，
 * 却把变更记录写成「0 条」——端点明明有数据，属「有服务有数据但缺端面」。
 * 本 hook 只做取数与字段整理，不改页面结构。
 */
import {useEffect, useState} from 'react';

export interface OrderChangeRecord {
  id: string;
  orderNo: string;
  customerName: string;
  originalDeliveryDate: string;
  changedDeliveryDate: string;
  reason: string;
  status: string;
  requestedAt: string;
  requestedBy: string;
  requestedByCode: string;
  customerOrderNo: string;
}

interface State {
  items: OrderChangeRecord[];
  total: number;
  loading: boolean;
  error: string | null;
}

/** 状态码转业务可读文案；未知码显示原码（纪律：无字典显示原码并标注）。 */
const STATUS_LABEL: Record<string, string> = {
  RECORDED: '已登记',
  PENDING: '待批',
  APPROVED: '已批准',
  REJECTED: '已驳回',
  CLOSED: '已关闭',
  REOPENED: '已重开',
};

export const changeStatusLabel = (code: string): string => STATUS_LABEL[code] ?? `${code}（无字典）`;

export function useOrderChangeRecords(): State {
  const [state, setState] = useState<State>({items: [], total: 0, loading: true, error: null});

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/orderChangeScope')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (!alive) return;
        const items: OrderChangeRecord[] = (Array.isArray(json?.items) ? json.items : []).map((x: any) => ({
          id: String(x.id ?? ''),
          orderNo: x.orderNo ?? '',
          customerName: x.customerName ?? '',
          originalDeliveryDate: x.originalDeliveryDate ?? '',
          changedDeliveryDate: x.changedDeliveryDate ?? '',
          reason: x.reason ?? '',
          status: x.status ?? '',
          requestedAt: x.requestedAt ?? '',
          requestedBy: x.requestedBy ?? '',
          requestedByCode: x.requestedByCode ?? '',
          customerOrderNo: x.customerOrderNo ?? '',
        }));
        setState({items, total: Number(json?.total ?? items.length), loading: false, error: null});
      })
      .catch((err) => {
        if (!alive) return;
        setState({items: [], total: 0, loading: false, error: String(err?.message ?? err)});
      });
    return () => { alive = false; };
  }, []);

  return state;
}
