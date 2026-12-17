// useTransportDeliverySummary.ts —— 运输、签收、退回与费用页的真实口径（2026-12-10 Q44）
//
// 页面 0 次请求：运输单、签收、退回与运费全来自 TransportDeliveryWorkspace + financeReturnModel 的本地对照编号（未落库）。
// 库里真实情况见 page/transport-delivery-summary：
//   发货单 7,359 / 明细 31,661 / 流水 44,176 是真的；
//   而 pick 余额 0、运费费用申请 0 —— 运输与签收环节没有记录。
import { useEffect, useState } from 'react';

export interface TransportDeliverySummary {
  loading: boolean;
  error: string;
  pickBalances: number;
  freightApplications: number;
  shipments: number;
  shipmentLines: number;
  shipmentFlows: number;
}

const EMPTY: TransportDeliverySummary = {
  loading: true, error: '', pickBalances: 0, freightApplications: 0,
  shipments: 0, shipmentLines: 0, shipmentFlows: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function describeTransportDelivery(s: TransportDeliverySummary): string {
  if (s.loading) return '正在核对库里发货与运输记录…';
  if (s.error) return `发货与运输记录读取失败：${s.error}`;
  return `现有数据：现有发货单 ${fmt(s.shipments)} 张（明细 ${fmt(s.shipmentLines)} 行、流水 ${fmt(s.shipmentFlows)} 条）；`
    + `而运输单 ${fmt(s.pickBalances)} 条、运费费用申请 ${fmt(s.freightApplications)} 条 —— `
    + `货发出去了，运输与签收环节没有记录。`;
}

export function useTransportDeliverySummary(): TransportDeliverySummary {
  const [s, setS] = useState<TransportDeliverySummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/transport-delivery-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          pickBalances: n(x.pickBalances), freightApplications: n(x.freightApplications),
          shipments: n(x.shipments), shipmentLines: n(x.shipmentLines),
          shipmentFlows: n(x.shipmentFlows),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
