// useSettlementSources.ts —— 结算来源 8 类的真源读取（F14 · 2026-12-12）
//
// 唯一数据入口：GET /api/tnet/page/settlement-sources
//   5 类有真行：receipt 9,804 行（老库 clrkdnr，扣掉 4 张实退）/ delivery 55,007 行（新库 delivery_line）/
//              subcontract 1,985 行（老库 outDoRkdCata，无单价无单位）/ sales_return 2,062 行 /
//              purchase_return 4 行
//   3 类无承载：transport / allowance / financial_adjustment → blocked，不给行、不渲染量价表
// historyComplete 一律 false：老库没有「某来源行已结算多少」的回指表，新库 trade_settlement 0 行。
// 所以本模块只提供"真行"，不提供"可结余量"——余量由 available() 显式抛「历史全集未采齐」。
import { useEffect, useState } from 'react';

export interface SourceRow {
  id: string;
  docNo: string | null;
  docDate: string | null;
  partnerCode: string | null;
  partnerName: string | null;
  itemCode: string | null;
  itemName: string | null;
  quantity: string | null;
  uomId: string | null;
  uomCode: string | null;
  uomName: string | null;
  unitPrice: string | null;
  taxRate: string | null;
  amount: string | null;
  taxAmount: string | null;
  version: string | null;
  versionKind: 'row_version' | 'content_hash';
}

export interface SourceKindMeta {
  kind: string;
  label: string;
  direction: 'payable' | 'receivable' | '';
  truth: 'legacy' | 'new' | '';
  ready: boolean;
  total: number;
  blockedReason: string;
  missing: string[];
  note: string;
}

export interface SourceEvidence {
  goodsReceipts: number;
  goodsReceiptLines: number;
  goodsReceiptLinesPriced: number;
  subcontractReceipts: number;
  deliveries: number;
  deliveryLines: number;
  deliveryLinesPriced: number;
  settlements: number;
  allocations: number;
}

export interface KindList {
  loading: boolean;
  error: string;
  kinds: SourceKindMeta[];
  evidence: SourceEvidence | null;
  historyComplete: boolean;
  note: string;
}

export interface KindRows {
  loading: boolean;
  error: string;
  label: string;
  total: number;
  rows: SourceRow[];
  blockedReason: string;
  missing: string[];
  note: string;
  uomOrigin: string;
  partnerOrigin: string;
  historyComplete: boolean;
}

const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');
export const fmtCount = fmt;

const BASE = '/api/tnet/page/settlement-sources';
const getJson = async (url: string): Promise<any> => {
  const r = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
};

export function useSettlementSourceKinds(): KindList {
  const [s, setS] = useState<KindList>({ loading: true, error: '', kinds: [], evidence: null, historyComplete: false, note: '' });
  useEffect(() => {
    let alive = true;
    getJson(BASE)
      .then((d: any) => {
        if (!alive) return;
        setS({
          loading: false,
          error: '',
          kinds: Array.isArray(d?.kinds) ? d.kinds : [],
          evidence: d?.evidence ?? null,
          historyComplete: d?.historyComplete === true,
          note: String(d?.note || ''),
        });
      })
      .catch((e: any) => { if (alive) setS({ loading: false, error: String(e?.message || e), kinds: [], evidence: null, historyComplete: false, note: '' }); });
    return () => { alive = false; };
  }, []);
  return s;
}

export function useSettlementSourceRows(kind: string, limit = 20): KindRows {
  const [s, setS] = useState<KindRows>({ loading: false, error: '', label: '', total: 0, rows: [], blockedReason: '', missing: [], note: '', uomOrigin: '', partnerOrigin: '', historyComplete: false });
  useEffect(() => {
    if (!kind) return;
    let alive = true;
    setS((v) => ({ ...v, loading: true, error: '' }));
    getJson(`${BASE}?kind=${encodeURIComponent(kind)}&limit=${limit}`)
      .then((d: any) => {
        if (!alive) return;
        setS({
          loading: false,
          error: '',
          label: String(d?.label || ''),
          total: Number(d?.total || 0),
          rows: Array.isArray(d?.rows) ? d.rows : [],
          blockedReason: String(d?.blockedReason || ''),
          missing: Array.isArray(d?.missing) ? d.missing : [],
          note: String(d?.note || ''),
          uomOrigin: String(d?.uomOrigin || ''),
          partnerOrigin: String(d?.partnerOrigin || ''),
          historyComplete: d?.historyComplete === true,
        });
      })
      .catch((e: any) => { if (alive) setS((v) => ({ ...v, loading: false, error: String(e?.message || e), rows: [] })); });
    return () => { alive = false; };
  }, [kind, limit]);
  return s;
}

/** 页面顶部一句话口径（真数，不写死）。 */
export function describeSettlementSources(l: KindList): string {
  if (l.loading) return '正在核对现有数据结算来源…';
  if (l.error) return `结算来源读取失败：${l.error}`;
  const on = l.kinds.filter((k) => k.ready);
  const off = l.kinds.filter((k) => !k.ready);
  const e = l.evidence;
  return `现有数据 8 类来源：${on.length} 类有真行（${on.map((k) => `${k.label} ${fmt(k.total)}`).join('、')}），`
    + `${off.length} 类无承载单据（${off.map((k) => k.label).join('、')}）；`
    + (e ? `采购承接 ${fmt(e.goodsReceipts)}/${fmt(e.goodsReceiptLines)} 行但单价可用 ${fmt(e.goodsReceiptLinesPriced)} 行，`
      + `发货承接 ${fmt(e.deliveries)}/${fmt(e.deliveryLines)} 行、单价可用 ${fmt(e.deliveryLinesPriced)} 行，`
      + `委托回收承接 ${fmt(e.subcontractReceipts)} 行；` : '')
    + `结算单 ${fmt(e?.settlements ?? 0)} 张、结算分摊 ${fmt(e?.allocations ?? 0)} 条 → 已结算历史无源，可结余量不可算。`;
}
