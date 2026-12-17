// useSubcontractLedger.ts —— N40 · BUY-03 委外协议与交接
// 只读接真端点 /api/tnet/page/subcontract-bill（委外加工单 1,296 张、明细 6,134 行、
// 金额 144,649,613.30 元）、/api/tnet/page/subcontract-journey（委外单 2,029 张）、
// /api/tnet/subcontract/dispatch/list（发出单 1,697 张）。只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface SubcontractBillRow {
  billNo: string;
  customerName: string;
  billDate: string;
  amount: number;
  lineCount: number;
}

export interface SubcontractDispatchRow {
  id: string;
  orderNo: string;
  supplierName: string;
  productName: string;
  quantity: number;
  issuedWeightKg: number;
  receivedWeightKg: number;
  status: string;
}

export interface SubcontractLedgerState {
  loading: boolean;
  error: string;
  bills: number;
  detailLines: number;
  amountTotal: number;
  customerCount: number;
  journeyTotal: number;
  journeyQty: number;
  dispatchTotal: number;
  billRows: SubcontractBillRow[];
  dispatchRows: SubcontractDispatchRow[];
}

const EMPTY: SubcontractLedgerState = {
  loading: true,
  error: '',
  bills: 0,
  detailLines: 0,
  amountTotal: 0,
  customerCount: 0,
  journeyTotal: 0,
  journeyQty: 0,
  dispatchTotal: 0,
  billRows: [],
  dispatchRows: [],
};

export function describeSubcontractLedger(s: SubcontractLedgerState): string {
  if (s.loading) return '正在核对委外协议与交接真数据…';
  if (s.error) return `委外协议与交接读取失败：${s.error}`;
  return `委外加工单 ${s.bills.toLocaleString('zh-CN')} 张（明细 ${s.detailLines.toLocaleString('zh-CN')} 行、金额 ${s.amountTotal.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 元）；`
    + `委外单 ${s.journeyTotal.toLocaleString('zh-CN')} 张；发出单 ${s.dispatchTotal.toLocaleString('zh-CN')} 张。`;
}

export function useSubcontractLedger(): SubcontractLedgerState {
  const [s, setS] = useState<SubcontractLedgerState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([
      get('/api/tnet/page/subcontract-bill?pageSize=4'),
      get('/api/tnet/page/subcontract-journey?pageSize=1'),
      get('/api/tnet/subcontract/dispatch/list?pageSize=4'),
    ])
      .then(([a, b, c]: any[]) => {
        if (!alive) return;
        const sm = a?.summary ?? {};
        const bills = Array.isArray(a?.items) ? a.items : [];
        const disp = Array.isArray(c?.items) ? c.items : [];
        setS({
          loading: false,
          error: '',
          bills: Number(sm.bills ?? 0),
          detailLines: Number(sm.detailLines ?? 0),
          amountTotal: Number(sm.amountTotal ?? 0),
          customerCount: Number(sm.customerCount ?? 0),
          journeyTotal: Number(b?.total ?? 0),
          journeyQty: Number(b?.totalQty ?? 0),
          dispatchTotal: Number(c?.total ?? 0),
          billRows: bills.map((r: any) => ({
            billNo: String(r?.billNo ?? ''),
            customerName: String(r?.customerName ?? ''),
            billDate: String(r?.billDate ?? ''),
            amount: Number(r?.amount ?? 0),
            lineCount: Number(r?.lineCount ?? 0),
          })),
          dispatchRows: disp.map((r: any) => ({
            id: String(r?.id ?? ''),
            orderNo: String(r?.orderNo ?? ''),
            supplierName: String(r?.supplierName ?? ''),
            productName: String(r?.productName ?? ''),
            quantity: Number(r?.quantity ?? 0),
            issuedWeightKg: Number(r?.issuedWeightKg ?? 0),
            receivedWeightKg: Number(r?.receivedWeightKg ?? 0),
            status: String(r?.status ?? ''),
          })),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
