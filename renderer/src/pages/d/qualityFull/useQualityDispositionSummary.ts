// useQualityDispositionSummary.ts —— 隔离品用途与处置页的真实口径（2026-12-10 Q35）
//
// 页面 0 次请求：隔离品、处置决定、放行、让步与拒绝全部来自 qualityModel.ts +
// sameOrder*ReadFixture.json（DRILL- 编号）。
// 复用同域真端点 page/quality-case-summary（不改数据，只读质量域计数）：
//   处置决定 / 处置范围 / 处置证据 / 观察 / 测量尝试 / 不合格 / 检验结果 全 0；
//   质量特性 1 条、检验单头 1 张；老库检验台账源表本身 0 行（不是迁移丢失）。
import { useEffect, useState } from 'react';

export interface QualityDispositionSummary {
  loading: boolean;
  error: string;
  dispositions: number;
  dispositionScopes: number;
  dispositionEvidence: number;
  observations: number;
  characteristics: number;
  measurementAttempts: number;
  nonconformances: number;
  inspectionResults: number;
  inspections: number;
  legacyInspectionProbe: number;
}

const EMPTY: QualityDispositionSummary = {
  loading: true, error: '', dispositions: 0, dispositionScopes: 0, dispositionEvidence: 0,
  observations: 0, characteristics: 0, measurementAttempts: 0, nonconformances: 0,
  inspectionResults: 0, inspections: 0, legacyInspectionProbe: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function describeQualityDisposition(s: QualityDispositionSummary): string {
  if (s.loading) return '正在核对库里隔离品与处置记录…';
  if (s.error) return `隔离品与处置记录读取失败：${s.error}`;
  return `现有数据：处置决定 ${fmt(s.dispositions)} 条、处置范围 ${fmt(s.dispositionScopes)} 条、`
    + `处置证据 ${fmt(s.dispositionEvidence)} 条、质量观察 ${fmt(s.observations)} 条、`
    + `测量尝试 ${fmt(s.measurementAttempts)} 次、不合格 ${fmt(s.nonconformances)} 条、`
    + `检验结果 ${fmt(s.inspectionResults)} 行；质量特性 ${fmt(s.characteristics)} 条、`
    + `检验单 ${fmt(s.inspections)} 张；现有检验台账源表 ${fmt(s.legacyInspectionProbe)} 行`
    + `（该行为 LEGACY 迁移锚点，不是真检验单；现有系统真单 0 张）。`;
}

export function useQualityDispositionSummary(): QualityDispositionSummary {
  const [s, setS] = useState<QualityDispositionSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/quality-case-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          dispositions: n(x.dispositions), dispositionScopes: n(x.dispositionScopes),
          dispositionEvidence: n(x.dispositionEvidence), observations: n(x.observations),
          characteristics: n(x.characteristics), measurementAttempts: n(x.measurementAttempts),
          nonconformances: n(x.nonconformances), inspectionResults: n(x.inspectionResults),
          inspections: n(x.inspections), legacyInspectionProbe: n(x.legacyInspectionProbe),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
