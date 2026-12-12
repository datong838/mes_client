// useQualityCaseFacts.ts —— 隔离品处置的真案底（2026-12-11 Q72）
//
// 页面原来用 qualityModel.ts + nonconformanceModel.ts 里的合成批次走完四步（GL-2026-203 / 600 kg /
// 0.86 mm / 林工周工）。这里读真端点 page/quality-disposition-reality，只回答一个问题：
// 「库里到底有没有可处置的隔离批次？」——实测是不合格 0 条、处置范围 0 条、真检验单 0 张，
// 物料批次 6,413 批全部待检，所以 available=false，四步办理全部阻断。
import { useEffect, useState } from 'react';

export interface QualityCaseBucket { state: string; lines: number; tons: string }

export interface QualityCaseFacts {
  loading: boolean;
  error: string;
  available: boolean;
  reason: string;
  qaTotal: number;
  qaBuckets: QualityCaseBucket[];
  lotsTotal: number;
  lotsPending: number;
  finishTotal: number;
}

const EMPTY: QualityCaseFacts = {
  loading: true, error: '', available: false, reason: '',
  qaTotal: 0, qaBuckets: [], lotsTotal: 0, lotsPending: 0, finishTotal: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };

export function useQualityCaseFacts(): QualityCaseFacts {
  const [s, setS] = useState<QualityCaseFacts>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/quality-disposition-reality', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        const buckets = Array.isArray(d?.qaState?.buckets) ? d.qaState.buckets : [];
        setS({
          loading: false, error: '',
          available: d?.caseAvailable === true,
          reason: String(d?.reason || ''),
          qaTotal: n(d?.qaState?.total),
          qaBuckets: buckets.map((b: any) => ({ state: String(b.state), lines: n(b.lines), tons: String(b.tons ?? '0') })),
          lotsTotal: n(x.lotsTotal), lotsPending: n(x.lotsPending), finishTotal: n(x.finishTotal),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
