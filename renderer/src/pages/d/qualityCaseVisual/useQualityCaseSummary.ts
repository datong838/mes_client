// useQualityCaseSummary.ts —— 客诉与质量案件页的真实口径（2026-12-10 Q34）
//
// 页面 0 次请求：案件、措施、处置决定、有效性检查、证据与回执全来自 caseModel.ts +
// fixtures.json（DRILL- 编号）。库里真实情况见 page/quality-case-summary：
//   案件 / 措施 / 处置 / 有效性检查 / 不合格 / 检验结果 全 0 行；检验单头 1 张；
//   老库只有 7 类检验项目字典，检验台账源表本身 0 行（老系统从未录过）。
import { useEffect, useState } from 'react';

export interface QualityCaseSummary {
  loading: boolean;
  error: string;
  cases: number;
  measures: number;
  dispositions: number;
  effectiveness: number;
  nonconformances: number;
  inspections: number;
  inspectionResults: number;
  physicalCases: number;
  legacyItemTypes: number;
  legacyInspectionProbe: number;
  legacyFinishRows: number;
  legacyQaPass1: number;
  legacyQaState2: number;
  legacyQaZero: number;
}

const EMPTY: QualityCaseSummary = {
  loading: true, error: '', cases: 0, measures: 0, dispositions: 0, effectiveness: 0,
  nonconformances: 0, inspections: 0, inspectionResults: 0, physicalCases: 0,
  legacyItemTypes: 0, legacyInspectionProbe: 0, legacyFinishRows: 0,
  legacyQaPass1: 0, legacyQaState2: 0, legacyQaZero: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function describeQualityCase(s: QualityCaseSummary): string {
  if (s.loading) return '正在核对库里客诉与质量案件记录…';
  if (s.error) return `客诉与质量案件记录读取失败：${s.error}`;
  return `现有数据：客诉/质量案件 ${fmt(s.cases)} 件、措施 ${fmt(s.measures)} 条、`
    + `处置决定 ${fmt(s.dispositions)} 条、效果验证 ${fmt(s.effectiveness)} 条、`
    + `不合格记录 ${fmt(s.nonconformances)} 条、检验单 ${fmt(s.inspections)} 张、`
    + `检验结果 ${fmt(s.inspectionResults)} 行；现有数据检验项目字典 ${fmt(s.legacyItemTypes)} 类，`
    + `独立检验台账源表 ${fmt(s.legacyInspectionProbe)} 行（本来就空）；检验结论记在完工明细 qaState 上：完工 ${fmt(s.legacyFinishRows)} 行中 qaState=1 有 ${fmt(s.legacyQaPass1)} 行、=2 有 ${fmt(s.legacyQaState2)} 行、=0（未检）${fmt(s.legacyQaZero)} 行。`;
}

export function useQualityCaseSummary(): QualityCaseSummary {
  const [s, setS] = useState<QualityCaseSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/quality-case-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          cases: n(x.cases), measures: n(x.measures), dispositions: n(x.dispositions),
          effectiveness: n(x.effectiveness), nonconformances: n(x.nonconformances),
          inspections: n(x.inspections), inspectionResults: n(x.inspectionResults),
          physicalCases: n(x.physicalCases), legacyItemTypes: n(x.legacyItemTypes),
          legacyInspectionProbe: n(x.legacyInspectionProbe),
          legacyFinishRows: n(x.legacyFinishRows), legacyQaPass1: n(x.legacyQaPass1),
          legacyQaState2: n(x.legacyQaState2), legacyQaZero: n(x.legacyQaZero),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
