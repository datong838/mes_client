// useSalesSettlementSummary.ts —— 销售结算页的真实口径（2026-12-10 Q39）
//
// 页面 0 次请求：结算案例、价税来源、客户证据、允许决定与回执全来自其四个 CasePanel 的本地对照编号（未落库）。
// 库里真实情况见 page/sales-settlement-summary：
//   新结算 trade_settlement / settlement_allocation 全 0；老结算单只有 2 张（明细 16）；
//   但订单 31,734、销售账单明细 102,699、付款明细 8,531、回款 1,601 是真的。
import { useEffect, useState } from 'react';

export interface SalesSettlementSummary {
  loading: boolean;
  error: string;
  settlements: number;
  allocations: number;
  orders: number;
  orderLines: number;
  legacySettlements: number;
  legacySettlementLines: number;
  billLines: number;
  paymentRows: number;
  receipts: number;
  receiptHonours: number;
  legalEntityName: string;
}

const EMPTY: SalesSettlementSummary = {
  loading: true, error: '', settlements: 0, allocations: 0, orders: 0, orderLines: 0,
  legacySettlements: 0, legacySettlementLines: 0, billLines: 0, paymentRows: 0,
  receipts: 0, receiptHonours: 0, legalEntityName: '',
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function describeSalesSettlement(s: SalesSettlementSummary): string {
  if (s.loading) return '正在核对库里销售结算与开票来源…';
  if (s.error) return `销售结算记录读取失败：${s.error}`;
  return `现有数据：新结算单 ${fmt(s.settlements)} 张、结算分摊 ${fmt(s.allocations)} 条；`
    + `现有系统销售结算单只有 ${fmt(s.legacySettlements)} 张（明细 ${fmt(s.legacySettlementLines)} 行）；`
    + `底数是真的：订单 ${fmt(s.orders)}（明细 ${fmt(s.orderLines)}）、销售账单明细 ${fmt(s.billLines)}、`
    + `付款明细 ${fmt(s.paymentRows)}、回款 ${fmt(s.receipts)}、回款承兑明细 ${fmt(s.receiptHonours)}。`;
}

export function useSalesSettlementSummary(): SalesSettlementSummary {
  const [s, setS] = useState<SalesSettlementSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/sales-settlement-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          settlements: n(x.settlements), allocations: n(x.allocations), orders: n(x.orders),
          orderLines: n(x.orderLines), legacySettlements: n(x.legacySettlements),
          legacySettlementLines: n(x.legacySettlementLines), billLines: n(x.billLines),
          paymentRows: n(x.paymentRows), receipts: n(x.receipts), receiptHonours: n(x.receiptHonours), legalEntityName: String(x.legalEntityName || ''),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
