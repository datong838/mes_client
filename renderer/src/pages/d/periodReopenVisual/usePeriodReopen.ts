/**
 * 期间重开 —— 真实数据（2026-12-10）
 *
 * 来源：GET /api/tnet/page/periodReopen —— 会计期间主数据 kjqj **84 个期间**
 *   字段：periodLabel / startDate / endDate / closed / countLines / countQty / countAmount / receiptOrders / status
 *
 * **先说清为什么没有「封存期间可重开」**（服务端 note 已写明）：
 *   老库 jz（结账标志）84 个期间**全部为 0 —— 从来没有结过账**，
 *   所以「反结账 / 重开」在老库里没有对象；重开申请单、后续核算单老库也没有对应表。
 *   这不是页面缺数据，是业务上还没发生过结账这件事。
 */
import { useEffect, useState } from 'react';

export interface PeriodRow {
  period: string;
  periodLabel: string;
  startDate: string;
  endDate: string;
  closed: boolean;
  countLines: number;
  countQty: number;
  countAmount: number;
  receiptOrders: number;
  status: string;
}

export interface PeriodSummary {
  total: number;
  closedCount: number;
  withCountLines: number;
  latest: PeriodRow | null;
  earliest: PeriodRow | null;
}

const EMPTY: PeriodSummary = { total: 0, closedCount: 0, withCountLines: 0, latest: null, earliest: null };

export function usePeriodReopen() {
  const [summary, setSummary] = useState<PeriodSummary>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch('/api/tnet/page/periodReopen?pageSize=200')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        const rows = (d?.items || []) as PeriodRow[];
        const sorted = rows.slice().sort((a, b) => (a.period < b.period ? 1 : -1));
        setSummary({
          total: rows.length,
          closedCount: rows.filter((x) => x.closed).length,
          withCountLines: rows.filter((x) => Number(x.countLines || 0) > 0).length,
          latest: sorted[0] || null,
          earliest: sorted[sorted.length - 1] || null,
        });
      })
      .catch((e: any) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  return { summary, loading, error };
}
