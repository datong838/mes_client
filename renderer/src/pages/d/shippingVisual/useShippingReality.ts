// useShippingReality.ts —— 发货通知的真数底（2026-12-11 Q74）
//
// 页面原来整套是合成会话（通知 100 kg / 交期 2026-10-30 / 库存 100 / 预约 100 / 客户「华源制造」/
// 订单 XS-2026-020）。这里读真端点 page/shipping-notice-reality：
//   delivery_notice / 通知行 / 关闭 / 承接 / 变更 全 0 行 → 编制/批准/关闭/承接都没有前置原件；
//   delivery 21,063 张、delivery_line 55,007 行 → 真实发货单可查看；
//   inventory_balance 1 行 0 量、预约 0 → 任何正数出库都必须被拒。
import { useEffect, useState } from 'react';

export interface ShippingReality {
  loading: boolean;
  error: string;
  noticeAvailable: boolean;
  reason: string;
  summary: Record<string, any>;
  latest: any;
}

const EMPTY: ShippingReality = { loading: true, error: '', noticeAvailable: false, reason: '', summary: {}, latest: null };

export function useShippingReality(): ShippingReality {
  const [s, setS] = useState<ShippingReality>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/shipping-notice-reality', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        setS({
          loading: false, error: '',
          noticeAvailable: d?.noticeAvailable === true,
          reason: String(d?.reason || ''),
          summary: d?.summary ?? {},
          latest: d?.latestDelivery ?? null,
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
