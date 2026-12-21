// useProcurementLedger.ts —— N38 · BUY-01 需求与报价核准
// 只读接真端点 /api/tnet/procurement/requests（采购申请 4,069 张，legacy.full.cljhcgdml）
// 与 /api/tnet/procurement/lines（申请明细 9,209 行）。只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface ProcurementRequestLine {
  id: string;
  materialCode: string;
  materialName: string;
  quantity: number;
  receivedQty: number;
  unit: string;
  unitPrice: number;
  remark: string;
}

export interface ProcurementRequestRow {
  id: string;
  requestNo: string;
  title: string;
  applicant: string;
  status: string;
  createdAt: string;
  amount: number;
  lines: ProcurementRequestLine[];
}

export interface ProcurementLinesRow {
  id: string;
  sku: string;
  name: string;
  quantity: number;
  unit: string;
  supplier: string;
  status: string;
  orderNo: string;
}

export interface ProcurementLedgerState {
  loading: boolean;
  error: string;
  requestsTotal: number;
  linesTotal: number;
  requests: ProcurementRequestRow[];
  lines: ProcurementLinesRow[];
  source: string;
}

const EMPTY: ProcurementLedgerState = {
  loading: true,
  error: '',
  requestsTotal: 0,
  linesTotal: 0,
  requests: [],
  lines: [],
  source: '',
};

export function describeProcurementLedger(s: ProcurementLedgerState): string {
  if (s.loading) return '正在核对采购需求与报价真数据…';
  if (s.error) return `采购需求与报价读取失败：${s.error}`;
  return `采购申请 ${s.requestsTotal.toLocaleString('zh-CN')} 张（${s.source || '老库'}）、申请明细 ${s.linesTotal.toLocaleString('zh-CN')} 行。`;
}

export function useProcurementLedger(): ProcurementLedgerState {
  const [s, setS] = useState<ProcurementLedgerState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([get('/api/tnet/procurement/requests?pageSize=4'), get('/api/tnet/procurement/lines?pageSize=4')])
      .then(([a, b]: any[]) => {
        if (!alive) return;
        const reqs = Array.isArray(a?.items) ? a.items : [];
        const lns = Array.isArray(b?.items) ? b.items : [];
        setS({
          loading: false,
          error: '',
          requestsTotal: Number(a?.total ?? 0),
          linesTotal: Number(b?.total ?? 0),
          source: String(a?.source ?? ''),
          requests: reqs.map((r: any) => ({
            id: String(r?.id ?? ''),
            requestNo: String(r?.requestNo ?? ''),
            title: String(r?.title ?? ''),
            applicant: String(r?.applicant ?? ''),
            status: String(r?.status ?? ''),
            createdAt: String(r?.createdAt ?? ''),
            amount: Number(r?.amount ?? 0),
            lines: (Array.isArray(r?.lines) ? r.lines : []).map((l: any) => ({
              id: String(l?.id ?? ''),
              materialCode: String(l?.materialCode ?? ''),
              materialName: String(l?.materialName ?? ''),
              quantity: Number(l?.quantity ?? 0),
              receivedQty: Number(l?.receivedQty ?? 0),
              unit: String(l?.unit ?? ''),
              unitPrice: Number(l?.unitPrice ?? 0),
              remark: String(l?.remark ?? ''),
            })),
          })),
          lines: lns.map((r: any) => ({
            id: String(r?.id ?? ''),
            sku: String(r?.sku ?? ''),
            name: String(r?.name ?? ''),
            quantity: Number(r?.quantity ?? 0),
            unit: String(r?.unit ?? ''),
            supplier: String(r?.supplier ?? ''),
            status: String(r?.status ?? ''),
            orderNo: String(r?.orderNo ?? ''),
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
