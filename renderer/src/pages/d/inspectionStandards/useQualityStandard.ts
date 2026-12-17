// useQualityStandard.ts —— N33 · QLT-01 标准与检验准备
// 只读接真端点 /api/tnet/page/inspectionStandards（检验项类型字典 7 个、标准 0 条）
// 与 /api/tnet/page/qualityStandards（来料检验标准台账 0 条）。只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface QualityItemType {
  itemTypeId: string;
  itemTypeName: string;
  hvType: string;
}

export interface QualityStandardState {
  loading: boolean;
  error: string;
  totalItemTypes: number;
  itemTypes: QualityItemType[];
  totalStandards: number;
  standards: number;
  note: string;
  qualityNote: string;
}

const EMPTY: QualityStandardState = {
  loading: true,
  error: '',
  totalItemTypes: 0,
  itemTypes: [],
  totalStandards: 0,
  standards: 0,
  note: '',
  qualityNote: '',
};

export function describeQualityStandard(s: QualityStandardState): string {
  if (s.loading) return '正在核对质量标准与检验项类型真数据…';
  if (s.error) return `质量标准读取失败：${s.error}`;
  return `检验项类型 ${s.totalItemTypes} 个（化学成分/外观质量/机械性能…）；标准清单 ${s.totalStandards} 条、来料检验标准台账 ${s.standards} 条。`;
}

export function useQualityStandard(): QualityStandardState {
  const [s, setS] = useState<QualityStandardState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([get('/api/tnet/page/inspectionStandards'), get('/api/tnet/page/qualityStandards')])
      .then(([a, b]: any[]) => {
        if (!alive) return;
        const it = Array.isArray(a?.itemTypes) ? a.itemTypes : [];
        setS({
          loading: false,
          error: '',
          totalItemTypes: Number(a?.totalItemTypes ?? it.length),
          itemTypes: it.map((r: any) => ({
            itemTypeId: String(r?.itemTypeId ?? ''),
            itemTypeName: String(r?.itemTypeName ?? ''),
            hvType: String(r?.hvType ?? ''),
          })),
          totalStandards: Number(a?.totalStandards ?? 0),
          standards: Number(b?.total ?? 0),
          note: String(a?.note ?? ''),
          qualityNote: String(b?.note ?? ''),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
