// useTransportReality.ts —— 运输/退回/费用与回款的真数底（2026-12-11 Q75 后半）
//
// 页面原来整套是合成会话（装载 100 / 卸货 90 / 拒收 30 / 短少 10；退回许可 RETURN-AUTH；
// 拒收原件 R001—R020 返 20 件；运费 150 减 50；payee / 法人编号全是编的）。
// 真库实测：return_authorization 0、真退货单 0（sales_return 仅 1 条 LEGACY 锚点）、return_fulfillment 0、
// transport_delivery 0、transport_freight_expense_application 0、expense_document 0、payment 0
// → 退回与费用两侧都没有前置原件；真实可查的只有发货单 21,063 张。
import { useEffect, useState } from 'react';

export interface TransportReality {
  loading: boolean;
  error: string;
  available: boolean;
  reason: string;
  summary: Record<string, number>;
}

const EMPTY: TransportReality = { loading: true, error: '', available: false, reason: '', summary: {} };

export function useTransportReality(): TransportReality {
  const [s, setS] = useState<TransportReality>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/transport-return-reality', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        setS({
          loading: false, error: '',
          available: d?.available === true,
          reason: String(d?.reason || ''),
          summary: d?.summary ?? {},
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
