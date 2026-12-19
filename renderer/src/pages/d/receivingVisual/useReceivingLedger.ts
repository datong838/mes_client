// useReceivingLedger.ts —— N28 · WH-01 暂收实收与计价
// 只读接真端点 /api/tnet/page/receiving-summary（收货单 4,610 张、明细 9,808 行、批次 6,413 个）
// 与 /api/tnet/page/material-inbound-list（4,610 张、金额 198,410,174.31、退货 4 单；
// 缺价队列 = amount 为 0 的行，当前 0 条）。只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface ReceivingInboundRow {
  inboundNo: string;
  supplierName: string;
  receivedOn: string;
  amount: number;
  lineCount: number;
  isReturn: boolean;
}

export interface ReceivingLedgerState {
  loading: boolean;
  error: string;
  receipts: number;
  receiptLines: number;
  lots: number;
  purchaseOrders: number;
  inboundTotal: number;
  amountTotal: number;
  returnCount: number;
  unpriced: number;
  rows: ReceivingInboundRow[];
}

const EMPTY: ReceivingLedgerState = {
  loading: true,
  error: '',
  receipts: 0,
  receiptLines: 0,
  lots: 0,
  purchaseOrders: 0,
  inboundTotal: 0,
  amountTotal: 0,
  returnCount: 0,
  unpriced: 0,
  rows: [],
};

export function describeReceivingLedger(s: ReceivingLedgerState): string {
  if (s.loading) return '正在核对现有收货记录…';
  if (s.error) return `收货记录读取失败：${s.error}`;
  return `当前系统内可查收货单 ${s.receipts.toLocaleString('zh-CN')} 张、明细 ${s.receiptLines.toLocaleString('zh-CN')} 行、批次 ${s.lots.toLocaleString('zh-CN')} 个；`
    + `入库单 ${s.inboundTotal.toLocaleString('zh-CN')} 张（金额 ${s.amountTotal.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 元、退货 ${s.returnCount} 单）；待定价 ${s.unpriced} 笔。`;
}

export function useReceivingLedger(): ReceivingLedgerState {
  const [s, setS] = useState<ReceivingLedgerState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([get('/api/tnet/page/receiving-summary'), get('/api/tnet/page/material-inbound-list?pageSize=6')])
      .then(([a, b]: any[]) => {
        if (!alive) return;
        const sm = a?.summary ?? {};
        const items = Array.isArray(b?.items) ? b.items : [];
        setS({
          loading: false,
          error: '',
          receipts: Number(sm.receipts ?? 0),
          receiptLines: Number(sm.receiptLines ?? 0),
          lots: Number(sm.lots ?? 0),
          purchaseOrders: Number(sm.purchaseOrders ?? 0),
          inboundTotal: Number(b?.total ?? 0),
          amountTotal: Number(b?.amountTotal ?? 0),
          returnCount: Number(b?.returnCount ?? 0),
          unpriced: items.filter((x: any) => Number(x?.amount ?? 0) === 0).length,
          rows: items.map((r: any) => ({
            inboundNo: String(r?.inboundNo ?? ''),
            supplierName: String(r?.supplierName ?? ''),
            receivedOn: String(r?.receivedOn ?? ''),
            amount: Number(r?.amount ?? 0),
            lineCount: Number(r?.lineCount ?? 0),
            isReturn: Boolean(r?.isReturn),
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
