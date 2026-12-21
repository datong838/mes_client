// useInventoryLots.ts —— N29 · WH-02 库存作业与领退
// 只读接真端点 /api/tnet/page/inventory-lots（材料批次 6,413 个、匹配 6,413、异常 0）
// 与 /api/tnet/page/inventory-summary（余额 1 行 LEGACY 占位、维度余额 0、老库出库 8,482 张）。
// 只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface InventoryLotRow {
  lotNo: string;
  itemCode: string;
  itemName: string;
  qualityStatus: string;
  heatNo: string;
  createdOn: string;
}

export interface InventoryLotsState {
  loading: boolean;
  error: string;
  total: number;
  matched: number;
  abnormal: number;
  rows: InventoryLotRow[];
  balances: number;
  dimensionBalances: number;
  legacyOutboundOrders: number;
  legacyOutboundLines: number;
  txnRows: number;
}

const EMPTY: InventoryLotsState = {
  loading: true,
  error: '',
  total: 0,
  matched: 0,
  abnormal: 0,
  rows: [],
  balances: 0,
  dimensionBalances: 0,
  legacyOutboundOrders: 0,
  legacyOutboundLines: 0,
  txnRows: 0,
};

export function describeInventoryLots(s: InventoryLotsState): string {
  if (s.loading) return '正在核对现有库存批次…';
  if (s.error) return `库存批次读取失败：${s.error}`;
  return `当前系统内可查材料批次 ${s.total.toLocaleString('zh-CN')} 个（匹配 ${s.matched.toLocaleString('zh-CN')}、异常 ${s.abnormal}）；`
    + `库存余额记录 ${s.balances} 条（历史记录）、维度余额 ${s.dimensionBalances} 条；`
    + `历史出库 ${s.legacyOutboundOrders.toLocaleString('zh-CN')} 张（明细 ${s.legacyOutboundLines.toLocaleString('zh-CN')} 行、流水 ${s.txnRows.toLocaleString('zh-CN')} 行）。`;
}

export function useInventoryLots(): InventoryLotsState {
  const [s, setS] = useState<InventoryLotsState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([get('/api/tnet/page/inventory-lots?pageSize=6'), get('/api/tnet/page/inventory-summary')])
      .then(([a, b]: any[]) => {
        if (!alive) return;
        const lots = Array.isArray(a?.lots) ? a.lots : [];
        const sm = b?.summary ?? {};
        const gap = a?.gap ?? {};
        setS({
          loading: false,
          error: '',
          total: Number(a?.total ?? 0),
          matched: Number(a?.matched ?? 0),
          abnormal: Number(a?.abnormal ?? 0),
          rows: lots.map((r: any) => ({
            lotNo: String(r?.lotNo ?? ''),
            itemCode: String(r?.itemCode ?? ''),
            itemName: String(r?.itemName ?? ''),
            qualityStatus: String(r?.qualityStatus ?? ''),
            heatNo: String(r?.heatNo ?? ''),
            createdOn: String(r?.createdOn ?? ''),
          })),
          balances: Number(sm.balances ?? 0),
          dimensionBalances: Number(sm.dimensionBalances ?? 0),
          legacyOutboundOrders: Number(sm.legacyOutboundOrders ?? 0),
          legacyOutboundLines: Number(sm.legacyOutboundLines ?? 0),
          txnRows: Number(gap.txnRows ?? 0),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
