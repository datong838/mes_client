// useInspectionReality.ts —— 检验页真数底（2026-12-12 F15）
//
// 端点：GET /api/tnet/page/inspection-samples-reality
// 实测：quality_sampling_collection 0 / requirement 0 / quality_observation 0 /
//   quality_measurement_attempt 0 / quality_characteristic 1 / inspection 1（LEGACY 锚点）/
//   inspectionReal 0 / inspection_result 0 / goods_receipt 4,610 / material_lot 6,413。
// 纪律：页面数值只从端点搬运；loading 时不冒充 0，失败时保留 error 并如实显示读取失败，不兜底造数。
import { useEffect, useState } from 'react';

const API = '/api/tnet/page/inspection-samples-reality';

export interface InspectionReality {
  loading: boolean;
  error: string;
  collections: number;
  requirements: number;
  observations: number;
  attempts: number;
  characteristics: number;
  inspections: number;
  inspectionResults: number;
  inspectionsReal: number;
  receipts: number;
  lots: number;
}

const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export function useInspectionReality(): InspectionReality {
  const [s, setS] = useState<InspectionReality>({
    loading: true, error: '', collections: 0, requirements: 0, observations: 0,
    attempts: 0, characteristics: 0, inspections: 0, inspectionResults: 0,
    inspectionsReal: 0, receipts: 0, lots: 0,
  });
  useEffect(() => {
    let alive = true;
    fetch(API, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          collections: num(x.collections), requirements: num(x.requirements),
          observations: num(x.observations), attempts: num(x.attempts),
          characteristics: num(x.characteristics), inspections: num(x.inspections),
          inspectionResults: num(x.inspectionResults), inspectionsReal: num(x.inspectionsReal),
          receipts: num(x.receipts), lots: num(x.lots),
        });
      })
      .catch((e: any) => {
        if (alive) setS((prev) => ({ ...prev, loading: false, error: String(e?.message || e) }));
      });
    return () => { alive = false; };
  }, []);
  return s;
}

// 显式千分位：不依赖运行环境的 ICU 数据（node/vitest 的 zh-CN 可能不带分组）。
const fmt = (v: number): string => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function describeInspectionReality(s: InspectionReality): string {
  if (s.loading) return '正在核对现有检验记录…';
  if (s.error) return `现有检验记录读取失败：${s.error}`;
  return `现有数据：检验单 ${s.inspectionsReal} 张（另有 ${s.inspections - s.inspectionsReal} 条历史迁移记录）、`
    + `检验结果 ${s.inspectionResults}、原值观察 ${s.observations}、测量尝试 ${s.attempts}；`
    + `可对照收货单 ${fmt(s.receipts)} 张 / 物料批 ${fmt(s.lots)} 批。`;
}
