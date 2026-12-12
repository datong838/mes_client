// 真实规格主档（2026-12-11 R1）
// 原来这里只取「老库有多少条产品规格」做页头规模参照，工作区仍跑本地模型；
// R1 起把五类基础主档里能落真的三类开出来：单位（uom 52）、物料（item 6,317）、客户（business_partner 648），
// 外加真可用换算（from<>to 且 factor<>0 共 17 条）。参数定义 0 行、图纸 2 份 → 空态。
// 数据来源：GET /api/tnet/page/spec-masters
const MASTERS_API = '/api/tnet/page/spec-masters';
const SPEC_API = '/api/tnet/page/productSpecification';

export interface SpecMasterSummary {
  loading: boolean;
  total: number;
  error: string;
}

export interface UomRow {
  id: string;
  code: string;
  name: string;
  dimension: string;
  scaleDigits: string;
  version: string;
}

export interface ItemRow {
  id: string;
  code: string;
  name: string;
  itemKind: string;
  categoryCode: string | null;
  primaryUomId: string | null;
  trackingMode: string;
}

export interface PartnerRow {
  id: string;
  code: string;
  name: string;
}

export interface ConversionRow {
  id: string;
  itemId: string | null;
  itemCode: string | null;
  itemName: string | null;
  fromCode: string;
  toCode: string;
  factor: string;
  basis: string;
  validFrom: string | null;
}

export interface SpecMastersState {
  loading: boolean;
  error: string;
  uoms: UomRow[];
  items: ItemRow[];
  partners: PartnerRow[];
  conversions: ConversionRow[];
  summary: {
    uoms: number;
    items: number;
    productSpecs: number;
    specRevisions: number;
    partners: number;
    conversions: number;
    parameterDefinitions: number;
    documents: number;
  };
}

import {useEffect, useState} from 'react';

export function useSpecMasterSummary(): SpecMasterSummary {
  const [state, setState] = useState<SpecMasterSummary>({loading: true, total: 0, error: ''});
  useEffect(() => {
    let alive = true;
    fetch(`${SPEC_API}?pageSize=1`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => { if (alive) setState({loading: false, total: Number(d.total || 0), error: ''}); })
      .catch((e: any) => { if (alive) setState({loading: false, total: 0, error: String(e.message || e)}); });
    return () => { alive = false; };
  }, []);
  return state;
}

const EMPTY: SpecMastersState = {
  loading: true,
  error: '',
  uoms: [],
  items: [],
  partners: [],
  conversions: [],
  summary: {
    uoms: 0, items: 0, productSpecs: 0, specRevisions: 0,
    partners: 0, conversions: 0, parameterDefinitions: 0, documents: 0,
  },
};

export function useSpecMasters(): SpecMastersState {
  const [state, setState] = useState<SpecMastersState>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch(`${MASTERS_API}?pageSize=200`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        setState({
          loading: false,
          error: '',
          uoms: Array.isArray(d.uoms) ? d.uoms : [],
          items: Array.isArray(d.items?.items) ? d.items.items : [],
          partners: Array.isArray(d.partners) ? d.partners : [],
          conversions: Array.isArray(d.conversions) ? d.conversions : [],
          summary: {
            uoms: Number(d.summary?.uoms || 0),
            items: Number(d.summary?.items || 0),
            productSpecs: Number(d.summary?.productSpecs || 0),
            specRevisions: Number(d.summary?.specRevisions || 0),
            partners: Number(d.summary?.partners || 0),
            conversions: Number(d.summary?.conversions || 0),
            parameterDefinitions: Number(d.summary?.parameterDefinitions || 0),
            documents: Number(d.summary?.documents || 0),
          },
        });
      })
      .catch((e: any) => {
        if (alive) setState({...EMPTY, loading: false, error: String(e.message || e)});
      });
    return () => { alive = false; };
  }, []);
  return state;
}
