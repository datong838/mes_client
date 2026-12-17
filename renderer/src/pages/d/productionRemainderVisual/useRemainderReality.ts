// useRemainderReality.ts —— N16 · PLN-04 余量重排、关闭与重开
// 只读接真端点 /api/tnet/page/production-remainder-reality（余量处理明细口径：
// 原派工→完成归属→原关闭/移出→预约与材料四段原件；有派工 4,766 作业但
// 处理明细 changes/closures/snapshots 全 0）。只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface RemainderRealitySummary {
  assignments: number;
  changes: number;
  closures: number;
  snapshots: number;
  candidates: number;
  dispositions: number;
}

export interface RemainderRealityState {
  loading: boolean;
  error: string;
  available: boolean;
  reason: string;
  note: string;
  summary: RemainderRealitySummary | null;
}

const EMPTY: RemainderRealityState = {
  loading: true,
  error: '',
  available: false,
  reason: '',
  note: '',
  summary: null,
};

export function describeRemainderReality(s: RemainderRealityState): string {
  if (s.loading) return '正在核对余量处理明细口径…';
  if (s.error) return `余量处理明细读取失败：${s.error}`;
  const m = s.summary;
  if (!m) return '未取到余量处理明细汇总。';
  return `余量处理明细：原派工作业 ${m.assignments} 项、重排 ${m.changes}、关闭 ${m.closures}、`
    + `状态快照 ${m.snapshots}、候选 ${m.candidates}、处置 ${m.dispositions}；`
    + (s.available ? '可按实际作业与余量办理。' : '现有数据尚无可处理余量。');
}

export function useRemainderReality(): RemainderRealityState {
  const [s, setS] = useState<RemainderRealityState>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/production-remainder-reality', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const sm = d?.summary ?? null;
        setS({
          loading: false,
          error: '',
          available: Boolean(d?.available),
          reason: String(d?.reason ?? ''),
          note: String(d?.note ?? ''),
          summary: sm
            ? {
                assignments: Number(sm.assignments ?? 0),
                changes: Number(sm.changes ?? 0),
                closures: Number(sm.closures ?? 0),
                snapshots: Number(sm.snapshots ?? 0),
                candidates: Number(sm.candidates ?? 0),
                dispositions: Number(sm.dispositions ?? 0),
              }
            : null,
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
