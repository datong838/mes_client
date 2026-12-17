// usePeriodReopen.ts —— N42 · FIN-06 期间结账与受控更正
// 接真端点 /api/tnet/page/periodReopen（老库 kjqj 84 个会计期间 202101–202712，
// 结账标志 jz 全 0；盘点行/入库单真数，两者月份区间不相交）。只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface PeriodReopenRow {
  period: string;
  periodLabel: string;
  year: string;
  startDate: string;
  endDate: string;
  closed: boolean;
  countLines: number;
  countQty: number;
  countAmount: number;
  receiptOrders: number;
  receiptAmount: number;
  status: string;
}

export interface PeriodReopenSummary {
  periods: number;
  closedPeriods: number;
  countPeriods: number;
  receiptPeriods: number;
  countLines: number;
  countAmount: number;
  receiptOrders: number;
  receiptAmount: number;
  receiptWithoutCount: number;
  periodRange: string;
}

export interface PeriodReopenState {
  loading: boolean;
  error: string;
  summary: PeriodReopenSummary | null;
  rows: PeriodReopenRow[];
  note: string;
  total: number;
}

const EMPTY: PeriodReopenState = {
  loading: true,
  error: '',
  summary: null,
  rows: [],
  note: '',
  total: 0,
};

/** 一句话口径：期间段、已结账数、盘点/入库真数。 */
export function describePeriodReopen(s: PeriodReopenState): string {
  if (s.loading) return '正在核对库内会计期间与盘点、入库真数…';
  if (s.error) return `会计期间读取失败：${s.error}`;
  const m = s.summary;
  if (!m) return '未取到会计期间汇总。';
  return `现有系统会计期间 ${m.periods} 个（${m.periodRange}），结账标志已结账 ${m.closedPeriods} 个；`
    + `盘点 ${m.countPeriods} 个期间共 ${m.countLines} 行（金额 ${m.countAmount} 元），`
    + `入库 ${m.receiptPeriods} 个期间共 ${m.receiptOrders} 单（${m.receiptAmount} 元）；`
    + `有入库无盘点的期间 ${m.receiptWithoutCount} 个。`;
}

export function usePeriodReopen(): PeriodReopenState {
  const [s, setS] = useState<PeriodReopenState>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/periodReopen?pageSize=84', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const sm = d?.summary ?? null;
        const items = Array.isArray(d?.items) ? d.items : [];
        setS({
          loading: false,
          error: '',
          summary: sm
            ? {
                periods: Number(sm.periods ?? 0),
                closedPeriods: Number(sm.closedPeriods ?? 0),
                countPeriods: Number(sm.countPeriods ?? 0),
                receiptPeriods: Number(sm.receiptPeriods ?? 0),
                countLines: Number(sm.countLines ?? 0),
                countAmount: Number(sm.countAmount ?? 0),
                receiptOrders: Number(sm.receiptOrders ?? 0),
                receiptAmount: Number(sm.receiptAmount ?? 0),
                receiptWithoutCount: Number(sm.receiptWithoutCount ?? 0),
                periodRange: String(sm.periodRange ?? ''),
              }
            : null,
          rows: items.map((r: any) => ({
            period: String(r?.period ?? ''),
            periodLabel: String(r?.periodLabel ?? ''),
            year: String(r?.year ?? ''),
            startDate: String(r?.startDate ?? ''),
            endDate: String(r?.endDate ?? ''),
            closed: Boolean(r?.closed),
            countLines: Number(r?.countLines ?? 0),
            countQty: Number(r?.countQty ?? 0),
            countAmount: Number(r?.countAmount ?? 0),
            receiptOrders: Number(r?.receiptOrders ?? 0),
            receiptAmount: Number(r?.receiptAmount ?? 0),
            status: String(r?.status ?? ''),
          })),
          note: String(d?.note ?? ''),
          total: Number(d?.total ?? 0),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}

/** 只读对照：只挑有盘点或入库真数的期间行（有效期间），避免 84 行全铺。 */
export function activePeriodRows(s: PeriodReopenState): PeriodReopenRow[] {
  return s.rows.filter((r) => r.countLines > 0 || r.receiptOrders > 0);
}
