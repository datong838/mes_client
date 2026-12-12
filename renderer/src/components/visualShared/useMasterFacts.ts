// useMasterFacts.ts —— 客户 / 物料 / 单位真源（2026-12-12 F19）
//
// 真源：GET /api/tnet/page/spec-masters
// 实测（pageSize=1 的 summary）：partners 648 / items 6,317（active）/ uoms 52
//   （单位表 53 行，过滤 1 条 LEGACY 迁移占位）。
// 纪律：只搬端点真行；loading 时不冒充"没有主数据"，读取失败时如实报错，不用空数组把失败洗成空态。
import { useEffect, useState } from 'react';

const API = '/api/tnet/page/spec-masters';

export interface MasterPartner { id: string; code: string; name: string }
export interface MasterItem { id: string; code: string; name: string; primaryUomId?: string | null }
export interface MasterUom { id: string; code: string; name: string; dimension?: string }

export interface MasterFacts {
  loading: boolean;
  error: string;
  partners: MasterPartner[];
  items: MasterItem[];
  uoms: MasterUom[];
  summary: Record<string, number>;
}

const rows = (v: unknown): any[] => {
  if (Array.isArray(v)) return v;
  if (v && typeof v === 'object' && Array.isArray((v as any).items)) return (v as any).items;
  return [];
};

export function useMasterFacts(): MasterFacts {
  const [s, setS] = useState<MasterFacts>({loading: true, error: '', partners: [], items: [], uoms: [], summary: {}});
  useEffect(() => {
    let alive = true;
    fetch(API, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        setS({
          loading: false, error: '',
          partners: rows(d?.partners).map((x) => ({id: String(x.id ?? ''), code: String(x.code ?? ''), name: String(x.name ?? '')})),
          items: rows(d?.items).map((x) => ({id: String(x.id ?? ''), code: String(x.code ?? ''), name: String(x.name ?? ''), primaryUomId: x.primaryUomId ?? null})),
          uoms: rows(d?.uoms).map((x) => ({id: String(x.id ?? ''), code: String(x.code ?? ''), name: String(x.name ?? ''), dimension: String(x.dimension ?? '')})),
          summary: d?.summary ?? {},
        });
      })
      .catch((e: any) => { if (alive) setS((p) => ({...p, loading: false, error: String(e?.message || e)})); });
    return () => { alive = false; };
  }, []);
  return s;
}
